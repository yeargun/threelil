import { differential } from './harness.mjs';
import * as upV3 from '../../vendor/three/src/math/Vector3.js';
import * as upQ from '../../vendor/three/src/math/Quaternion.js';
import * as upE from '../../vendor/three/src/math/Euler.js';
import * as upM3 from '../../vendor/three/src/math/Matrix3.js';
import * as upM4 from '../../vendor/three/src/math/Matrix4.js';
import * as lil from '../../dist/three.module.js';

const U = upV3.Vector3;
const UL = { V: U, Q: upQ.Quaternion, E: upE.Euler, M3: upM3.Matrix3, M4: upM4.Matrix4 };
const LL = { V: lil.Vector3, Q: lil.Quaternion, E: lil.Euler, M3: lil.Matrix3, M4: lil.Matrix4 };
const V = (L, r) => new L.V(r.num(), r.num(), r.num());
const anyIndex = (r) => r.pick([0, 1, 2, 3, -1, 0.5, '0', NaN]);
const arr = (r, n) => Array.from({ length: n }, () => r.num());
// Matrices: random entries, or a proper rotation sometimes (both as class instances and plain {elements}).
const m3 = (L, r) => { const m = new L.M3(); m.elements = arr(r, 9); return r.next() < 0.5 ? m : { elements: m.elements }; };
const m4 = (L, r) => { const m = new L.M4(); m.elements = arr(r, 16); return r.next() < 0.5 ? m : { elements: m.elements }; };
const quat = (L, r) => {
  const k = r.int(3);
  if (k === 0) return new L.Q(r.num(), r.num(), r.num(), r.num());
  if (k === 1) return { x: r.num(), y: r.num(), z: r.num(), w: r.num() };
  return new L.Q(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
};
const orders = ['XYZ', 'YXZ', 'ZXY', 'ZYX', 'YZX', 'XZY'];
const euler = (L, r) => new L.E(r.num(), r.num(), r.num(), r.pick(orders));
const camera = (L, r) => ({ matrixWorldInverse: m4(L, r), projectionMatrix: m4(L, r), projectionMatrixInverse: m4(L, r), matrixWorld: m4(L, r) });
const attr = (r) => { const x = r.num(), y = r.num(), z = r.num(); return { getX: () => x, getY: () => y, getZ: () => z }; };

const ops = [];
const unary = ['clone', 'floor', 'ceil', 'round', 'roundToZero', 'negate', 'lengthSq', 'length', 'manhattanLength', 'normalize', 'toArray'];
for (const m of unary) ops.push({ name: m, run: (L, s) => s.a[m]() });
const withVec = ['copy', 'add', 'sub', 'multiply', 'divide', 'min', 'max', 'dot', 'cross', 'angleTo', 'distanceTo',
  'distanceToSquared', 'manhattanDistanceTo', 'equals', 'projectOnVector', 'projectOnPlane', 'reflect'];
for (const m of withVec) ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
const withScalar = ['setScalar', 'setX', 'setY', 'setZ', 'addScalar', 'subScalar', 'multiplyScalar', 'divideScalar', 'setLength'];
for (const m of withScalar) ops.push({ name: m, run: (L, s, r) => s.a[m](r.num()) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num()) },
  { name: 'set2', run: (L, s, r) => s.a.set(r.num(), r.num()) },
  { name: 'setComponent', run: (L, s, r) => s.a.setComponent(anyIndex(r), r.num()) },
  { name: 'getComponent', run: (L, s, r) => s.a.getComponent(anyIndex(r)) },
  { name: 'addVectors', run: (L, s) => s.a.addVectors(s.b, s.c) },
  { name: 'subVectors', run: (L, s) => s.a.subVectors(s.c, s.b) },
  { name: 'multiplyVectors', run: (L, s) => s.a.multiplyVectors(s.c, s.b) },
  { name: 'crossVectors', run: (L, s) => s.a.crossVectors(s.b, s.c) },
  { name: 'crossSelf', run: (L, s) => s.a.crossVectors(s.a, s.b) },
  { name: 'addScaledVector', run: (L, s, r) => s.a.addScaledVector(s.b, r.num()) },
  { name: 'applyEuler', run: (L, s, r) => s.a.applyEuler(euler(L, r)) },
  { name: 'applyAxisAngle', run: (L, s, r) => s.a.applyAxisAngle(s.b, r.num()) },
  { name: 'applyMatrix3', run: (L, s, r) => s.a.applyMatrix3(m3(L, r)) },
  { name: 'applyNormalMatrix', run: (L, s, r) => s.a.applyNormalMatrix(m3(L, r)) },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'applyQuaternion', run: (L, s, r) => s.a.applyQuaternion(quat(L, r)) },
  { name: 'project', run: (L, s, r) => s.a.project(camera(L, r)) },
  { name: 'unproject', run: (L, s, r) => s.a.unproject(camera(L, r)) },
  { name: 'transformDirection', run: (L, s, r) => s.a.transformDirection(m4(L, r)) },
  { name: 'clamp', run: (L, s) => s.a.clamp(s.b, s.c) },
  { name: 'clampScalar', run: (L, s, r) => s.a.clampScalar(r.num(), r.num()) },
  { name: 'clampLength', run: (L, s, r) => s.a.clampLength(r.num(), r.num()) },
  { name: 'lerp', run: (L, s, r) => s.a.lerp(s.b, r.num()) },
  { name: 'lerpVectors', run: (L, s, r) => s.a.lerpVectors(s.b, s.c, r.num()) },
  { name: 'setFromSpherical', run: (L, s, r) => s.a.setFromSpherical({ radius: r.num(), phi: r.num(), theta: r.num() }) },
  { name: 'setFromSphericalCoords', run: (L, s, r) => s.a.setFromSphericalCoords(r.num(), r.num(), r.num()) },
  { name: 'setFromCylindrical', run: (L, s, r) => s.a.setFromCylindrical({ radius: r.num(), theta: r.num(), y: r.num() }) },
  { name: 'setFromCylindricalCoords', run: (L, s, r) => s.a.setFromCylindricalCoords(r.num(), r.num(), r.num()) },
  { name: 'setFromMatrixPosition', run: (L, s, r) => s.a.setFromMatrixPosition(m4(L, r)) },
  { name: 'setFromMatrixScale', run: (L, s, r) => s.a.setFromMatrixScale(m4(L, r)) },
  { name: 'setFromMatrixColumn', run: (L, s, r) => s.a.setFromMatrixColumn(m4(L, r), r.int(5)) },
  { name: 'setFromMatrix3Column', run: (L, s, r) => s.a.setFromMatrix3Column(m3(L, r), r.int(4)) },
  { name: 'setFromEuler', run: (L, s, r) => s.a.setFromEuler(euler(L, r)) },
  { name: 'setFromColor', run: (L, s, r) => s.a.setFromColor({ r: r.num(), g: r.num(), b: r.num() }) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(arr(r, 4), r.int(3)) },
  { name: 'fromArray0', run: (L, s, r) => s.a.fromArray(arr(r, 3)) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'fromBufferAttribute', run: (L, s, r) => s.a.fromBufferAttribute(attr(r), 0) },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c]; } },
);

