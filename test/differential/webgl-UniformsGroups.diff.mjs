// Upstream's WebGLUniformsGroups (over upstream's WebGLState) vs threelil's native UniformsGroups.lil (over the
// native State) on a recording fake WebGL2 context (test/webgl internal build).
//
// Each case builds random UniformsGroups (vendor UniformsGroup + Uniform) holding every std140 kind: numbers,
// booleans, Vector2/3/4, Color, Matrix3/4, typed arrays (float, int, odd byte lengths), arrays of values, arrays
// of uniforms, `type` int/uint, unsupported values (textures, strings: upstream's warnings and NaN layout), then
// runs a script of update / bind over several programs and frames, value edits (in place, replaced, same value),
// group dispose and module dispose.
//
// Compared after every step: the recorded GL call stream (buffer creation, bufferData sizes, bufferSubData
// offsets and data, block bindings), console warnings, every uniform's __offset / __data and the group's __size,
// throws.
import { WebGLState } from '../../vendor/three/src/renderers/webgl/WebGLState.js';
import { UniformsGroup } from '../../vendor/three/src/core/UniformsGroup.js';
import { Uniform } from '../../vendor/three/src/core/Uniform.js';
import { Vector2 } from '../../vendor/three/src/math/Vector2.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import { Vector4 } from '../../vendor/three/src/math/Vector4.js';
import { Color } from '../../vendor/three/src/math/Color.js';
import { Matrix3 } from '../../vendor/three/src/math/Matrix3.js';
import { Matrix4 } from '../../vendor/three/src/math/Matrix4.js';
import { Texture } from '../../vendor/three/src/textures/Texture.js';
import { createFakeGL, fakeExtensions } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

// UPSTREAM_MODULE swaps in a mutated copy of upstream's module (mutation checks of this test).
const { WebGLUniformsGroups } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLUniformsGroups.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 600);

let seed = 0x13f7a2c5;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const num = () => { const u = rnd(); return u < 0.05 ? 0 : u < 0.07 ? -0 : u < 0.2 ? int(5) : rnd() * 4 - 2; };

function value(depth = 0) {
  const u = rnd();
  if (u < 0.15) return num();
  if (u < 0.2) return rnd() < 0.5;
  if (u < 0.3) return new Vector2(num(), num());
  if (u < 0.4) return new Vector3(num(), num(), num());
  if (u < 0.45) return new Color(num(), num(), num());
  if (u < 0.55) return new Vector4(num(), num(), num(), num());
  if (u < 0.62) return new Matrix3().set(num(), num(), num(), num(), num(), num(), num(), num(), num());
  if (u < 0.68) { const m = new Matrix4(); for (let i = 0; i < 16; i++) m.elements[i] = num(); return m; }
  if (u < 0.76) { const T = [Float32Array, Int32Array, Uint32Array, Uint8Array][int(4)]; const a = new T(1 + int(9)); for (let i = 0; i < a.length; i++) a[i] = num() * 3; return a; }
  if (u < 0.78) return rnd() < 0.5 ? new Texture() : 'str';
  if (depth === 0 && u < 0.9) { const a = []; const n = int(4); const kind = rnd(); for (let i = 0; i < n; i++) a.push(kind < 0.6 ? valueLike(kind) : value(1)); return a; }
  return new Vector3(num(), num(), num());
}
// arrays of one kind, as GLSL arrays are
function valueLike(kind) { return kind < 0.2 ? num() : kind < 0.4 ? new Vector4(num(), num(), num(), num()) : new Vector2(num(), num()); }

function uniform() {
  const u = new Uniform(value());
  if (rnd() < 0.2) u.type = rnd() < 0.5 ? 'int' : 'uint';
  return u;
}

function group(i) {
  const g = new UniformsGroup();
  g.setName('Block' + 'x'.repeat(i + int(4)));
  if (rnd() < 0.3) g.setUsage(35048);
  const n = 1 + int(5);
  for (let k = 0; k < n; k++) {
    if (rnd() < 0.2) { const a = []; const m = 1 + int(3); for (let j = 0; j < m; j++) a.push(uniform()); g.add(a); }
    else g.add(uniform());
  }
  return g;
}

