// ShapeGeometry and ExtrudeGeometry through upstream and threelil, each side on its own classes.
// Shapes: random outlines from lineTo/quadratic/bezier/spline/absarc/absellipse, either winding, with holes of
// either winding, explicit closing points (duplicate end point), exact and near (< 1e-10 scaled) repeats,
// degenerate ones (empty, one or two points, collinear spikes), big and tiny coordinates; one shape or an array.
// Extrude options: steps/depth/bevel values including 0, fractional, negative, NaN, bevelEnabled truthy and
// falsy values, extrudePath (each side's 3D curves, closed CatmullRom), a user UVGenerator that records its
// arguments. Every attribute compared with Object.is element by element, plus index, groups, parameters,
// clone/copy/toJSON/fromJSON round trips, thrown errors, JS subclasses.
import { assertSame, rng } from './harness.mjs';
import { shape as classShape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.js';
import * as lil from '../../dist/three.module.js';

const names = ['ShapeGeometry', 'ExtrudeGeometry'];
for (const n of names) classShape(n, up[n], lil[n]);

const realRandom = Math.random;
const seeded = (seed) => rng(seed).next;
const r = rng(20261128);

function attr(a) {
  if (a === null || a === undefined) return a;
  return {
    ctor: a.constructor.name, array: a.array.constructor.name, values: Array.from(a.array), itemSize: a.itemSize,
    count: a.count, normalized: a.normalized, usage: a.usage, version: a.version, name: a.name, keys: Object.keys(a).join(),
  };
}
const uuids = (s) => Array.isArray(s) ? s.map((x) => x && x.uuid) : s && s.uuid;
function digest(g) {
  const attributes = {};
  for (const k of Object.keys(g.attributes)) attributes[k] = attr(g.attributes[k]);
  const p = g.parameters ? { ...g.parameters, shapes: uuids(g.parameters.shapes) } : undefined;
  if (p && p.options) {
    p.options = { ...p.options };
    if (p.options.extrudePath) p.options.extrudePath = p.options.extrudePath.toJSON();
    if (p.options.UVGenerator) p.options.UVGenerator = 'gen';
  }
  return {
    keys: Object.keys(g).join(), ctor: g.constructor.name, type: g.type, uuid: g.uuid, parameters: p,
    index: attr(g.index), attributes, groups: g.groups, drawRange: g.drawRange,
  };
}

// coordinates: mostly grid values (exact repeats likely), some near repeats and special magnitudes
function coord(scale) {
  const u = r.next();
  if (u < 0.04) return r.pick([0, -0, 1e-12, 1e8, -1e8, 1e-300]);
  if (u < 0.5) return Math.round((r.next() - 0.5) * 8) / 2 * scale;
  return (r.next() - 0.5) * 4 * scale;
}

// An outline as replayable ops on a Path/Shape.
function outlineOps(scale, holeOf) {
  const ops = [];
  const cx = holeOf ? holeOf[0] : 0, cy = holeOf ? holeOf[1] : 0;
  const kind = r.int(10);
  if (kind === 0) { // circle / ellipse
    const rad = (0.2 + r.next()) * scale, cw = r.next() < 0.5;
    if (r.next() < 0.5) ops.push(['absarc', cx, cy, rad, 0, Math.PI * 2, cw]);
    else ops.push(['absellipse', cx, cy, rad, rad * (0.3 + r.next()), 0, Math.PI * 2, cw, r.next()]);
    return ops;
  }
  if (kind === 1) { // rectangle, either winding, sometimes explicitly closed
    const w = (0.3 + r.next()) * scale, h = (0.3 + r.next()) * scale;
    const pts = [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]];
    if (r.next() < 0.5) pts.reverse();
    if (r.next() < 0.5) pts.push(pts[0].slice());
    ops.push(['moveTo', ...pts[0]]);
    for (const p of pts.slice(1)) ops.push(['lineTo', ...p]);
    return ops;
  }
  if (kind === 2) { // degenerate
    const n = r.int(4);
    const p = [coord(scale), coord(scale)];
    ops.push(['moveTo', ...p]);
    for (let i = 0; i < n; i++) ops.push(['lineTo', ...(r.next() < 0.4 ? p : [p[0] + (r.next() < 0.5 ? 0 : 1e-12), p[1] + i])]);
    return ops;
  }
  // random polygon with curves
  const n = 3 + r.int(7);
  const start = [cx + coord(scale), cy + coord(scale)];
  ops.push(['moveTo', ...start]);
  let last = start;
  for (let i = 0; i < n; i++) {
    const p = r.next() < 0.1 ? last.slice() : r.next() < 0.05 ? [last[0] + 1e-11, last[1]] : [cx + coord(scale), cy + coord(scale)];
    const c = r.next();
    if (c < 0.6) ops.push(['lineTo', ...p]);
    else if (c < 0.75) ops.push(['quadraticCurveTo', cx + coord(scale), cy + coord(scale), ...p]);
    else if (c < 0.9) ops.push(['bezierCurveTo', cx + coord(scale), cy + coord(scale), cx + coord(scale), cy + coord(scale), ...p]);
    else ops.push(['splineThru', [[cx + coord(scale), cy + coord(scale)], p]]);
    last = p;
  }
  if (r.next() < 0.3) ops.push(['lineTo', ...start]);
  if (r.next() < 0.2) ops.push(['closePath']);
  return ops;
}

