// Upstream's WebGLClipping vs threelil's native Clipping.lil (test/webgl internal build).
//
// Each case runs one random script through both: init(global planes, localClippingEnabled), setGlobalState,
// setState(material, camera, useCache) over a few materials with their own clipping planes (null, empty, 1-6
// planes, clipIntersection, clipShadows), beginShadows / endShadows, plane and camera edits, as the renderer
// calls them across frames, shadow passes and material changes.
//
// Compared after every step: init's result, numPlanes, numIntersection, uniform.needsUpdate, uniform.value
// (contents with -0 and NaN told apart, and its identity as a label: which arrays are shared with the global
// state and with each material's properties.clippingState), every material's clippingState, throws.
import { WebGLProperties } from '../../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { Plane } from '../../vendor/three/src/math/Plane.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import { PerspectiveCamera } from '../../vendor/three/src/cameras/PerspectiveCamera.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

// UPSTREAM_MODULE swaps in a mutated copy of upstream's module (mutation checks of this test).
const { WebGLClipping } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLClipping.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 600);

let seed = 0x2c1f9a37;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const num = () => { const u = rnd(); return u < 0.04 ? 0 : u < 0.06 ? -0 : u < 0.07 ? NaN : rnd() * 10 - 5; };

const plane = () => new Plane(new Vector3(num(), num(), num()).normalize(), num());
const planes = (max) => { const n = Math.floor(rnd() * (max + 1)); const a = []; for (let i = 0; i < n; i++) a.push(plane()); return a; };
function camera() {
  const c = new PerspectiveCamera(50, 1, 0.1, 100);
  c.position.set(num(), num(), num());
  c.rotation.set(num(), num(), num());
  if (rnd() < 0.2) c.scale.set(num(), num(), num());
  c.updateMatrixWorld(true);
  return c;
}

function build() {
  const global = [planes(4), [], planes(2)];
  const materials = [];
  for (let i = 0; i < 4; i++) {
    const u = rnd();
    materials.push({ clippingPlanes: u < 0.25 ? null : u < 0.35 ? [] : planes(6), clipIntersection: rnd() < 0.4, clipShadows: rnd() < 0.5 });
  }
  return { global, materials, cameras: [camera(), camera()] };
}

function script() {
  const steps = [];
  const n = 4 + Math.floor(rnd() * 30);
  steps.push({ op: 'init', g: Math.floor(rnd() * 3), local: rnd() < 0.8, follow: true });
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.15) steps.push({ op: 'init', g: Math.floor(rnd() * 3), local: rnd() < 0.7, follow: rnd() < 0.9 });
    else if (u < 0.3) steps.push({ op: 'global', g: Math.floor(rnd() * 3), c: Math.floor(rnd() * 2) });
    else if (u < 0.7) steps.push({ op: 'state', m: Math.floor(rnd() * 4), c: Math.floor(rnd() * 2), cache: rnd() < 0.4 });
    else if (u < 0.78) steps.push({ op: 'begin' });
    else if (u < 0.86) steps.push({ op: 'end' });
    else if (u < 0.93) steps.push({ op: 'editPlane', m: Math.floor(rnd() * 4), v: [num(), num(), num(), num()] });
    else steps.push({ op: 'editMat', m: Math.floor(rnd() * 4), i: rnd() < 0.5, s: rnd() < 0.5, drop: rnd() < 0.2 });
  }
  return steps;
}

const n2s = (v) => Object.is(v, -0) ? '-0' : String(v);
function run(c, props, numbers, w, steps) {
  const out = [];
  const ids = new Map();
  const label = (a) => { if (a === null || a === undefined) return String(a); if (!ids.has(a)) ids.set(a, ids.size); return `#${ids.get(a)}[${Array.from(a, n2s)}]`; };
  for (const s of steps) {
    let r = '';
    try {
      // the renderer follows a true init with setGlobalState; now and then the script does not
      if (s.op === 'init') { const e = c.init(w.global[s.g], s.local); r = String(e); if (e && s.follow) c.setGlobalState(w.global[s.g], w.cameras[0]); }
      else if (s.op === 'global') c.setGlobalState(w.global[s.g], w.cameras[s.c]);
      else if (s.op === 'state') c.setState(w.materials[s.m], w.cameras[s.c], s.cache);
      else if (s.op === 'begin') c.beginShadows();
      else if (s.op === 'end') c.endShadows();
      else if (s.op === 'editPlane') { const p = w.materials[s.m].clippingPlanes; if (p && p.length) { p[0].normal.set(s.v[0], s.v[1], s.v[2]); p[0].constant = s.v[3]; } }
      else { const m = w.materials[s.m]; m.clipIntersection = s.i; m.clipShadows = s.s; if (s.drop) m.clippingPlanes = null; }
    } catch (err) {
      r = 'throw ' + err.constructor.name; if (process.env.WHY) console.error(err.message);
    }
    const [np, ni] = numbers();
    out.push(`${s.op} ${r} planes=${np} inter=${ni} need=${c.uniform.needsUpdate} value=${label(c.uniform.value)} states=${w.materials.map((m) => label(props.get(m).clippingState)).join(',')}`);
  }
  return out;
}

let lines = 0, throws = 0, arrays = 0;
for (let t = 0; t < N; t++) {
  const worldSeed = seed;
  seed = worldSeed; const wa = build();
  seed = worldSeed; const wb = build();
  const steps = script();
  const upProps = new WebGLProperties();
  const up = new WebGLClipping(upProps);
  const ours = W.clipNew();
  const a = run(up, upProps, () => [up.numPlanes, up.numIntersection], wa, steps);
  const b = run(ours, ours.properties, () => ours.state(), wb, steps);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) throw new Error(`case ${t} step ${i} differs:\nupstream ${a[i]}\nthreelil ${b[i]}`);
  }
  lines += a.length; throws += a.filter((x) => x.includes(' throw ')).length;
  arrays += new Set(a.flatMap((x) => x.match(/#\d+/g) || [])).size;
}
console.log(`webgl Clipping: ${lines} steps identical over ${N} scripts (${arrays} distinct plane arrays, ${throws} throws)`);
