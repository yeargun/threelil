// KeyframeTrack (+ the six track types), AnimationClip and AnimationUtils: random tracks and clips through
// upstream and threelil, every result and the full object state compared after each step (typed-array
// types, function names, console output included; clip uuids are random on both sides and skipped).
import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { KeyframeTrack } from '../../vendor/three/src/animation/KeyframeTrack.js';
import { BooleanKeyframeTrack } from '../../vendor/three/src/animation/tracks/BooleanKeyframeTrack.js';
import { ColorKeyframeTrack } from '../../vendor/three/src/animation/tracks/ColorKeyframeTrack.js';
import { NumberKeyframeTrack } from '../../vendor/three/src/animation/tracks/NumberKeyframeTrack.js';
import { QuaternionKeyframeTrack } from '../../vendor/three/src/animation/tracks/QuaternionKeyframeTrack.js';
import { StringKeyframeTrack } from '../../vendor/three/src/animation/tracks/StringKeyframeTrack.js';
import { VectorKeyframeTrack } from '../../vendor/three/src/animation/tracks/VectorKeyframeTrack.js';
import { AnimationClip } from '../../vendor/three/src/animation/AnimationClip.js';
import { AnimationUtils } from '../../vendor/three/src/animation/AnimationUtils.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

const up = { KeyframeTrack, BooleanKeyframeTrack, ColorKeyframeTrack, NumberKeyframeTrack, QuaternionKeyframeTrack,
  StringKeyframeTrack, VectorKeyframeTrack, AnimationClip, AnimationUtils, Vector3 };
const tl = Object.fromEntries(Object.keys(up).map((k) => [k, lil[k]]));
const types = [['NumberKeyframeTrack', 1], ['VectorKeyframeTrack', 3], ['ColorKeyframeTrack', 3],
  ['QuaternionKeyframeTrack', 4], ['BooleanKeyframeTrack', 1], ['StringKeyframeTrack', 1], ['KeyframeTrack', 2]];
const interps = [undefined, 2300, 2301, 2302, 2303, 2303, 9999, 0];
const con = captureConsole();
// A non-integer value size makes upstream's `i !== stride` loops run forever (on both sides): such tracks are
// only compared through the operations that terminate.
const ok = (t) => Number.isInteger(t.getValueSize()) && (t.ValueTypeName !== "quaternion" || t.getValueSize() % 4 === 0); // quaternion slerp steps by 4

// Plain snapshot: typed arrays keep their type, functions their name, instances their class name.
function snap(x, seen = new Map()) {
  if (typeof x === 'function') return 'fn:' + x.name;
  if (x === null || typeof x !== 'object') return x;
  if (ArrayBuffer.isView(x)) return { T: x.constructor.name, v: Array.from(x) };
  if (seen.has(x)) return '<cycle>';
  seen.set(x, true);
  const o = Array.isArray(x) ? [] : { C: x.constructor?.name };
  for (const k of Object.keys(x)) if (k !== 'uuid') o[k] = snap(x[k], seen);
  return o;
}

