import { differential } from './harness.mjs';
import * as up2 from '../../vendor/three/src/math/Vector2.js';
import * as up3 from '../../vendor/three/src/math/Vector3.js';
import * as upM3 from '../../vendor/three/src/math/Matrix3.js';
import * as upM4 from '../../vendor/three/src/math/Matrix4.js';
import * as upPl from '../../vendor/three/src/math/Plane.js';
import * as upSp from '../../vendor/three/src/math/Sphere.js';
import * as upB3 from '../../vendor/three/src/math/Box3.js';
import * as upB2 from '../../vendor/three/src/math/Box2.js';
import * as upL3 from '../../vendor/three/src/math/Line3.js';
import * as lil from '../../dist/three.module.js';

const UL = { V2: up2.Vector2, V: up3.Vector3, M3: upM3.Matrix3, M4: upM4.Matrix4, Plane: upPl.Plane, Sphere: upSp.Sphere, Box3: upB3.Box3, Box2: upB2.Box2, Line3: upL3.Line3 };
const LL = { V2: lil.Vector2, V: lil.Vector3, M3: lil.Matrix3, M4: lil.Matrix4, Plane: lil.Plane, Sphere: lil.Sphere, Box3: lil.Box3, Box2: lil.Box2, Line3: lil.Line3 };
// Numbers: mostly small "nice" values (so branches are hit), sometimes the harness's wide/special ones.
const n = (r) => (r.next() < 0.25 ? r.num() : r.next() < 0.3 ? r.int(5) - 2 : r.next() * 4 - 2);
const V = (L, r) => new L.V(n(r), n(r), n(r));
const V2 = (L, r) => new L.V2(n(r), n(r));
const arr = (r, k) => Array.from({ length: k }, () => n(r));
const m4 = (L, r) => {
  const m = new L.M4();
  const k = r.int(3);
  if (k === 0) m.elements = arr(r, 16);
  else if (k === 1) m.makeRotationFromEuler({ x: n(r), y: n(r), z: n(r), order: 'XYZ', isEuler: true }).scale(V(L, r)).setPosition(V(L, r));
  else m.makeTranslation(n(r), n(r), n(r));
  return m;
};
const unit = (L, r) => new L.V(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
const sphere = (L, r) => new L.Sphere(V(L, r), r.next() < 0.15 ? -1 : r.next() < 0.1 ? 0 : Math.abs(n(r)));
const box3 = (L, r) => { if (r.next() < 0.1) return new L.Box3(); const a = V(L, r), b = V(L, r); return r.next() < 0.8 ? new L.Box3(a.clone().min(b), a.clone().max(b)) : new L.Box3(a, b); };
const box2 = (L, r) => { if (r.next() < 0.1) return new L.Box2(); const a = V2(L, r), b = V2(L, r); return r.next() < 0.8 ? new L.Box2(a.clone().min(b), a.clone().max(b)) : new L.Box2(a, b); };
const plane = (L, r) => new L.Plane(r.next() < 0.7 ? unit(L, r) : V(L, r), n(r));
const line = (L, r) => new L.Line3(V(L, r), r.next() < 0.1 ? undefined : V(L, r));
const tri = (L, r) => ({ a: V(L, r), b: V(L, r), c: V(L, r) });
const points3 = (L, r) => Array.from({ length: r.int(6) }, () => V(L, r));
const points2 = (L, r) => Array.from({ length: r.int(6) }, () => V2(L, r));

const ops = [];
for (const m of ['normalize', 'negate', 'clone', 'toJSON'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(V(L, r), n(r)) },
  { name: 'setComponents', run: (L, s, r) => s.a.setComponents(n(r), n(r), n(r), n(r)) },
  { name: 'setFromNormalAndCoplanarPoint', run: (L, s, r) => s.a.setFromNormalAndCoplanarPoint(unit(L, r), V(L, r)) },
  { name: 'setFromCoplanarPoints', run: (L, s, r) => { const a = V(L, r); return s.a.setFromCoplanarPoints(a, V(L, r), r.next() < 0.1 ? a : V(L, r)); } },
  { name: 'distanceToPoint', run: (L, s, r) => s.a.distanceToPoint(V(L, r)) },
  { name: 'distanceToSphere', run: (L, s, r) => s.a.distanceToSphere(sphere(L, r)) },
  { name: 'projectPoint', run: (L, s, r) => s.a.projectPoint(V(L, r), s.t) },
  { name: 'intersectLine', run: (L, s, r) => s.a.intersectLine(line(L, r), s.t, r.pick([undefined, true, false, 1, 0])) },
  { name: 'intersectLineCoplanar', run: (L, s, r) => {
    // line inside the plane (denominator 0, distance 0) or parallel to it.
    const p = s.a.coplanarPoint(new L.V());
    const d = new L.V(n(r), n(r), n(r)); d.sub(s.a.normal.clone().multiplyScalar(d.dot(s.a.normal)));
    const start = r.next() < 0.5 ? p : p.clone().add(s.a.normal);
    return s.a.intersectLine(new L.Line3(start, start.clone().add(d)), s.t);
  } },
  { name: 'intersectsLine', run: (L, s, r) => s.a.intersectsLine(line(L, r)) },
  { name: 'intersectsBox', run: (L, s, r) => s.a.intersectsBox(box3(L, r)) },
  { name: 'intersectsSphere', run: (L, s, r) => s.a.intersectsSphere(sphere(L, r)) },
  { name: 'coplanarPoint', run: (L, s) => s.a.coplanarPoint(s.t) },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'applyMatrix4Normal', run: (L, s, r) => { const m = m4(L, r); return s.a.applyMatrix4(m, r.next() < 0.5 ? new L.M3().getNormalMatrix(m) : new L.M3().set(...arr(r, 9))); } },
  { name: 'applyMatrix4Falsy', run: (L, s, r) => s.a.applyMatrix4(m4(L, r), r.pick([null, 0, false, ''])) },
  { name: 'translate', run: (L, s, r) => s.a.translate(V(L, r)) },
  { name: 'equalsClone', run: (L, s) => s.a.equals(s.a.clone()) },
  { name: 'fromJSON', run: (L, s, r) => s.a.fromJSON(r.next() < 0.5 ? s.b.toJSON() : { normal: arr(r, 3), constant: n(r) }) },
  { name: 'cloneIsPlane', run: (L, s) => { const c = s.a.clone(); return [c.isPlane, c instanceof L.Plane, Object.keys(c)]; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b, s.t]; } },
);

const steps = differential({
  title: 'Plane', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: r.next() < 0.1 ? new L.Plane() : plane(L, r), b: plane(L, r), t: new L.V() };
    s.objects = [s.a, s.b, s.t];
    return s;
  },
});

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
shape('Plane', UL.Plane, LL.Plane);
console.log(`Plane: ${steps} differential steps equal`);
