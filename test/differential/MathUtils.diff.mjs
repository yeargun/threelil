import { differential, assertSame } from './harness.mjs';
import * as upstream from '../../vendor/three/src/math/MathUtils.js';
import { Quaternion as UQ } from '../../vendor/three/src/math/Quaternion.js';
import * as lil from '../../dist/three.module.js';

const UM = upstream.MathUtils, LM = lil.MathUtils;

// Namespace shape: same keys in the same order, same arity, same constants.
const ku = Object.keys(UM).join(), kl = Object.keys(LM).join();
if (ku !== kl) throw new Error(`MathUtils keys differ:\n${ku}\n${kl}`);
for (const k of Object.keys(UM)) {
  if (typeof UM[k] !== typeof LM[k]) throw new Error(`MathUtils.${k} type`);
  if (typeof UM[k] === 'function' && UM[k].length !== LM[k].length) throw new Error(`MathUtils.${k}.length ${UM[k].length} vs ${LM[k].length}`);
  if (typeof UM[k] === 'number' && !Object.is(UM[k], LM[k])) throw new Error(`MathUtils.${k} ${UM[k]} vs ${LM[k]}`);
  const a = Object.getOwnPropertyDescriptor(UM, k), b = Object.getOwnPropertyDescriptor(LM, k);
  for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`MathUtils.${k} ${f}`);
}
if (Object.getPrototypeOf(LM) !== Object.prototype) throw new Error('MathUtils prototype');

// Deterministic sequences: seededRandom with explicit seeds and continuation.
for (const seed of [0, 1, -1, 1234567, 2 ** 31, 2 ** 32 + 5, -(2 ** 40), 0.5, 1e20, NaN, Infinity]) {
  const a = [UM.seededRandom(seed)], b = [LM.seededRandom(seed)];
  for (let i = 0; i < 200; i++) { a.push(UM.seededRandom()); b.push(LM.seededRandom()); }
  assertSame(a, b, `seededRandom(${seed})`);
}

// Random-based functions: same values with the same Math.random stream.
const realRandom = Math.random;
const withRandom = (seq, f) => { let i = 0; Math.random = () => seq[i++ % seq.length]; try { return f(); } finally { Math.random = realRandom; } };

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
for (let i = 0; i < 2000; i++) {
  const seq = [realRandom(), realRandom(), realRandom(), realRandom()];
  if (i < 8) seq[i % 4] = [0, 0.9999999999, 0.5, 1 / 4294967295][i >> 1];
  const a = withRandom(seq, UM.generateUUID), b = withRandom(seq, LM.generateUUID);
  if (a !== b) throw new Error(`generateUUID ${a} vs ${b}`);
  if (!uuidRe.test(b)) throw new Error(`generateUUID format ${b}`);
}

const realWarn = console.warn;
let sink = null;
console.warn = (...a) => { if (sink) sink.push(a.map(String).join(' ')); else realWarn(...a); };

const typed = [Float32Array, Float64Array, Uint32Array, Uint16Array, Uint8Array, Uint8ClampedArray, Int32Array, Int16Array, Int8Array, Array];
const properOrders = ['XYX', 'YZY', 'ZXZ', 'XZX', 'YXY', 'ZYZ', 'XYZ', 'bad', undefined];
const fn = (name, argc) => ({ name, run: (L, s, r) => L.M[name](...Array.from({ length: argc }, () => r.num())) });
const ops = [
  fn('clamp', 3), fn('euclideanModulo', 2), fn('mapLinear', 5), fn('inverseLerp', 3), fn('lerp', 3), fn('damp', 4),
  fn('pingpong', 2), fn('pingpong', 1), fn('smoothstep', 3), fn('smootherstep', 3), fn('degToRad', 1), fn('radToDeg', 1),
  fn('isPowerOfTwo', 1), fn('ceilPowerOfTwo', 1), fn('floorPowerOfTwo', 1),
  { name: 'pot', run: (L, s, r) => { const v = 2 ** (r.int(80) - 20) + r.pick([0, 0, 1, -1, 0.5]); return [L.M.isPowerOfTwo(v), L.M.ceilPowerOfTwo(v), L.M.floorPowerOfTwo(v)]; } },
  { name: 'inverseLerpEq', run: (L, s, r) => { const x = r.num(); return L.M.inverseLerp(x, x, r.num()); } },
  { name: 'random', run: (L, s, r) => { const seq = [r.next(), r.next(), r.next()]; const lo = r.num(), hi = r.num(); return withRandom(seq, () => [L.M.randInt(lo, hi), L.M.randFloat(lo, hi), L.M.randFloatSpread(lo)]); } },
  { name: 'seededRandom', run: (L, s, r) => L.M.seededRandom(r.next() < 0.3 ? r.int(1e9) : undefined) },
  { name: 'normalize', run: (L, s, r) => { const T = r.pick(typed); return L.M.normalize(r.next() < 0.7 ? r.next() * 2 - 1 : r.num(), new T(1)); } },
  { name: 'denormalize', run: (L, s, r) => { const T = r.pick(typed); return L.M.denormalize(r.next() < 0.7 ? r.int(70000) - 35000 : r.num(), new T(1)); } },
  { name: 'properEuler', run: (L, s, r) => {
    const q = new L.Q(1, 2, 3, 4); const calls = []; q._onChange(() => calls.push(q._w));
    sink = s.warnings;
    try { L.M.setQuaternionFromProperEuler(q, r.num(), r.num(), r.num(), r.pick(properOrders)); } finally { sink = null; }
    return [q, calls];
  } },
];

const n = differential({
  title: 'MathUtils', upstream: { M: UM, Q: UQ }, threelil: { M: LM, Q: lil.Quaternion }, ops,
  setup: (L, r) => { const s = { warnings: [] }; s.objects = [s.warnings]; return s; },
});
console.warn = realWarn;
console.log(`MathUtils: ${n} differential steps equal`);