function num(r) { return r.next() < 0.03 ? NaN : Math.round((r.next() - 0.3) * 40) / 8; }
function makeTimes(r, n) {
  const t = []; let v = r.next() * 2 - 0.5;
  for (let i = 0; i < n; i++) { t.push(v); const u = r.next(); v += u < 0.15 ? 0 : u < 0.2 ? -0.5 : r.next(); }
  if (r.next() < 0.03) t[r.int(n)] = NaN;
  return t;
}
function makeTrack(L, r, kind = r.pick(types)) {
  const [name, stride] = kind;
  const n = 1 + r.int(7);
  const times = makeTimes(r, n);
  const values = [];
  for (let i = 0; i < n * stride; i++) {
    if (name === 'BooleanKeyframeTrack') values.push(r.next() < 0.5);
    else if (name === 'StringKeyframeTrack') values.push(r.pick(['a', 'b', 'c']));
    else values.push(r.next() < 0.3 && i >= stride ? values[i - stride] : num(r));
  }
  const tname = r.pick(['.position', 'bone.quaternion', '.morphTargetInfluences[a]', 'x']);
  const asTyped = r.next() < 0.3;
  const tr = new L[name](tname, asTyped ? new Float32Array(times) : times, asTyped && typeof values[0] === 'number' ? new Float64Array(values) : values, r.pick(interps));
  if (r.next() < 0.2) {
    const m = () => { const a = []; for (let i = 0; i < n * stride * 2; i++) a.push(num(r)); return new Float32Array(a); };
    tr.settings = { inTangents: m(), outTangents: m() };
  }
  return tr;
}
function makeClip(L, r) {
  const tracks = [];
  for (let i = 1 + r.int(4); i > 0; i--) tracks.push(makeTrack(L, r));
  const c = new L.AnimationClip(r.pick(['walk', 'run', undefined]), r.pick([-1, -1, 3, undefined]), tracks, r.pick([undefined, 2500, 2501]));
  c.userData = { k: r.int(3) };
  return c;
}

const ops = [
  ['getInterpolation', (L, s) => s.t.getInterpolation()],
  ['getValueSize', (L, s) => s.t.getValueSize()],
  ['setInterpolation', (L, s, r) => s.t.setInterpolation(r.pick(interps)) === s.t],
  ['shift', (L, s, r) => s.t.shift(r.pick([0, num(r)])) === s.t],
  ['scale', (L, s, r) => s.t.scale(r.pick([1, num(r), 30])) === s.t],
  ['trim', (L, s, r) => s.t.trim(num(r), num(r)) === s.t],
  ['validate', (L, s) => s.t.validate()],
  ['optimize', (L, s) => ok(s.t) && s.t.optimize() === s.t],
  ['clone', (L, s) => { const c = s.t.clone(); s.extra.push(c); return c.constructor.name; }],
  ['toJSON', (L, s) => L.KeyframeTrack.toJSON(s.t)],
  ['evaluate', (L, s, r) => { if (!ok(s.t)) return; const i = s.t.createInterpolant(); return Array.from(i.evaluate(num(r))); }],
  ['newTrack', (L, s, r) => { s.t = makeTrack(L, r); s.extra.push(s.t); }],
  ['clipReset', (L, s) => s.c.resetDuration() === s.c],
  ['clipTrim', (L, s) => s.c.trim() === s.c],
  ['clipValidate', (L, s) => s.c.validate()],
  ['clipOptimize', (L, s) => s.c.tracks.every(ok) && s.c.optimize() === s.c],
  ['clipClone', (L, s) => { s.c = s.c.clone(); }],
  ['clipJSON', (L, s) => s.c.toJSON()],
  ['clipParse', (L, s, r) => { const j = L.AnimationClip.toJSON(s.c); j.fps = r.pick([undefined, 30, 0.5]); j.uuid = 'u'; s.c = L.AnimationClip.parse(j); return s.c.uuid; }],
  ['parseKeys', (L, s, r) => {
    const keys = []; const kind = r.int(3);
    for (let i = r.int(5); i >= 0; i--) keys.push({ time: num(r), value: r.next() < 0.2 ? undefined : kind === 0 ? [num(r), num(r), num(r)] : kind === 1 ? new L.Vector3(num(r), num(r), num(r)) : num(r) });
    const j = { name: 'p', fps: 2, tracks: [{ name: '.x', type: r.pick(['vector', 'Scalar', 'number', 'Quaternion', 'boolean', 'string', 'color']), keys }] };
    try { s.c = L.AnimationClip.parse(j); } catch (e) { return e.message; }
    return snap(s.c);
  }],
  ['subclip', (L, s, r) => { s.c = L.AnimationUtils.subclip(s.c, 'sub', r.int(40) - 5, r.int(80), r.pick([undefined, 30, 10])); }],
  ['additive', (L, s, r) => { const ref = r.next() < 0.5 ? undefined : makeClip(L, r); if (!s.c.tracks.every(ok) || (ref && !ref.tracks.every(ok))) return; return L.AnimationUtils.makeClipAdditive(s.c, r.pick([undefined, 0, 5, 40]), ref, r.pick([undefined, 30, 0, -1])) === s.c; }],
  ['newClip', (L, s, r) => { s.c = makeClip(L, r); }],
  ['morphSeq', (L, s, r) => {
    const mt = []; for (let i = r.int(6); i >= 0; i--) mt.push({ name: r.pick(['Walk_', 'Run_', 'x']) + String(r.int(20)).padStart(3, '0') });
    if (r.next() < 0.5) { s.c = L.AnimationClip.CreateFromMorphTargetSequence('m', mt, r.pick([1, 30]), r.next() < 0.5); return snap(s.c); }
    return snap(L.AnimationClip.CreateClipsFromMorphTargetSequences(mt, 24, r.next() < 0.5));
  }],
  ['findByName', (L, s, r) => snap(L.AnimationClip.findByName(r.next() < 0.5 ? [s.c] : { animations: [s.c] }, r.pick(['walk', 'run', 'sub'])))],
  ['utils', (L, s, r) => {
    const t = makeTimes(r, 1 + r.int(6));
    const order = L.AnimationUtils.getKeyframeOrder(t);
    return snap([order, L.AnimationUtils.sortedArray(new Float32Array(t), 1, order), L.AnimationUtils.convertArray(t, Float32Array),
      L.AnimationUtils.convertArray(new Float32Array(t), Array), L.AnimationUtils.isTypedArray(t), L.AnimationUtils.hasTangents(s.t.settings)]);
  }],
].map(([name, f]) => ({ name, run: (L, s, r) => { if (process.env.DEBUG) process.stderr.write(`${L === up ? "U" : "T"}:${name} `); const log = []; s.log = log; return snap(con.run(log, () => f(L, s, r))); } }));

