// CurvePath, Path, Shape, ShapePath: random drawing commands and queries through upstream and threelil, every
// result and the objects' state compared exactly (Object.is on every number), class shapes, JSON round trips,
// toShapes on nested/overlapping/degenerate sub-paths under both fill rules, plain-JS subclasses.
// Math.random is reseeded from the op stream before every op, so Shape uuids match on both sides.
import { differential, assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as V2 from '../../vendor/three/src/math/Vector2.js';
import * as V3 from '../../vendor/three/src/math/Vector3.js';
import * as C from '../../vendor/three/src/extras/core/Curve.js';
import * as K from '../../vendor/three/src/extras/curves/Curves.js';
import * as CP from '../../vendor/three/src/extras/core/CurvePath.js';
import * as P from '../../vendor/three/src/extras/core/Path.js';
import * as S from '../../vendor/three/src/extras/core/Shape.js';
import * as SP from '../../vendor/three/src/extras/core/ShapePath.js';
import * as lil from '../../dist/three.module.js';

const upstream = { ...V2, ...V3, ...C, ...K, ...CP, ...P, ...S, ...SP };
const names = ['CurvePath', 'Path', 'Shape', 'ShapePath'];
for (const n of names) shape(n, upstream[n], lil[n]);

const consoleCap = captureConsole();
const realRandom = Math.random;
const seeded = (seed) => { const g = rng(seed); return g.next; };

const coord = (r) => (r.next() < 0.04 ? r.num() : r.next() < 0.3 ? Math.round((r.next() - 0.5) * 20) : (r.next() - 0.5) * 20);
const angle = (r) => (r.next() < 0.1 ? r.pick([0, -0, Math.PI, 2 * Math.PI, -2 * Math.PI, 1e-17, NaN]) : (r.next() - 0.5) * 20);
const param = (r) => (r.next() < 0.1 ? r.pick([0, 1, -0, 0.5, NaN, -0.25, 1.5, 1e-9, 1 - 1e-12]) : r.next());
const pts2 = (L, r, n) => { const a = []; for (let i = 0; i < n; i++) a.push(new L.Vector2(coord(r), coord(r))); return a; };
const partial = (args, r) => args.slice(0, r.next() < 0.8 ? args.length : r.int(args.length + 1));

// One drawing command on a Path-like target (Path, Shape, or ShapePath where it has the method).
function draw(L, p, r, shapePath) {
  const k = r.int(shapePath ? 6 : 12);
  switch (k) {
    case 0: return p.moveTo(coord(r), coord(r));
    case 1: case 2: return p.lineTo(coord(r), coord(r));
    case 3: return p.quadraticCurveTo(coord(r), coord(r), coord(r), coord(r));
    case 4: return p.bezierCurveTo(coord(r), coord(r), coord(r), coord(r), coord(r), coord(r));
    case 5: return p.splineThru(pts2(L, r, 1 + r.int(5)));
    case 6: return p.arc(...partial([coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false, undefined])], r));
    case 7: return p.absarc(...partial([coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false, undefined])], r));
    case 8: return p.ellipse(...partial([coord(r), coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false]), r.next() < 0.5 ? 0 : angle(r)], r));
    case 9: return p.absellipse(...partial([coord(r), coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false]), r.next() < 0.5 ? 0 : angle(r)], r));
    case 10: return p.setFromPoints(pts2(L, r, 1 + r.int(6)));
    default: return p.closePath();
  }
}

// A CurvePath holds curves of one dimension (a 2D/3D mix closes with a LineCurve holding a Vector3, which
// threelil's typed Vector2 fields serialise with two coordinates: a documented deviation).
function makeCurve(L, r, dim = r.next() < 0.5 ? 2 : 3) {
  switch (dim === 2 ? r.pick([0, 2, 3]) : r.pick([1, 4])) {
    case 0: return new L.LineCurve(new L.Vector2(coord(r), coord(r)), new L.Vector2(coord(r), coord(r)));
    case 1: return new L.LineCurve3(new L.Vector3(coord(r), coord(r), coord(r)), new L.Vector3(coord(r), coord(r), coord(r)));
    case 2: return new L.EllipseCurve(coord(r), coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false]));
    case 3: return new L.SplineCurve(pts2(L, r, 1 + r.int(6)));
    default: return new L.CubicBezierCurve3(...[0, 1, 2, 3].map(() => new L.Vector3(coord(r), coord(r), coord(r))));
  }
}

function makePath(L, r) {
  const k = r.int(4);
  const p = k === 0 ? new L.CurvePath() : k === 1 ? new L.Path(r.next() < 0.5 ? pts2(L, r, 1 + r.int(6)) : undefined)
    : new L.Shape(r.next() < 0.5 ? pts2(L, r, 1 + r.int(6)) : undefined);
  if (k === 0) { p.dim = r.next() < 0.5 ? 2 : 3; for (let i = 0, n = r.int(5); i < n; i++) p.add(makeCurve(L, r, p.dim)); } else {
    for (let i = 0, n = r.int(8); i < n; i++) { try { draw(L, p, r, false); } catch (e) { p.errors = (p.errors || 0) + 1; } }
  }
  return p;
}

