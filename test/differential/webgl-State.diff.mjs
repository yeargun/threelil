// WebGLState: upstream's factory vs threelil's native State (test/webgl internal build) on a recording fake
// WebGL2 context. Same random sequences of state calls (materials with every blending/stencil/depth/side
// combination, framebuffers, textures on explicit and implicit units, pixel store, viewports, UBOs, reversed
// depth, locks, reset) on both; the recorded GL call streams, console.error output and return values must be
// identical, call for call.
import { WebGLState } from '../../vendor/three/src/renderers/webgl/WebGLState.js';
import { Color } from '../../vendor/three/src/math/Color.js';
import { Vector4 } from '../../vendor/three/src/math/Vector4.js';
import { createFakeGL, fakeExtensions, GL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();

let seed = 0x2545f491;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);

const blendings = [0, 1, 2, 3, 4, 5, 5, 5, 9];
const equations = [100, 101, 102, 103, 104, 107];
const factors = [200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 230];
const sides = [0, 1, 2];
const depthFuncs = [0, 1, 2, 3, 4, 5, 6, 7, 3, 3, 11];
const stencilFuncs = [GL.ALWAYS, GL.LESS, GL.EQUAL, GL.NOTEQUAL];
const stencilOps = [GL.KEEP, GL.ZERO, GL.REPLACE, GL.INCR, GL.INVERT];
const caps = [GL.BLEND, GL.CULL_FACE, GL.DEPTH_TEST, GL.STENCIL_TEST, GL.SCISSOR_TEST, GL.POLYGON_OFFSET_FILL, GL.SAMPLE_ALPHA_TO_COVERAGE, GL.RASTERIZER_DISCARD, GL.DITHER];
const texTypes = [GL.TEXTURE_2D, GL.TEXTURE_CUBE_MAP, GL.TEXTURE_2D_ARRAY, GL.TEXTURE_3D];
const fbTargets = [GL.FRAMEBUFFER, GL.DRAW_FRAMEBUFFER, GL.READ_FRAMEBUFFER];
const storeNames = [GL.UNPACK_FLIP_Y_WEBGL, GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, GL.UNPACK_ALIGNMENT, GL.UNPACK_COLORSPACE_CONVERSION_WEBGL, GL.PACK_ALIGNMENT];

function material() {
  return {
    side: pick(sides), blending: pick(blendings), transparent: rnd() < 0.5,
    blendEquation: pick(equations), blendSrc: pick(factors), blendDst: pick(factors),
    blendEquationAlpha: rnd() < 0.5 ? null : pick(equations), blendSrcAlpha: rnd() < 0.5 ? null : pick(factors), blendDstAlpha: rnd() < 0.5 ? null : pick(factors),
    blendColor: new Color(pick([0, 0, 0.5, 1]), pick([0, 1]), 0), blendAlpha: pick([0, 0, 0.5]), premultipliedAlpha: rnd() < 0.4,
    depthFunc: pick(depthFuncs), depthTest: rnd() < 0.8, depthWrite: rnd() < 0.8, colorWrite: rnd() < 0.9,
    stencilWrite: rnd() < 0.3, stencilWriteMask: pick([0xff, 0x0f, 0xffffffff]), stencilFunc: pick(stencilFuncs), stencilRef: int(3), stencilFuncMask: pick([0xff, 1]),
    stencilFail: pick(stencilOps), stencilZFail: pick(stencilOps), stencilZPass: pick(stencilOps),
    polygonOffset: rnd() < 0.3, polygonOffsetFactor: pick([0, 1, -1, 2.5]), polygonOffsetUnits: pick([0, 1, 4]), alphaToCoverage: rnd() < 0.2,
  };
}

