import { differential } from './harness.mjs';
import * as U4 from '../../vendor/three/src/math/Matrix4.js';
import * as U3 from '../../vendor/three/src/math/Matrix3.js';
import * as UV3 from '../../vendor/three/src/math/Vector3.js';
import * as UQ from '../../vendor/three/src/math/Quaternion.js';
import * as UE from '../../vendor/three/src/math/Euler.js';
import * as lil from '../../dist/three.module.js';

const lib = (m4, m3, v3, q, e) => ({ M: m4.Matrix4, M3: m3.Matrix3, V3: v3.Vector3, Q: q.Quaternion, E: e.Euler });
const UL = lib(U4, U3, UV3, UQ, UE), LL = lib(lil, lil, lil, lil, lil);
const nums = (r, n) => Array.from({ length: n }, () => r.num());
const M = (L, r) => r.next() < 0.2 ? new L.M() : new L.M(...nums(r, 16));
const V3 = (L, r) => new L.V3(r.num(), r.num(), r.num());
// Mostly well-formed rotations, sometimes arbitrary components.
const Q = (L, r) => r.next() < 0.7 ? new L.Q(r.num(), r.num(), r.num(), r.num()).normalize() : new L.Q(r.num(), r.num(), r.num(), r.num());
const orders = ['XYZ', 'YXZ', 'ZXY', 'ZYX', 'YZX', 'XZY', 'bad'];
const coord = (r) => r.pick([undefined, 2000, 2001, 2002, '2000', NaN]);
const rev = (r) => r.pick([undefined, false, true, 0, 1, '']);
const smallNum = (r) => (r.next() < 0.1 ? r.pick([0, -0, NaN, Infinity]) : (r.next() - 0.5) * 20);

const ops = [];
for (const m of ['identity', 'clone', 'determinant', 'determinantAffine', 'transpose', 'invert', 'getMaxScaleOnAxis', 'toArray'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'copyPosition', 'extractRotation', 'multiply', 'premultiply', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(...nums(r, 16)) },
  { name: 'setPartial', run: (L, s, r) => s.a.set(r.num(), r.num()) },
  { name: 'ctorPartial', run: (L, s, r) => { s.b = new L.M(r.num()); s.objects[1] = s.b; } },
  { name: 'multiplyMatrices', run: (L, s) => s.c.multiplyMatrices(s.a, s.b) },
  { name: 'multiplySelf', run: (L, s) => s.a.multiplyMatrices(s.a, s.a) },
  { name: 'multiplyScalar', run: (L, s, r) => s.a.multiplyScalar(r.num()) },
  { name: 'setFromMatrix3', run: (L, s, r) => s.a.setFromMatrix3(new L.M3(...nums(r, 9))) },
  { name: 'extractBasis', run: (L, s) => s.a.extractBasis(s.v, s.w, s.u) },
  { name: 'makeBasis', run: (L, s) => s.a.makeBasis(s.v, s.w, s.u) },
  { name: 'makeRotationFromEuler', run: (L, s, r) => s.a.makeRotationFromEuler(new L.E(smallNum(r), smallNum(r), smallNum(r), r.pick(orders))) },
  { name: 'makeRotationFromEulerPlain', run: (L, s, r) => s.a.makeRotationFromEuler({ x: r.num(), y: r.num(), z: r.num(), order: r.pick(orders) }) },
  { name: 'makeRotationFromQuaternion', run: (L, s, r) => s.a.makeRotationFromQuaternion(Q(L, r)) },
  { name: 'lookAt', run: (L, s) => s.a.lookAt(s.v, s.w, s.u) },
  { name: 'lookAtSame', run: (L, s) => s.a.lookAt(s.v, s.v, s.u) },
  { name: 'lookAtParallel', run: (L, s, r) => s.a.lookAt(new L.V3(0, 0, 0), new L.V3(0, 0, r.pick([1, -1, 5])), new L.V3(0, 0, r.pick([1, -1]))) },
  { name: 'lookAtParallelY', run: (L, s) => s.a.lookAt(new L.V3(0, 0, 0), new L.V3(0, 3, 0), new L.V3(0, 1, 0)) },
  { name: 'setPosition', run: (L, s, r) => s.a.setPosition(r.num(), r.num(), r.num()) },
  { name: 'setPositionV', run: (L, s) => s.a.setPosition(s.v) },
  { name: 'scale', run: (L, s) => s.a.scale(s.v) },
  { name: 'makeTranslation', run: (L, s, r) => s.a.makeTranslation(r.num(), r.num(), r.num()) },
  { name: 'makeTranslationV', run: (L, s) => s.a.makeTranslation(s.v) },
  { name: 'makeRotationX', run: (L, s, r) => s.a.makeRotationX(r.num()) },
  { name: 'makeRotationY', run: (L, s, r) => s.a.makeRotationY(r.num()) },
  { name: 'makeRotationZ', run: (L, s, r) => s.a.makeRotationZ(r.num()) },
  { name: 'makeRotationAxis', run: (L, s, r) => s.a.makeRotationAxis(s.v, r.num()) },
  { name: 'makeScale', run: (L, s, r) => s.a.makeScale(r.num(), r.num(), r.num()) },
  { name: 'makeShear', run: (L, s, r) => s.a.makeShear(...nums(r, 6)) },
  { name: 'compose', run: (L, s, r) => s.a.compose(s.v, Q(L, r), s.w) },
  { name: 'decompose', run: (L, s) => s.a.decompose(s.v, s.q, s.w) },
  { name: 'composeDecompose', run: (L, s, r) => s.a.compose(s.v, Q(L, r), s.w).decompose(s.u, s.q, s.w) },
  { name: 'makePerspective', run: (L, s, r) => s.a.makePerspective(...nums(r, 6), coord(r), rev(r)) },
  { name: 'makePerspective6', run: (L, s, r) => s.a.makePerspective(...nums(r, 6)) },
  { name: 'makeOrthographic', run: (L, s, r) => s.a.makeOrthographic(...nums(r, 6), coord(r), rev(r)) },
  { name: 'makeOrthographic6', run: (L, s, r) => s.a.makeOrthographic(...nums(r, 6)) },
  { name: 'equalsSelf', run: (L, s) => s.a.equals(s.a.clone()) },
  { name: 'equalsPlain', run: (L, s) => s.a.equals({ elements: s.a.toArray() }) },
  { name: 'copyPlain', run: (L, s, r) => s.a.copy({ elements: nums(r, 16) }) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(nums(r, 18), r.int(3)) },
  { name: 'fromArrayShort', run: (L, s, r) => s.a.fromArray(nums(r, 4)) },
  { name: 'fromTyped', run: (L, s, r) => s.a.fromArray(new Float32Array(nums(r, 16))) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c, s.v, s.w, s.u, s.q]; } },
);

