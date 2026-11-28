// EdgesGeometry, WireframeGeometry, TubeGeometry through upstream and threelil, each side on its own classes.
// Edges/Wireframe sources: built-in geometries (indexed and non-indexed, with groups), and random BufferGeometries
// whose positions repeat exactly, repeat after Edges' 1e-4 rounding, hold -0/NaN/Infinity, and whose indices are
// out of range, fractional or missing (index count not a multiple of 3), with random groups; threshold angles
// including 0, 180, NaN and strings. Tube: each side's curves (CatmullRom with every curve type, Bezier, line,
// a JS curve subclass), segments/radius/radialSegments with fractional, zero, negative, NaN and string values,
// `closed` false/true/undefined/0/null. Every attribute compared with Object.is element by element, plus index,
// groups, parameters, Tube's exposed frames, clone/copy/toJSON/fromJSON round trips and thrown errors.
import { assertSame, rng } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.js';
import * as lil from '../../dist/three.module.js';

const names = ['EdgesGeometry', 'WireframeGeometry', 'TubeGeometry'];
for (const n of names) shape(n, up[n], lil[n]);

const realRandom = Math.random;
const seeded = (seed) => rng(seed).next;

function attr(a) {
  if (a === null || a === undefined) return a;
  return {
    ctor: a.constructor.name, array: a.array.constructor.name, values: Array.from(a.array), itemSize: a.itemSize,
    count: a.count, normalized: a.normalized, usage: a.usage, version: a.version, name: a.name, keys: Object.keys(a).join(),
  };
}
const vec = (v) => v && [v.x, v.y, v.z];
function digest(g) {
  const attributes = {};
  for (const k of Object.keys(g.attributes)) attributes[k] = attr(g.attributes[k]);
  const p = { ...g.parameters };
  if (p.geometry) p.geometry = p.geometry.uuid;
  if (p.path) p.path = p.path.toJSON();
  return {
    keys: Object.keys(g).join(), ctor: g.constructor.name, type: g.type, uuid: g.uuid, parameters: p,
    index: attr(g.index), attributes, groups: g.groups, drawRange: g.drawRange,
    frames: g.tangents ? [g.tangents.map(vec), g.normals.map(vec), g.binormals.map(vec)] : undefined,
  };
}

const r = rng(20261130);
const pickSeg = (hi) => r.next() < 0.2 ? r.pick([0, -0, 1, 0.5, 2.9, -1, NaN, null, '3', '2.5']) : 1 + r.int(hi);

// A source geometry description, built on either side.
function source() {
  const kind = r.int(8);
  if (kind === 0) { const a = [1 + r.next(), 1 + r.next(), 1 + r.next(), 1 + r.int(3), 1 + r.int(3), 1 + r.int(3)]; return (L) => new L.BoxGeometry(...a); }
  if (kind === 1) { const a = [1, 3 + r.int(12), 2 + r.int(10)]; return (L) => new L.SphereGeometry(...a); }
  if (kind === 2) { const a = [1, 0.3, 3 + r.int(8), 3 + r.int(12)]; return (L) => new L.TorusGeometry(...a); }
  if (kind === 3) { const a = [1, r.int(3)]; return (L) => new L.IcosahedronGeometry(...a); }
  if (kind === 4) { const a = [1, 1, 2, 3 + r.int(10), 1 + r.int(3), r.next() < 0.5]; return (L) => new L.CylinderGeometry(...a); }
  // random soup: a small pool of points (exact repeats, near repeats under 1e-4, special values)
  const pool = [];
  const np = 3 + r.int(10);
  for (let k = 0; k < np; k++) {
    const p = [0, 1, 2].map(() => r.next() < 0.1 ? r.pick([0, -0, NaN, Infinity, -Infinity, 1e-5, -1e-5, 0.00005, 1e21]) : Math.round((r.next() - 0.5) * 8) / 2);
    pool.push(p);
    if (r.next() < 0.3) pool.push(p.map((c) => c + (r.next() - 0.5) * 2e-5));
    if (r.next() < 0.2) pool.push(p.map((c) => c === 0 ? -0 : c));
  }
  const nv = 3 * (1 + r.int(12)) + (r.next() < 0.1 ? r.int(3) : 0);
  const pos = [];
  for (let k = 0; k < nv; k++) pos.push(...pool[r.int(pool.length)]);
  const indexed = kind !== 5;
  const ni = indexed ? 3 * (1 + r.int(20)) + (r.next() < 0.1 ? r.int(3) : 0) : 0;
  const index = Array.from({ length: ni }, () => r.next() < 0.03 ? r.pick([nv, nv + 5]) : r.int(nv));
  const groups = [];
  if (r.next() < 0.4) {
    const ng = 1 + r.int(3);
    for (let g = 0; g < ng; g++) groups.push([3 * r.int(5), r.pick([3, 6, 9, Infinity === 0 ? 0 : 12, 100]), g]);
  }
  return (L) => {
    const g = new L.BufferGeometry();
    g.setAttribute('position', new L.Float32BufferAttribute(pos, 3));
    if (indexed) g.setIndex(index);
    for (const [s, c, m] of groups) g.addGroup(s, c, m);
    return g;
  };
}

