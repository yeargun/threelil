// BufferGeometryLoader: upstream vs threelil. Random geometries (every typed array, index, interleaved and
// instanced attributes, morph targets, groups, bounding sphere, names, usage, gpuType) serialized with upstream
// `toJSON`, plus legacy and malformed JSON; parse on both sides and compare the public state of the result, the
// round trip (upstream toJSON -> threelil parse -> toJSON and the reverse), thrown errors, and `load` through a
// mocked fetch.
import { shape } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as UCache from '../../vendor/three/src/loaders/Cache.js';
import * as ULM from '../../vendor/three/src/loaders/LoadingManager.js';
import * as UBGL from '../../vendor/three/src/loaders/BufferGeometryLoader.js';
import * as UBG from '../../vendor/three/src/core/BufferGeometry.js';
import * as UIBG from '../../vendor/three/src/core/InstancedBufferGeometry.js';
import * as UBA from '../../vendor/three/src/core/BufferAttribute.js';
import * as UIBA from '../../vendor/three/src/core/InstancedBufferAttribute.js';
import * as UIB from '../../vendor/three/src/core/InterleavedBuffer.js';
import * as UIBuA from '../../vendor/three/src/core/InterleavedBufferAttribute.js';
import * as USphere from '../../vendor/three/src/math/Sphere.js';
import * as lil from '../../dist/three.module.js';

const U = { ...UCache, ...ULM, ...UBGL, ...UBG, ...UIBG, ...UBA, ...UIBA, ...UIB, ...UIBuA, ...USphere };
shape('BufferGeometryLoader', U.BufferGeometryLoader, lil.BufferGeometryLoader);
let steps = 0;
const seen = new Set();
// V8 quotes the failing source expression in "x is not a constructor/function/iterable" (upstream's own
// minified build changes it too): that part is normalized, the class and the rest of the message compare.
const errMsg = (m) => String(m).replace(/^.* is not (a constructor|a function|iterable)/, '<expr> is not $1');
const errDesc = (e) => (e && typeof e === 'object' ? [e.constructor.name, errMsg(e.message)] : e);
const tick = () => new Promise((res) => setTimeout(res, 0));
// generateUUID draws from Math.random: both sides get the same stream per parse, so uuids compare.
const realRandom = Math.random;
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

const ARRAYS = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'];
const USAGES = [35044, 35048, 35040, 35045, 35049, 35041, 35046, 35050, 35042];

// A random source geometry built with upstream classes, serialized with upstream toJSON.
function sourceJSON(r) {
  const g = r.next() < 0.2 ? new U.InstancedBufferGeometry() : new U.BufferGeometry();
  const count = 1 + r.int(6);
  const val = (T) => (T.startsWith('Float') ? Math.round(r.num() * 1000) / 1000 : r.int(200) - (T.startsWith('Int') ? 100 : 0));
  const plain = (n) => {
    const T = r.pick(ARRAYS), itemSize = 1 + r.int(4);
    const C = globalThis[T];
    const a = new C(Array.from({ length: n * itemSize }, () => val(T)));
    return [a, itemSize];
  };
  if (r.next() < 0.5) {
    const T = r.pick(['Uint16Array', 'Uint32Array']);
    g.setIndex(new U.BufferAttribute(new globalThis[T](Array.from({ length: 3 * count }, () => r.int(count))), 1));
  }
  let ib = null;
  const nAttr = r.int(5);
  for (let i = 0; i < nAttr; i++) {
    let attr;
    const k = r.next();
    if (k < 0.25) {
      if (!ib || r.next() < 0.3) {
        const T = r.pick(['Float32Array', 'Uint16Array', 'Int32Array']);
        const stride = 2 * (1 + r.int(3));
        ib = new U.InterleavedBuffer(new globalThis[T](Array.from({ length: stride * count }, () => val(T))), stride);
        if (r.next() < 0.4) ib.setUsage(r.pick(USAGES));
      }
      const itemSize = 1 + r.int(ib.stride);
      attr = new U.InterleavedBufferAttribute(ib, itemSize, r.int(ib.stride - itemSize + 1), r.next() < 0.3);
    } else if (k < 0.4) {
      const [a, s] = plain(count);
      attr = new U.InstancedBufferAttribute(a, s, r.next() < 0.3, 1 + r.int(3));
    } else {
      const [a, s] = plain(count);
      attr = new U.BufferAttribute(a, s, r.next() < 0.3);
    }
    if (!attr.isInterleavedBufferAttribute) {
      if (r.next() < 0.3) attr.name = 'n' + r.int(9);
      if (r.next() < 0.3) attr.setUsage(r.pick(USAGES));
      if (r.next() < 0.2) attr.gpuType = r.pick([1013, 1015]);
    } else if (r.next() < 0.3) attr.name = 'in' + r.int(9);
    g.setAttribute(r.pick(['position', 'normal', 'uv', 'color', 'offset', 'a' + i]), attr);
  }
  if (r.next() < 0.4) {
    for (const key of ['position', 'normal'].slice(0, 1 + r.int(2))) {
      g.morphAttributes[key] = Array.from({ length: r.int(3) }, () => {
        if (ib && r.next() < 0.3) return new U.InterleavedBufferAttribute(ib, 1, 0, false);
        const [a, s] = plain(count);
        const m = new U.BufferAttribute(a, s, r.next() < 0.2);
        if (r.next() < 0.3) m.name = 'm' + r.int(9);
        return m;
      });
    }
    if (r.next() < 0.5) g.morphTargetsRelative = true;
  }
  for (let i = 0, n = r.int(3); i < n; i++) g.addGroup(r.int(10), r.int(10), r.next() < 0.5 ? r.int(3) : undefined);
  if (r.next() < 0.3) g.name = r.pick(['', 'geo', 'g' + r.int(9)]);
  if (r.next() < 0.3) g.userData = { k: r.int(9), nested: { a: [1, 2] } };
  if (g.attributes.position && g.attributes.position.itemSize >= 3 && !g.attributes.position.isInterleavedBufferAttribute && r.next() < 0.5) {
    const ce = console.error; console.error = () => {};
    try { g.computeBoundingSphere(); } catch { /* normalized float attribute */ } finally { console.error = ce; }
  }
  const json = JSON.parse(JSON.stringify(g.toJSON()));
  // Legacy and edge-case spellings the loader accepts.
  const v = r.next();
  if (v < 0.1 && json.data.groups) { json.data.drawcalls = json.data.groups; delete json.data.groups; } else if (v < 0.15 && json.data.groups) { json.data.offsets = json.data.groups; delete json.data.groups; }
  if (r.next() < 0.05) json.data.boundingSphere = { center: [1, 2, 3], radius: 4 };
  if (r.next() < 0.05) json.userData = null;
  if (r.next() < 0.05) json.isInstancedBufferGeometry = 1;
  return json;
}

