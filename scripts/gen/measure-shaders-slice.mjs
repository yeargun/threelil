// Shaders lane: size of the src/renderers/shaders slice against the original builds, all three codecs
// (docs/design/shaders.md rounds 6 and 14). node scripts/gen/measure-shaders-slice.mjs
// Two entries per side: the slice (ShaderChunk, UniformsLib, ShaderLib, UniformsUtils) plus the math classes it
// needs as public constructors, and the math classes alone. The slice is the difference. Upstream side: vendor
// src with upstream's rollup glsl() transform (as scripts/infra/build-original.mjs), bundled by esbuild, Terser
// and Oxc. LilScript side: the root lilscript.toml (effort 16, mangling) with another entry, built through
// scripts/build.mjs (compiler lock). "tl" is a measurement-only counterfactual for compiler issue 1: the
// LilScript output with every string literal holding a newline rewritten as a template literal (checked equal).
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';

const root = resolve(new URL('../..', import.meta.url).pathname);
const vendor = join(root, 'vendor/three');
const work = join(root, '.tmp/shaders-slice');
rmSync(work, { recursive: true, force: true });
const TARGET = 'es2022';
const gz = (s) => zlib.gzipSync(Buffer.from(s), { level: 9 }).length;
const br = (s) => zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } }).length;
const size = (s) => [s.length, gz(s), br(s)];

const glsl = (code) => code.replace(/\/\* glsl \*\/`(.*?)`/sg, (m, p1) => JSON.stringify(p1.trim().replace(/\r/g, '')
  .replace(/[ \t]*\/\/.*\n/g, '').replace(/[ \t]*\/\*[\s\S]*?\*\//g, '').replace(/\n{2,}/g, '\n')));
const tree = join(work, 'upstream');
(function copy(dir) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { copy(f); continue; }
    if (!f.endsWith('.js')) continue;
    const out = join(tree, relative(vendor, f));
    mkdirSync(dirname(out), { recursive: true });
    const src = readFileSync(f, 'utf8');
    writeFileSync(out, /\.glsl\.js$/.test(f) ? glsl(src) : src);
  }
})(join(vendor, 'src'));

const MATH = [['Color', 'math/Color', true], ['Vector2', 'math/Vector2', true], ['Vector3', 'math/Vector3', true],
  ['Matrix3', 'math/Matrix3', true], ['ColorManagement', 'math/ColorManagement', false]];
const SLICE = [['ShaderChunk', 'renderers/shaders/ShaderChunk'], ['UniformsLib', 'renderers/shaders/UniformsLib'],
  ['ShaderLib', 'renderers/shaders/ShaderLib'], ['UniformsUtils', 'renderers/shaders/UniformsUtils']];
const variants = { slice: [...SLICE, ...MATH], deps: MATH };

const esbuild = await import('esbuild');
const { minify: terser } = await import('terser');
const { minify: oxc } = await import('oxc-minify');
const link = async (entry) => (await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET,
  legalComments: 'none', logLevel: 'silent' })).outputFiles[0].text;
const lanes = {
  esbuild: async (e) => (await esbuild.build({ entryPoints: [e], bundle: true, write: false, format: 'esm', target: TARGET, minify: true,
    legalComments: 'none', logLevel: 'silent' })).outputFiles[0].text,
  terser: async (e) => (await terser(await link(e), { module: true, ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } })).code,
  oxc: async (e) => (await oxc('x.mjs', await link(e), { module: true, compress: { target: TARGET }, mangle: { toplevel: true }, codegen: { removeWhitespace: true } })).code,
};

// Measurement-only: string literals containing \n as template literals (what Oxc emits; compiler issue 1).
function toTemplates(code) {
  return code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (lit) => {
    if (!lit.includes('\\n')) return lit;
    let v; try { v = lit[0] === '"' ? JSON.parse(lit) : JSON.parse('"' + lit.slice(1, -1).replace(/\\'/g, "'").replace(/"/g, '\\"') + '"'); } catch { return lit; }
    return '`' + v.replace(/[`\\]|\$\{/g, (m) => '\\' + m) + '`';
  });
}

const rows = {};
const lilToml = readFileSync(join(root, 'lilscript.toml'), 'utf8');
for (const [v, names] of Object.entries(variants)) {
  const entry = join(tree, `entry-${v}.js`);
  writeFileSync(entry, names.map(([n, f]) => `export { ${n} } from './src/${f}.js';`).join('\n') + '\n');
  for (const [lane, run] of Object.entries(lanes)) (rows[lane] ??= {})[v] = await run(entry);
  const proj = join(work, `lil-${v}`);
  mkdirSync(proj, { recursive: true });
  writeFileSync(join(proj, 'entry.lil'), names.map(([n, f, ctor]) => `import { ${n} } from "../../../src/${f}.lil";\nexport { ${n} };\n${ctor ? `export constructor ${n};\n` : ''}`).join(''));
  writeFileSync(join(proj, 'lilscript.toml'), lilToml.replace('public = "src/three.lil"', 'public = "entry.lil"').replace('entry_names = "three.module.js"', 'entry_names = "out.js"'));
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), '--project', relative(root, proj)], { stdio: 'inherit' });
  const out = readFileSync(join(proj, 'dist/out.js'), 'utf8');
  (rows.lilscript ??= {})[v] = out;
  const tl = toTemplates(out);
  writeFileSync(join(proj, 'dist/out-tl.mjs'), tl);
  (rows['lilscript tl'] ??= {})[v] = tl;
}
// The counterfactual must hold the same chunks; and every side's ShaderChunk must equal upstream's build.
const ref = (await import(join(vendor, 'build/three.module.js'))).ShaderChunk;
for (const f of ['dist/out.js', 'dist/out-tl.mjs']) {
  const { ShaderChunk } = await import(join(work, 'lil-slice', f));
  const bad = Object.keys(ref).filter((k) => ShaderChunk[k] !== ref[k]);
  if (bad.length || Object.keys(ShaderChunk).length !== Object.keys(ref).length) throw new Error(`${f}: ${bad.length} chunks differ`);
}
const fmt = (a) => a.map((n) => n.toLocaleString('en-US')).join(' / ');
console.log('| Build | slice + deps (raw / gz / br) | deps | slice |\n| --- | --- | --- | --- |');
for (const [lane, r] of Object.entries(rows)) {
  const s = size(r.slice), d = size(r.deps);
  console.log(`| ${lane} | ${fmt(s)} | ${fmt(d)} | ${fmt(s.map((x, i) => x - d[i]))} |`);
}
if (process.env.KEEP) for (const [lane, r] of Object.entries(rows)) for (const v of ['slice', 'deps']) writeFileSync(join(work, `${lane.replace(' ', '-')}-${v}.js`), r[v]);
