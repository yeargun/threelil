// Redirects every upstream `vendor/three/src/*.js` module whose exports threelil's public build
// provides in full to that build. Upstream tests and unconverted upstream files then run against
// threelil (mixed mode while the port is in progress). THREELIL_ARTIFACT overrides the build path.
import { readFileSync } from 'node:fs';
import { resolve as resolvePath, relative } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = resolvePath(fileURLToPath(new URL('..', import.meta.url)));
const artifact = resolvePath(root, process.env.THREELIL_ARTIFACT ?? 'dist/three.module.js');
const artifactUrl = pathToFileURL(artifact).href;
const upstreamExports = JSON.parse(readFileSync(resolvePath(root, 'test/upstream-exports.json'), 'utf8'));
const src = readFileSync(artifact, 'utf8');
const provided = new Set();
for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
  for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) provided.add(n); }
}
// `three`'s public export list (the shipped build). threelil's public entry exports exactly these names, so an
// upstream module is redirected once threelil provides all of its *public* names; its internal helpers (utils.js
// `arrayMin`, ColorManagement.js `SRGBToLinear`...: stateless functions and constants that `three` does not
// export) keep coming from upstream's own file.
const namespaces = { 'src/math/MathUtils.js': 'MathUtils', 'src/extras/DataUtils.js': 'DataUtils', 'src/animation/AnimationUtils.js': 'AnimationUtils' };
const threePublic = new Set(Object.keys(await import(pathToFileURL(resolvePath(root, 'vendor/three/build/three.module.js')).href)));
const redirected = new Map();
const providesAll = (file) => (upstreamExports[file] ?? []).filter((n) => threePublic.has(n)).every((n) => provided.has(n));
// `import * as Geometries from '../geometries/Geometries.js'` (ObjectLoader) makes the barrel's whole membership
// behaviour: such a module stays upstream until threelil provides every public name of each barrel it imports.
const barrelsProvided = (file) => {
  const text = readFileSync(resolvePath(root, 'vendor/three', file), 'utf8');
  for (const m of text.matchAll(/import\s*\*\s*as\s+\w+\s+from\s*['"]([^'"]+)['"]/g)) {
    if (!providesAll(relative(resolvePath(root, 'vendor/three'), resolvePath(root, 'vendor/three', file, '..', m[1])))) return false;
  }
  return true;
};
for (const [file, names] of Object.entries(upstreamExports)) {
  const pub = names.filter((n) => threePublic.has(n));
  if (pub.length && pub.every((n) => provided.has(n)) && !/^src\/Three(\.Core)?\.js$/.test(file) && !(file in namespaces) && barrelsProvided(file)) {
    redirected.set(pathToFileURL(resolvePath(root, 'vendor/three', file)).href, { pub, own: names.filter((n) => !threePublic.has(n)) });
  }
}
// Namespace modules: upstream exports functions both by name and as one object (`MathUtils`). threelil
// publishes the object only (as `three` does); the named exports resolve to its properties, and names
// the object lacks (internal helpers such as getNormalizationScale) come from upstream's own file.
const namespaced = new Map();
for (const [file, ns] of Object.entries(namespaces)) {
  if (provided.has(ns) && !redirected.has(pathToFileURL(resolvePath(root, 'vendor/three', file)).href)) {
    namespaced.set(pathToFileURL(resolvePath(root, 'vendor/three', file)).href, { ns, names: upstreamExports[file] });
  }
}
if (process.env.THREELIL_LIST_REDIRECTS) console.error('redirected:', [...redirected.keys()].map((u) => relative(root, fileURLToPath(u))).join(' '));

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('threelil-shim:')) return { url: specifier, shortCircuit: true };
  if (context.parentURL?.startsWith('file:') && specifier.startsWith('.')) {
    const url = new URL(specifier, context.parentURL).href;
    if (redirected.has(url) || namespaced.has(url)) return { url: 'threelil-shim:' + url, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('threelil-shim:') && namespaced.has(url.slice('threelil-shim:'.length))) {
    const original = url.slice('threelil-shim:'.length);
    const { ns, names } = namespaced.get(original);
    const lines = [`import { ${ns} as __ns } from ${JSON.stringify(artifactUrl)};`, `import * as __up from ${JSON.stringify(original + '?upstream')};`];
    for (const n of names) lines.push(n === ns ? `export { __ns as ${ns} };` : `export const ${n} = ${JSON.stringify(n)} in __ns ? __ns.${n} : __up.${n};`);
    return { format: 'module', shortCircuit: true, source: lines.join('\n') };
  }
  if (url.startsWith('threelil-shim:')) {
    const original = url.slice('threelil-shim:'.length);
    const { pub, own } = redirected.get(original);
    let source = `export { ${pub.join(', ')} } from ${JSON.stringify(artifactUrl)};`;
    if (own.length) source += `\nexport { ${own.join(', ')} } from ${JSON.stringify(original + '?upstream')};`;
    return { format: 'module', shortCircuit: true, source };
  }
  return nextLoad(url, context);
}