// Malformed JSON: both sides must throw the same error (or return the same thing).
function brokenJSON(r) {
  const k = r.int(7);
  if (k === 0) return {};
  if (k === 1) return { data: {} };
  if (k === 2) return { data: { attributes: { p: { type: 'Nope', array: [1], itemSize: 1 } } } };
  if (k === 3) return { data: { attributes: { p: { isInterleavedBufferAttribute: true, data: 'x', itemSize: 1, offset: 0 } }, interleavedBuffers: {} } };
  if (k === 4) return { data: { attributes: {}, groups: null } };
  if (k === 5) return { data: { attributes: {}, morphAttributes: { position: null } } };
  return { data: { attributes: {}, boundingSphere: { center: [1, 2], radius: 'r' } } };
}

const attrDesc = (a, ibs) => {
  if (!a) return a;
  const d = [a.constructor.name, Object.keys(a), a.name, a.itemSize, a.normalized, a.count, a.usage, a.gpuType, a.meshPerAttribute, a.offset];
  const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array;
  d.push(arr.constructor.name, Array.from(arr));
  if (a.isInterleavedBufferAttribute) {
    if (!ibs.includes(a.data)) ibs.push(a.data);
    d.push(ibs.indexOf(a.data), a.data.uuid, a.data.stride, a.data.usage, a.data.count, Object.keys(a.data));
  }
  return d;
};
const geoDesc = (g) => {
  const ibs = [];
  return [g.constructor.name, Object.keys(g), g.uuid, g.isInstancedBufferGeometry, g.name, g.userData, g.morphTargetsRelative,
    g.groups, g.drawRange, g.boundingBox, g.boundingSphere && [g.boundingSphere.constructor.name, g.boundingSphere.center.toArray(), g.boundingSphere.radius],
    attrDesc(g.index, ibs), Object.keys(g.attributes).map((k) => [k, attrDesc(g.attributes[k], ibs)]),
    Object.keys(g.morphAttributes).map((k) => [k, g.morphAttributes[k].map((a) => attrDesc(a, ibs))])];
};

function parseRun(L, json, seed) {
  Math.random = seeded(seed);
  const out = [];
  const warn = console.warn; console.warn = (...x) => out.push(['warn', ...x.map(String)]);
  try {
    const g = new L.BufferGeometryLoader().parse(json);
    seen.add('parse');
    const j = g.toJSON();
    return ['ok', geoDesc(g), j, out];
  } catch (e) {
    seen.add('throw:' + e.constructor.name);
    return ['throw', errDesc(e), out];
  } finally {
    console.warn = warn; Math.random = realRandom;
  }
}

