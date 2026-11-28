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
const redirected = new Map();
for (const [file, names] of Object.entries(upstreamExports)) {
  if (names.length && names.every((n) => provided.has(n)) && !/^src\/Three(\.Core)?\.js$/.test(file)) {
    redirected.set(pathToFileURL(resolvePath(root, 'vendor/three', file)).href, names);
  }
}
if (process.env.THREELIL_LIST_REDIRECTS) console.error('redirected:', [...redirected.keys()].map((u) => relative(root, fileURLToPath(u))).join(' '));

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('threelil-shim:')) return { url: specifier, shortCircuit: true };
  if (context.parentURL?.startsWith('file:') && specifier.startsWith('.')) {
    const url = new URL(specifier, context.parentURL).href;
    if (redirected.has(url)) return { url: 'threelil-shim:' + url, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('threelil-shim:')) {
    const names = redirected.get(url.slice('threelil-shim:'.length));
    return { format: 'module', shortCircuit: true, source: `export { ${names.join(', ')} } from ${JSON.stringify(artifactUrl)};` };
  }
  return nextLoad(url, context);
}