// One script = a list of operations, each a function (state, ctx) -> return value; ctx holds this run's GL objects.
function script(n) {
  const mats = Array.from({ length: 1 + int(8) }, material);
  const ops = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.3) { const m = pick(mats); const cw = rnd() < 0.2; ops.push((s) => s.setMaterial(m, cw)); }
    else if (u < 0.36) { const c = pick(caps); const on = rnd() < 0.5; ops.push((s) => on ? s.enable(c) : s.disable(c)); }
    else if (u < 0.42) { const t = pick(fbTargets); const k = int(4); ops.push((s, x) => s.bindFramebuffer(t, k === 0 ? null : x.fb(k))); }
    else if (u < 0.45) { const k = int(3); const nt = 1 + int(3); ops.push((s, x) => s.drawBuffers(k === 0 ? null : { textures: new Array(nt) }, k === 0 ? null : x.fb(k))); }
    else if (u < 0.5) { const k = int(4); ops.push((s, x) => s.useProgram(k === 0 ? null : x.program(k))); }
    else if (u < 0.55) { const b = pick(blendings); const args = [pick(equations), pick(factors), pick(factors), rnd() < 0.5 ? undefined : pick(equations), rnd() < 0.5 ? undefined : pick(factors), rnd() < 0.5 ? undefined : pick(factors), new Color(pick([0, 1]), 0, 0), pick([0, 1]), rnd() < 0.5];
      ops.push((s) => s.setBlending(b, ...args)); }
    else if (u < 0.58) { const f = rnd() < 0.5; ops.push((s) => s.setFlipSided(f)); }
    else if (u < 0.61) { const c = int(4); ops.push((s) => s.setCullFace(c)); }
    else if (u < 0.63) { const w = pick([1, 1, 2]); ops.push((s) => s.setLineWidth(w)); }
    else if (u < 0.65) { const p = rnd() < 0.5, f = pick([0, 1]), un = pick([0, 2]); ops.push((s) => s.setPolygonOffset(p, f, un)); }
    else if (u < 0.67) { const t = rnd() < 0.5; ops.push((s) => s.setScissorTest(t)); }
    else if (u < 0.7) { const slot = rnd() < 0.2 ? undefined : GL.TEXTURE0 + int(5); ops.push((s) => s.activeTexture(slot)); }
    else if (u < 0.78) { const t = pick(texTypes); const k = int(5); const slot = rnd() < 0.5 ? undefined : GL.TEXTURE0 + pick([0, 1, 2, 31, 40]); ops.push((s, x) => s.bindTexture(t, k === 0 ? (rnd() < 0.5 ? null : undefined) : x.texture(k), slot)); }
    else if (u < 0.8) ops.push((s) => s.unbindTexture());
    else if (u < 0.83) { const nm = pick(storeNames); const v = nm === GL.UNPACK_FLIP_Y_WEBGL || nm === GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL ? rnd() < 0.5 : pick([1, 4, GL.NONE]); ops.push((s) => s.pixelStorei(nm, v)); }
    else if (u < 0.84) { const nm = pick(storeNames.concat([GL.MAX_TEXTURE_SIZE])); ops.push((s) => s.getParameter(nm)); }
    else if (u < 0.87) { const v = new Vector4(int(2), 0, pick([300, 100]), pick([150, 50])); const sc = rnd() < 0.5; ops.push((s) => sc ? s.scissor(v) : s.viewport(v)); }
    else if (u < 0.89) { const g = int(3), p = 1 + int(2); ops.push((s, x) => { s.updateUBOMapping(x.group(g), x.program(p)); s.uniformBlockBinding(x.group(g), x.program(p), x.buffer(int(2))); }); }
    else if (u < 0.92) { const d = rnd() < 0.5; ops.push((s) => s.buffers.depth.setReversed(d)); }
    else if (u < 0.94) { const which = pick(['color', 'depth', 'stencil']); const l = rnd() < 0.5; ops.push((s) => s.buffers[which].setLocked(l)); }
    else if (u < 0.96) { const r = pick([0, 0.5, 1]), a = pick([0, 1, 0.5]), p = rnd() < 0.5; ops.push((s) => { s.buffers.color.setClear(r, 0, 0, a, p); s.buffers.depth.setClear(pick([1, 0])); s.buffers.stencil.setClear(pick([0, 1])); }); }
    else if (u < 0.975) { ops.push((s) => [s.buffers.depth.getReversed(), s.buffers.color.setMask(rnd() < 0.5), s.buffers.depth.setMask(rnd() < 0.5), s.buffers.stencil.setMask(pick([0xff, 0])), s.buffers.depth.setFunc(pick(depthFuncs)), s.buffers.depth.setTest(rnd() < 0.5), s.buffers.stencil.setTest(rnd() < 0.5)]); }
    else if (u < 0.985) { ops.push((s) => s.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA, 1, 1, 0, GL.RGBA, GL.UNSIGNED_BYTE, null)); }
    else if (u < 0.99) { ops.push((s, x) => { x.throwNext = true; s.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, 1, 1, GL.RGBA, GL.UNSIGNED_BYTE, null); }); }
    else ops.push((s) => s.reset());
  }
  return ops;
}

