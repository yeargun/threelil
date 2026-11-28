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

const attribute = (r) => {
  const count = r.int(5), d = arr(r, count * 3);
  return { count, getX: (i) => d[i * 3], getY: (i) => d[i * 3 + 1], getZ: (i) => d[i * 3 + 2] };
};
// Fake Object3D trees: every dynamic call is logged, so call order and arguments are compared too.
const object = (L, r, log, depth = 0) => {
  const o = { matrixWorld: m4(L, r), children: [] };
  o.updateWorldMatrix = (a, b) => log.push(['updateWorldMatrix', a, b]);
  const kind = r.int(6);
  if (kind > 0) {
    const pos = r.next() < 0.85 ? attribute(r) : undefined;
    const g = { boundingBox: r.next() < 0.5 ? null : box3(L, r) };
    g.getAttribute = (name) => { log.push(['getAttribute', name]); return pos; };
    g.computeBoundingBox = () => { log.push(['geometry.computeBoundingBox']); g.boundingBox = pos ? new L.Box3().setFromBufferAttribute(pos) : new L.Box3(); };
    o.geometry = g;
    if (kind === 2) { o.isMesh = true; o.getVertexPosition = (i, v) => { log.push(['getVertexPosition', i]); return v.set(pos.getX(i) * 2, pos.getY(i), pos.getZ(i) + 1); }; }
    if (kind === 3) { o.isInstancedMesh = true; o.boundingBox = r.next() < 0.5 ? null : box3(L, r); o.computeBoundingBox = () => { log.push(['computeBoundingBox']); o.boundingBox = box3(L, r); }; }
    if (kind === 4) o.isBatchedMesh = r.pick([true, 1]);
  }
  if (depth < 2) for (let i = r.int(3); i > 0; i--) o.children.push(object(L, r, log, depth + 1));
  return o;
};

const ops = [];
for (const m of ['makeEmpty', 'isEmpty', 'clone', 'toJSON'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['copy', 'equals', 'containsBox', 'intersectsBox', 'intersect', 'union'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
for (const m of ['getCenter', 'getSize'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.t) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(V(L, r), V(L, r)) },
  { name: 'setFromArray', run: (L, s, r) => s.a.setFromArray(arr(r, r.int(12))) },
  { name: 'setFromBufferAttribute', run: (L, s, r) => s.a.setFromBufferAttribute(attribute(r)) },
  { name: 'setFromPoints', run: (L, s, r) => s.a.setFromPoints(points3(L, r)) },
  { name: 'setFromCenterAndSize', run: (L, s, r) => s.a.setFromCenterAndSize(V(L, r), V(L, r)) },
  { name: 'setFromObject', run: (L, s, r) => s.a.setFromObject(object(L, r, s.log), r.pick([undefined, true, false, 1])) },
  { name: 'expandByObject', run: (L, s, r) => s.a.expandByObject(object(L, r, s.log), r.pick([undefined, true, false])) },
  { name: 'expandByPoint', run: (L, s, r) => s.a.expandByPoint(V(L, r)) },
  { name: 'expandByVector', run: (L, s, r) => s.a.expandByVector(V(L, r)) },
  { name: 'expandByScalar', run: (L, s, r) => s.a.expandByScalar(n(r)) },
  { name: 'containsPoint', run: (L, s, r) => s.a.containsPoint(V(L, r)) },
  { name: 'containsBoxRandom', run: (L, s, r) => s.a.containsBox(box3(L, r)) },
  { name: 'getParameter', run: (L, s, r) => s.a.getParameter(V(L, r), s.t) },
  { name: 'intersectsBoxRandom', run: (L, s, r) => s.a.intersectsBox(box3(L, r)) },
  { name: 'intersectsSphere', run: (L, s, r) => s.a.intersectsSphere(sphere(L, r)) },
  { name: 'intersectsPlane', run: (L, s, r) => s.a.intersectsPlane(plane(L, r)) },
  { name: 'intersectsTriangle', run: (L, s, r) => s.a.intersectsTriangle(tri(L, r)) },
  { name: 'intersectsTriangleNear', run: (L, s, r) => { const c = s.a.getCenter(new L.V()); return s.a.intersectsTriangle({ a: c.clone().add(V(L, r)), b: c.clone().add(V(L, r)), c: r.next() < 0.2 ? c.clone() : c.clone().add(V(L, r)) }); } },
  { name: 'clampPoint', run: (L, s, r) => s.a.clampPoint(V(L, r), s.t) },
  { name: 'distanceToPoint', run: (L, s, r) => s.a.distanceToPoint(V(L, r)) },
  { name: 'getBoundingSphere', run: (L, s, r) => s.a.getBoundingSphere(sphere(L, r)) },
  { name: 'unionRandom', run: (L, s, r) => s.a.union(box3(L, r)) },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'translate', run: (L, s, r) => s.a.translate(V(L, r)) },
  { name: 'fromJSON', run: (L, s, r) => s.a.fromJSON(r.next() < 0.5 ? s.b.toJSON() : { min: arr(r, 3), max: arr(r, 3) }) },
  { name: 'cloneShape', run: (L, s) => { const c = s.a.clone(); return [c.isBox3, c instanceof L.Box3, Object.keys(c)]; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b, s.t, s.log]; } },
);

const steps = differential({
  title: 'Box3', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { a: box3(L, r), b: box3(L, r), t: new L.V(), log: [] };
    s.objects = [s.a, s.b, s.t, s.log];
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
shape('Box3', UL.Box3, LL.Box3);
console.log(`Box3: ${steps} differential steps equal`);