function replay(L, target, ops) {
  for (const [m, ...a] of ops) {
    if (m === 'splineThru') target.splineThru(a[0].map(([x, y]) => new L.Vector2(x, y)));
    else target[m](...a);
  }
  return target;
}

function shapeDesc() {
  const scale = r.next() < 0.1 ? r.pick([1e-6, 1e6]) : 1 + r.next() * 3;
  const outer = outlineOps(scale, null);
  const holes = [];
  const nh = r.next() < 0.5 ? r.int(3) : 0;
  for (let h = 0; h < nh; h++) {
    const hs = scale * 0.2;
    holes.push(outlineOps(hs, [(r.next() - 0.5) * scale, (r.next() - 0.5) * scale]));
  }
  // sometimes a Shape built from points directly
  const direct = r.next() < 0.1 ? Array.from({ length: r.int(6) }, () => [coord(scale), coord(scale)]) : null;
  return (L) => {
    const s = direct ? new L.Shape(direct.map(([x, y]) => new L.Vector2(x, y))) : replay(L, new L.Shape(), outer);
    for (const h of holes) s.holes.push(replay(L, new L.Path(), h));
    return s;
  };
}

function shapesArg() {
  const u = r.next();
  if (u < 0.05) return () => undefined;
  if (u < 0.6) { const s = shapeDesc(); return (L) => s(L); }
  const list = Array.from({ length: r.int(4) }, shapeDesc);
  return (L) => list.map((s) => s(L));
}

const pickNum = (normal, special) => r.next() < 0.2 ? r.pick(special) : normal();

function curve3() {
  const pts = Array.from({ length: 2 + r.int(5) }, () => [(r.next() - 0.5) * 10, (r.next() - 0.5) * 10, (r.next() - 0.5) * 10]);
  const kind = r.int(3);
  const V = (L, p) => new L.Vector3(...p);
  if (kind === 0) { const closed = r.next() < 0.3; return (L) => new L.CatmullRomCurve3(pts.map((p) => V(L, p)), closed); }
  if (kind === 1) return (L) => new L.LineCurve3(V(L, pts[0]), V(L, pts[1]));
  return (L) => new L.QuadraticBezierCurve3(V(L, pts[0]), V(L, pts[1]), V(L, pts[pts.length - 1]));
}

function optionsArg() {
  if (r.next() < 0.1) return () => [];
  const o = {};
  const set = (k, f) => { if (r.next() < 0.5) o[k] = f(); };
  set('curveSegments', () => pickNum(() => 1 + r.int(16), [0, 1, 0.5, 2.5, -1, NaN]));
  set('steps', () => pickNum(() => 1 + r.int(4), [0, 0.5, 1.5, 2.5, -1, NaN]));
  set('depth', () => pickNum(() => r.next() * 5, [0, -1, -0, NaN, 1e6]));
  set('bevelEnabled', () => r.pick([true, false, true, 0, 1, null, 'yes', '']));
  set('bevelThickness', () => pickNum(() => r.next(), [0, -0.5, NaN]));
  set('bevelSize', () => pickNum(() => r.next() * 0.5, [0, -0.2, NaN]));
  set('bevelOffset', () => pickNum(() => (r.next() - 0.5) * 0.2, [0, -0, 0.5]));
  set('bevelSegments', () => pickNum(() => r.int(6), [0, 1, 1.5, 2.25, -1, NaN]));
  const path = r.next() < 0.15 ? curve3() : null;
  const gen = r.next() < 0.1;
  return (L, log) => {
    const opt = { ...o };
    if (path) opt.extrudePath = path(L);
    if (gen) {
      opt.UVGenerator = {
        generateTopUV(g, v, a, b, c) {
          log.push(['top', g === undefined ? 'g?' : g.type, v.length, a, b, c, v[a * 3], v[c * 3 + 2]]);
          return [new L.Vector2(v[a * 3], 1), new L.Vector2(a, v[b * 3 + 1]), new L.Vector2(v[c * 3 + 2], c)];
        },
        generateSideWallUV(g, v, a, b, c, d) {
          log.push(['side', v.length, a, b, c, d, v[d * 3 + 2]]);
          return [new L.Vector2(v[a * 3], v[b * 3]), new L.Vector2(b, c), new L.Vector2(v[c * 3 + 1], d), new L.Vector2(d, v[a * 3 + 2])];
        },
      };
    }
    return [opt];
  };
}

