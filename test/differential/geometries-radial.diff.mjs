// CircleGeometry, RingGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, TorusKnotGeometry: random parameters (degenerate, NaN, negative, fractional, null,
// numeric strings, partial argument lists) through upstream and threelil; every attribute array compared
// element by element with Object.is (float32 bits, -0 and NaN included), its array type, itemSize, normalized,
// count; index type and values; groups, parameters, drawRange, instance keys; clone/copy/toJSON/fromJSON round
// trips; JS subclasses that override setIndex/setAttribute/addGroup see upstream's calls and arguments.
// Math.random is reseeded before every construction so uuids match.
import { assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as BG from '../../vendor/three/src/core/BufferGeometry.js';
import { CircleGeometry } from '../../vendor/three/src/geometries/CircleGeometry.js';
import { RingGeometry } from '../../vendor/three/src/geometries/RingGeometry.js';
import { CylinderGeometry } from '../../vendor/three/src/geometries/CylinderGeometry.js';
import { ConeGeometry } from '../../vendor/three/src/geometries/ConeGeometry.js';
import { TorusGeometry } from '../../vendor/three/src/geometries/TorusGeometry.js';
import { TorusKnotGeometry } from '../../vendor/three/src/geometries/TorusKnotGeometry.js';
import * as lil from '../../dist/three.module.js';

const upstream = { ...BG, CircleGeometry, RingGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, TorusKnotGeometry };
const names = ['CircleGeometry', 'RingGeometry', 'CylinderGeometry', 'ConeGeometry', 'TorusGeometry', 'TorusKnotGeometry'];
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

const r = rng(20261128);
const dim = () => r.next() < 0.15 ? r.pick([0, -0, NaN, Infinity, -Infinity, undefined, null, '2', -3, 1e-300, 1e300]) : (r.next() - 0.3) * 20;
const seg = (hi) => r.next() < 0.2 ? r.pick([0, -0, 1, 0.5, 2.9, -1, -2.5, NaN, undefined, null, '3', '1.5', 'x']) : 1 + r.int(hi);
const ang = () => r.next() < 0.2 ? r.pick([0, -0, NaN, Math.PI, 2 * Math.PI, -Math.PI, 1e-9, undefined, 7]) : (r.next() - 0.25) * 8;
const partial = (args) => args.slice(0, r.next() < 0.7 ? args.length : r.int(args.length + 1));

// Numeric strings only where upstream does arithmetic other than `+` on them (see docs/design/geometry.md).
const dimN = () => r.next() < 0.15 ? r.pick([0, -0, NaN, Infinity, -Infinity, undefined, null, -3, 1e-300, 1e300]) : (r.next() - 0.3) * 20;
const angN = () => r.next() < 0.2 ? r.pick([0, -0, NaN, Math.PI, 2 * Math.PI, -Math.PI, 1e-9, undefined, 7]) : (r.next() - 0.25) * 8;
const flag = () => r.pick([false, true, undefined, 0, null, 'x']);
function argsFor(name, big) {
  if (name === 'CircleGeometry') return partial([dim(), big ? 70000 : seg(64), angN(), ang()]);
  if (name === 'RingGeometry') return partial([dimN(), dim(), big ? 400 : seg(40), big ? 200 : seg(6), angN(), ang()]);
  if (name === 'CylinderGeometry') return partial([dimN(), dim(), dim(), big ? 300 : seg(40), big ? 250 : seg(8), flag(), angN(), ang()]);
  if (name === 'ConeGeometry') return partial([dim(), dim(), big ? 300 : seg(40), big ? 250 : seg(8), flag(), angN(), ang()]);
  if (name === 'TorusGeometry') return partial([dimN(), dim(), big ? 250 : seg(24), big ? 300 : seg(64), ang(), angN(), ang()]);
  return partial([dim(), dim(), big ? 400 : seg(80), big ? 200 : seg(12), dim(), dim()]);
}

function build(L, name, args, seed) {
  Math.random = seeded(seed);
  try { return new L[name](...args); } finally { Math.random = realRandom; }
}

let count = 0;
const N = 4800;
for (let i = 0; i < N; i++) {
  const name = names[i % names.length];
  const big = i % 600 >= 7 && i % 600 < 13;
  const args = argsFor(name, big);
  const where = `${name}(${args.map(String).join(', ')}) #${i}`;
  const ga = build(upstream, name, args, i), gb = build(lil, name, args, i);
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
    const a2 = build(upstream, other, [], i + 2e6), b2 = build(lil, other, [], i + 2e6);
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
      const g = new Sub(...[[1, 2, 3, 2, false], [0, 1, 1, 5, 2], [2, 3, 7, 3, true]][k].slice(0, 2 + k));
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
console.log(`geometries-radial: ${count} cases equal (Circle, Ring, Cylinder, Cone, Torus, TorusKnot; attributes bit for bit)`);