function run(create, ops, options) {
  // rnd() inside ops must give the same values on both sides: each run replays its own copy of the seed.
  const { gl, calls } = createFakeGL(options);
  const ctx = { objs: new Map(), throwNext: false };
  const obj = (kind) => (k) => { const key = kind + k; if (!ctx.objs.has(key)) ctx.objs.set(key, kind === 'group' ? { name: 'Block' + k } : kind === 'texture' ? gl.createTexture() : kind === 'program' ? gl.createProgram() : kind === 'buffer' ? gl.createBuffer() : gl.createFramebuffer()); return ctx.objs.get(key); };
  ctx.fb = obj('fb'); ctx.program = obj('program'); ctx.texture = obj('texture'); ctx.group = obj('group'); ctx.buffer = obj('buffer');
  const sub = gl.texSubImage2D;
  gl.texSubImage2D = function (...a) { if (ctx.throwNext) { ctx.throwNext = false; throw new Error('fake GL error'); } return sub.apply(this, a); };
  const errors = [];
  const origError = console.error;
  console.error = (...a) => errors.push(a.map(String).join(' '));
  const results = [];
  try {
    const state = create(gl, fakeExtensions(gl));
    calls.push('-- init done');
    for (const op of ops) { const r = op(state, ctx); results.push(JSON.stringify(r === undefined ? null : r)); calls.push('--'); }
    results.push(Object.keys(state).join(','), Object.keys(state.buffers.depth).join(','));
  } finally { console.error = origError; }
  return { calls, errors, results };
}

let cases = 0, totalCalls = 0;
const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };
for (let c = 0; c < 400; c++) {
  const ops = script(10 + int(120));
  const options = pick([{}, { width: 640, height: 480 }, { params: { [GL.VERSION]: 'OpenGL ES 3.0 test' } }, { params: { [GL.MAX_COMBINED_TEXTURE_IMAGE_UNITS]: 8 } }]);
  const s0 = seed;
  const a = run((gl, ext) => WebGLState(gl, ext), ops, options);
  const s1 = seed; seed = s0;
  const b = run((gl, ext) => W.stateNew(gl, ext), ops, options);
  if (seed !== s1) fail('case ' + c + ': ops consumed different randomness');
  for (const k of ['calls', 'errors', 'results']) {
    const x = a[k], y = b[k];
    const n = Math.max(x.length, y.length);
    for (let i = 0; i < n; i++) if (x[i] !== y[i]) fail(`case ${c} ${k}[${i}]: upstream ${x[i]} / threelil ${y[i]}\n  context: ${x.slice(Math.max(0, i - 6), i).join(' ')}`);
  }
  cases++; totalCalls += a.calls.length;
}
console.log(`webgl-State: ${cases} cases, ${totalCalls} GL calls identical`);
