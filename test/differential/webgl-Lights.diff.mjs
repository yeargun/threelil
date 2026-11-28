// Upstream's WebGLRenderStates / WebGLRenderState / WebGLLights vs threelil's native Lights.lil (test/webgl
// internal build), on the recording fake WebGL2 context (with and without OES_texture_float_linear).
//
// Each case builds a world of upstream light objects (ambient, probe, directional, a sun light shaped as upstream
// reads it, spot with and without maps, point, hemisphere, rect area, a light whose `type` matches no cache
// branch, light probe grids) with random colours, intensities (0, -0, NaN, Infinity), shadow maps (RG / depth
// textures), transforms and cameras, then runs a random script of renderStates.get / dispose, init, pushLight,
// pushShadow, setupLights, setupLightsView and light edits through both.
//
// Compared after every step: the whole render state as upstream's `renderState.state` (arrays in order,
// `lights.state` with hash, version, ambient, probe, every uniform object and its vectors/colours with -0 and NaN
// told apart, shared inputs such as shadow matrices, textures, mapSize and LTC tables by identity), render state
// identity per (scene, depth), thrown errors.
import { WebGLRenderStates } from '../../vendor/three/src/renderers/webgl/WebGLRenderStates.js';
import { WebGLExtensions } from '../../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { UniformsLib } from '../../vendor/three/src/renderers/shaders/UniformsLib.js';
import { AmbientLight } from '../../vendor/three/src/lights/AmbientLight.js';
import { DirectionalLight } from '../../vendor/three/src/lights/DirectionalLight.js';
import { SpotLight } from '../../vendor/three/src/lights/SpotLight.js';
import { PointLight } from '../../vendor/three/src/lights/PointLight.js';
import { HemisphereLight } from '../../vendor/three/src/lights/HemisphereLight.js';
import { RectAreaLight } from '../../vendor/three/src/lights/RectAreaLight.js';
import { LightProbe } from '../../vendor/three/src/lights/LightProbe.js';
import { PerspectiveCamera } from '../../vendor/three/src/cameras/PerspectiveCamera.js';
import { Matrix4 } from '../../vendor/three/src/math/Matrix4.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import { RGFormat, RGBAFormat } from '../../vendor/three/src/constants.js';
import { createFakeGL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 500);
const MUTATE = process.env.MUTATE || '';

let seed = 0x51ed270b;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const num = () => { const u = rnd(); return u < 0.05 ? 0 : u < 0.08 ? -0 : u < 0.1 ? NaN : u < 0.12 ? Infinity : u < 0.15 ? -1 : rnd() * 4; };

// LTC tables: the same marker objects on both sides (upstream sets them from RectAreaLightUniformsLib).
const LTC = { LTC_FLOAT_1: { ltc: 'f1' }, LTC_FLOAT_2: { ltc: 'f2' }, LTC_HALF_1: { ltc: 'h1' }, LTC_HALF_2: { ltc: 'h2' } };
Object.assign(UniformsLib, LTC);
Object.assign(W.uniformsLib(), LTC);

function shadowMap() {
  const u = rnd();
  if (u < 0.4) return null;
  const texture = { isTexture: true, format: rnd() < 0.3 ? RGFormat : RGBAFormat, n: Math.floor(rnd() * 100) };
  return { texture, depthTexture: rnd() < 0.5 ? { isDepthTexture: true, n: Math.floor(rnd() * 100) } : null };
}

function place(o) {
  o.position.set(rnd() * 20 - 10, rnd() * 20 - 10, rnd() < 0.05 ? 0 : rnd() * 20 - 10);
  o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
  if (rnd() < 0.2) o.scale.set(rnd() * 3, rnd() * 3, rnd() < 0.05 ? 0 : rnd() * 3);
  o.updateMatrixWorld(true);
  if (o.target) { o.target.position.set(rnd() * 10 - 5, rnd() * 10 - 5, rnd() * 10 - 5); if (rnd() < 0.05) o.target.position.copy(o.position); o.target.updateMatrixWorld(true); }
}

