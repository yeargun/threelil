// Curve and the ten curve classes: random curves (special numbers included) through upstream and threelil,
// every public method's result and the curve's state compared exactly (Object.is on every number), class
// shapes, JSON round trips, plain-JS subclasses of Curve, and upstream's CatmullRomCurve3 module state.
import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as V2 from '../../vendor/three/src/math/Vector2.js';
import * as V3 from '../../vendor/three/src/math/Vector3.js';
import * as C from '../../vendor/three/src/extras/core/Curve.js';
import * as K from '../../vendor/three/src/extras/curves/Curves.js';
import * as lil from '../../dist/three.module.js';

const upstream = { ...V2, ...V3, ...C, ...K };
const names = ['Curve', 'ArcCurve', 'CatmullRomCurve3', 'CubicBezierCurve', 'CubicBezierCurve3', 'EllipseCurve',
  'LineCurve', 'LineCurve3', 'QuadraticBezierCurve', 'QuadraticBezierCurve3', 'SplineCurve'];
for (const n of names) shape(n, upstream[n], lil[n]);

const consoleCap = captureConsole();

// Mostly well-behaved numbers, sometimes special ones (NaN, ±0, ±Infinity, huge).
const coord = (r) => (r.next() < 0.08 ? r.num() : (r.next() - 0.5) * 20);
const v2 = (L, r) => new L.Vector2(coord(r), coord(r));
const v3 = (L, r) => new L.Vector3(coord(r), coord(r), coord(r));
// Angles: upstream's EllipseCurve wraps deltaAngle with while loops (±1e300 never ends), so finite ones.
const angle = (r) => (r.next() < 0.1 ? r.pick([0, -0, Math.PI, 2 * Math.PI, -2 * Math.PI, 4 * Math.PI, 1e-17, NaN]) : (r.next() - 0.5) * 40);
const param = (r) => (r.next() < 0.1 ? r.pick([0, 1, -0, 0.5, NaN, -0.25, 1.5, 1e-9, 1 - 1e-12]) : r.next());

function make(L, r) {
  const k = r.int(10);
  switch (k) {
    case 0: { // EllipseCurve, all or some arguments
      const args = [coord(r), coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false, 1, undefined]), r.next() < 0.5 ? 0 : r.num()];
      return new L.EllipseCurve(...args.slice(0, r.int(9)));
    }
    case 1: {
      const args = [coord(r), coord(r), coord(r), angle(r), angle(r), r.pick([true, false, undefined])];
      return new L.ArcCurve(...args.slice(0, r.int(7)));
    }
    case 2: return r.next() < 0.2 ? new L.LineCurve() : new L.LineCurve(v2(L, r), v2(L, r));
    case 3: return r.next() < 0.2 ? new L.LineCurve3() : new L.LineCurve3(v3(L, r), v3(L, r));
    case 4: return new L.QuadraticBezierCurve(v2(L, r), v2(L, r), v2(L, r));
    case 5: return new L.QuadraticBezierCurve3(v3(L, r), v3(L, r), v3(L, r));
    case 6: return r.next() < 0.1 ? new L.CubicBezierCurve() : new L.CubicBezierCurve(v2(L, r), v2(L, r), v2(L, r), v2(L, r));
    case 7: return new L.CubicBezierCurve3(v3(L, r), v3(L, r), v3(L, r), v3(L, r));
    case 8: {
      const pts = [];
      for (let i = 0, n = 1 + r.int(12); i < n; i++) pts.push(v2(L, r));
      return new L.SplineCurve(pts);
    }
    default: {
      const pts = [];
      for (let i = 0, n = 2 + r.int(10); i < n; i++) pts.push(v3(L, r));
      const type = r.pick(['centripetal', 'chordal', 'catmullrom', 'other']);
      const args = [pts, r.pick([false, true, 1, 0]), type, r.next() < 0.5 ? 0.5 : r.num()];
      return new L.CatmullRomCurve3(...args.slice(0, 1 + r.int(4)));
    }
  }
}

const is3 = (c) => c.isLineCurve3 || c.isQuadraticBezierCurve3 || c.isCubicBezierCurve3 || c.isCatmullRomCurve3;
const target = (L, s, r) => (r.next() < 0.5 ? undefined : is3(s.curve) ? new L.Vector3() : new L.Vector2());

