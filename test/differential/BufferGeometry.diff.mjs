// BufferGeometry, InstancedBufferGeometry: upstream vs threelil.
// Random geometries (every attribute kind: plain/typed/normalized/Float16/interleaved/JS subclass/patched instance,
// odd item sizes and counts, out-of-range indices, morph targets, groups) and random operation sequences, plus JS
// subclasses overriding the methods upstream calls through `this`.
import { differential } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { BufferGeometry as UBG } from '../../vendor/three/src/core/BufferGeometry.js';
import { InstancedBufferGeometry as UIBG } from '../../vendor/three/src/core/InstancedBufferGeometry.js';
import * as upBA from '../../vendor/three/src/core/BufferAttribute.js';
import { InterleavedBuffer as UIB } from '../../vendor/three/src/core/InterleavedBuffer.js';
import { InterleavedBufferAttribute as UIBA } from '../../vendor/three/src/core/InterleavedBufferAttribute.js';
import { GLBufferAttribute as UGL } from '../../vendor/three/src/core/GLBufferAttribute.js';
import { Vector2 as UV2 } from '../../vendor/three/src/math/Vector2.js';
import { Vector3 as UV3 } from '../../vendor/three/src/math/Vector3.js';
import { Quaternion as UQ } from '../../vendor/three/src/math/Quaternion.js';
import { Matrix4 as UM4 } from '../../vendor/three/src/math/Matrix4.js';
import { Euler as UE } from '../../vendor/three/src/math/Euler.js';
import * as lil from '../../dist/three.module.js';

// generateUUID uses Math.random: each side gets its own identical stream, so uuids compare.
const streams = new Map();
const realRandom = Math.random;
let current = null;
Math.random = () => (current ? current() : realRandom());
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

const mk = (m) => {
  const L = { ...m };
  // JS subclasses: upstream reaches these through `this` / the attribute's prototype.
  L.MyGeo = class MyGeo extends L.BufferGeometry {
    constructor() { super(); this.calls = []; }
    getAttribute(n) { this.calls.push('get:' + n); return super.getAttribute(n); }
    setAttribute(n, a) { this.calls.push('set:' + n); return super.setAttribute(n, a); }
    normalizeNormals() { this.calls.push('nn'); return super.normalizeNormals(); }
    applyMatrix4(m) { this.calls.push('am4'); return super.applyMatrix4(m); }
    computeBoundingBox() { this.calls.push('cbb'); return super.computeBoundingBox(); }
    computeBoundingSphere() { this.calls.push('cbs'); return super.computeBoundingSphere(); }
    translate(x, y, z) { this.calls.push('tr'); return super.translate(x, y, z); }
    addGroup(a, b, c) { this.calls.push('ag'); return super.addGroup(a, b, c); }
    setIndex(i) { this.calls.push('si'); return super.setIndex(i); }
    copy(s) { this.calls.push('copy'); return super.copy(s); }
  };
  L.MyAttr = class MyAttr extends L.BufferAttribute {
    getX(i) { MyAttrLog.push('x' + i); return super.getX(i) * 2; }
    setXYZ(i, x, y, z) { MyAttrLog.push('s' + i); return super.setXYZ(i, x, y + 1, z); }
  };
  return L;
};
let MyAttrLog = [];
const UL = mk({ BufferGeometry: UBG, InstancedBufferGeometry: UIBG, ...upBA, IB: UIB, IBA: UIBA, GL: UGL, V2: UV2, V3: UV3, Q: UQ, M4: UM4, E: UE });
const LL = mk({ ...lil, IB: lil.InterleavedBuffer, IBA: lil.InterleavedBufferAttribute, GL: lil.GLBufferAttribute, V2: lil.Vector2, V3: lil.Vector3, Q: lil.Quaternion, M4: lil.Matrix4, E: lil.Euler });
const con = captureConsole();

const n = (r) => (r.next() < 0.03 ? r.num() : r.next() < 0.2 ? r.int(7) - 3 : r.next() * 4 - 2);
const vals = (r, k) => Array.from({ length: k }, () => n(r));