const target = (L, s, r) => (r.next() < 0.6 ? undefined : r.next() < 0.5 ? new L.Vector2() : new L.Vector3());
const isPath = (p) => p.isPath || p.currentPoint !== undefined;

const ops = [
  { name: 'draw', run: (L, s, r) => (isPath(s.p) ? draw(L, s.p, r, false) : s.p.add(makeCurve(L, r, s.p.dim))) },
  { name: 'draw2', run: (L, s, r) => (isPath(s.p) ? draw(L, s.p, r, false) : s.p.closePath()) },
  { name: 'add', run: (L, s, r) => s.p.add(makeCurve(L, r, s.p.dim ?? 2)) },
  { name: 'getPoint', run: (L, s, r) => s.p.getPoint(param(r), target(L, s, r)) },
  { name: 'getPointAt', run: (L, s, r) => s.p.getPointAt(param(r), target(L, s, r)) },
  { name: 'getPoints', run: (L, s, r) => s.p.getPoints(r.next() < 0.3 ? undefined : r.int(20)) },
  { name: 'getSpacedPoints', run: (L, s, r) => s.p.getSpacedPoints(r.next() < 0.3 ? undefined : r.int(30)) },
  { name: 'getLength', run: (L, s) => s.p.getLength() },
  { name: 'getLengths', run: (L, s, r) => s.p.getLengths(r.next() < 0.5 ? undefined : 1 + r.int(40)) },
  { name: 'getCurveLengths', run: (L, s) => s.p.getCurveLengths() },
  { name: 'updateArcLengths', run: (L, s) => s.p.updateArcLengths() },
  { name: 'getUtoTmapping', run: (L, s, r) => s.p.getUtoTmapping(param(r)) },
  { name: 'getTangent', run: (L, s, r) => s.p.getTangent(param(r), target(L, s, r)) },
  { name: 'getTangentAt', run: (L, s, r) => s.p.getTangentAt(param(r), target(L, s, r)) },
  { name: 'autoClose', run: (L, s, r) => { s.p.autoClose = r.pick([true, false, 1, 0]); } },
  { name: 'holes', run: (L, s, r) => { if (s.p.holes) s.p.holes.push(makePath(L, r)); return s.p.holes && s.p.getPointsHoles(r.int(10)); } },
  { name: 'extract', run: (L, s, r) => s.p.extractPoints && s.p.extractPoints(r.next() < 0.3 ? undefined : r.int(10)) },
  { name: 'clone', run: (L, s) => s.p.clone() },
  { name: 'json', run: (L, s) => { const j = s.p.toJSON(); const c = new s.p.constructor().fromJSON(JSON.parse(JSON.stringify(j))); return [j, c, c.getPoints(3)]; } },
  { name: 'copy', run: (L, s, r) => { const o = makePath(L, r); if (o.constructor === s.p.constructor) { s.p.copy(o); if (o.dim) s.p.dim = o.dim; } return s.p; } },
  { name: 'replace', run: (L, s, r) => { s.p = makePath(L, r); s.objects.p = s.p; } },
];

// ShapePath: sub-paths that nest, overlap, touch and degenerate, both orientations.
function subPath(L, sp, r) {
  const cx = Math.round((r.next() - 0.5) * 8), cy = Math.round((r.next() - 0.5) * 8);
  const size = r.pick([0.5, 1, 2, 3, 4, 6, 8, 0]) * (r.next() < 0.5 ? 1 : 1 + r.next());
  const cw = r.next() < 0.5;
  switch (r.int(6)) {
    case 0: case 1: { // rectangle
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      if (cw) c.reverse();
      sp.moveTo(cx + c[0][0] * size, cy + c[0][1] * size);
      for (let i = 1; i < 4; i++) sp.lineTo(cx + c[i][0] * size, cy + c[i][1] * size);
      if (r.next() < 0.5) sp.lineTo(cx + c[0][0] * size, cy + c[0][1] * size);
      return;
    }
    case 2: { // circle-ish via quadratic curves
      sp.moveTo(cx + size, cy);
      const s = cw ? -1 : 1;
      sp.quadraticCurveTo(cx + size, cy + s * size, cx, cy + s * size);
      sp.quadraticCurveTo(cx - size, cy + s * size, cx - size, cy);
      sp.quadraticCurveTo(cx - size, cy - s * size, cx, cy - s * size);
      sp.quadraticCurveTo(cx + size, cy - s * size, cx + size, cy);
      return;
    }
    case 3: { // concave star (bounding-box centre can be outside: C shape)
      sp.moveTo(cx - size, cy - size);
      const pts = [[size, -size], [size, -size * 0.5], [-size * 0.5, -size * 0.5], [-size * 0.5, size * 0.5], [size, size * 0.5], [size, size], [-size, size]];
      if (cw) pts.reverse();
      for (const [x, y] of pts) sp.lineTo(cx + x, cy + y);
      return;
    }
    case 4: { // random polygon / scribble
      sp.moveTo(cx + coord(r) / 3, cy + coord(r) / 3);
      for (let i = 0, n = r.int(7); i < n; i++) sp.lineTo(cx + coord(r) / 3, cy + coord(r) / 3);
      return;
    }
    default: { // bezier / spline lobe
      sp.moveTo(cx, cy);
      sp.bezierCurveTo(cx + size, cy + size * 2, cx + size * 2, cy - size, cx, cy);
      if (r.next() < 0.3) sp.splineThru(pts2(L, r, 2 + r.int(3)));
    }
  }
}

