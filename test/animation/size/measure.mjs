// Size of the animation slice alone, per codec: threelil's slice entry (test/animation/size, built with
// `node scripts/build.mjs --project test/animation/size`) against upstream's same 14 exports bundled and minified by
// every original-build lane (Vite = Rolldown + Oxc, Rolldown, esbuild, Terser, Oxc; same settings as
// scripts/infra/build-original.mjs). Both sides carry their dependencies (Quaternion, interpolants, MathUtils, ...).
// Also checks that both bundles export the same names and give the same result on a small mixer run.
//   node test/animation/size/measure.mjs [--json reports/animation-size.json]
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('../../..', import.meta.url).pathname);
const here = join(root, 'test/animation/size');
const tmp = join(root, '.tmp/animation-size');
mkdirSync(tmp, { recursive: true });
const TARGET = 'es2022';
const names = ['AnimationAction', 'AnimationClip', 'AnimationMixer', 'AnimationObjectGroup', 'AnimationUtils', 'BooleanKeyframeTrack',
  'ColorKeyframeTrack', 'KeyframeTrack', 'NumberKeyframeTrack', 'PropertyBinding', 'PropertyMixer', 'QuaternionKeyframeTrack',
  'StringKeyframeTrack', 'VectorKeyframeTrack'];
const src = join(root, 'vendor/three/src');
const mainEntry = join(tmp, 'entry.js');
writeFileSync(mainEntry, [
  ...names.filter((n) => n !== 'AnimationUtils' && n !== 'AnimationAction').map((n) =>
    `export { ${n} } from '${src}/animation/${n.endsWith('KeyframeTrack') && n !== 'KeyframeTrack' ? 'tracks/' : ''}${n}.js';`),
  `export { AnimationAction } from '${src}/animation/AnimationAction.js';`,
  `export * as AnimationUtils from '${src}/animation/AnimationUtils.js';`,
].join('\n') + '\n');

const depsEntry = join(tmp, 'deps.js');
writeFileSync(depsEntry, ['Quaternion', 'Interpolant', 'interpolants/CubicInterpolant', 'interpolants/LinearInterpolant', 'interpolants/DiscreteInterpolant',
  'interpolants/BezierInterpolant', 'interpolants/QuaternionLinearInterpolant'].map((f) => `export { ${f.split('/').pop()} } from '${src}/math/${f}.js';`)
  .concat([`export { EventDispatcher } from '${src}/core/EventDispatcher.js';`, `export { generateUUID } from '${src}/math/MathUtils.js';`]).join('\n') + '\n');
let entry = mainEntry;
const esbuild = await import('esbuild');
const link = async () => (await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET,
  legalComments: 'none', logLevel: 'silent' })).outputFiles[0].text;
const lanes = {
  async vite(file) {
    const { build } = await import('vite');
    const dir = join(tmp, 'vite');
    await build({ configFile: false, logLevel: 'silent', root: tmp, publicDir: false,
      build: { outDir: dir, emptyOutDir: true, target: TARGET, minify: 'oxc', modulePreload: false, reportCompressedSize: false,
        rolldownOptions: { input: entry, preserveEntrySignatures: 'strict', output: { format: 'es', entryFileNames: 'vite.mjs', codeSplitting: false } } } });
    copyFileSync(join(dir, 'vite.mjs'), file);
  },
  async rolldown(file) {
    const { rolldown } = await import('rolldown');
    const b = await rolldown({ input: entry, logLevel: 'silent' });
    const { output } = await b.generate({ format: 'es', minify: true, codeSplitting: false });
    writeFileSync(file, output[0].code);
  },
  async esbuild(file) {
    const r = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: TARGET, legalComments: 'none', minify: true, logLevel: 'silent' });
    writeFileSync(file, r.outputFiles[0].text);
  },
  async terser(file) {
    const { minify } = await import('terser');
    writeFileSync(file, (await minify(await link(), { module: true, ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } })).code);
  },
  async oxc(file) {
    const { minify } = await import('oxc-minify');
    const r = await minify('a.mjs', await link(), { module: true, compress: { target: TARGET }, mangle: { toplevel: true }, codegen: { removeWhitespace: true } });
    writeFileSync(file, r.code);
  },
};
const brotli = (b) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length;
const size = (b) => ({ raw: b.length, gzip9: gzipSync(b, { level: 9 }).length, brotli11: brotli(b) });

