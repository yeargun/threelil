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
for (const m of ['distanceSq', 'distance', 'clone'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
for (const m of ['getCenter', 'delta'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.t) });
const clampArg = (r) => r.pick([true, false, undefined, 0, 1, '']);
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(V(L, r), V(L, r)) },
  { name: 'at', run: (L, s, r) => s.a.at(n(r), s.t) },
  { name: 'closestPointToPointParameter', run: (L, s, r) => s.a.closestPointToPointParameter(V(L, r), clampArg(r)) },
  { name: 'closestPointToPoint', run: (L, s, r) => s.a.closestPointToPoint(V(L, r), clampArg(r), s.t) },
  { name: 'distanceSqToLine3', run: (L, s, r) => s.a.distanceSqToLine3(s.b, s.c1, s.c2) },
  { name: 'distanceSqToLine3Random', run: (L, s, r) => s.a.distanceSqToLine3(line(L, r), s.c1, s.c2) },
  { name: 'distanceSqToLine3Default', run: (L, s, r) => s.a.distanceSqToLine3(line(L, r)) },
  { name: 'distanceSqToLine3Degenerate', run: (L, s, r) => { const p = V(L, r); return s.a.distanceSqToLine3(new L.Line3(p, r.next() < 0.5 ? p.clone() : p.clone().addScalar(1e-9)), s.c1, s.c2); } },
  { name: 'distanceSqToLine3Parallel', run: (L, s, r) => { const d = s.a.delta(new L.V()).multiplyScalar(n(r)); const p = V(L, r); return s.a.distanceSqToLine3(new L.Line3(p, p.clone().add(d)), s.c1, s.c2); } },
  { name: 'pointLine', run: (L, s, r) => { const p = V(L, r); s.a.set(p, p); return s.a.distanceSqToLine3(line(L, r), s.c1, s.c2); } },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'cloneShape', run: (L, s) => { const c = s.a.clone(); return [c instanceof L.Line3, Object.keys(c)]; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b, s.t, s.c1, s.c2]; } },
);

const steps = differential({
  title: 'Line3', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: line(L, r), b: line(L, r), t: new L.V(), c1: new L.V(), c2: new L.V() };
    s.objects = [s.a, s.b, s.t, s.c1, s.c2];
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
shape('Line3', UL.Line3, LL.Line3);
console.log(`Line3: ${steps} differential steps equal`);