function curve() {
  const kind = r.int(6);
  const pts = Array.from({ length: 2 + r.int(6) }, () => [0, 1, 2].map(() => (r.next() - 0.5) * 6));
  if (r.next() < 0.05) pts[1] = pts[0].slice();
  const V = (L, p) => new L.Vector3(...p);
  if (kind === 0) {
    const closed = r.next() < 0.3, type = r.pick(['centripetal', 'chordal', 'catmullrom']), t = r.next();
    return (L) => new L.CatmullRomCurve3(pts.map((p) => V(L, p)), closed, type, t);
  }
  if (kind === 1) return (L) => new L.QuadraticBezierCurve3(V(L, pts[0]), V(L, pts[1]), V(L, pts[pts.length - 1]));
  if (kind === 2) return (L) => new L.CubicBezierCurve3(V(L, pts[0]), V(L, pts[1]), V(L, pts[1].map((c) => -c)), V(L, pts[pts.length - 1]));
  if (kind === 3) return (L) => new L.LineCurve3(V(L, pts[0]), V(L, pts[1]));
  if (kind === 4) return () => undefined; // default path
  // a JS curve: a helix
  const k = 1 + r.next() * 3;
  return (L) => {
    class Helix extends L.Curve {
      getPoint(t, target = new L.Vector3()) { return target.set(Math.cos(t * k * 6), t * 4, Math.sin(t * k * 6)); }
    }
    return new Helix();
  };
}

function argsFor(name) {
  if (name === 'TubeGeometry') {
    const c = curve();
    const rest = [pickSeg(40), r.next() < 0.15 ? r.pick([0, -1, NaN, '2', null]) : r.next() * 2, pickSeg(16),
      r.pick([false, true, undefined, 0, null, false])];
    const cut = r.next() < 0.8 ? 5 : r.int(6);
    return (L) => [c(L), ...rest].slice(0, cut);
  }
  const s = r.next() < 0.03 ? null : source();
  if (name === 'WireframeGeometry') return (L) => [s ? s(L) : undefined];
  const angle = r.next() < 0.3 ? r.pick([0, 180, 90, 1, 30, NaN, '45', undefined, -10, 360]) : r.next() * 60;
  return (L) => [s ? s(L) : undefined, angle];
}

function build(L, name, args, seed) {
  Math.random = seeded(seed);
  try { return new L[name](...args(L)); } catch (e) { return { error: e.constructor.name, message: e.message }; } finally { Math.random = realRandom; }
}

let count = 0, thrown = 0;
const N = 2400;
for (let i = 0; i < N; i++) {
  const name = names[i % names.length];
  const args = argsFor(name);
  const where = `${name} #${i} ${JSON.stringify(args(up).slice(1))}`;
  const ga = build(up, name, args, i), gb = build(lil, name, args, i);
  if (ga.error !== undefined || gb.error !== undefined) {
    assertSame(ga, gb, `${where} throws`);
    thrown++; count++;
    continue;
  }
  assertSame(digest(ga), digest(gb), `${where} built`);
  const step = r.int(3);
  if (step === 0) {
    Math.random = seeded(i + 1e6); const ya = ga.clone(); Math.random = seeded(i + 1e6); const yb = gb.clone(); Math.random = realRandom;
    assertSame(digest(ya), digest(yb), `${where} clone`);
  } else if (step === 1) {
    assertSame(ga.toJSON(), gb.toJSON(), `${where} toJSON`);
    if (name === 'TubeGeometry') {
      let ya, yb;
      try { ya = digest(up[name].fromJSON(ga.toJSON())); } catch (e) { ya = e.constructor.name; }
      try { yb = digest(lil[name].fromJSON(gb.toJSON())); } catch (e) { yb = e.constructor.name; }
      if (typeof ya === 'object') ya.uuid = yb.uuid = 'u';
      assertSame(ya, yb, `${where} fromJSON`);
    }
  } else {
    const a2 = new up.BufferGeometry(), b2 = new lil.BufferGeometry();
    const ca = new up[name](), cb = new lil[name]();
    ca.uuid = cb.uuid = 'c';
    ca.copy(ga); cb.copy(gb); a2.copy(ga); b2.copy(gb);
    a2.uuid = b2.uuid = 'b';
    assertSame([digest(ca), digest(a2)], [digest(cb), digest(b2)], `${where} copy`);
  }
  count++;
}

// JS subclasses: calls on `this` during construction.
for (const name of names) {
  const run = (L) => {
    const log = [];
    class Sub extends L[name] {
      setIndex(index) { log.push(['setIndex', Array.isArray(index), index && index.array && index.array.constructor.name]); return super.setIndex(index); }
      setAttribute(n, a) { log.push(['setAttribute', n, a.constructor.name, a.itemSize, a.array.length]); return super.setAttribute(n, a); }
    }
    Math.random = seeded(7);
    const g = new Sub(name === 'TubeGeometry' ? undefined : new L.TorusGeometry(1, 0.4, 6, 9));
    Math.random = realRandom;
    return { log, d: digest(g), isSub: g instanceof Sub, isBG: g instanceof L.BufferGeometry };
  };
  assertSame(run(up), run(lil), `${name} subclass`);
  count++;
}
assertSame([up.TubeGeometry.fromJSON.name, up.TubeGeometry.fromJSON.length, up.TubeGeometry.length, up.EdgesGeometry.length, up.WireframeGeometry.length],
  [lil.TubeGeometry.fromJSON.name, lil.TubeGeometry.fromJSON.length, lil.TubeGeometry.length, lil.EdgesGeometry.length, lil.WireframeGeometry.length], 'statics');

console.log(`geometries-derived: ${count} cases equal (${thrown} throwing; Edges, Wireframe, Tube; attributes bit for bit)`);