function editValue(v) {
  if (typeof v === 'number' || typeof v === 'boolean') return rnd() < 0.3 ? v : num();
  if (Array.isArray(v)) { const a = v.slice(); if (a.length) a[int(a.length)] = editValue(a[0]); return a; }
  if (ArrayBuffer.isView(v)) { v[int(v.length)] = num(); return v; }
  if (v && v.isMatrix3) { if (rnd() < 0.7) v.elements[int(9)] = num(); return v; }
  if (v && v.isMatrix4) { if (rnd() < 0.7) v.elements[int(16)] = num(); return v; }
  if (v && (v.isVector2 || v.isVector3 || v.isVector4)) { if (rnd() < 0.7) v.x = num(); return rnd() < 0.2 ? v.clone() : v; }
  if (v && v.isColor) { if (rnd() < 0.7) v.g = num(); return v; }
  return v;
}

function build() {
  const groups = [group(0), group(1), group(2)];
  return { groups, programs: [{ program: { __name: 'P0' } }, { program: { __name: 'P1' } }] };
}

function script() {
  // the renderer updates a group before binding it; a few scripts bind first (upstream throws there)
  const steps = rnd() < 0.9 ? [0, 1, 2].map((g) => ({ op: 'update', g, p: int(2) })) : [];
  const n = 3 + int(25);
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.4) steps.push({ op: 'update', g: int(3), p: int(2) });
    else if (u < 0.55) steps.push({ op: 'bind', g: int(3), p: int(2) });
    else if (u < 0.7) steps.push({ op: 'frame' });
    else if (u < 0.88) steps.push({ op: 'edit', g: int(3), k: int(8), s: rnd() });
    else if (u < 0.95) steps.push({ op: 'disposeGroup', g: int(3) });
    else steps.push({ op: 'dispose' });
  }
  return steps;
}

const n2s = (v) => Object.is(v, -0) ? '-0' : String(v);
function layout(g) {
  const out = [`size=${n2s(g.__size)}`];
  for (const item of g.uniforms) for (const u of Array.isArray(item) ? item : [item]) {
    out.push(`${n2s(u.__offset)}:${u.__data ? u.__data.constructor.name + '[' + Array.from(u.__data, n2s) + ']' : u.__data}`);
  }
  return out.join(' ');
}

function run(create, w, steps) {
  const { gl, calls } = createFakeGL();
  const warnings = [];
  const ext = fakeExtensions(gl);
  const m = create(gl, ext);
  const out = [];
  let frame = 0;
  for (const s of steps) {
    let r = '';
    const warn = console.warn;
    console.warn = (...a) => warnings.push(a.map((x) => typeof x === 'object' ? x?.constructor?.name : String(x)).join(' '));
    try {
      if (s.op === 'update') m.update(w.groups[s.g], w.programs[s.p]);
      else if (s.op === 'bind') m.bind(w.groups[s.g], w.programs[s.p]);
      else if (s.op === 'frame') m.setFrame(++frame);
      else if (s.op === 'edit') {
        const items = w.groups[s.g].uniforms; const item = items[s.k % items.length];
        const u = Array.isArray(item) ? item[s.k % item.length] : item;
        const save = seed; seed = (s.s * 4294967296) >>> 0 || 1; u.value = editValue(u.value); seed = save;
      } else if (s.op === 'disposeGroup') w.groups[s.g].dispose();
      else m.dispose();
    } catch (err) {
      r = ' throw ' + err.constructor.name; if (process.env.WHY) console.error(err);
    } finally {
      console.warn = warn;
    }
    out.push(`${s.op}${r} ${calls.join(' ')} | ${warnings.join(' / ')} | ${w.groups.map(layout).join(' ; ')}`);
    calls.length = 0; warnings.length = 0;
  }
  return out;
}

let lines = 0, throws = 0, subData = 0, warns = 0;
for (let t = 0; t < N; t++) {
  const worldSeed = seed;
  const wa = build();
  seed = worldSeed; const wb = build();
  const steps = script();
  const upstream = (gl, ext) => { const state = WebGLState(gl, ext); const info = { render: { frame: 0 } }; const u = WebGLUniformsGroups(gl, info, {}, state); u.setFrame = (f) => { info.render.frame = f; }; return u; };
  const a = run(upstream, wa, steps);
  const b = run((gl, ext) => W.ugNew(gl, ext), wb, steps);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) throw new Error(`case ${t} step ${i} differs:\nupstream ${a[i]}\nthreelil ${b[i]}`);
  }
  lines += a.length; throws += a.filter((x) => x.includes(' throw ')).length;
  subData += a.reduce((n, x) => n + (x.match(/bufferSubData/g) || []).length, 0);
  warns += a.filter((x) => x.includes('WebGLRenderer:')).length;
}
console.log(`webgl UniformsGroups: ${lines} steps identical over ${N} cases (${subData} bufferSubData calls, ${warns} steps with warnings, ${throws} throws)`);