function attr(L, r, count, itemSize = r.next() < 0.85 ? 3 : r.pick([2, 4])) {
  const len = count * itemSize + (r.next() < 0.05 ? 1 : 0);
  const k = r.int(12);
  if (k === 0) return new L.BufferAttribute(new Float32Array(vals(r, len)), itemSize);
  if (k === 1) return new L.BufferAttribute(new Float64Array(vals(r, len)), itemSize);
  if (k === 2) return new L.Int16BufferAttribute(vals(r, len).map((v) => Math.round(v * 9000)), itemSize, true);
  // Raw half bits below 0x7C00 (no NaN payloads: V8 tiers propagate NaN payloads differently, see report).
  if (k === 3) return new L.Float16BufferAttribute(vals(r, len).map((v) => (Math.abs(Math.round(v * 9000)) || 0) % 31744 + (v < 0 ? 32768 : 0)), itemSize);
  if (k === 4) { // interleaved, stride itemSize + 1, offset 1
    const st = itemSize + 1;
    const buf = new L.IB(new Float32Array(vals(r, count * st)), st);
    return new L.IBA(buf, itemSize, 1);
  }
  if (k === 5) return new L.MyAttr(new Float32Array(vals(r, len)), itemSize);
  if (k === 6) { // plain JS array behind a BufferAttribute
    const a = new L.BufferAttribute(new Float32Array(len), itemSize); a.array = vals(r, len); return a;
  }
  if (k === 7) { // instance-patched accessor
    const a = new L.Float32BufferAttribute(vals(r, len), itemSize);
    a.getY = function (i) { return L.BufferAttribute.prototype.getY.call(this, i) - 1; };
    return a;
  }
  if (k === 8) return new L.Uint8BufferAttribute(vals(r, len).map((v) => Math.abs(v * 40)), itemSize, r.next() < 0.5);
  return new L.Float32BufferAttribute(vals(r, len), itemSize);
}

function indexValues(r, count) {
  const tri = 3 * (r.int(8) + (r.next() < 0.1 ? 0.34 : 0));
  return Array.from({ length: Math.floor(tri) }, () => (r.next() < 0.05 ? count + r.int(3) : r.int(Math.max(1, count))));
}
function setRandomIndex(L, r, g, count) {
  const k = r.int(6);
  const v = indexValues(r, count);
  if (k === 0) g.setIndex(v);
  else if (k === 1) g.setIndex(new L.Uint32BufferAttribute(v, 1));
  else if (k === 2) g.setIndex(r.next() < 0.5 ? null : new L.Uint16BufferAttribute(v, 1, true));
  else if (k === 3) g.setIndex(new L.MyAttr(new Uint16Array(v), 1));
  else g.setIndex(new L.Uint16BufferAttribute(v, 1));
}

function geometry(L, r) {
  const k = r.int(8);
  const g = k === 0 ? new L.InstancedBufferGeometry() : k === 1 ? new L.MyGeo() : new L.BufferGeometry();
  const count = r.int(10) + (r.next() < 0.2 ? 0 : 3);
  if (r.next() < 0.92) g.setAttribute('position', attr(L, r, count));
  if (r.next() < 0.5) g.setAttribute('normal', attr(L, r, r.next() < 0.9 ? count : count + 1, 3));
  if (r.next() < 0.5) g.setAttribute('uv', attr(L, r, count, 2));
  if (r.next() < 0.6) setRandomIndex(L, r, g, count);
  if (r.next() < 0.3) {
    g.morphAttributes.position = Array.from({ length: r.int(3) }, () => attr(L, r, r.next() < 0.9 ? count : count - 1, 3));
    g.morphTargetsRelative = r.pick([true, false, 1, 0]);
  }
  if (r.next() < 0.2) g.morphAttributes.normal = [attr(L, r, count, 3)];
  if (r.next() < 0.3) { g.addGroup(0, 3 * r.int(3)); g.addGroup(3, r.int(9), 1); }
  return g;
}

