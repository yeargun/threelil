import { differential } from './harness.mjs';
import * as upV4 from '../../vendor/three/src/math/Vector4.js';
import * as upV3 from '../../vendor/three/src/math/Vector3.js';
import * as upQ from '../../vendor/three/src/math/Quaternion.js';
import * as upM4 from '../../vendor/three/src/math/Matrix4.js';
import * as lil from '../../dist/three.module.js';

const U = upV4.Vector4;
const UL = { V: U, V3: upV3.Vector3, Q: upQ.Quaternion, M4: upM4.Matrix4 };
const LL = { V: lil.Vector4, V3: lil.Vector3, Q: lil.Quaternion, M4: lil.Matrix4 };
const V = (L, r) => new L.V(r.num(), r.num(), r.num(), r.num());
const anyIndex = (r) => r.pick([0, 1, 2, 3, 4, -1, 0.5, '0', NaN]);
const arr = (r, n) => Array.from({ length: n }, () => r.num());
const m4 = (L, r) => { const m = new L.M4(); m.elements = arr(r, 16); return r.next() < 0.5 ? m : { elements: m.elements }; };
// Rotation matrices hit every branch of setAxisAngleFromRotationMatrix: identity, 180 degree turns
// around each axis (and the degenerate ones), near-symmetric noise, general rotations.
const rotation = (L, r) => {
  const m = new L.M4();
  const k = r.int(6);
  if (k === 0) return m;
  if (k === 1) return m.makeRotationAxis(new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), Math.PI);
  if (k === 2) return m.makeRotationAxis(new L.V3(...[[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]][r.int(6)]).normalize(), Math.PI);
  if (k === 3) { m.elements = [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1].map((x) => x + (r.next() - 0.5) * 0.01); return m; }
  if (k === 4) { m.elements = [r.next() * 2 - 1, 0, 0, 0, 0, r.next() * 2 - 1, 0, 0, 0, 0, r.next() * 2 - 1, 0, 0, 0, 0, 1]; return m; }
  return m.makeRotationAxis(new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.num());
};
const quat = (L, r) => {
  const k = r.int(4);
  if (k === 0) return new L.Q(r.num(), r.num(), r.num(), r.num());
  if (k === 1) return { x: r.num(), y: r.num(), z: r.num(), w: r.num() };
  if (k === 2) return new L.Q(r.num(), r.num(), r.num(), 1 - r.next() * 1e-8);
  return new L.Q(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
};
const attr = (r) => { const x = r.num(), y = r.num(), z = r.num(), w = r.num(); return { getX: () => x, getY: () => y, getZ: () => z, getW: () => w }; };

const ops = [];
const unary = ['clone', 'floor', 'ceil', 'round', 'roundToZero', 'negate', 'lengthSq', 'length', 'manhattanLength', 'normalize', 'toArray'];
for (const m of unary) ops.push({ name: m, run: (L, s) => s.a[m]() });
const withVec = ['copy', 'add', 'sub', 'multiply', 'divide', 'min', 'max', 'dot', 'equals'];
for (const m of withVec) ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
const withScalar = ['setScalar', 'setX', 'setY', 'setZ', 'setW', 'addScalar', 'subScalar', 'multiplyScalar', 'divideScalar', 'setLength'];
for (const m of withScalar) ops.push({ name: m, run: (L, s, r) => s.a[m](r.num()) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num(), r.num()) },
  { name: 'copyVector3', run: (L, s, r) => s.a.copy(new L.V3(r.num(), r.num(), r.num())) },
  { name: 'setComponent', run: (L, s, r) => s.a.setComponent(anyIndex(r), r.num()) },
  { name: 'getComponent', run: (L, s, r) => s.a.getComponent(anyIndex(r)) },
  { name: 'addVectors', run: (L, s) => s.a.addVectors(s.b, s.c) },
  { name: 'subVectors', run: (L, s) => s.a.subVectors(s.c, s.b) },
  { name: 'addScaledVector', run: (L, s, r) => s.a.addScaledVector(s.b, r.num()) },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'setAxisAngleFromQuaternion', run: (L, s, r) => s.a.setAxisAngleFromQuaternion(quat(L, r)) },
  { name: 'setAxisAngleFromRotationMatrix', run: (L, s, r) => s.a.setAxisAngleFromRotationMatrix(rotation(L, r)) },
  { name: 'setAxisAngleFromRandomMatrix', run: (L, s, r) => s.a.setAxisAngleFromRotationMatrix(m4(L, r)) },
  { name: 'setFromMatrixPosition', run: (L, s, r) => s.a.setFromMatrixPosition(m4(L, r)) },
  { name: 'clamp', run: (L, s) => s.a.clamp(s.b, s.c) },
  { name: 'clampScalar', run: (L, s, r) => s.a.clampScalar(r.num(), r.num()) },
  { name: 'clampLength', run: (L, s, r) => s.a.clampLength(r.num(), r.num()) },
  { name: 'lerp', run: (L, s, r) => s.a.lerp(s.b, r.num()) },
  { name: 'lerpVectors', run: (L, s, r) => s.a.lerpVectors(s.b, s.c, r.num()) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(arr(r, 5), r.int(3)) },
  { name: 'fromArray0', run: (L, s, r) => s.a.fromArray(arr(r, 4)) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'fromBufferAttribute', run: (L, s, r) => s.a.fromBufferAttribute(attr(r), 0) },
  { name: 'widthHeight', run: (L, s, r) => { s.a.width = r.num(); s.a.height = r.num(); return s.a.width + s.a.height; } },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c]; } },
);

