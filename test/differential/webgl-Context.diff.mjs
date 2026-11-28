// The small per-context renderer modules: upstream's WebGLExtensions, WebGLUtils, WebGLCapabilities, WebGLInfo,
// WebGLBufferRenderer, WebGLIndexedBufferRenderer, WebGLProperties, WebGLAnimation vs threelil's native
// Context.lil (test/webgl internal build), on the recording fake WebGL2 context. Random scripts of public calls
// on both; GL call streams, console output, return values and the public objects' keys must be identical.
import { WebGLExtensions } from '../../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { WebGLUtils } from '../../vendor/three/src/renderers/webgl/WebGLUtils.js';
import { WebGLCapabilities } from '../../vendor/three/src/renderers/webgl/WebGLCapabilities.js';
import { WebGLInfo } from '../../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { WebGLBufferRenderer } from '../../vendor/three/src/renderers/webgl/WebGLBufferRenderer.js';
import { WebGLIndexedBufferRenderer } from '../../vendor/three/src/renderers/webgl/WebGLIndexedBufferRenderer.js';
import { WebGLProperties } from '../../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { WebGLAnimation } from '../../vendor/three/src/renderers/webgl/WebGLAnimation.js';
import * as C from '../../vendor/three/src/constants.js';
import { createFakeGL, GL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();

let seed = 0x1b873593;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);

const upstream = (gl, parameters) => {
  const extensions = new WebGLExtensions(gl);
  const utils = new WebGLUtils(gl, extensions);
  const capabilities = new WebGLCapabilities(gl, extensions, parameters, utils);
  const info = new WebGLInfo(gl);
  return {
    extensions, utils, capabilities, info,
    bufferRenderer: new WebGLBufferRenderer(gl, extensions, info),
    indexedBufferRenderer: new WebGLIndexedBufferRenderer(gl, extensions, info),
    properties: new WebGLProperties(),
    animation: new WebGLAnimation(),
  };
};
const ours = (gl, parameters) => W.ctxNew(gl, parameters);

// Every numeric constant of three (formats, types, everything else), odd values, strings naming GL constants.
const numeric = Object.values(C).filter((v) => typeof v === 'number');
const convertInputs = [...new Set(numeric)].concat([1009.5, -1, 0, NaN, 'RGB8', 'RGBA', 'nope', undefined, null, '1009']);
const colorSpaces = [undefined, C.NoColorSpace, C.SRGBColorSpace, C.LinearSRGBColorSpace];
const extNames = ['EXT_color_buffer_float', 'EXT_texture_filter_anisotropic', 'WEBGL_multi_draw', 'EXT_clip_control', 'WEBGL_compressed_texture_astc', 'WEBGL_compressed_texture_s3tc', 'NOT_AN_EXTENSION', 'toString'];
const modes = [GL.TRIANGLES, GL.LINES, GL.LINE_STRIP, GL.LINE_LOOP, GL.POINTS, GL.TRIANGLE_STRIP, 99, '4'];
const precisions = [undefined, 'highp', 'mediump', 'lowp', 'bogus'];