const m4 = (L, r) => {
  const m = new L.M4();
  if (r.next() < 0.7) m.makeRotationFromEuler(new L.E(n(r), n(r), n(r))).setPosition(n(r), n(r), n(r));
  else m.elements = vals(r, 16);
  return m;
};
const pts = (L, r) => Array.from({ length: r.int(14) }, () => {
  const k = r.int(4);
  return k === 0 ? new L.V2(n(r), n(r)) : k === 1 ? { x: n(r), y: n(r) } : new L.V3(n(r), n(r), n(r));
});
const side = (L) => (L === UL ? 'u' : 'l');
// Engine TypeErrors name locals (`reading 'count'`): compared by kind only.
const run = (f) => (L, s, r) => {
  current = streams.get(side(L));
  MyAttrLog = s.attrLog;
  try { return con.run(s.log, () => f(L, s, r)); } catch (e) { if (e instanceof TypeError) return 'TypeError'; throw e; }
};

const ops = [];
const add = (name, f, w = 1) => { for (let i = 0; i < w; i++) ops.push({ name, run: run(f) }); };
const self = (s, y) => (y === s.g ? '<g>' : y);
add('computeVertexNormals', (L, s) => self(s, s.g.computeVertexNormals()), 4);
add('computeBoundingBox', (L, s) => s.g.computeBoundingBox(), 3);
add('computeBoundingSphere', (L, s) => s.g.computeBoundingSphere(), 3);
add('computeTangents', (L, s) => s.g.computeTangents(), 3);
add('normalizeNormals', (L, s) => s.g.normalizeNormals());
add('applyMatrix4', (L, s, r) => self(s, s.g.applyMatrix4(m4(L, r))), 2);
add('applyQuaternion', (L, s, r) => self(s, s.g.applyQuaternion(new L.Q(n(r), n(r), n(r), n(r)).normalize())));
for (const m of ['rotateX', 'rotateY', 'rotateZ']) add(m, (L, s, r) => self(s, s.g[m](n(r))));
add('translate', (L, s, r) => self(s, s.g.translate(n(r), n(r), n(r))));
add('scale', (L, s, r) => self(s, s.g.scale(n(r), n(r), n(r))));
add('lookAt', (L, s, r) => {
  const k = r.int(8);
  const v = k === 0 ? { x: n(r), y: n(r), z: n(r) } : k === 1 ? n(r) : k === 2 ? new L.V3(0, 0, 0) : k === 3 ? new L.V3(0, r.pick([1, -1]), 0) : new L.V3(n(r), n(r), n(r));
  return self(s, s.g.lookAt(v));
}, 2);
add('center', (L, s) => self(s, s.g.center()));
add('setFromPoints', (L, s, r) => self(s, s.g.setFromPoints(pts(L, r))));
add('setIndex', (L, s, r) => setRandomIndex(L, r, s.g, s.g.attributes.position?.count ?? 3));
add('getIndex', (L, s) => s.g.getIndex());
add('setIndirect', (L, s, r) => [s.g.setIndirect(r.pick([null, {}, 3]), r.pick([undefined, 2])) === s.g, s.g.getIndirect()]);
add('attributes', (L, s, r) => { const nm = r.pick(['position', 'normal', 'uv', 'x']); const h = s.g.hasAttribute(nm); const a = s.g.getAttribute(nm); if (r.next() < 0.2) s.g.deleteAttribute(nm); return [h, a]; });
add('replacePosition', (L, s, r) => { s.g.setAttribute('position', attr(L, r, r.int(12))); });
add('glPosition', (L, s) => { s.g.setAttribute('position', new L.GL({}, 5126, 3, 4, 3)); });
add('groups', (L, s, r) => { if (r.next() < 0.3) s.g.clearGroups(); else s.g.addGroup(r.int(6), r.int(9), r.pick([undefined, 2])); return s.g.groups; });
add('setDrawRange', (L, s, r) => s.g.setDrawRange(r.int(5), r.pick([Infinity, 6])));
add('morph', (L, s, r) => { const c = s.g.attributes.position?.count ?? 3; s.g.morphAttributes.position = Array.from({ length: 1 + r.int(2) }, () => attr(L, r, c, 3)); s.g.morphTargetsRelative = r.next() < 0.5; });
add('resetBounds', (L, s) => { s.g.boundingBox = null; s.g.boundingSphere = null; });
add('toNonIndexed', (L, s) => { const g2 = s.g.toNonIndexed(); return [g2 === s.g, g2.constructor.name, g2]; }, 2);
add('toJSON', (L, s) => s.g.toJSON(), 2);
add('toJSONParams', (L, s, r) => { s.g.parameters = { width: 1, height: undefined, d: r.int(3) }; s.g._transformed = r.pick([true, false]); s.g.userData = r.pick([{}, { a: 1 }]); return s.g.toJSON(); });
add('clone', (L, s) => { const c = s.g.clone(); s.objects.push(c); return [c.constructor.name, c instanceof L.BufferGeometry, Object.keys(c)]; }, 2);
add('copy', (L, s, r) => { const o = geometry(L, r); s.objects.push(o); return self(s, s.g.copy(o)); });
add('dispose', (L, s) => { const seen = []; s.g.addEventListener('dispose', function (e) { seen.push(e.type, this === s.g); }); s.g.dispose(); return seen; });
add('fresh', (L, s, r) => { s.g = geometry(L, r); s.objects.push(s.g); });

