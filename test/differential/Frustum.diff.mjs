import { differential } from './harness.mjs';
import { shape } from './interpolant-common.mjs';
import { Frustum as U } from '../../vendor/three/src/math/Frustum.js';
import { FrustumArray as UA } from '../../vendor/three/src/math/FrustumArray.js';
import { Vector2 as UV2 } from '../../vendor/three/src/math/Vector2.js';
import { Vector3 as UV3 } from '../../vendor/three/src/math/Vector3.js';
import { Matrix4 as UM4 } from '../../vendor/three/src/math/Matrix4.js';
import { Plane as UP } from '../../vendor/three/src/math/Plane.js';
import { Sphere as US } from '../../vendor/three/src/math/Sphere.js';
import { Box3 as UB } from '../../vendor/three/src/math/Box3.js';
import * as lil from '../../dist/three.module.js';

const UL = { F: U, FA: UA, V2: UV2, V3: UV3, M4: UM4, P: UP, S: US, B: UB };
const LL = { F: lil.Frustum, FA: lil.FrustumArray, V2: lil.Vector2, V3: lil.Vector3, M4: lil.Matrix4, P: lil.Plane, S: lil.Sphere, B: lil.Box3 };

const coord = (r) => (r.next() < 0.05 ? r.num() : r.next() < 0.1 ? r.int(3) - 1 : (r.next() - 0.5) * 6);
const v3 = (L, r) => new L.V3(coord(r), coord(r), coord(r));
const cs = (r) => (r.next() < 0.9 ? r.pick([2000, 2001, undefined]) : r.pick([0, '2000', null]));
const proj = (L, r) => {
  const m = new L.M4(); const u = r.next(); const c = r.pick([2000, 2001]); const rev = r.next() < 0.3;
  const n = 0.1 + r.next(), f = n + 1 + r.next() * 50, w = 0.2 + r.next();
  if (u < 0.4) m.makePerspective(-w, w * (0.5 + r.next()), w, -w, n, f, c, rev);
  else if (u < 0.7) m.makeOrthographic(-w * 3, w * 3, w * 3, -w * 3, n, f, c, rev);
  else for (let k = 0; k < 16; k++) m.elements[k] = coord(r);
  if (r.next() < 0.5) { const t = new L.M4().makeTranslation(coord(r), coord(r), coord(r)); m.multiply(t); }
  return m;
};
const sphere = (L, r) => new L.S(v3(L, r), r.next() < 0.1 ? -1 : r.next() * 3);
const box = (L, r) => { const a = v3(L, r), b = v3(L, r); return r.next() < 0.1 ? new L.B() : new L.B(a.clone().min(b), a.max(b)); };
const mw = (L, r) => new L.M4().makeTranslation(coord(r), coord(r), coord(r)).scale(new L.V3(0.5 + r.next(), 0.5 + r.next(), 0.5 + r.next()));
const object = (L, r, log) => {
  const k = r.int(4); const bs = () => (r.next() < 0.5 ? sphere(L, r) : null);
  const compute = function () { log.push('compute'); this.boundingSphere = new L.S(new L.V3(1, 2, 3), 2); };
  if (k === 0) return { boundingSphere: bs(), computeBoundingSphere: compute, matrixWorld: mw(L, r) };
  return { geometry: { boundingSphere: bs(), computeBoundingSphere: compute }, matrixWorld: mw(L, r) };
};
const sprite = (L, r) => ({ center: new L.V2(r.next(), r.next()), matrixWorld: mw(L, r) });
const camera = (L, r) => { const projectionMatrix = proj(L, r); const matrixWorldInverse = r.next() < 0.5 ? new L.M4() : mw(L, r); return { projectionMatrix, matrixWorldInverse, coordinateSystem: r.pick([2000, 2001, undefined]), reversedDepth: r.pick([true, false, undefined, 0]) }; };

const ops = [
  { name: 'setFromProjectionMatrix', run: (L, s, r) => s.f.setFromProjectionMatrix(proj(L, r), cs(r), r.pick([undefined, true, false, 1, 0])) },
  { name: 'set', run: (L, s, r) => s.f.set(...Array.from({ length: 6 }, () => new L.P(v3(L, r).normalize(), coord(r)))) },
  { name: 'copy', run: (L, s, r) => s.f.copy(new L.F().setFromProjectionMatrix(proj(L, r))) },
  { name: 'clone', run: (L, s) => s.f.clone() },
  { name: 'intersectsObject', run: (L, s, r) => { const o = object(L, r, s.log); s.objects[3] = o; return s.f.intersectsObject(o); } },
  { name: 'intersectsSprite', run: (L, s, r) => s.f.intersectsSprite(sprite(L, r)) },
  { name: 'intersectsSphere', run: (L, s, r) => s.f.intersectsSphere(sphere(L, r)) },
  { name: 'intersectsBox', run: (L, s, r) => s.f.intersectsBox(box(L, r)) },
  { name: 'containsPoint', run: (L, s, r) => s.f.containsPoint(v3(L, r)) },
  { name: 'arraySetFromArrayCamera', run: (L, s, r) => s.a.setFromArrayCamera({ cameras: Array.from({ length: r.int(4) }, () => camera(L, r)) }) },
  { name: 'arrayGetFrustum', run: (L, s, r) => s.a.getFrustum(r.int(4)) },
  { name: 'arrayIntersectsObject', run: (L, s, r) => s.a.intersectsObject(object(L, r, s.log)) },
  { name: 'arrayIntersectsSprite', run: (L, s, r) => s.a.intersectsSprite(sprite(L, r)) },
  { name: 'arrayIntersectsSphere', run: (L, s, r) => s.a.intersectsSphere(sphere(L, r)) },
  { name: 'arrayIntersectsBox', run: (L, s, r) => s.a.intersectsBox(box(L, r)) },
  { name: 'arrayContainsPoint', run: (L, s, r) => s.a.containsPoint(v3(L, r)) },
  { name: 'arrayCopy', run: (L, s, r) => { const b = new L.FA(); b.coordinateSystem = r.pick([2000, 2001]); b.setFromArrayCamera({ cameras: Array.from({ length: r.int(4) }, () => camera(L, r)) }); return s.a.copy(b); } },
  { name: 'arrayClone', run: (L, s) => s.a.clone() },
];
const n = differential({
  title: 'Frustum', upstream: UL, threelil: LL, ops: ops.filter((o) => !o.name.startsWith('array')), length: 16,
  setup: (L, r) => { const s = { f: new L.F(), a: new L.FA(), log: [] }; s.objects = [s.f, s.a, s.log, null]; return s; },
});
shape('Frustum', U, lil.Frustum);
for (const [A, B] of [[U, lil.Frustum], [UA, lil.FrustumArray]]) if (Object.keys(new A()).join() !== Object.keys(new B()).join()) throw new Error('instance keys');
class Sub extends lil.Frustum {}
if (!(new Sub().clone() instanceof Sub)) throw new Error('clone subclass');
console.log(`Frustum: ${n} differential steps equal`);