function script(n) {
  const ops = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.3) { const p = pick(convertInputs), cs = pick(colorSpaces); ops.push((x) => x.utils.convert(p, cs)); }
    else if (u < 0.38) { const name = pick(extNames); const k = int(3); ops.push((x) => { const r = k === 0 ? x.extensions.has(name) : k === 1 ? x.extensions.get(name) : (x.extensions.init(), 'init'); return r === null || typeof r !== 'object' ? r : 'ext:' + r.__name; }); }
    else if (u < 0.45) { const f = pick(numeric); const t = pick(numeric); ops.push((x) => [x.capabilities.textureFormatReadable(f), x.capabilities.textureTypeReadable(t)]); }
    else if (u < 0.48) { const p = pick(precisions); ops.push((x) => [x.capabilities.getMaxPrecision(p), x.capabilities.getMaxAnisotropy()]); }
    else if (u < 0.56) { const m = pick(modes); const c = pick([0, 1, 3, 6, 7, 100.5]); const ic = pick([1, 2, 0]); ops.push((x) => { x.info.update(c, m, ic); return x.info.render; }); }
    else if (u < 0.58) { ops.push((x) => { x.info.reset(); x.info.render.frame++; return [x.info.render, x.info.memory, x.info.autoReset, x.info.programs]; }); }
    else if (u < 0.75) {
      const indexed = rnd() < 0.5; const m = pick(modes); const s = int(10), c = pick([0, 3, 6, 9]), pc = pick([0, 1, 4]);
      const idx = pick([{ type: GL.UNSIGNED_SHORT, bytesPerElement: 2 }, { type: GL.UNSIGNED_INT, bytesPerElement: 4 }, { type: GL.UNSIGNED_BYTE, bytesPerElement: 1 }]);
      const k = int(3); const dc = int(4); const starts = new Int32Array([0, 3, 6, 9]), counts = new Int32Array([3, 6, 3, 9]);
      ops.push((x) => {
        const r = indexed ? x.indexedBufferRenderer : x.bufferRenderer;
        r.setMode(m); if (indexed) r.setIndex(idx);
        if (k === 0) r.render(s, c); else if (k === 1) r.renderInstances(s, c, pc); else r.renderMultiDraw(starts, counts, dc);
        return x.info.render;
      });
    }
    else if (u < 0.9) {
      const k = int(5); const o = int(4); const key = pick(['a', 'b', '__webglTexture']); const v = int(100);
      ops.push((x, ctx) => { const obj = ctx.obj(o); const p = x.properties;
        if (k === 0) return p.has(obj); if (k === 1) return p.get(obj); if (k === 2) { p.remove(obj); return 'removed'; }
        if (k === 3) { if (!p.has(obj)) return 'skip'; p.update(obj, key, v); return p.get(obj); } p.dispose(); return 'disposed'; });
    }
    else {
      const k = int(5);
      ops.push((x, ctx) => { const a = x.animation;
        if (k === 0) a.start(); else if (k === 1) a.stop(); else if (k === 2) a.setAnimationLoop(rnd() < 0.7 ? ctx.loop : null);
        else if (k === 3) a.setContext(rnd() < 0.8 ? ctx.raf : null); else ctx.raf.tick();
        return ctx.raf.log.join(';'); });
    }
  }
  return ops;
}

function fakeRaf() {
  let next = 1; const pending = new Map(); const log = [];
  return {
    log,
    requestAnimationFrame(cb) { const id = next++; pending.set(id, cb); log.push('raf' + id); return id; },
    cancelAnimationFrame(id) { log.push('cancel' + id); pending.delete(id); },
    tick() { const all = [...pending]; pending.clear(); for (const [id, cb] of all) cb(id * 16, 'frame' + id); },
  };
}

function run(create, ops, options, parameters) {
  const { gl, calls } = createFakeGL(options);
  const objs = new Map();
  const raf = fakeRaf();
  const ctx = { obj: (k) => { if (!objs.has(k)) objs.set(k, { k }); return objs.get(k); }, raf, loop: (t, f) => raf.log.push('loop' + t + f) };
  const out = [];
  const orig = { warn: console.warn, error: console.error };
  console.warn = (...a) => out.push('warn ' + a.map(String).join(' '));
  console.error = (...a) => out.push('error ' + a.map(String).join(' '));
  const results = [];
  try {
    let x;
    try { x = create(gl, parameters); } catch (e) { results.push('create threw ' + e.message); return { calls, out, results }; }
    calls.push('-- init done');
    const caps = x.capabilities;
    results.push(Object.keys(caps).join(','), JSON.stringify(caps), Object.keys(x.info).join(','), Object.keys(x.properties).join(','), Object.keys(x.extensions).join(','), x.utils.convert.length, Object.keys(x.utils).join(','));
    for (const op of ops) {
      let r;
      try { r = op(x, ctx); } catch (e) { r = 'threw ' + e.constructor.name + ': ' + e.message; }
      results.push(JSON.stringify(r === undefined ? null : r, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)));
      calls.push('--');
    }
  } finally { console.warn = orig.warn; console.error = orig.error; }
  return { calls, out, results };
}