let seq = 0;
const steps = differential({
  title: 'BufferGeometry', upstream: UL, threelil: LL, ops, sequences: 3000, length: 10,
  setup: (L, r) => {
    if (L === UL) { seq++; streams.set('u', seeded(seq)); streams.set('l', seeded(seq)); }
    current = streams.get(side(L));
    const s = { log: [], attrLog: [] };
    MyAttrLog = s.attrLog;
    s.g = geometry(L, r);
    s.objects = [s.g, s.log, s.attrLog];
    return s;
  },
});
current = null;
con.restore();

// computeVertexNormals on larger meshes (fast path), indexed and non-indexed, compared bit for bit.
for (let t = 0; t < 40; t++) {
  const out = [];
  for (const L of [UL, LL]) {
    const r = (await import('./harness.mjs')).rng(1000 + t);
    const vc = 300 + r.int(300);
    const g = new L.BufferGeometry();
    g.setAttribute('position', new L.Float32BufferAttribute(vals(r, vc * 3), 3));
    if (t % 2) g.setIndex(Array.from({ length: 3 * vc }, () => r.int(vc)));
    if (t % 3 === 0) g.setAttribute('normal', new L.Float32BufferAttribute(vals(r, vc * 3), 3));
    g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
    out.push([g.attributes.normal.array, g.boundingSphere, g.boundingBox]);
  }
  (await import('./harness.mjs')).assertSame(out[0], out[1], `large ${t}`);
}

shape('BufferGeometry', UBG, lil.BufferGeometry);
shape('InstancedBufferGeometry', UIBG, lil.InstancedBufferGeometry);
if (Object.getPrototypeOf(lil.BufferGeometry) !== lil.EventDispatcher) throw new Error('BufferGeometry extends');
if (Object.getPrototypeOf(lil.InstancedBufferGeometry) !== lil.BufferGeometry) throw new Error('InstancedBufferGeometry extends');
const own = (a) => Reflect.ownKeys(a).map(String).sort().join();
for (const [A, B] of [[UBG, lil.BufferGeometry], [UIBG, lil.InstancedBufferGeometry]]) {
  const a = new A(), b = new B();
  if (own(a) !== own(b)) throw new Error(`own keys ${own(a)} vs ${own(b)}`);
  const da = Object.getOwnPropertyDescriptor(a, 'id'), db = Object.getOwnPropertyDescriptor(b, 'id');
  for (const f of ['writable', 'enumerable', 'configurable']) if (da[f] !== db[f]) throw new Error(`id ${f}`);
}
{ const a = new lil.BufferGeometry(), b = new lil.InstancedBufferGeometry(); if (b.id !== a.id + 1) throw new Error('id counter'); }
console.log(`BufferGeometry/InstancedBufferGeometry: ${steps} differential steps equal`);
