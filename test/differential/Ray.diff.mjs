import { differential } from './harness.mjs';
import { shape } from './interpolant-common.mjs';
import { Ray as U } from '../../vendor/three/src/math/Ray.js';
import { Vector3 as UV3 } from '../../vendor/three/src/math/Vector3.js';
import { Matrix4 as UM4 } from '../../vendor/three/src/math/Matrix4.js';
import { Plane as UP } from '../../vendor/three/src/math/Plane.js';
import { Sphere as US } from '../../vendor/three/src/math/Sphere.js';
import { Box3 as UB } from '../../vendor/three/src/math/Box3.js';
import * as lil from '../../dist/three.module.js';

const UL = { R: U, V3: UV3, M4: UM4, P: UP, S: US, B: UB };
const LL = { R: lil.Ray, V3: lil.Vector3, M4: lil.Matrix4, P: lil.Plane, S: lil.Sphere, B: lil.Box3 };

const coord = (r) => (r.next() < 0.05 ? r.num() : r.next() < 0.15 ? r.int(3) - 1 : (r.next() - 0.5) * 4);
const v3 = (L, r) => new L.V3(coord(r), coord(r), coord(r));
const dir = (L, r) => { const u = r.next(); if (u < 0.1) return new L.V3(r.int(3) - 1, r.int(3) - 1, r.int(3) - 1); const v = v3(L, r); return u < 0.8 ? v.normalize() : v; };
const box = (L, r) => { const a = v3(L, r), b = v3(L, r); return r.next() < 0.1 ? new L.B() : new L.B(a.clone().min(b), a.max(b)); };
const sphere = (L, r) => new L.S(v3(L, r), r.next() < 0.1 ? -1 : r.next() < 0.1 ? 0 : r.next() * 3);
const plane = (L, r) => { const p = new L.P(dir(L, r), coord(r)); return p; };
// A point along or near the ray, so hits are frequent.
const near = (L, s, r) => new L.V3().copy(s.ray.origin).addScaledVector(s.ray.direction, (r.next() - 0.2) * 5).add(new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).multiplyScalar(r.next() < 0.3 ? 0 : 1));

const ops = [
  { name: 'set', run: (L, s, r) => s.ray.set(v3(L, r), dir(L, r)) },
  { name: 'copy', run: (L, s, r) => s.ray.copy(new L.R(v3(L, r), dir(L, r))) },
  { name: 'at', run: (L, s, r) => s.ray.at(coord(r), s.v) },
  { name: 'lookAt', run: (L, s, r) => s.ray.lookAt(v3(L, r)) },
  { name: 'recast', run: (L, s, r) => s.ray.recast(coord(r)) },
  { name: 'closestPointToPoint', run: (L, s, r) => s.ray.closestPointToPoint(r.next() < 0.5 ? near(L, s, r) : v3(L, r), s.v) },
  { name: 'distanceToPoint', run: (L, s, r) => s.ray.distanceToPoint(r.next() < 0.5 ? near(L, s, r) : v3(L, r)) },
  { name: 'distanceSqToPoint', run: (L, s, r) => s.ray.distanceSqToPoint(r.next() < 0.5 ? near(L, s, r) : v3(L, r)) },
  { name: 'distanceSqToSegment', run: (L, s, r) => { const a = r.next() < 0.5 ? near(L, s, r) : v3(L, r); const b = r.next() < 0.1 ? a.clone().addScaledVector(s.ray.direction, coord(r)) : r.next() < 0.5 ? near(L, s, r) : v3(L, r); const pr = r.next() < 0.5 ? new L.V3() : r.pick([undefined, null, 0]); const ps = r.next() < 0.5 ? new L.V3() : undefined; s.objects[2] = pr; s.objects[3] = ps; return s.ray.distanceSqToSegment(a, b, pr, ps); } },
  { name: 'intersectSphere', run: (L, s, r) => s.ray.intersectSphere(sphere(L, r), s.v) },
  { name: 'intersectSphereNear', run: (L, s, r) => s.ray.intersectSphere(new L.S(near(L, s, r), r.next() * 2), s.v) },
  { name: 'intersectsSphere', run: (L, s, r) => s.ray.intersectsSphere(r.next() < 0.5 ? sphere(L, r) : new L.S(near(L, s, r), r.next() * 2)) },
  { name: 'distanceToPlane', run: (L, s, r) => s.ray.distanceToPlane(plane(L, r)) },
  { name: 'distanceToPlaneParallel', run: (L, s, r) => { const p = new L.P().setFromNormalAndCoplanarPoint(new L.V3(0, 1, 0), r.next() < 0.5 ? s.ray.origin : v3(L, r)); s.ray.direction.set(r.next() - 0.5, 0, r.next() - 0.5); return s.ray.distanceToPlane(p); } },
  { name: 'intersectPlane', run: (L, s, r) => s.ray.intersectPlane(plane(L, r), s.v) },
  { name: 'intersectsPlane', run: (L, s, r) => s.ray.intersectsPlane(plane(L, r)) },
  { name: 'intersectBox', run: (L, s, r) => s.ray.intersectBox(box(L, r), s.v) },
  { name: 'intersectBoxAround', run: (L, s, r) => { const c = near(L, s, r); const e = r.next(); return s.ray.intersectBox(new L.B(c.clone().subScalar(e), c.clone().addScalar(e)), s.v); } },
  { name: 'intersectsBox', run: (L, s, r) => s.ray.intersectsBox(box(L, r)) },
  { name: 'intersectTriangle', run: (L, s, r) => { const a = near(L, s, r), b = r.next() < 0.1 ? a.clone() : near(L, s, r), c = near(L, s, r); return s.ray.intersectTriangle(a, b, c, r.pick([true, false, 0, 1, undefined]), s.v); } },
  { name: 'intersectTriangleRandom', run: (L, s, r) => s.ray.intersectTriangle(v3(L, r), v3(L, r), v3(L, r), r.next() < 0.5, s.v) },
  { name: 'applyMatrix4', run: (L, s, r) => { const m = new L.M4(); for (let k = 0; k < 16; k++) if (r.next() < 0.5) m.elements[k] = coord(r); return s.ray.applyMatrix4(m); } },
  { name: 'equals', run: (L, s, r) => s.ray.equals(r.next() < 0.5 ? s.ray.clone() : new L.R(v3(L, r), dir(L, r))) },
  { name: 'clone', run: (L, s) => s.ray.clone() },
];
const n = differential({
  title: 'Ray', upstream: UL, threelil: LL, ops, length: 16,
  setup: (L, r) => { const s = { ray: new L.R(v3(L, r), dir(L, r)), v: v3(L, r) }; s.objects = [s.ray, s.v, null, null]; return s; },
});
shape('Ray', U, lil.Ray);
if (Object.keys(new U()).join() !== Object.keys(new lil.Ray()).join()) throw new Error('instance keys');
class Sub extends lil.Ray {}
if (!(new Sub().clone() instanceof Sub)) throw new Error('clone subclass');
console.log(`Ray: ${n} differential steps equal`);