const n = differential({
  title: 'Matrix4', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: M(L, r), b: M(L, r), c: M(L, r), v: V3(L, r), w: V3(L, r), u: V3(L, r), q: Q(L, r) };
    s.objects = [s.a, s.b, s.c, s.v, s.w, s.u, s.q];
    return s;
  },
});

// Shape of the class: prototype members, flags, descriptors, arity.
const shape = (U, T, name) => {
  const P = (C) => Object.getOwnPropertyNames(C.prototype).sort().join();
  if (P(U) !== P(T)) throw new Error(`${name} prototype members differ:\n${P(U)}\n${P(T)}`);
  for (const k of Object.getOwnPropertyNames(U.prototype)) {
    const a = Object.getOwnPropertyDescriptor(U.prototype, k), b = Object.getOwnPropertyDescriptor(T.prototype, k);
    for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`${name}.prototype.${k} ${f}`);
    if (typeof a.value === 'function' && a.value.length !== b.value.length) throw new Error(`${name}.prototype.${k}.length ${a.value.length} vs ${b.value.length}`);
    if (typeof a.value !== 'function' && a.value !== b.value) throw new Error(`${name}.prototype.${k} value`);
  }
  if (U.length !== T.length || U.name !== T.name) throw new Error(`${name} constructor shape`);
  const su = Object.getOwnPropertyNames(U).sort().join(), st = Object.getOwnPropertyNames(T).sort().join();
  if (su !== st) throw new Error(`${name} static members differ: ${su} vs ${st}`);
  const a = new U(), b = new T();
  if (Object.keys(a).join() !== Object.keys(b).join() || !Array.isArray(b.elements)) throw new Error(`${name} instance shape`);
};
shape(U4.Matrix4, lil.Matrix4, 'Matrix4');
if (!(new lil.Matrix4().clone() instanceof lil.Matrix4)) throw new Error('Matrix4 clone class');
class Sub extends lil.Matrix4 {}
if (new Sub().clone().constructor !== lil.Matrix4) throw new Error('Matrix4 clone of subclass must be Matrix4 (upstream)');
console.log(`Matrix4: ${n} differential steps equal`);
