import { differential } from './harness.mjs';
import * as U3 from '../../vendor/three/src/math/Matrix3.js';
import * as U4 from '../../vendor/three/src/math/Matrix4.js';
import * as UV3 from '../../vendor/three/src/math/Vector3.js';
import * as UV2 from '../../vendor/three/src/math/Vector2.js';
import * as lil from '../../dist/three.module.js';

const lib = (m3, m4, v3, v2) => ({ M: m3.Matrix3, M4: m4.Matrix4, V3: v3.Vector3, V2: v2.Vector2 });
const UL = lib(U3, U4, UV3, UV2), LL = lib(lil, lil, lil, lil);
const nums = (r, n) => Array.from({ length: n }, () => r.num());
const M = (L, r) => r.next() < 0.2 ? new L.M() : new L.M(...nums(r, 9));
const V3 = (L, r) => new L.V3(r.num(), r.num(), r.num());

// Deprecation warnings are part of the behaviour: capture console.warn per call.
let warnings = [];
const realWarn = console.warn;
console.warn = (...a) => { warnings.push(a.join(' ')); };
const warned = (f) => { warnings = []; const y = f(); return { y, w: warnings.join('|') }; };

const ops = [];
for (const m of ['identity', 'clone', 'determinant', 'transpose', 'invert', 'toArray'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'multiply', 'premultiply', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(...nums(r, 9)) },
  { name: 'setPartial', run: (L, s, r) => s.a.set(r.num(), r.num()) },
  { name: 'ctorPartial', run: (L, s, r) => { s.b = new L.M(r.num()); s.objects[1] = s.b; } },
  { name: 'multiplyMatrices', run: (L, s) => s.c.multiplyMatrices(s.a, s.b) },
  { name: 'multiplySelf', run: (L, s) => s.a.multiplyMatrices(s.a, s.a) },
  { name: 'multiplyScalar', run: (L, s, r) => s.a.multiplyScalar(r.num()) },
  { name: 'extractBasis', run: (L, s) => s.a.extractBasis(s.v, s.w, s.u) },
  { name: 'setFromMatrix4', run: (L, s, r) => s.a.setFromMatrix4(new L.M4(...nums(r, 16))) },
  { name: 'getNormalMatrix', run: (L, s, r) => s.a.getNormalMatrix(new L.M4(...nums(r, 16))) },
  { name: 'getNormalMatrixTRS', run: (L, s, r) => s.a.getNormalMatrix(new L.M4().makeRotationX(r.num()).scale(s.v)) },
  { name: 'transposeIntoArray', run: (L, s, r) => { const a = [r.num()]; s.a.transposeIntoArray(a); return a; } },
  { name: 'setUvTransform', run: (L, s, r) => s.a.setUvTransform(...nums(r, 7)) },
  { name: 'scale', run: (L, s, r) => warned(() => s.a.scale(r.num(), r.num())) },
  { name: 'rotate', run: (L, s, r) => warned(() => s.a.rotate(r.num())) },
  { name: 'translate', run: (L, s, r) => warned(() => s.a.translate(r.num(), r.num())) },
  { name: 'makeTranslation', run: (L, s, r) => s.a.makeTranslation(r.num(), r.num()) },
  { name: 'makeTranslationV', run: (L, s, r) => s.a.makeTranslation(new L.V2(r.num(), r.num())) },
  { name: 'makeRotation', run: (L, s, r) => s.a.makeRotation(r.num()) },
  { name: 'makeScale', run: (L, s, r) => s.a.makeScale(r.num(), r.num()) },
  { name: 'equalsSelf', run: (L, s) => s.a.equals(s.a.clone()) },
  { name: 'equalsPlain', run: (L, s) => s.a.equals({ elements: s.a.toArray() }) },
  { name: 'copyPlain', run: (L, s, r) => s.a.copy({ elements: nums(r, 9) }) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(nums(r, 11), r.int(3)) },
  { name: 'fromArrayShort', run: (L, s, r) => s.a.fromArray(nums(r, 4)) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'v2applyMatrix3', run: (L, s, r) => new L.V2(r.num(), r.num()).applyMatrix3(s.a) },
  { name: 'v2applyMatrix3Plain', run: (L, s, r) => new L.V2(r.num(), r.num()).applyMatrix3({ elements: nums(r, 9) }) },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c, s.v, s.w, s.u]; } },
);

const n = differential({
  title: 'Matrix3', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: M(L, r), b: M(L, r), c: M(L, r), v: V3(L, r), w: V3(L, r), u: V3(L, r) };
    s.objects = [s.a, s.b, s.c, s.v, s.w, s.u];
    return s;
  },
});
console.warn = realWarn;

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
shape(U3.Matrix3, lil.Matrix3, 'Matrix3');
class Sub extends lil.Matrix3 {}
if (!(new Sub().clone() instanceof Sub)) throw new Error('Matrix3 clone keeps the subclass (upstream: new this.constructor())');
console.log(`Matrix3: ${n} differential steps equal`);
