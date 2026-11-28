// Static server for the rendering suite. Two views of vendor/three:
//   /upstream/...  upstream r187 as shipped (examples load build/three.module.js)
//   /threelil/...  the same examples with `three` = vendor/three/src/Three.js in mixed mode: every upstream module
//                  whose public names threelil's build provides is replaced by a shim re-exporting them from the
//                  build (same rule as test/redirect-loader.mjs), the rest is upstream source with upstream's rollup
//                  glsl() transform, so shader text is what the shipped build carries.
// Examples' import maps are untouched: "three" -> ../build/three.module.js resolves inside each view.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const vendor = join(root, 'vendor/three');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.ktx2': 'image/ktx2' };

const glsl = (code) => code.replace(/\/\* glsl \*\/`(.*?)`/sg, (m, p1) => JSON.stringify(p1.trim().replace(/\r/g, '')
  .replace(/[ \t]*\/\/.*\n/g, '').replace(/[ \t]*\/\*[\s\S]*?\*\//g, '').replace(/\n{2,}/g, '\n')));

export async function redirects(artifact) {
  const upstreamExports = JSON.parse(readFileSync(join(root, 'test/upstream-exports.json'), 'utf8'));
  const provided = new Set();
  for (const m of readFileSync(artifact, 'utf8').matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) provided.add(n); }
  }
  const namespaces = { 'src/math/MathUtils.js': 'MathUtils', 'src/extras/DataUtils.js': 'DataUtils', 'src/animation/AnimationUtils.js': 'AnimationUtils' };
  const threePublic = new Set(Object.keys(await import(pathToFileURL(join(vendor, 'build/three.module.js')).href)));
  const redirected = new Map(), namespaced = new Map();
  for (const [file, names] of Object.entries(upstreamExports)) {
    const pub = names.filter((n) => threePublic.has(n));
    if (pub.length && pub.every((n) => provided.has(n)) && !/^src\/Three(\.Core)?\.js$/.test(file) && !(file in namespaces)) {
      redirected.set(file, { pub, own: names.filter((n) => !threePublic.has(n)) });
    }
  }
  for (const [file, ns] of Object.entries(namespaces)) if (provided.has(ns) && !redirected.has(file)) namespaced.set(file, { ns, names: upstreamExports[file] });
  return { redirected, namespaced };
}

export async function startServer({ artifact = join(root, 'dist/three.module.js'), port = 0, inject = '', after = '' } = {}) {
  const { redirected, namespaced } = await redirects(artifact);
  const artifactSource = readFileSync(artifact);
  const art = '/threelil/__artifact/three.module.js';
  const shim = (file) => {
    if (namespaced.has(file)) {
      const { ns, names } = namespaced.get(file);
      const lines = [`import { ${ns} as __ns } from '${art}';`, `import * as __up from '/threelil/vendor-raw/${file}';`];
      for (const n of names) lines.push(n === ns ? `export { __ns as ${ns} };` : `export const ${n} = ${JSON.stringify(n)} in __ns ? __ns.${n} : __up.${n};`);
      return lines.join('\n');
    }
    const { pub, own } = redirected.get(file);
    let s = `export { ${pub.join(', ')} } from '${art}';`;
    if (own.length) s += `\nexport { ${own.join(', ')} } from '/threelil/vendor-raw/${file}';`;
    return s;
  };
  const stats = { shims: 0, artifact: 0 };
  const send = (res, status, type, body) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const path = decodeURIComponent(url.pathname);
    const m = /^\/(upstream|threelil)\/(.*)$/.exec(path);
    if (!m) return send(res, 404, 'text/plain', 'not found');
    const [, view, rest] = m;
    // Benchmark pages (benchmarks/browser/) under both views: their `../build/three.module.js` resolves per view.
    if (rest.startsWith('bench/')) {
      const benchDir = join(root, 'benchmarks/browser'); const f = resolve(benchDir, rest.slice('bench/'.length));
      if (!f.startsWith(benchDir) || !existsSync(f)) return send(res, 404, 'text/plain', 'not found');
      // Cross-origin isolated so performance.now() has 5 us resolution instead of 100 us.
      res.writeHead(200, { 'content-type': types[extname(f).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store',
        'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' });
      return res.end(readFileSync(f));
    }
    if (view === 'threelil') {
      if (rest === '__artifact/three.module.js') { stats.artifact++; return send(res, 200, types['.js'], artifactSource); }
      if (rest === 'build/three.module.js') return send(res, 200, types['.js'], `${inject}\nexport * from '../src/Three.js';\n${after}`);
      if (rest === 'build/three.core.js') return send(res, 200, types['.js'], `export * from '../src/Three.Core.js';`);
      let file = rest, raw = false;
      if (rest.startsWith('vendor-raw/')) { file = rest.slice('vendor-raw/'.length); raw = true; }
      if (file.startsWith('src/') && file.endsWith('.js')) {
        if (!raw && (redirected.has(file) || namespaced.has(file))) { stats.shims++; return send(res, 200, types['.js'], shim(file)); }
        const f = join(vendor, file);
        if (!existsSync(f)) return send(res, 404, 'text/plain', 'not found');
        const src = readFileSync(f, 'utf8');
        return send(res, 200, types['.js'], file.endsWith('.glsl.js') ? glsl(src) : src);
      }
    }
    const f = resolve(vendor, rest);
    if (!f.startsWith(vendor) || !existsSync(f) || statSync(f).isDirectory()) return send(res, 404, 'text/plain', 'not found');
    let body = readFileSync(f);
    if (view === 'upstream' && rest === 'build/three.module.js' && (inject || after)) body = `${inject}\n${body}\n${after}`;
    send(res, 200, types[extname(f).toLowerCase()] ?? 'application/octet-stream', body);
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return { server, port: server.address().port, redirected, namespaced, stats };
}