function makeLight(id) {
  const kind = Math.floor(rnd() * 10);
  const color = Math.floor(rnd() * 0xffffff);
  let l;
  switch (kind) {
    case 0: l = new AmbientLight(color, num()); break;
    case 1: l = new LightProbe(); for (const c of l.sh.coefficients) c.set(num(), num(), num()); l.intensity = num(); break;
    case 2: case 3: l = new DirectionalLight(color, num()); break;
    case 4: l = new SpotLight(color, num(), num(), rnd() * 1.5, rnd() < 0.1 ? NaN : rnd(), num()); if (rnd() < 0.4) l.map = { isTexture: true, spot: id }; break;
    case 5: l = new PointLight(color, num(), num(), num()); break;
    case 6: l = new HemisphereLight(color, Math.floor(rnd() * 0xffffff), num()); break;
    case 7: l = new RectAreaLight(color, num(), num(), num()); break;
    case 8: { // a sun light, as upstream's WebGLLights reads it (cascaded shadow on a directional light)
      l = new DirectionalLight(color, num());
      l.isSunLight = true; l.type = 'SunLight';
      const cascades = 1 + Math.floor(rnd() * 4);
      const mats = [], data = [];
      for (let j = 0; j < cascades; j++) { mats.push(new Matrix4().makeTranslation(j, rnd(), 0)); data.push({ cascade: j }); }
      l.shadow.getViewportCount = () => cascades;
      l.shadow.getMatrix = (j) => mats[j];
      l.shadow._cascadeData = data;
      if (rnd() < 0.3) l.shadow._frameExtents.set(2, 1);
      break;
    }
    default: { // a light whose type matches no uniforms cache entry
      l = new PointLight(color, num());
      l.type = rnd() < 0.96 ? 'PointLight' : 'OddLight';
    }
  }
  if (l.shadow) { l.castShadow = rnd() < 0.5; const m = shadowMap(); if (m) l.shadow.map = m; l.shadow.bias = num(); l.shadow.normalBias = num(); l.shadow.radius = num(); l.shadow.intensity = num(); l.shadow.mapSize.set(Math.floor(rnd() * 2048), 512); }
  else if (rnd() < 0.2) l.castShadow = true;
  place(l);
  if (l.isSpotLight && l.shadow) l.shadow.updateMatrices(l);
  return l;
}

function makeGrid(id) { return { isLightProbeGrid: true, id: Math.floor(rnd() * 5), priority: rnd() < 0.2 ? NaN : Math.floor(rnd() * 3), tag: id }; }

function makeCamera() {
  const c = new PerspectiveCamera(50, 1, 0.1, 100);
  place(c);
  c.updateMatrixWorld(true);
  return c;
}

// --- snapshots ------------------------------------------------------------------------------------------
const f = (v) => (typeof v === 'number' ? (Object.is(v, -0) ? '-0' : String(v)) : v === undefined ? 'undef' : v === null ? 'null' : typeof v === 'boolean' ? String(v) : typeof v === 'string' ? JSON.stringify(v) : null);
function ser(v, shared) {
  const p = f(v);
  if (p !== null) return p;
  if (shared.has(v)) return '#' + shared.get(v);
  if (Array.isArray(v)) return '[' + v.map((x) => ser(x, shared)).join(',') + ']';
  if (v.isColor) return 'C(' + [v.r, v.g, v.b].map(f).join(',') + ')';
  if (v.isVector3) return 'V3(' + [v.x, v.y, v.z].map(f).join(',') + ')';
  if (v.isVector2) return 'V2(' + [v.x, v.y].map(f).join(',') + ')';
  if (typeof v === 'object') return '{' + Object.keys(v).map((k) => k + ':' + ser(v[k], shared)).join(',') + '}';
  return '?' + typeof v;
}
function shareWorld(world) {
  const shared = new Map();
  let n = 0;
  const add = (o) => { if (o && typeof o === 'object' && !shared.has(o)) shared.set(o, n++); };
  for (const o of Object.values(LTC)) add(o);
  for (const l of [...world.lights, ...world.grids]) {
    add(l); add(l.map);
    if (l.shadow) { add(l.shadow.matrix); add(l.shadow.mapSize); add(l.shadow.map); if (l.shadow.map) { add(l.shadow.map.texture); add(l.shadow.map.depthTexture); } for (const d of l.shadow._cascadeData || []) add(d); if (l.isSunLight) for (let j = 0; j < l.shadow.getViewportCount(); j++) add(l.shadow.getMatrix(j)); }
  }
  for (const c of world.cameras) add(c);
  return shared;
}
const viewUp = (st) => { const s = st.state; return { lightsArray: s.lightsArray, shadowsArray: s.shadowsArray, lightProbeGridArray: s.lightProbeGridArray, camera: s.camera, transmissionRenderTarget: s.transmissionRenderTarget, textureUnits: s.textureUnits, lights: s.lights.state }; };

// --- the two sides ----------------------------------------------------------------------------------------
function upstreamSide(gl) {
  const ext = new WebGLExtensions(gl); ext.init();
  let rs = new WebGLRenderStates(ext);
  return {
    get: (scene, d) => rs.get(scene, d), dispose: () => rs.dispose(),
    init: (st, c) => st.init(c), pushLight: (st, l) => st.pushLight(l), pushShadow: (st, l) => st.pushShadow(l),
    setupLights: (st) => st.setupLights(), setupLightsView: (st, c) => st.setupLightsView(c), view: viewUp,
  };
}
function oursSide(gl) {
  const rs = W.rsNew(gl);
  return {
    get: (scene, d) => W.rsGet(rs, scene, d), dispose: () => W.rsDispose(rs),
    init: W.rsInit, pushLight: W.rsPushLight, pushShadow: W.rsPushShadow, setupLights: W.rsSetupLights, setupLightsView: W.rsSetupLightsView, view: W.rsView,
  };
}