const n = differential({
  title: 'Vector4', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: V(L, r), b: V(L, r), c: V(L, r) }; s.objects = [s.a, s.b, s.c]; return s; },
});

function seeded(fn) {
  const orig = Math.random; let k = 0;
  Math.random = () => ((k = (k * 1103515245 + 12345) % 2147483648) / 2147483648);
  try { return fn(); } finally { Math.random = orig; }
}
const a = seeded(() => [...new U().random()]), b = seeded(() => [...new lil.Vector4().random()]);
if (a.join() !== b.join()) throw new Error(`Vector4.random: ${a} vs ${b}`);
const d = [new U(), new lil.Vector4()].map((v) => [v.x, v.y, v.z, v.w, v.isVector4, new v.constructor(1, 2).w]);
if (d[0].join() !== d[1].join()) throw new Error(`Vector4 defaults ${d[0]} vs ${d[1]}`);

const P = (C) => Object.getOwnPropertyNames(C.prototype).sort().join();
if (P(U) !== P(lil.Vector4)) throw new Error(`Vector4 prototype members differ:\n${P(U)}\n${P(lil.Vector4)}`);
for (const k of [...Object.getOwnPropertyNames(U.prototype), Symbol.iterator]) {
  const a = Object.getOwnPropertyDescriptor(U.prototype, k), b = Object.getOwnPropertyDescriptor(lil.Vector4.prototype, k);
  for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`Vector4.prototype.${String(k)} ${f}`);
  if (typeof a.get !== typeof b.get || typeof a.set !== typeof b.set) throw new Error(`Vector4.prototype.${String(k)} accessor`);
  if (typeof a.value === 'function' && a.value.length !== b.value.length) throw new Error(`Vector4.prototype.${String(k)}.length ${a.value.length} vs ${b.value.length}`);
}
const S = (C) => Object.getOwnPropertyNames(C).sort().join();
if (S(U) !== S(lil.Vector4)) throw new Error(`Vector4 static members differ: ${S(U)} vs ${S(lil.Vector4)}`);
if (U.length !== lil.Vector4.length || U.name !== lil.Vector4.name) throw new Error('Vector4 constructor shape');
console.log(`Vector4: ${n} differential steps equal`);