const n = differential({
  title: 'Animation tracks/clips', upstream: up, threelil: tl, ops, sequences: Number(process.env.SEQ ?? 1500), length: 14,
  setup: (L, r) => {
    const s = { extra: [], log: [] }; if (process.env.DEBUG && L === up) process.stderr.write(`${(globalThis.__seq = (globalThis.__seq ?? 0) + 1)}@${Math.round(performance.now())} `);
    const setupLog = [];
    con.run(setupLog, () => { s.t = makeTrack(L, r); s.c = makeClip(L, r); });
    Object.defineProperty(s, 'objects', { get: () => snap([s.t, s.c, s.extra, s.log, setupLog]) });
    return s;
  },
});
con.restore();

for (const k of Object.keys(up)) if (k !== 'Vector3') shape(k, up[k], tl[k], k === 'AnimationUtils' || k === 'AnimationClip' ? undefined : (C) => new C('x', [0, 1], [0, 1]));
for (const k of ['ValueTypeName', 'TimeBufferType', 'ValueBufferType', 'DefaultInterpolation', 'InterpolantFactoryMethodSmooth', 'InterpolantFactoryMethodLinear'])
  for (const [name] of types) if (typeof up[name].prototype[k] !== typeof tl[name].prototype[k] || (typeof up[name].prototype[k] !== 'function' && up[name].prototype[k] !== tl[name].prototype[k])) throw new Error(`${name}.prototype.${k}`);
for (const k of Object.keys(up.AnimationUtils)) assertSame(up.AnimationUtils[k].length, tl.AnimationUtils[k].length, `AnimationUtils.${k}.length`);
class MyTrack extends lil.NumberKeyframeTrack { static toJSON(t) { return { mine: t.name }; } }
assertSame(lil.KeyframeTrack.toJSON(new MyTrack('m', [0], [1])), { mine: 'm', type: 'number' });
class MyClip extends lil.AnimationClip {}
if (!(MyClip.parse({ tracks: [] }) instanceof MyClip) || !(new MyClip().clone() instanceof MyClip)) throw new Error('clip subclass');
console.log(`Animation tracks/clips: ${n} differential steps equal`);
