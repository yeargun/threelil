import { differential } from './harness.mjs';
import * as upE from '../../vendor/three/src/math/Euler.js';
import * as upQ from '../../vendor/three/src/math/Quaternion.js';
import * as upM from '../../vendor/three/src/math/Matrix4.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

const U = upE.Euler;
const UL = { E: U, Q: upQ.Quaternion, M4: upM.Matrix4, V3: upV.Vector3 };
const LL = { E: lil.Euler, Q: lil.Quaternion, M4: lil.Matrix4, V3: lil.Vector3 };

const realWarn = console.warn;
let sink = null;
console.warn = (...a) => { if (sink) sink.push(a.map(String).join(' ')); else realWarn(...a); };
const capture = (s, f) => { sink = s.warnings; try { return f(); } finally { sink = null; } };

const orders = ['XYZ', 'YXZ', 'ZXY', 'ZYX', 'YZX', 'XZY', 'XYX', 'bad', undefined];
const E = (L, r) => new L.E(r.num(), r.num(), r.num(), r.pick(orders));
const unitQ = (L, r) => new L.Q(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
const mat4 = (r) => ({ elements: Array.from({ length: 16 }, () => (r.next() < 0.3 ? r.num() : r.next() * 2 - 1)) });
const gimbal = (r) => { const m = mat4(r); m.elements[r.pick([8, 9, 2, 6, 1, 4])] = r.pick([1, -1, 0.99999999, -1.5]); return m; };

const ops = [];
for (const m of ['clone', 'toArray']) ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'equals']) ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num(), r.pick(orders)) },
  { name: 'set3', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num()) },
  { name: 'accessors', run: (L, s, r) => { const k = r.pick(['x', 'y', 'z', 'order']); s.a[k] = k === 'order' ? r.pick(orders) : r.num(); return [s.a.x, s.a.y, s.a.z, s.a.order]; } },
  { name: 'setFromRotationMatrix', run: (L, s, r) => s.a.setFromRotationMatrix(mat4(r), r.pick(orders), r.pick([undefined, true, false, 1])) },
  { name: 'setFromRotationMatrixGimbal', run: (L, s, r) => s.a.setFromRotationMatrix(gimbal(r), r.pick(orders)) },
  { name: 'setFromRotationMatrixReal', run: (L, s, r) => s.a.setFromRotationMatrix(new L.M4().makeRotationFromQuaternion(unitQ(L, r))) },
  { name: 'setFromQuaternion', run: (L, s, r) => s.a.setFromQuaternion(unitQ(L, r), r.pick(orders), r.pick([undefined, true, false])) },
  { name: 'setFromQuaternionRaw', run: (L, s, r) => s.a.setFromQuaternion(new L.Q(r.num(), r.num(), r.num(), r.num())) },
  { name: 'setFromVector3', run: (L, s, r) => s.a.setFromVector3(new L.V3(r.num(), r.num(), r.num()), r.pick(orders)) },
  { name: 'reorder', run: (L, s, r) => s.a.reorder(r.pick(orders)) },
  { name: 'fromArray3', run: (L, s, r) => s.a.fromArray([r.num(), r.num(), r.num()]) },
  { name: 'fromArray4', run: (L, s, r) => s.a.fromArray([r.num(), r.num(), r.num(), r.pick(orders)]) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'defaultOrder', run: (L, s, r) => { const o = L.E.DEFAULT_ORDER; L.E.DEFAULT_ORDER = r.pick(orders); try { return [new L.E(), new L.E(1, 2, 3, 'ZYX')]; } finally { L.E.DEFAULT_ORDER = o; } } },
  { name: 'onChange', run: (L, s) => { s.a._onChange(() => { s.calls.push(s.a._x, s.a._order); }); } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b, s.calls, s.warnings]; } },
);
for (const op of ops) { const run = op.run; op.run = (L, s, r) => capture(s, () => run(L, s, r)); }

const n = differential({
  title: 'Euler', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: E(L, r), b: r.next() < 0.3 ? new L.E() : E(L, r), calls: [], warnings: [] };
    s.objects = [s.a, s.b, s.calls, s.warnings];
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
shape('Euler', U, lil.Euler);
console.log(`Euler: ${n} differential steps equal`);