// Same public result on both sides: a position+quaternion+morph clip, cross-faded, 90 frames.
async function smoke(file) {
  const T = await import(pathToFileURL(file).href + '?' + Math.random());
  const missing = names.filter((n) => T[n] === undefined);
  const node = { name: 'n', uuid: 'u', children: [], isObject3D: true, position: { x: 0, y: 0, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1, _onChangeCallback() {} },
    geometry: { morphAttributes: { position: [] } }, morphTargetInfluences: [0, 0], morphTargetDictionary: { a: 0, b: 1 } };
  const clip = new T.AnimationClip('c', -1, [new T.VectorKeyframeTrack('.position', [0, 1, 2], [0, 0, 0, 3, 1, 0, 0, 2, 5]),
    new T.NumberKeyframeTrack('.morphTargetInfluences[b]', [0, 2], [0, 1])]);
  const seen = [];
  globalThis.__THREE_DEVTOOLS__ = { dispatchEvent: (e) => seen.push(e.type, e.detail instanceof T.AnimationMixer) };
  const mixer0 = new T.AnimationMixer(node);
  delete globalThis.__THREE_DEVTOOLS__;
  const mixer = new T.AnimationMixer(node);
  if (seen.join() !== 'observe,true') throw new Error('devtools observe event: ' + seen.join());
  const a = mixer.clipAction(clip).play();
  const b = mixer.clipAction(T.AnimationUtils.subclip(clip, 's', 0, 30)).play();
  a.crossFadeTo(b, 0.5);
  const out = [];
  for (let i = 0; i < 90; i++) { mixer.update(1 / 60); out.push(node.position.x, node.position.y, node.position.z, node.morphTargetInfluences[1]); }
  return { missing, result: JSON.stringify([out, JSON.stringify(T.AnimationClip.toJSON(clip)).length]) };
}

const rows = [];
const own = (a, d) => ({ raw: a.raw - d.raw, gzip9: a.gzip9 - d.gzip9, brotli11: a.brotli11 - d.brotli11 });
for (const [name, build] of Object.entries(lanes)) {
  const file = join(tmp, `${name}.mjs`), dfile = join(tmp, `${name}.deps.mjs`);
  entry = mainEntry; await build(file);
  entry = depsEntry; await build(dfile);
  const all = size(readFileSync(file)), deps = size(readFileSync(dfile));
  rows.push({ lane: name, file, ...all, deps, own: own(all, deps) });
}
const lil = join(here, 'dist/three.module.js');
const lall = size(readFileSync(lil)), ldeps = size(readFileSync(join(here, 'deps/dist/three.module.js')));
rows.push({ lane: 'threelil', file: lil, ...lall, deps: ldeps, own: own(lall, ldeps) });
const ref = await smoke(rows[0].file);
for (const r of rows) {
  const s = await smoke(r.file);
  r.missing = s.missing; r.sameResult = s.result === ref.result;
}
const best = (k) => Math.min(...rows.filter((r) => r.lane !== 'threelil').map((r) => r[k]));
const t = rows.at(-1);
const n = (x) => String(x).padStart(7);
console.log('lane        raw   gzip9 brotli11 | deps raw   gzip9 brotli11 | own raw   gzip9 brotli11 | exports result');
for (const r of rows) console.log(`${r.lane.padEnd(9)}${n(r.raw)} ${n(r.gzip9)} ${n(r.brotli11)} |${n(r.deps.raw)} ${n(r.deps.gzip9)} ${n(r.deps.brotli11)} |${n(r.own.raw)} ${n(r.own.gzip9)} ${n(r.own.brotli11)} | ${r.missing.length ? 'missing ' + r.missing : 'all'} ${r.sameResult ? 'same' : 'DIFFERENT'}`);
const bestOwn = (k) => Math.min(...rows.filter((r) => r.lane !== 'threelil').map((r) => r.own[k]));
for (const k of ['raw', 'gzip9', 'brotli11']) console.log(`threelil/best ${k}: whole ${t[k]} / ${best(k)} = ${(t[k] / best(k)).toFixed(3)}, own ${t.own[k]} / ${bestOwn(k)} = ${(t.own[k] / bestOwn(k)).toFixed(3)}`);
const ji = process.argv.indexOf('--json');
if (ji > 0) writeFileSync(resolve(root, process.argv[ji + 1]), JSON.stringify({ measuredAt: new Date().toISOString(),
  rows: rows.map(({ file, ...r }) => r) }, null, 2) + '\n');
