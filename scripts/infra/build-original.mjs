// Original-build lanes for upstream `three` r187: the same source bundled and minified by Vite (Rolldown + Oxc
// minifier), Rolldown alone, esbuild, Terser (esbuild link) and Oxc (esbuild link), plus the build as shipped
// (`build/three.module.js` + `build/three.core.js`; r187 ships no minified build). Every lane starts from the same
// tree: vendor/three/src with upstream's own rollup `glsl()` transform applied to `*.glsl.js` (comment and blank-line
// strip inside /* glsl */ templates, utils/build/rollup.config.js). Console calls are kept: they are behaviour.
//
// Two boundaries:
//   full       src/Three.js, what `three` exports (the phase-1 comparison row)
//   converted  an entry re-exporting only the upstream files PORT_STATUS.md marks converted/verified, so the
//              comparison measures upstream and threelil on the same boundary while the port grows
//
//   node scripts/infra/build-original.mjs [--boundary full|converted|all]
//     -> comparison/original/<boundary>/<lane>.mjs + reports/original-lanes.json
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('../..', import.meta.url).pathname);
const vendor = join(root, 'vendor/three');
const args = process.argv.slice(2);
const boundaryArg = args.includes('--boundary') ? args[args.indexOf('--boundary') + 1] : 'all';
const boundaries = boundaryArg === 'all' ? ['full', 'converted'] : [boundaryArg];
const pkg = (p) => JSON.parse(readFileSync(join(root, 'node_modules', p, 'package.json'), 'utf8')).version;
const upstreamVersion = JSON.parse(readFileSync(join(vendor, 'package.json'), 'utf8')).version;
const TARGET = 'es2022';