function script(world) {
  const steps = [];
  const len = 5 + Math.floor(rnd() * 40);
  for (let i = 0; i < len; i++) {
    const u = rnd();
    if (u < 0.03) steps.push({ op: 'dispose' });
    else if (u < 0.12) steps.push({ op: 'edit', light: Math.floor(rnd() * world.lights.length), what: Math.floor(rnd() * 6), v: num(), r: rnd(), seed: (Math.floor(rnd() * 0xffffffff) | 1) });
    else {
      const subset = [];
      for (const l of world.lights) if (rnd() < 0.6) subset.push(l);
      for (let k = subset.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [subset[k], subset[j]] = [subset[j], subset[k]]; }
      const grids = world.grids.filter(() => rnd() < 0.5);
      steps.push({ op: 'frame', scene: Math.floor(rnd() * world.scenes.length), depth: rnd() < 0.8 ? 0 : Math.floor(rnd() * 3), camera: pick(world.cameras), view: pick(world.cameras), views: Math.floor(rnd() * 3), subset, grids, setup: rnd() < 0.98 });
    }
  }
  return steps;
}

function applyEdit(world, e) {
  // edits draw their own random numbers from the step's seed, so both worlds get the same edit
  const saved = seed; seed = e.seed;
  try { edit(world, e); } finally { seed = saved; }
}
function edit(world, e) {
  const l = world.lights[e.light];
  switch (e.what) {
    case 0: l.intensity = e.v; break;
    case 1: l.castShadow = !l.castShadow; break;
    case 2: if (l.isSpotLight) l.map = l.map ? null : { isTexture: true, edited: true }; else l.color.setRGB(e.v, e.r, -e.v); break;
    case 3: place(l); if (l.isSpotLight) l.shadow.updateMatrices(l); break;
    case 4: if (l.shadow) l.shadow.map = l.shadow.map ? null : shadowMap(); break;
    case 5: if (l.isRectAreaLight) { l.width = e.v; l.height = e.r; } else if (l.isSpotLight) { l.angle = e.v; l.penumbra = e.r; } else l.intensity = -e.v; break;
  }
}

function run(side, world, steps, shared) {
  const out = [];
  const seen = [];
  const token = (st) => { let i = seen.indexOf(st); if (i < 0) { i = seen.length; seen.push(st); } return i; };
  for (const s of steps) {
    try {
      if (s.op === 'dispose') { side.dispose(); out.push('dispose'); continue; }
      if (s.op === 'edit') { applyEdit(world, s); out.push('edit'); continue; }
      const st = side.get(world.scenes[s.scene], s.depth);
      side.init(st, s.camera);
      for (const g of s.grids) side.pushLight(st, g);
      for (const l of s.subset) { side.pushLight(st, l); if (l.castShadow) side.pushShadow(st, l); }
      if (s.setup) side.setupLights(st);
      for (let v = 0; v < s.views; v++) side.setupLightsView(st, v === 0 ? s.camera : s.view);
      out.push('st' + token(st) + ' ' + ser(side.view(st), shared));
    } catch (err) {
      out.push('throw ' + err.constructor.name); if (process.env.WHY) console.error(err.message);
      break;
    }
  }
  return out;
}

let lines = 0, throws = 0, lightsTotal = 0;
for (let t = 0; t < N; t++) {
  const base = createFakeGL();
  let gl = base.gl;
  if (t % 3 === 2) { const g = Object.create(gl); g.getExtension = (n) => (n === "OES_texture_float_linear" ? null : base.gl.getExtension(n)); gl = g; }
  const nl = 1 + Math.floor(rnd() * (t < 100 ? 4 : 14));
  const worldSeed = seed;
  const build = () => {
    seed = worldSeed;
    const lights = []; for (let i = 0; i < nl; i++) lights.push(makeLight(i));
    const grids = []; for (let i = 0; i < Math.floor(rnd() * 4); i++) grids.push(makeGrid(i));
    const cameras = [makeCamera(), makeCamera()];
    const world = { lights, grids, cameras, scenes: [{ s: 0 }, { s: 1 }] };
    return world;
  };
  const wa = build();
  const steps = script(wa);
  const after = seed;
  // the second side gets a structurally identical fresh world (lights are mutated by the script)
  const wb = build();
  const remap = (s) => s.op !== 'frame' ? s : { ...s, camera: wb.cameras[wa.cameras.indexOf(s.camera)], view: wb.cameras[wa.cameras.indexOf(s.view)], subset: s.subset.map((l) => wb.lights[wa.lights.indexOf(l)]), grids: s.grids.map((g) => wb.grids[wa.grids.indexOf(g)]) };
  const stepsB = steps.map(remap);
  seed = after;
  const a = run(upstreamSide(gl), wa, steps, shareWorld(wa));
  const b = run(oursSide(gl), wb, stepsB, shareWorld(wb));
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      const x = a[i] ?? '', y = b[i] ?? '';
      let c = 0; while (x[c] === y[c]) c++;
      throw new Error(`case ${t} step ${i} differs at ${c}:\nupstream …${x.slice(Math.max(0, c - 400), c + 300)}\nthreelil …${y.slice(Math.max(0, c - 400), c + 300)}`);
    }
  }
  lines += n; throws += a.filter((x) => x.startsWith('throw')).length; lightsTotal += nl;
}
console.log(`webgl Lights: ${lines} steps identical over ${N} worlds (${lightsTotal} lights, ${throws} throws)`);
