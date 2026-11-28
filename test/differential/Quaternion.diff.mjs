import { differential } from './harness.mjs';
import * as upQ from '../../vendor/three/src/math/Quaternion.js';
import * as upE from '../../vendor/three/src/math/Euler.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

const U = upQ.Quaternion;
const UL = { Q: U, E: upE.Euler, V3: upV.Vector3 };
const LL = { Q: lil.Quaternion, E: lil.Euler, V3: lil.Vector3 };

// console.warn is captured per side and compared as part of the state.
const realWarn = console.warn;
let sink = null;
console.warn = (...a) => { if (sink) sink.push(a.map(String).join(' ')); else realWarn(...a); };
const capture = (s, f) => { sink = s.warnings; try { return f(); } finally { sink = null; } };

const orders = ['XYZ', 'YXZ', 'ZXY', 'ZYX', 'YZX', 'XZY', 'XYX', 'bad', undefined];
const Q = (L, r) => new L.Q(r.num(), r.num(), r.num(), r.num());
const unitQ = (L, r) => new L.Q(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
const mat4 = (r) => ({ elements: Array.from({ length: 16 }, () => (r.next() < 0.3 ? r.num() : r.next() * 2 - 1)) });
const attr = (r) => { const v = [r.num(), r.num(), r.num(), r.num()]; return { getX: () => v[0], getY: () => v[1], getZ: () => v[2], getW: () => v[3] }; };
const flat = (r) => Array.from({ length: 6 }, () => (r.next() < 0.8 ? r.next() * 2 - 1 : r.num()));

const ops = [];
for (const m of ['clone', 'identity', 'invert', 'conjugate', 'lengthSq', 'length', 'normalize', 'toArray', 'toJSON'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'multiply', 'premultiply', 'dot', 'angleTo', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num(), r.num()) },
  { name: 'accessors', run: (L, s, r) => { const k = r.pick(['x', 'y', 'z', 'w']); s.a[k] = r.num(); return s.a.x + s.a.y * 2 + s.a.z * 3 + s.a.w * 4; } },
  { name: 'setFromEuler', run: (L, s, r) => s.a.setFromEuler(new L.E(r.num(), r.num(), r.num(), r.pick(orders)), r.pick([undefined, true, false, 1])) },
  { name: 'setFromEulerUnit', run: (L, s, r) => s.a.setFromEuler(new L.E(r.next() * 7, r.next() * 7, r.next() * 7, r.pick(orders))) },
  { name: 'setFromAxisAngle', run: (L, s, r) => s.a.setFromAxisAngle({ x: r.num(), y: r.num(), z: r.num() }, r.num()) },
  { name: 'setFromRotationMatrix', run: (L, s, r) => s.a.setFromRotationMatrix(mat4(r)) },
  { name: 'setFromUnitVectors', run: (L, s, r) => {
    const a = new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
    const b = r.next() < 0.2 ? a.clone().negate() : new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
    return s.a.setFromUnitVectors(a, b);
  } },
  { name: 'setFromUnitVectorsRaw', run: (L, s, r) => s.a.setFromUnitVectors(new L.V3(r.num(), r.num(), r.num()), new L.V3(r.num(), r.num(), r.num())) },
  { name: 'rotateTowards', run: (L, s, r) => s.a.rotateTowards(s.b, r.num()) },
  { name: 'multiplyQuaternions', run: (L, s) => s.a.multiplyQuaternions(s.b, s.c) },
  { name: 'slerp', run: (L, s, r) => s.a.slerp(s.b, r.num()) },
  { name: 'slerpUnit', run: (L, s, r) => { s.a.copy(unitQ(L, r)); s.b.copy(unitQ(L, r)); return s.a.slerp(s.b, r.next()); } },
  { name: 'slerpNear', run: (L, s, r) => { s.b.copy(s.a); s.b.w += r.next() * 1e-3; return s.a.slerp(s.b, r.next()); } },
  { name: 'slerpQuaternions', run: (L, s, r) => s.a.slerpQuaternions(s.b, s.c, r.num()) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray([r.num(), r.num(), r.num(), r.num(), r.num()], r.int(3)) },
  { name: 'fromArrayDefault', run: (L, s, r) => s.a.fromArray([r.num(), r.num(), r.num(), r.num()]) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'fromBufferAttribute', run: (L, s, r) => s.a.fromBufferAttribute(attr(r), 0) },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'slerpFlat', run: (L, s, r) => { const d = [0, 0, 0, 0, 0]; const a = flat(r), b = r.next() < 0.2 ? a.slice() : flat(r); const ret = L.Q.slerpFlat(d, r.int(2), a, r.int(2), b, r.int(2), r.next() < 0.9 ? r.next() : r.num()); return [ret, d]; } },
  { name: 'multiplyQuaternionsFlat', run: (L, s, r) => { const d = [0, 0, 0, 0, 0]; const ret = L.Q.multiplyQuaternionsFlat(d, r.int(2), flat(r), r.int(2), flat(r), r.int(2)); return [ret === d, d]; } },
  { name: 'onChange', run: (L, s) => { s.a._onChange(() => { s.calls.push(s.a._x); }); } },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c, s.calls, s.warnings]; } },
);
for (const op of ops) { const run = op.run; op.run = (L, s, r) => capture(s, () => run(L, s, r)); }

const n = differential({
  title: 'Quaternion', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: Q(L, r), b: r.next() < 0.5 ? unitQ(L, r) : Q(L, r), c: Q(L, r), calls: [], warnings: [] };
    s.objects = [s.a, s.b, s.c, s.calls, s.warnings];
    return s;
  },
});
console.warn = realWarn;

// Shape: prototype members, descriptors, arity, static members, instance keys.
function shape(name, A, B) {
  const P = (C) => Reflect.ownKeys(C.prototype).map(String).sort().join();
  if (P(A) !== P(B)) throw new Error(`${name} prototype members differ:\n${P(A)}\n${P(B)}`);
  const S = (C) => Reflect.ownKeys(C).map(String).join();
  if (S(A) !== S(B)) throw new Error(`${name} static members differ:\n${S(A)}\n${S(B)}`);
  for (const [oa, ob, where] of [[A.prototype, B.prototype, 'prototype'], [A, B, 'static']]) {
    for (const k of Reflect.ownKeys(oa)) {
      const a = Object.getOwnPropertyDescriptor(oa, k), b = Object.getOwnPropertyDescriptor(ob, k);
      for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`${name} ${where}.${String(k)} ${f}`);
      for (const f of ['value', 'get', 'set']) {
        if ((typeof a[f]) !== (typeof b[f])) throw new Error(`${name} ${where}.${String(k)} ${f} kind`);
        if (typeof a[f] === 'function' && k !== 'prototype' && a[f].length !== b[f].length) throw new Error(`${name} ${where}.${String(k)}.${f}.length ${a[f].length} vs ${b[f].length}`);
      }
      if (where === 'static' && typeof a.value !== 'function' && k !== 'prototype' && !Object.is(a.value, b.value)) throw new Error(`${name}.${String(k)} value`);
    }
  }
  if (A.length !== B.length || A.name !== B.name) throw new Error(`${name} constructor shape`);
  const ka = Object.keys(new A()).join(), kb = Object.keys(new B()).join();
  if (ka !== kb) throw new Error(`${name} instance keys ${ka} vs ${kb}`);
}
shape('Quaternion', U, lil.Quaternion);
console.log(`Quaternion: ${n} differential steps equal`);
