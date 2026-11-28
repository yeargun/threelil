import { differential } from './harness.mjs';
import { shape } from './interpolant-common.mjs';
import { Triangle as U } from '../../vendor/three/src/math/Triangle.js';
import { Vector2 as UV2 } from '../../vendor/three/src/math/Vector2.js';
import { Vector3 as UV3 } from '../../vendor/three/src/math/Vector3.js';
import { Vector4 as UV4 } from '../../vendor/three/src/math/Vector4.js';
import { Plane as UP } from '../../vendor/three/src/math/Plane.js';
import { Box3 as UB } from '../../vendor/three/src/math/Box3.js';
import * as lil from '../../dist/three.module.js';

const UL = { T: U, V2: UV2, V3: UV3, V4: UV4, P: UP, B: UB };
const LL = { T: lil.Triangle, V2: lil.Vector2, V3: lil.Vector3, V4: lil.Vector4, P: lil.Plane, B: lil.Box3 };

const coord = (r) => (r.next() < 0.05 ? r.num() : r.next() < 0.1 ? r.int(3) - 1 : (r.next() - 0.5) * 4);
const v3 = (L, r) => new L.V3(coord(r), coord(r), coord(r));
// Near-plane points and degenerate triangles exercise the voronoi regions and the null paths.
const tri = (L, r) => {
  const a = v3(L, r), b = r.next() < 0.1 ? a.clone() : v3(L, r);
  const c = r.next() < 0.1 ? a.clone().lerp(b, r.next()) : v3(L, r);
  return new L.T(a, b, c);
};
const point = (L, s, r) => {
  const u = r.next();
  if (u < 0.4) { const w = [r.next() * 1.4 - 0.2, r.next() * 1.4 - 0.2]; return new L.V3().copy(s.t.a).multiplyScalar(1 - w[0] - w[1]).addScaledVector(s.t.b, w[0]).addScaledVector(s.t.c, w[1]); }
  if (u < 0.5) return s.t[r.pick(['a', 'b', 'c'])].clone();
  return v3(L, r);
};
const anyVec = (L, r) => { const k = r.int(3); return k === 0 ? new L.V2(coord(r), coord(r)) : k === 1 ? v3(L, r) : new L.V4(coord(r), coord(r), coord(r), coord(r)); };
const attr = (r) => { const d = Array.from({ length: 16 }, () => coord(r)); return { getX: (i) => d[i * 4], getY: (i) => d[i * 4 + 1], getZ: (i) => d[i * 4 + 2], getW: (i) => d[i * 4 + 3] }; };

const ops = [
  { name: 'getNormalStatic', run: (L, s, r) => L.T.getNormal(s.t.a, s.t.b, s.t.c, s.v) },
  { name: 'getBarycoordStatic', run: (L, s, r) => L.T.getBarycoord(point(L, s, r), s.t.a, s.t.b, s.t.c, s.v) },
  { name: 'containsPointStatic', run: (L, s, r) => L.T.containsPoint(point(L, s, r), s.t.a, s.t.b, s.t.c) },
  { name: 'getInterpolationStatic', run: (L, s, r) => { const k = r.int(3); const mk = () => (k === 0 ? new L.V2(coord(r), coord(r)) : k === 1 ? v3(L, r) : new L.V4(coord(r), coord(r), coord(r), coord(r))); const tg = mk(); s.objects[2] = tg; return L.T.getInterpolation(point(L, s, r), s.t.a, s.t.b, s.t.c, mk(), mk(), mk(), tg); } },
  { name: 'getInterpolatedAttribute', run: (L, s, r) => { const tg = anyVec(L, r); s.objects[2] = tg; return L.T.getInterpolatedAttribute(attr(r), r.int(4), r.int(4), r.int(4), v3(L, r), tg); } },
  { name: 'isFrontFacingStatic', run: (L, s, r) => L.T.isFrontFacing(s.t.a, s.t.b, s.t.c, v3(L, r)) },
  { name: 'set', run: (L, s, r) => s.t.set(v3(L, r), v3(L, r), v3(L, r)) },
  { name: 'degenerate', run: (L, s, r) => s.t.set(s.t.a, s.t.a, r.next() < 0.5 ? s.t.a : s.t.b) },
  { name: 'setFromPointsAndIndices', run: (L, s, r) => s.t.setFromPointsAndIndices([v3(L, r), v3(L, r), v3(L, r)], r.int(3), r.int(3), r.int(3)) },
  { name: 'setFromAttributeAndIndices', run: (L, s, r) => s.t.setFromAttributeAndIndices(attr(r), r.int(4), r.int(4), r.int(4)) },
  { name: 'clone', run: (L, s) => s.t.clone() },
  { name: 'copy', run: (L, s, r) => s.t.copy(tri(L, r)) },
  { name: 'getArea', run: (L, s) => s.t.getArea() },
  { name: 'getMidpoint', run: (L, s) => s.t.getMidpoint(s.v) },
  { name: 'getNormal', run: (L, s) => s.t.getNormal(s.v) },
  { name: 'getPlane', run: (L, s) => s.t.getPlane(new L.P()) },
  { name: 'getBarycoord', run: (L, s, r) => s.t.getBarycoord(point(L, s, r), s.v) },
  { name: 'getInterpolation', run: (L, s, r) => s.t.getInterpolation(point(L, s, r), v3(L, r), v3(L, r), v3(L, r), s.v) },
  { name: 'containsPoint', run: (L, s, r) => s.t.containsPoint(point(L, s, r)) },
  { name: 'isFrontFacing', run: (L, s, r) => s.t.isFrontFacing(v3(L, r)) },
  { name: 'intersectsBox', run: (L, s, r) => { const a = v3(L, r), b = v3(L, r); return s.t.intersectsBox(new L.B(a.clone().min(b), a.max(b))); } },
  { name: 'closestPointToPoint', run: (L, s, r) => s.t.closestPointToPoint(point(L, s, r), s.v) },
  { name: 'closestPointFar', run: (L, s, r) => s.t.closestPointToPoint(v3(L, r).multiplyScalar(10), s.v) },
  { name: 'equals', run: (L, s, r) => s.t.equals(r.next() < 0.5 ? s.t.clone() : tri(L, r)) },
  { name: 'plainObjects', run: (L, s, r) => L.T.getBarycoord({ x: coord(r), y: coord(r), z: coord(r) }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, s.v) },
];
const n = differential({
  title: 'Triangle', upstream: UL, threelil: LL, ops, length: 16,
  setup: (L, r) => { const s = { t: tri(L, r), v: v3(L, r) }; s.objects = [s.t, s.v, null]; return s; },
});
shape('Triangle', U, lil.Triangle);
if (Object.keys(new U()).join() !== Object.keys(new lil.Triangle()).join()) throw new Error('instance keys');
class Sub extends lil.Triangle {}
if (!(new Sub().clone() instanceof Sub)) throw new Error('clone subclass');
console.log(`Triangle: ${n} differential steps equal`);