const contexts = [
  {},
  { params: { [GL.IMPLEMENTATION_COLOR_READ_FORMAT]: GL.RGB, [GL.IMPLEMENTATION_COLOR_READ_TYPE]: GL.HALF_FLOAT } },
  { params: { [GL.MAX_SAMPLES]: 8, [GL.SAMPLES]: 4 } },
];
const noExt = (names) => (gl) => { const get = gl.getExtension; gl.getExtension = function (n) { const r = get.call(this, n); return names.includes(n) ? null : r; }; };
const lowPrecision = (gl) => { const f = gl.getShaderPrecisionFormat; gl.getShaderPrecisionFormat = function (s, p) { f.call(this, s, p); return { rangeMin: 0, rangeMax: 0, precision: p === GL.HIGH_FLOAT ? 0 : (p === GL.MEDIUM_FLOAT && s === GL.FRAGMENT_SHADER ? 0 : 10) }; }; };
const tweaks = [null, noExt(['EXT_clip_control', 'EXT_texture_filter_anisotropic', 'WEBGL_compressed_texture_astc', 'WEBGL_multi_draw']), noExt(['WEBGL_compressed_texture_s3tc_srgb', 'EXT_color_buffer_float']), lowPrecision];
const parameterSets = [{}, { precision: 'mediump' }, { precision: 'lowp' }, { precision: 'highp', reversedDepthBuffer: true }, { logarithmicDepthBuffer: true }, { logarithmicDepthBuffer: true, reversedDepthBuffer: true }, { precision: 'bogus' }];

let cases = 0, totalCalls = 0, totalOps = 0;
const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };
for (let c = 0; c < 300; c++) {
  const ops = script(10 + int(80));
  const opt = pick(contexts), tweak = pick(tweaks), parameters = pick(parameterSets);
  const create = (f) => (gl, p) => { if (tweak) tweak(gl); return f(gl, p); };
  const s0 = seed;
  const a = run(create(upstream), ops, opt, parameters);
  const s1 = seed; seed = s0;
  const b = run(create(ours), ops, opt, parameters);
  if (seed !== s1) fail('case ' + c + ': ops consumed different randomness');
  for (const k of ['calls', 'out', 'results']) {
    const x = a[k], y = b[k];
    const n = Math.max(x.length, y.length);
    for (let i = 0; i < n; i++) if (x[i] !== y[i]) fail(`case ${c} ${k}[${i}]: upstream ${x[i]} / threelil ${y[i]}\n  context: ${x.slice(Math.max(0, i - 4), i).join(' | ')}`);
  }
  cases++; totalCalls += a.calls.length; totalOps += ops.length;
}
// Every convert input × colour space × extension presence, exhaustively.
let converts = 0;
for (const tweak of tweaks) {
  const run1 = (f) => { const { gl } = createFakeGL(); if (tweak) tweak(gl); return f === 'up' ? new WebGLUtils(gl, new WebGLExtensions(gl)) : W.ctxNew(gl, {}).utils; };
  const origWarn = console.warn; console.warn = () => {};
  const ua = run1('up'), ub = run1('ours');
  for (const p of convertInputs) for (const cs of colorSpaces) { const x = ua.convert(p, cs), y = ub.convert(p, cs); converts++; if (!Object.is(x, y)) { console.warn = origWarn; fail(`convert(${String(p)}, ${cs}): upstream ${x} / threelil ${y}`); } }
  console.warn = origWarn;
}
console.log(`webgl-Context: ${cases} cases, ${totalOps} ops, ${totalCalls} GL calls identical; ${converts} convert inputs identical`);