function makeShapePath(L, r) {
  const sp = new L.ShapePath();
  for (let i = 0, n = r.int(7); i < n; i++) subPath(L, sp, r);
  const k = r.int(6);
  if (k === 0) sp.userData.style = { fillRule: 'evenodd' };
  else if (k === 1) sp.userData.style = { fillRule: r.pick(['nonzero', '', 'winding', 7, null]) };
  else if (k === 2) sp.userData.style = r.pick([null, 0, {}]);
  return sp;
}

const shapeOps = [
  { name: 'toShapes', run: (L, s) => s.p.toShapes() },
  { name: 'sub', run: (L, s, r) => subPath(L, s.p, r) },
  { name: 'cmd', run: (L, s, r) => draw(L, s.p, r, true) },
  { name: 'rule', run: (L, s, r) => { s.p.userData.style = { fillRule: r.pick(['evenodd', 'nonzero', 'bogus']) }; } },
  { name: 'shapesPoints', run: (L, s, r) => s.p.toShapes().map((sh) => sh.extractPoints(r.int(6))) },
  { name: 'replace', run: (L, s, r) => { s.p = makeShapePath(L, r); s.objects.p = s.p; } },
];

const logs = { up: [], lil: [] };
const wrap = (list) => list.map((op) => ({
  name: op.name,
  run: (L, s, r) => {
    Math.random = seeded(Math.floor(r.next() * 2 ** 32));
    try { return consoleCap.run(L === upstream ? logs.up : logs.lil, () => op.run(L, s, r)); } finally { Math.random = realRandom; }
  },
}));
const seededSetup = (make) => (L, r) => {
  Math.random = seeded(Math.floor(r.next() * 2 ** 32));
  try { const p = make(L, r); return { p, objects: { p }, self: p }; } finally { Math.random = realRandom; }
};

let count = 0;
count += differential({ title: 'Paths', upstream, threelil: lil, setup: seededSetup(makePath), ops: wrap(ops), sequences: 2500, length: 14, seed: 11 });
count += differential({ title: 'ShapePath', upstream, threelil: lil, setup: seededSetup(makeShapePath), ops: wrap(shapeOps), sequences: 2500, length: 8, seed: 12 });
assertSame(logs.up, logs.lil, 'console');

// Plain-JS subclasses and user curves inside paths.
function subclassRun(L) {
  class Wobble extends L.Curve {
    getPoint(t, target = new L.Vector2()) { return target.set(t * 4, Math.sin(t * 9)); }
  }
  class MyPath extends L.Path {
    lineTo(x, y) { this.count = (this.count || 0) + 1; return super.lineTo(x, y); }
  }
  const p = new MyPath([new L.Vector2(0, 0), new L.Vector2(1, 0), new L.Vector2(1, 1)]);
  p.curves.push(new Wobble());
  p.absarc(5, 5, 1, 0, Math.PI, false);
  const sp = new L.ShapePath();
  sp.moveTo(0, 0); sp.lineTo(4, 0); sp.lineTo(4, 4); sp.lineTo(0, 4);
  sp.moveTo(1, 1); sp.lineTo(1, 3); sp.lineTo(3, 3); sp.lineTo(3, 1);
  const shapes = sp.toShapes();
  return [p.count, p.getPoints(), p.getSpacedPoints(9), p.getLength(), p.getTangentAt(0.3), p.toJSON(),
    p instanceof L.CurvePath, shapes.length, shapes[0].holes.length, shapes[0].extractPoints(2)];
}
Math.random = seeded(3);
const subUp = subclassRun(upstream);
Math.random = seeded(3);
const subLil = subclassRun(lil);
Math.random = realRandom;
assertSame(subUp, subLil, 'subclasses');
consoleCap.restore();
console.log(`Paths: ${names.length} class shapes, ${count} random operations, subclasses: equal`);
