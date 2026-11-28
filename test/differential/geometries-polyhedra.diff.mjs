// LatheGeometry, CapsuleGeometry, PolyhedronGeometry, TetrahedronGeometry, OctahedronGeometry, IcosahedronGeometry,
// DodecahedronGeometry: random parameters (degenerate, NaN, Infinity, negative, fractional, null, numeric strings,
// partial argument lists; Lathe profiles of Vector2s and plain objects; Polyhedron vertex/index arrays with
// out-of-range, fractional and missing indices; integer, fractional, negative and string `detail`) through
// upstream and threelil; every attribute array compared element by element with Object.is (float32 bits, -0 and
// NaN included), its array type, itemSize, normalized, count; index type and values; groups, parameters,
// drawRange; thrown errors (type and message); clone/copy/toJSON/fromJSON round trips; JS subclasses see
// upstream's calls on `this`. Math.random is reseeded before every construction so uuids match.
import { assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as BG from '../../vendor/three/src/core/BufferGeometry.js';
import { Vector2 as V2 } from '../../vendor/three/src/math/Vector2.js';
import { LatheGeometry } from '../../vendor/three/src/geometries/LatheGeometry.js';
import { CapsuleGeometry } from '../../vendor/three/src/geometries/CapsuleGeometry.js';
import { PolyhedronGeometry } from '../../vendor/three/src/geometries/PolyhedronGeometry.js';
import { TetrahedronGeometry } from '../../vendor/three/src/geometries/TetrahedronGeometry.js';
import { OctahedronGeometry } from '../../vendor/three/src/geometries/OctahedronGeometry.js';
import { IcosahedronGeometry } from '../../vendor/three/src/geometries/IcosahedronGeometry.js';
import { DodecahedronGeometry } from '../../vendor/three/src/geometries/DodecahedronGeometry.js';
import * as lil from '../../dist/three.module.js';

const upstream = { ...BG, Vector2: V2, LatheGeometry, CapsuleGeometry, PolyhedronGeometry, TetrahedronGeometry, OctahedronGeometry, IcosahedronGeometry, DodecahedronGeometry };
const names = ['LatheGeometry', 'CapsuleGeometry', 'PolyhedronGeometry', 'TetrahedronGeometry', 'OctahedronGeometry', 'IcosahedronGeometry', 'DodecahedronGeometry'];
for (const n of names) shape(n, upstream[n], lil[n]);

const consoleCap = captureConsole();
const realRandom = Math.random;
const seeded = (seed) => rng(seed).next;

function attr(a) {
  if (a === null || a === undefined) return a;
  return {
    ctor: a.constructor.name, array: a.array.constructor.name, values: Array.from(a.array), itemSize: a.itemSize,
    count: a.count, normalized: a.normalized, usage: a.usage, version: a.version, name: a.name, keys: Object.keys(a).join(),
  };
}
function digest(g) {
  const attributes = {};
  for (const k of Object.keys(g.attributes)) attributes[k] = attr(g.attributes[k]);
  return {
    keys: Object.keys(g).join(), ctor: g.constructor.name, type: g.type, uuid: g.uuid, parameters: g.parameters,
    index: attr(g.index), attributes, groups: g.groups, drawRange: g.drawRange, morph: Object.keys(g.morphAttributes),
    boundingBox: g.boundingBox, boundingSphere: g.boundingSphere,
  };
}

const r = rng(20261129);
const dim = () => r.next() < 0.15 ? r.pick([0, -0, NaN, Infinity, -Infinity, undefined, null, '2', -3, 1e-300, 1e300]) : (r.next() - 0.3) * 20;
const seg = (hi) => r.next() < 0.2 ? r.pick([0, -0, 1, 0.5, 2.9, -1, -2.5, NaN, undefined, null, '3', '1.5', 'x']) : 1 + r.int(hi);
const ang = () => r.next() < 0.2 ? r.pick([0, -0, NaN, Math.PI, 2 * Math.PI, -Math.PI, 1e-9, undefined, 7, 100]) : (r.next() - 0.25) * 8;
const angN = () => r.next() < 0.2 ? r.pick([0, -0, NaN, Math.PI, -Math.PI, 1e-9, undefined, 7]) : (r.next() - 0.25) * 8;
const partial = (args) => args.slice(0, r.next() < 0.7 ? args.length : r.int(args.length + 1));
const coord = () => r.next() < 0.08 ? r.pick([0, -0, NaN, Infinity, -Infinity, 1e300, '1.5', null]) : (r.next() - 0.4) * 4;
const detail = (hi) => r.next() < 0.3 ? r.pick([0, -0, 0.5, 1.5, 2.7, 1.2, 3.6, -1, -0.5, -3, NaN, undefined, null, '1', '0', true, 2]) : r.int(hi);
// Lathe profile: Vector2s (each side's own class) or plain objects; 0, 1 (throws), or more points; holes
function profile(L) {
  const n = r.next() < 0.1 ? r.pick([0, 1, 2]) : 2 + r.int(14);
  const pts = [];
  for (let k = 0; k < n; k++) {
    const x = r.next() < 0.9 ? Math.abs(coord()) : coord(), y = coord();
    pts.push([x, y]);
  }
  const plain = r.next() < 0.3, hole = r.next() < 0.03 ? r.int(n + 1) : -1;
  return (L) => pts.map(([x, y], k) => k === hole ? undefined : plain ? { x, y } : new L.Vector2(x, y));
}
function polyArrays() {
  const nv = 1 + r.int(12), ni = r.next() < 0.1 ? r.int(10) : 3 * (1 + r.int(8));
  // no numeric strings: upstream's lerp concatenates them (docs/design/geometry.md)
  const vertices = Array.from({ length: nv * 3 }, () => { const c = coord(); return typeof c === 'string' ? 1.5 : c; });
  const indices = Array.from({ length: ni }, () => r.next() < 0.05 ? r.pick([nv, -1, 0.5, undefined, '1', NaN]) : r.int(nv));
  return [vertices, indices];
}
// args(L): per-side argument lists (Lathe points are each side's Vector2)
function argsFor(name, big) {
  if (name === 'LatheGeometry') {
    const p = r.next() < 0.1 ? null : profile();
    const rest = [big ? 3000 : seg(40), angN(), ang()];
    const cut = r.next() < 0.7 ? 4 : r.int(5);
    return (L) => [p ? p(L) : undefined, ...rest].slice(0, cut);
  }
  if (name === 'CapsuleGeometry') {
    const a = partial([dim(), dim(), big ? 120 : seg(10), big ? 200 : seg(24), big ? 50 : seg(4)]);
    return () => a;
  }
  if (name === 'PolyhedronGeometry') {
    const [v, i] = polyArrays();
    const a = partial([v, i, dim(), big ? 40 : detail(5)]);
    return () => a.map((x) => Array.isArray(x) ? x.slice() : x);
  }
  const a = partial([dim(), big ? 60 : detail(6)]);
  return () => a;
}

function build(L, name, args, seed) {
  Math.random = seeded(seed);
  try { return new L[name](...args(L)); } catch (e) { return { error: e.constructor.name, message: e.message }; } finally { Math.random = realRandom; }
}
const show = (x) => Array.isArray(x) ? `[${x.length}]` : String(x);

let count = 0, thrown = 0;
const N = 3500;
for (let i = 0; i < N; i++) {
  const name = names[i % names.length];
  const big = i % 700 >= 7 && i % 700 < 14;
  const args = argsFor(name, big);
  const where = `${name}(${args(upstream).map(show).join(', ')}) #${i}`;
  const ga = build(upstream, name, args, i), gb = build(lil, name, args, i);
  if (ga.error !== undefined || gb.error !== undefined) {
    assertSame(ga, gb, `${where} throws`);
    thrown++; count++;
    continue;
  }
  assertSame(digest(ga), digest(gb), `${where} built`);
  // round trips
  const step = r.int(4);
  let ya, yb;
  if (step === 0) {
    Math.random = seeded(i + 1e6); ya = ga.clone(); Math.random = seeded(i + 1e6); yb = gb.clone(); Math.random = realRandom;
    assertSame(digest(ya), digest(yb), `${where} clone`);
    if (ya.parameters === ga.parameters || (yb.parameters === gb.parameters)) throw new Error(`${where} clone shares parameters`);
  } else if (step === 1) {
    ya = upstream[name].fromJSON(ga.toJSON()); yb = lil[name].fromJSON(gb.toJSON());
    ya.uuid = yb.uuid = 'u';
    assertSame(digest(ya), digest(yb), `${where} fromJSON`);
    assertSame(ga.toJSON(), gb.toJSON(), `${where} toJSON`);
  } else if (step === 2) {
    const la = [], lb = [];
    consoleCap.run(la, () => { ga.computeBoundingSphere(); ga.computeVertexNormals(); });
    consoleCap.run(lb, () => { gb.computeBoundingSphere(); gb.computeVertexNormals(); });
    assertSame(la, lb, `${where} console`);
    assertSame(digest(ga), digest(gb), `${where} bounds/normals`);
    const ra = [], rb = [];
    consoleCap.run(ra, () => ga.rotateX(0.3)); consoleCap.run(rb, () => gb.rotateX(0.3));
    assertSame(ra, rb, `${where} rotateX console`);
    assertSame(ga.toJSON(), gb.toJSON(), `${where} transformed toJSON`);
  } else {
    const other = names[r.int(names.length)];
    const a2 = build(upstream, other, () => [], i + 2e6), b2 = build(lil, other, () => [], i + 2e6);
    a2.copy(ga); b2.copy(gb);
    assertSame(digest(a2), digest(b2), `${where} copy into ${other}`);
  }
  count++;
}

// JS subclasses: calls on `this` during construction, with their arguments.
for (const name of names) {
  for (const k of [0, 1, 2]) {
    const run = (L) => {
      const log = [];
      class Sub extends L[name] {
        setIndex(index) { log.push(['setIndex', Array.isArray(index), Array.isArray(index) ? index.slice() : index.array.constructor.name]); return super.setIndex(index); }
        setAttribute(n, a) { log.push(['setAttribute', n, a.constructor.name, a.itemSize, a.array.length]); return super.setAttribute(n, a); }
        addGroup(s, c, m) { log.push(['addGroup', s, c, m]); return super.addGroup(s, c, m); }
      }
      Math.random = seeded(k);
      const g = new Sub(...(name === 'LatheGeometry' ? [[new L.Vector2(1, 0), new L.Vector2(2, 1), new L.Vector2(1, 2)], 5 + k] : name === 'PolyhedronGeometry' ? [[1, 1, 1, -1, -1, 1, -1, 1, -1], [0, 1, 2], 2, k] : [[1, 2, 3, 2, 2], [2, 1, 1, 5, 2], [0.5, 3, 7, 3, 1]][k].slice(0, 2 + k)));
      Math.random = realRandom;
      return { log, d: digest(g), json: g.toJSON(), isSub: g instanceof Sub, isBG: g instanceof L.BufferGeometry, ctor: g.constructor.name };
    };
    assertSame(run(upstream), run(lil), `${name} subclass ${k}`);
    count++;
  }
}

// Static/constructor shapes beyond class-shape: lengths and names of fromJSON, defaults with no arguments.
for (const n of names) {
  assertSame([upstream[n].fromJSON.name, upstream[n].fromJSON.length, upstream[n].length],
    [lil[n].fromJSON.name, lil[n].fromJSON.length, lil[n].length], `${n} statics`);
}

consoleCap.restore();
console.log(`geometries-polyhedra: ${count} cases equal (${thrown} throwing; Lathe, Capsule, Polyhedron, Tetra, Octa, Icosa, Dodeca; attributes bit for bit)`);