function argsFor(name) {
  const s = shapesArg();
  if (name === 'ShapeGeometry') {
    const seg = pickNum(() => 1 + r.int(16), [0, 1, 0.5, 2.5, -1, NaN, undefined]);
    const cut = r.next() < 0.8 ? 2 : r.int(3);
    return (L) => [s(L), seg].slice(0, cut);
  }
  const o = optionsArg();
  return (L, log) => [s(L), ...o(L, log)];
}

function build(L, name, args, seed) {
  Math.random = seeded(seed);
  const log = [];
  try { const g = new L[name](...args(L, log)); return { g, log }; } catch (e) { return { error: e.constructor.name, message: e.message, log }; } finally { Math.random = realRandom; }
}

let count = 0, thrown = 0;
const N = 3000;
for (let i = 0; i < N; i++) {
  const name = names[i % names.length];
  const args = argsFor(name);
  const where = `${name} #${i}`;
  const ra = build(up, name, args, i), rb = build(lil, name, args, i);
  if (ra.error !== undefined || rb.error !== undefined) {
    assertSame(ra, rb, `${where} throws`);
    thrown++; count++;
    continue;
  }
  const ga = ra.g, gb = rb.g;
  assertSame([digest(ga), ra.log], [digest(gb), rb.log], `${where} built`);
  const step = r.int(3);
  if (step === 0) {
    Math.random = seeded(i + 1e6); const ya = ga.clone(); Math.random = seeded(i + 1e6); const yb = gb.clone(); Math.random = realRandom;
    assertSame(digest(ya), digest(yb), `${where} clone`);
  } else if (step === 1) {
    if (ga.parameters.options && ga.parameters.options.UVGenerator) { count++; continue; }
    const ja = ga.toJSON(), jb = gb.toJSON();
    assertSame(ja, jb, `${where} toJSON`);
    const shapesOf = (g) => {
      const m = {};
      for (const s of [].concat(g.parameters.shapes)) if (s) m[s.uuid] = s;
      return m;
    };
    let ya, yb;
    Math.random = seeded(i + 2e6);
    try { ya = digest(up[name].fromJSON(ga.toJSON(), shapesOf(ga))); } catch (e) { ya = e.constructor.name; }
    Math.random = seeded(i + 2e6);
    try { yb = digest(lil[name].fromJSON(gb.toJSON(), shapesOf(gb))); } catch (e) { yb = e.constructor.name; }
    Math.random = realRandom;
    assertSame(ya, yb, `${where} fromJSON`);
  } else {
    Math.random = seeded(i + 3e6);
    const a2 = new up.BufferGeometry(), ca = new up[name]();
    Math.random = seeded(i + 3e6);
    const b2 = new lil.BufferGeometry(), cb = new lil[name]();
    Math.random = realRandom;
    ca.copy(ga); cb.copy(gb); a2.copy(ga); b2.copy(gb);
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
      addGroup(s, c, m) { log.push(['addGroup', s, c, m]); return super.addGroup(s, c, m); }
      computeVertexNormals() { log.push(['normals']); return super.computeVertexNormals(); }
    }
    Math.random = seeded(7);
    const s1 = new L.Shape().absarc(0, 0, 2, 0, Math.PI * 2, false);
    s1.holes.push(new L.Path().absarc(0.5, 0, 0.5, 0, Math.PI * 2, true));
    const g = new Sub([s1, new L.Shape([new L.Vector2(0, 0), new L.Vector2(1, 0), new L.Vector2(0, 1)])]);
    Math.random = realRandom;
    return { log, d: digest(g), isSub: g instanceof Sub, isBG: g instanceof L.BufferGeometry };
  };
  assertSame(run(up), run(lil), `${name} subclass`);
  count++;
}
assertSame([up.ShapeGeometry.fromJSON.name, up.ShapeGeometry.fromJSON.length, up.ShapeGeometry.length, up.ExtrudeGeometry.fromJSON.length, up.ExtrudeGeometry.length],
  [lil.ShapeGeometry.fromJSON.name, lil.ShapeGeometry.fromJSON.length, lil.ShapeGeometry.length, lil.ExtrudeGeometry.fromJSON.length, lil.ExtrudeGeometry.length], 'statics');

console.log(`geometries-shapes: ${count} cases equal (${thrown} throwing; Shape, Extrude; attributes bit for bit)`);
