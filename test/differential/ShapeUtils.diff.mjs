// ShapeUtils (and the internal Earcut it drives): random contours and holes through upstream and threelil,
// faces, areas and the mutated input arrays compared exactly (Object.is on every number).
import { rng, assertSame } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/extras/ShapeUtils.js';
import * as upV from '../../vendor/three/src/math/Vector2.js';
import * as lil from '../../dist/three.module.js';

const U = up.ShapeUtils, L = lil.ShapeUtils;
const r = rng(11);

// Polygon generators: plain `{x, y}` pairs, turned into Vector2 (upstream's or threelil's) or kept plain.
function ring(n, cx, cy, rad, opts) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (opts.cw ? -1 : 1) * (i / n) * Math.PI * 2;
    let rr = rad * (opts.star && i % 2 ? 0.45 : 1) * (opts.jitter ? 0.6 + r.next() * 0.8 : 1);
    let x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (opts.grid) { x = Math.round(x * opts.grid) / opts.grid; y = Math.round(y * opts.grid) / opts.grid; }
    pts.push({ x, y });
    if (opts.dups && r.next() < 0.1) pts.push({ x, y });
  }
  if (opts.closed) pts.push({ ...pts[0] });
  return pts;
}
function randomRing(cx, cy, rad) {
  const n = r.next() < 0.3 ? 3 + r.int(6) : r.next() < 0.6 ? 8 + r.int(60) : 60 + r.int(400);
  return ring(n, cx, cy, rad, { cw: r.next() < 0.5, star: r.next() < 0.4, jitter: r.next() < 0.6, grid: r.next() < 0.3 ? 1 + r.int(8) : 0, dups: r.next() < 0.2, closed: r.next() < 0.3 });
}
function scribble(n) { // self-intersecting, collinear and degenerate points
  const pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: r.int(12) - 6, y: r.int(12) - 6 });
  return pts;
}
function caseOf(k) {
  const kind = k % 6;
  if (kind === 0) return { contour: randomRing(0, 0, 10), holes: [] };
  if (kind === 1) { // holes inside
    const holes = [];
    for (let h = 0, nh = 1 + r.int(6); h < nh; h++) holes.push(ring(3 + r.int(30), -5 + r.next() * 10, -5 + r.next() * 10, 0.3 + r.next() * 1.5, { cw: r.next() < 0.5, jitter: r.next() < 0.5, grid: r.next() < 0.3 ? 2 : 0, closed: r.next() < 0.3 }));
    return { contour: randomRing(0, 0, 12), holes };
  }
  if (kind === 2) return { contour: scribble(4 + r.int(40)), holes: r.next() < 0.5 ? [] : [scribble(3 + r.int(10)), scribble(3 + r.int(10))] };
  if (kind === 3) { // holes sharing leftmost points (compareXYSlope ties), touching the outline
    const holes = [];
    for (let h = 0; h < 2 + r.int(4); h++) holes.push([{ x: -2, y: 0 }, { x: r.int(4) - 1, y: r.int(5) - 2 }, { x: r.int(4), y: r.int(5) - 2 }]);
    return { contour: [{ x: -2, y: -5 }, { x: 5, y: -5 }, { x: 5, y: 5 }, { x: -2, y: 5 }, { x: -2, y: 0 }], holes };
  }
  if (kind === 4) { // specials in coordinates
    const c = randomRing(0, 0, 5);
    for (const p of c) if (r.next() < 0.05) p.x = r.pick([NaN, -0, 0, Infinity, 1e-300]);
    return { contour: c, holes: r.next() < 0.5 ? [] : [randomRing(0, 0, 1)] };
  }
  // tiny and single-point holes (steiner), 1-2 point contours
  if (r.next() < 0.2) return { contour: scribble(r.int(3)), holes: [] };
  return { contour: randomRing(0, 0, 10), holes: [[{ x: r.next(), y: r.next() }], ring(4, 2, 2, 0.5, {})] };
}
const toVec = (V, pts) => pts.map((p) => new V(p.x, p.y));

let count = 0;
for (let k = 0; k < 6000; k++) {
  const c = caseOf(k);
  const plain = r.next() < 0.2;
  const make = (V) => plain ? { contour: c.contour.map((p) => ({ ...p, equals(o) { return o.x === this.x && o.y === this.y; } })), holes: c.holes.map((h) => h.map((p) => ({ ...p, equals(o) { return o.x === this.x && o.y === this.y; } }))) } : { contour: toVec(V, c.contour), holes: c.holes.map((h) => toVec(V, h)) };
  const a = make(upV.Vector2), b = make(lil.Vector2);
  const where = `case ${k} (kind ${k % 6}, ${c.contour.length} pts, ${c.holes.length} holes)`;
  assertSame(U.area(a.contour), L.area(b.contour), `${where} area`);
  assertSame(U.isClockWise(a.contour), L.isClockWise(b.contour), `${where} isClockWise`);
  let fa, fb, ea, eb;
  try { fa = U.triangulateShape(a.contour, a.holes); } catch (e) { ea = e; }
  try { fb = L.triangulateShape(b.contour, b.holes); } catch (e) { eb = e; }
  if (ea || eb) {
    if (!ea || !eb || ea.message !== eb.message || ea.constructor !== eb.constructor) throw new Error(`${where}: throws ${ea?.message} vs ${eb?.message}`);
  } else {
    assertSame(fa, fb, `${where} faces`);
    if (!Array.isArray(fb) || fb.some((f) => !Array.isArray(f))) throw new Error(`${where}: faces not arrays`);
  }
  assertSame(a.contour.map((p) => [p.x, p.y]), b.contour.map((p) => [p.x, p.y]), `${where} contour after`);
  assertSame(a.holes.map((h) => h.length), b.holes.map((h) => h.length), `${where} holes after`);
  count++;
}
// empty hole: upstream throws reading `list.next`
for (const holes of [[[]], [[{ x: 0, y: 0 }], []]]) {
  const run = (S, V) => { try { return S.triangulateShape(toVec(V, ring(8, 0, 0, 3, {})), holes.map((h) => toVec(V, h))); } catch (e) { return `${e.constructor.name}: ${e.message}`; } };
  assertSame(run(U, upV.Vector2), run(L, lil.Vector2), 'empty hole');
}
// area on odd contours: empty, a missing point (throws), array-likes with fractional or NaN length
{
  const odd = (V) => [[], [new V(1, 2)], [new V(1, 2), undefined, new V(3, 1)], [undefined],
    { length: 2.5, 0: new V(1, 2), 1: new V(4, 1), 1.5: new V(2, 7), 2: new V(5, 5) }, { length: NaN, 0: new V(1, 1) },
    { length: 3, 0: new V(0, 0), 1: new V(2, 0), 2: new V(0, -0) }];
  const run = (S, c) => { try { return [S.area(c), S.isClockWise(c)]; } catch (e) { return `${e.constructor.name}: ${e.message}`; } };
  const ou = odd(upV.Vector2), ol = odd(lil.Vector2);
  for (let i = 0; i < ou.length; i++) assertSame(run(U, ou[i]), run(L, ol[i]), `odd area ${i}`);
}
shape('ShapeUtils', U, L);
for (const k of ['area', 'isClockWise', 'triangulateShape']) if (L[k].length !== U[k].length || L[k].name !== U[k].name) throw new Error(k + ' length/name');
console.log(`ShapeUtils: ${count} shapes triangulated equal`);
