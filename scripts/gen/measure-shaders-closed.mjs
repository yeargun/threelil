// Shaders lane: closed-world apps of the slice against tree-shaken JS twins, all three codecs
// (docs/design/shaders.md rounds 7, 12, 23 and 25). node scripts/gen/measure-shaders-closed.mjs [a|b|c ...]
// Each app is written once in LilScript (built with test/shaders/closed/lilscript.toml: effort 16, Brotli objective,
// closed world) and once in JS against upstream's src (rollup glsl() transform as scripts/infra/build-original.mjs),
// bundled by esbuild with tree shaking, then minified by esbuild, Terser and Oxc. Apps return the strings and
// objects themselves so no minifier can fold them to constants.
//   a: cloneUniforms + mergeUniforms + setConsoleFunction (the test/shaders/closed app)
//   b: one chunk, ShaderChunk.common
//   c: one ShaderLib entry, ShaderLib.basic (uniforms + both shaders)
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';

const root = resolve(new URL('../..', import.meta.url).pathname);
const vendor = join(root, 'vendor/three');
const work = join(root, '.tmp/shaders-closed');
rmSync(work, { recursive: true, force: true });
const TARGET = 'es2022';
const gz = (s) => zlib.gzipSync(Buffer.from(s), { level: 9 }).length;
const br = (s) => zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } }).length;
const size = (s) => [s.length, gz(s), br(s)];
// GLSL literals left in an output (count / bytes as printed): tells kept shader data apart from kept code.
const glslIn = (s) => [...s.matchAll(/"((?:[^"\\]|\\.)*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2])
  .filter((x) => /\n|\\n/.test(x) && /(#include|#define|uniform |void main)/.test(x));
const glslStat = (s) => { const g = glslIn(s); return `${g.length} / ${g.reduce((a, x) => a + x.length, 0).toLocaleString('en-US')}`; };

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

const S = '../../../src';
const apps = {
  a: {
    js: `import { cloneUniforms, mergeUniforms } from './src/renderers/shaders/UniformsUtils.js';
import { setConsoleFunction } from './src/utils.js';
export const setConsole = (fn) => setConsoleFunction(fn);
export const clone = (u) => cloneUniforms(u);
export const merge = (l) => mergeUniforms(l);\n`,
    lil: `import { cloneUniforms, mergeUniforms } from "${S}/renderers/shaders/UniformsUtils.lil";
import { setConsoleFunction } from "${S}/utils.lil";
export void setConsole(JsValue fn) { setConsoleFunction(fn); }
export JsValue clone(JsValue src) { return cloneUniforms(src); }
export JsValue merge(JsValue list) { return mergeUniforms(list); }\n`,
  },
  b: {
    js: `import { ShaderChunk } from './src/renderers/shaders/ShaderChunk.js';
export const common = () => ShaderChunk.common;\n`,
    lil: `import { ShaderChunk } from "${S}/renderers/shaders/ShaderChunk.lil";
export string common() { return ShaderChunk.common; }\n`,
  },
  c: {
    js: `import { ShaderLib } from './src/renderers/shaders/ShaderLib.js';
export const basic = () => [ShaderLib.basic.uniforms, ShaderLib.basic.vertexShader, ShaderLib.basic.fragmentShader];\n`,
    lil: `import { ShaderLib } from "${S}/renderers/shaders/ShaderLib.lil";
export JsValue basicUniforms() { return ShaderLib.basic.uniforms; }
export string basicVertex() { return ShaderLib.basic.vertexShader; }
export string basicFragment() { return ShaderLib.basic.fragmentShader; }\n`,
  },
};

const esbuild = await import('esbuild');
const { minify: terser } = await import('terser');
const { minify: oxc } = await import('oxc-minify');
const link = async (entry) => (await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET,
  legalComments: 'none', logLevel: 'silent', treeShaking: true })).outputFiles[0].text;
const lanes = {
  esbuild: async (e) => (await esbuild.build({ entryPoints: [e], bundle: true, write: false, format: 'esm', target: TARGET, minify: true,
    legalComments: 'none', logLevel: 'silent' })).outputFiles[0].text,
  terser: async (e) => (await terser(await link(e), { module: true, ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } })).code,
  oxc: async (e) => (await oxc('x.mjs', await link(e), { module: true, compress: { target: TARGET }, mangle: { toplevel: true }, codegen: { removeWhitespace: true } })).code,
};

const toml = readFileSync(join(root, 'test/shaders/closed/lilscript.toml'), 'utf8').replace('"shaders-closed.js"', '"out.js"');
const fmt = (r) => r.map((n) => n.toLocaleString('en-US')).join(' / ');
console.log('| App | LilScript | Oxc | esbuild | Terser | GLSL lil | GLSL Terser |\n| --- | --- | --- | --- | --- | --- | --- |');
const only = process.argv.slice(2);
for (const [name, app] of Object.entries(apps)) {
  if (only.length && !only.includes(name)) continue;
  const entry = join(tree, `app-${name}.js`);
  writeFileSync(entry, app.js);
  const js = {};
  const text = {};
  for (const [lane, run] of Object.entries(lanes)) js[lane] = size(text[lane] = await run(entry));
  const proj = join(work, `lil-${name}`);
  mkdirSync(proj, { recursive: true });
  writeFileSync(join(proj, 'entry.lil'), app.lil);
  writeFileSync(join(proj, 'lilscript.toml'), toml);
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs'), '--project', relative(root, proj)], { stdio: ['ignore', 'ignore', 'inherit'] });
  const out = readFileSync(join(proj, 'dist/out.js'), 'utf8');
  const lil = size(out);
  console.log(`| ${name} | ${fmt(lil)} | ${fmt(js.oxc)} | ${fmt(js.esbuild)} | ${fmt(js.terser)} | ${glslStat(out)} | ${glslStat(text.terser)} |`);
}