for (let s = 0; s < 600; s++) {
  const r = rng(s);
  const json = s % 6 === 5 ? brokenJSON(r) : sourceJSON(r);
  const a = parseRun(U, JSON.parse(JSON.stringify(json)), s);
  const b = parseRun(lil, JSON.parse(JSON.stringify(json)), s);
  assertSame(a, b, `BufferGeometryLoader.parse seq ${s}`);
  steps++;
  if (a[0] === 'ok' && s % 6 !== 5) {
    // Round trips: upstream toJSON -> threelil parse -> threelil toJSON equals the source, and the reverse.
    const strip = (j) => { const c = JSON.parse(JSON.stringify(j)); delete c.uuid; return c; };
    const trip = (A, B, j, seed) => { Math.random = seeded(seed); try { return JSON.parse(JSON.stringify(new A.BufferGeometryLoader().parse(JSON.parse(JSON.stringify(j))).toJSON())); } finally { Math.random = realRandom; } };
    const there = trip(lil, null, json, 1e6 + s);
    assertSame(strip(there), strip(trip(U, null, json, 1e6 + s)), `round trip upstream->threelil seq ${s}`);
    // threelil's JSON parsed by upstream gives the same JSON again (array uuids included).
    assertSame(strip(trip(U, null, there, 2e6 + s)), strip(trip(lil, null, there, 2e6 + s)), `round trip threelil->upstream seq ${s}`);
    seen.add('roundtrip');
    if (Object.keys(json.data.interleavedBuffers || {}).length) seen.add('interleaved');
    if (json.data.morphAttributes) seen.add('morph');
    if (json.data.drawcalls) seen.add('drawcalls');
    if (json.data.offsets) seen.add('offsets');
    if (json.isInstancedBufferGeometry) seen.add('instanced');
    if (json.data.boundingSphere) seen.add('sphere');
    steps++;
  }
}

// --- load through a mocked fetch ---
const realFetch = globalThis.fetch;
globalThis.ProgressEvent ??= class { constructor(type, init) { this.type = type; Object.assign(this, init); } };
async function loadRun(L, seed) {
  const r = rng(seed);
  const log = [];
  Math.random = seeded(3e6 + seed);
  const payload = JSON.stringify(sourceJSON(r));
  globalThis.fetch = (req) => {
    const name = req.url.replace(/^.*\//, '');
    log.push(['fetch', name, req.credentials, [...req.headers]]);
    if (name === 'bad.json') return Promise.resolve(new Response('{', { status: 200 }));
    if (name === 'empty.json') return Promise.resolve(new Response('{}', { status: 200 }));
    if (name === 'gone.json') return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(payload, { status: 200 }));
  };
  Math.random = seeded(seed);
  const m = new L.LoadingManager(() => log.push(['m.load']), undefined, (u) => log.push(['m.error', u]));
  const loader = new L.BufferGeometryLoader(m);
  loader.setPath('http://h.test/');
  if (r.next() < 0.3) loader.setWithCredentials(true);
  if (r.next() < 0.3) loader.setRequestHeader({ 'X-A': '1' });
  const out = [];
  const err = console.error; console.error = (...x) => out.push(x.map((v) => errDesc(v)));
  for (let i = 0; i < 4; i++) {
    const id = i;
    loader.load(r.pick(['a.json', 'bad.json', 'empty.json', 'gone.json']), (g) => { seen.add('onLoad'); log.push(['onLoad', id, geoDesc(g)]); }, undefined,
      r.next() < 0.7 ? (e) => { seen.add('onError:' + e.constructor.name); log.push(['onError', id, ...errDesc(e)]); } : undefined);
  }
  for (let i = 0; i < 10; i++) await tick();
  console.error = err; Math.random = realRandom;
  if (out.length) seen.add('console.error');
  log.push(['console', out]);
  return log;
}
for (let s = 0; s < 150; s++) {
  assertSame(await loadRun(U, s), await loadRun(lil, s), `BufferGeometryLoader.load seq ${s}`);
  steps++;
}
globalThis.fetch = realFetch;

for (const k of ['parse', 'roundtrip', 'interleaved', 'morph', 'drawcalls', 'offsets', 'instanced', 'sphere', 'throw:TypeError', 'onLoad', 'onError:SyntaxError', 'onError:TypeError', 'onError:HttpError', 'console.error']) {
  if (!seen.has(k)) throw new Error(`path not covered: ${k} (${[...seen]})`);
}
console.log(`loaders-geometry: ${steps} differential steps equal`);