const n = differential({
  title: 'Vector3', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: V(L, r), b: V(L, r), c: V(L, r) }; s.objects = [s.a, s.b, s.c]; return s; },
});

// Math.random order: same seeded stream on both sides.
function seeded(fn) {
  const orig = Math.random; let k = 0;
  Math.random = () => ((k = (k * 1103515245 + 12345) % 2147483648) / 2147483648);
  try { return fn(); } finally { Math.random = orig; }
}
for (let i = 0; i < 100; i++) {
  for (const m of ['random', 'randomDirection']) {
    const a = seeded(() => { for (let j = 0; j < i; j++) Math.random(); return [...new U()[m]()]; });
    const b = seeded(() => { for (let j = 0; j < i; j++) Math.random(); return [...new lil.Vector3()[m]()]; });
    if (!a.every((x, j) => Object.is(x, b[j]))) throw new Error(`Vector3.${m}: ${a} vs ${b}`);
  }
}
const d = [new U(), new lil.Vector3()].map((v) => [v.x, v.y, v.z, v.isVector3, new v.constructor(1).y]);
if (d[0].join() !== d[1].join()) throw new Error(`Vector3 defaults ${d[0]} vs ${d[1]}`);

// Shape of the class: prototype members, flags, descriptors, arity.
const P = (C) => Object.getOwnPropertyNames(C.prototype).sort().join();
if (P(U) !== P(lil.Vector3)) throw new Error(`Vector3 prototype members differ:\n${P(U)}\n${P(lil.Vector3)}`);
for (const k of [...Object.getOwnPropertyNames(U.prototype), Symbol.iterator]) {
  const a = Object.getOwnPropertyDescriptor(U.prototype, k), b = Object.getOwnPropertyDescriptor(lil.Vector3.prototype, k);
  for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`Vector3.prototype.${String(k)} ${f}`);
  if (typeof a.value === 'function' && a.value.length !== b.value.length) throw new Error(`Vector3.prototype.${String(k)}.length ${a.value.length} vs ${b.value.length}`);
}
const S = (C) => Object.getOwnPropertyNames(C).sort().join();
if (S(U) !== S(lil.Vector3)) throw new Error(`Vector3 static members differ: ${S(U)} vs ${S(lil.Vector3)}`);
if (U.length !== lil.Vector3.length || U.name !== lil.Vector3.name) throw new Error('Vector3 constructor shape');
console.log(`Vector3: ${n} differential steps equal`);