const ops = [
  { name: 'getPoint', run: (L, s, r) => s.curve.getPoint(param(r), target(L, s, r)) },
  { name: 'getPointAt', run: (L, s, r) => s.curve.getPointAt(param(r), target(L, s, r)) },
  { name: 'getPoints', run: (L, s, r) => s.curve.getPoints(r.next() < 0.3 ? undefined : r.int(30)) },
  { name: 'getSpacedPoints', run: (L, s, r) => s.curve.getSpacedPoints(r.next() < 0.3 ? undefined : r.int(30)) },
  { name: 'getLength', run: (L, s) => s.curve.getLength() },
  { name: 'getLengths', run: (L, s, r) => s.curve.getLengths(r.next() < 0.5 ? undefined : 1 + r.int(60)) },
  { name: 'updateArcLengths', run: (L, s) => s.curve.updateArcLengths() },
  { name: 'arcDivisions', run: (L, s, r) => { s.curve.arcLengthDivisions = 1 + r.int(300); } },
  { name: 'needsUpdate', run: (L, s) => { s.curve.needsUpdate = true; } },
  { name: 'getUtoTmapping', run: (L, s, r) => s.curve.getUtoTmapping(param(r), r.next() < 0.6 ? undefined : r.pick([null, 0, coord(r), r.next() * 5])) },
  { name: 'getTangent', run: (L, s, r) => s.curve.getTangent(param(r), target(L, s, r)) },
  { name: 'getTangentAt', run: (L, s, r) => s.curve.getTangentAt(param(r), target(L, s, r)) },
  { name: 'frenet', run: (L, s, r) => (is3(s.curve) ? s.curve.computeFrenetFrames(1 + r.int(40), r.pick([undefined, true, false, 1])) : null) },
  { name: 'clone', run: (L, s) => s.curve.clone() },
  { name: 'json', run: (L, s) => { const j = s.curve.toJSON(); const c = new s.curve.constructor().fromJSON(JSON.parse(JSON.stringify(j))); return [j, c, c.getPoint(0.3)]; } },
  { name: 'copy', run: (L, s, r) => { const o = make(L, r); if (o.constructor === s.curve.constructor) s.curve.copy(o); return s.curve; } },
  { name: 'replace', run: (L, s, r) => { s.curve = make(L, r); s.objects.curve = s.curve; } },
];

const setup = (L, r) => { const curve = make(L, r); return { curve, objects: { curve }, self: curve }; };
const logs = { up: [], lil: [] };
// The differential driver calls the same op on both sides; console output is captured per side.
let count = 0;
{
  const opsBoth = ops.map((op, i) => ({ name: op.name, run: (L, s, r) => consoleCap.run(L === upstream ? logs.up : logs.lil, () => op.run(L, s, r)) }));
  count += differential({ title: 'Curves', upstream, threelil: lil, setup, ops: opsBoth, sequences: 3000, length: 14, seed: 5 });
}
assertSame(logs.up, logs.lil, 'console');

// Plain-JS subclasses: getPoint (and getLengths) overridden, base methods dispatch to them.
function subclassRun(L) {
  class Helix extends L.Curve {
    constructor(scale = 1) { super(); this.scale = scale; }
    getPoint(t, optionalTarget = new L.Vector3()) {
      const a = t * Math.PI * 6;
      return optionalTarget.set(Math.cos(a) * this.scale, t * 3 * this.scale, Math.sin(a) * this.scale);
    }
  }
  class Wave extends L.Curve {
    getPoint(t, optionalTarget = new L.Vector2()) { return optionalTarget.set(t * 10, Math.sin(t * 7)); }
    getLengths(divisions) { return super.getLengths(divisions === undefined ? 50 : divisions); }
  }
  const h = new Helix(2), w = new Wave();
  const out = [h.getPoints(9), h.getSpacedPoints(13), h.getLength(), h.getTangentAt(0.4), h.getTangent(1),
    h.computeFrenetFrames(24, true), h.computeFrenetFrames(17), h.clone(), h.toJSON(),
    w.getSpacedPoints(7), w.getUtoTmapping(0.3), w.getUtoTmapping(0, 4), w.getTangent(0), w.getLength(), w instanceof L.Curve];
  const plain = [];
  consoleCap.run(plain, () => out.push(new L.Curve().getPoint(0.5), new L.Curve().getPoints(2)));
  out.push(plain);
  return out;
}
assertSame(subclassRun(upstream), subclassRun(lil), 'subclasses');

// Same arc-length cache object returned while valid, renewed after updateArcLengths.
for (const L of [upstream, lil]) {
  const c = new L.CubicBezierCurve3(new L.Vector3(0, 0, 0), new L.Vector3(1, 2, 3), new L.Vector3(4, 0, 1), new L.Vector3(5, 5, 5));
  const a = c.getLengths(); if (c.getLengths() !== a || c.getLengths(10) === a) throw new Error('cache identity');
  c.updateArcLengths(); if (c.getLengths() === a) throw new Error('cache renew');
}
consoleCap.restore();
console.log(`Curves: ${names.length} class shapes, ${count} random operations, subclasses: equal`);