// 1. Source tree with upstream's glsl() transform (copied verbatim from utils/build/rollup.config.js).
const glsl = (code) => code.replace(/\/\* glsl \*\/`(.*?)`/sg, (m, p1) => JSON.stringify(p1.trim().replace(/\r/g, '')
  .replace(/[ \t]*\/\/.*\n/g, '').replace(/[ \t]*\/\*[\s\S]*?\*\//g, '').replace(/\n{2,}/g, '\n')));
const tree = join(root, '.tmp/original-src');
rmSync(tree, { recursive: true, force: true });
let sourceFiles = 0;
(function copy(dir) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { copy(f); continue; }
    if (!f.endsWith('.js')) continue;
    const out = join(tree, relative(vendor, f));
    mkdirSync(dirname(out), { recursive: true });
    const src = readFileSync(f, 'utf8');
    writeFileSync(out, /\.glsl\.js$/.test(f) ? glsl(src) : src);
    sourceFiles++;
  }
})(join(vendor, 'src'));

// 2. Entries per boundary.
const exportsByFile = JSON.parse(readFileSync(join(root, 'test/upstream-exports.json'), 'utf8'));
const converted = [...readFileSync(join(root, 'PORT_STATUS.md'), 'utf8').matchAll(/^\| `(src\/[^`]+)` \| [\d,]+ \| (converted|verified) \|/gm)]
  .map((m) => m[1]);
// Names the `three` entry exports, by the file that defines them (a file's names minus those re-exported elsewhere).
const fullNames = new Set(exportsByFile['src/Three.js']);
function convertedEntry() {
  const names = new Map();
  for (const f of converted) for (const n of exportsByFile[f] ?? []) if (fullNames.has(n) && !names.has(n)) names.set(n, f);
  const byFile = new Map();
  for (const [n, f] of names) byFile.set(f, [...(byFile.get(f) ?? []), n]);
  const lines = [...byFile].map(([f, ns]) => `export { ${ns.sort().join(', ')} } from './${f}';`);
  const file = join(tree, 'converted-entry.js');
  writeFileSync(file, lines.join('\n') + '\n');
  return { file, expected: [...names.keys()].sort() };
}
const entries = {
  full: { file: join(tree, 'src/Three.js'), expected: [...fullNames].sort() },
  converted: convertedEntry(),
};

// 3. Lanes.
const esbuild = await import('esbuild');
const link = async (entry) => (await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET,
  legalComments: 'none', logLevel: 'silent' })).outputFiles[0].text;
const lanes = {
  async vite(entry, file) {
    const { build } = await import('vite');
    const dir = join(root, '.tmp/original-vite');
    await build({ configFile: false, logLevel: 'silent', root: tree, publicDir: false,
      build: { outDir: dir, emptyOutDir: true, target: TARGET, minify: 'oxc', modulePreload: false, reportCompressedSize: false,
        rolldownOptions: { input: entry, preserveEntrySignatures: 'strict',
          output: { format: 'es', entryFileNames: 'vite.mjs', codeSplitting: false } } } });
    copyFileSync(join(dir, 'vite.mjs'), file);
  },
  async rolldown(entry, file) {
    const { rolldown } = await import('rolldown');
    const b = await rolldown({ input: entry, logLevel: 'silent' });
    const { output } = await b.generate({ format: 'es', minify: true, codeSplitting: false });
    writeFileSync(file, output[0].code);
  },
  async esbuild(entry, file) {
    const r = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET,
      legalComments: 'none', minify: true, logLevel: 'silent' });
    writeFileSync(file, r.outputFiles[0].text);
  },
  async terser(entry, file) {
    const { minify } = await import('terser');
    const r = await minify(await link(entry), { module: true, ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } });
    writeFileSync(file, r.code);
  },
  async oxc(entry, file) {
    const { minify } = await import('oxc-minify');
    const r = await minify('three.mjs', await link(entry), { module: true, compress: { target: TARGET }, mangle: { toplevel: true }, codegen: { removeWhitespace: true } });
    if (r.errors?.length) throw new Error(JSON.stringify(r.errors[0]));
    writeFileSync(file, r.code);
  },
};
const tools = {
  vite: ['Vite (Rolldown + Oxc)', `vite ${pkg('vite')} (rolldown ${pkg('rolldown')})`],
  rolldown: ['Rolldown', `rolldown ${pkg('rolldown')}`],
  esbuild: ['esbuild', `esbuild ${pkg('esbuild')}`],
  terser: ['Terser', `esbuild ${pkg('esbuild')} link + terser ${pkg('terser')} (compress.passes 2)`],
  oxc: ['Oxc', `esbuild ${pkg('esbuild')} link + oxc-minify ${pkg('oxc-minify')}`],
  shipped: ['shipped three.module.js + three.core.js', `three@${upstreamVersion} build/ (unminified; r187 ships no .min.js)`],
};
const brotli = (buf) => brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }).length;
const sizes = (bufs) => ({ raw: bufs.reduce((s, b) => s + b.length, 0), gzip9: bufs.reduce((s, b) => s + gzipSync(b, { level: 9 }).length, 0),
  brotli11: bufs.reduce((s, b) => s + brotli(b), 0) });
const sha = (bufs) => { const h = createHash('sha256'); for (const b of bufs) h.update(b); return h.digest('hex'); };

const report = { measuredAt: new Date().toISOString(), upstream: `three@${upstreamVersion}`, target: TARGET,
  transforms: 'upstream rollup glsl() on *.glsl.js; console kept; legal comments dropped', sourceFiles, boundaries: {} };
const reportFile = join(root, 'reports/original-lanes.json');
if (existsSync(reportFile)) Object.assign(report.boundaries, JSON.parse(readFileSync(reportFile, 'utf8')).boundaries ?? {});
for (const boundary of boundaries) {
  const { file: entry, expected } = entries[boundary];
  const outDir = join(root, 'comparison/original', boundary);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const results = [];
  const order = boundary === 'full' ? [...Object.keys(lanes), 'shipped'] : Object.keys(lanes);
  for (const name of order) {
    const t0 = performance.now();
    let files;
    if (name === 'shipped') {
      files = ['three.module.js', 'three.core.js'].map((f) => { const to = join(outDir, f); copyFileSync(join(vendor, 'build', f), to); return to; });
    } else {
      files = [join(outDir, `${name}.mjs`)];
      await lanes[name](entry, files[0]);
    }
    const buildSeconds = (performance.now() - t0) / 1000;
    const bufs = files.map((f) => readFileSync(f));
    const keys = Object.keys(await import(pathToFileURL(files[0]).href + '?v=' + Date.now())).sort();
    const missing = expected.filter((k) => !keys.includes(k));
    const extra = keys.filter((k) => !expected.includes(k));
    const r = { lane: name, tool: tools[name][0], version: tools[name][1], artifacts: files.map((f) => relative(root, f)),
      sizes: sizes(bufs), sha256: sha(bufs), buildSeconds: +buildSeconds.toFixed(3), minified: name !== 'shipped',
      exports: keys.length, missingExports: missing, extraExports: extra };
    results.push(r);
    console.log(`${boundary.padEnd(9)} ${name.padEnd(8)} raw ${r.sizes.raw} gzip ${r.sizes.gzip9} brotli ${r.sizes.brotli11} ${r.buildSeconds}s exports ${keys.length} missing ${missing.length} extra ${extra.length}`);
  }
  // Smallest per codec among the minified lanes is the comparison row.
  const best = Object.fromEntries(['raw', 'gzip9', 'brotli11'].map((m) => {
    const r = results.filter((x) => x.minified).reduce((a, b) => (b.sizes[m] < a.sizes[m] ? b : a));
    return [m, { lane: r.lane, bytes: r.sizes[m] }];
  }));
  report.boundaries[boundary] = { entry: relative(tree, entry), files: boundary === 'converted' ? converted : ['src/Three.js'],
    expectedExports: expected.length, lanes: results, best };
  console.log(boundary, 'best', JSON.stringify(best));
}
mkdirSync(dirname(reportFile), { recursive: true });
writeFileSync(reportFile, JSON.stringify(report, null, 1) + '\n');
