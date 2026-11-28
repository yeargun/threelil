// TextureLoader, CubeTextureLoader (mocked document for ImageLoader) and the abstract DataTextureLoader /
// CompressedTextureLoader (mocked fetch, JS subclasses supplying `parse` as addon loaders do): upstream vs
// threelil, comparing the event log and the public state of every returned texture, in order.
import { shape } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as UCache from '../../vendor/three/src/loaders/Cache.js';
import * as ULM from '../../vendor/three/src/loaders/LoadingManager.js';
import * as UTL from '../../vendor/three/src/loaders/TextureLoader.js';
import * as UCTL from '../../vendor/three/src/loaders/CubeTextureLoader.js';
import * as UDTL from '../../vendor/three/src/loaders/DataTextureLoader.js';
import * as UCPL from '../../vendor/three/src/loaders/CompressedTextureLoader.js';
import * as lil from '../../dist/three.module.js';

const U = { ...UCache, ...ULM, ...UTL, ...UCTL, ...UDTL, ...UCPL };
for (const n of ['TextureLoader', 'CubeTextureLoader', 'DataTextureLoader', 'CompressedTextureLoader']) shape(n, U[n], lil[n]);
let steps = 0;
const seen = new Set();
const note = (log) => { for (const e of log) seen.add(e[0]); return log; };
const tick = () => new Promise((res) => setTimeout(res, 0));
const errDesc = (e) => (e && typeof e === 'object' ? [e.constructor.name, e.message ?? e.type] : e);
const realFetch = globalThis.fetch;
globalThis.ProgressEvent = class { constructor(type, init) { this.type = type; Object.assign(this, init); } };

// Public state of a texture (uuid and id are random/global counters, left out).
const imgDesc = (im) => (im === null || im === undefined ? im : Array.isArray(im) ? im.map(imgDesc) : typeof im.id === 'number' ? ['img', im.id] : JSON.parse(JSON.stringify(im)));
const texDesc = (t) => [t.constructor.name, imgDesc(t.image), t.version, t.colorSpace, t.flipY, t.wrapS, t.wrapT, t.magFilter, t.minFilter,
  t.anisotropy, t.format, t.type, t.generateMipmaps, JSON.parse(JSON.stringify(t.mipmaps)), t.mapping, t.isCubeTexture === true];

// A deterministic mocked `document` whose images fire load/error when the test says so.
function mockDocument(log, queue) {
  let n = 0;
  globalThis.document = {
    createElementNS: () => {
      const id = n++;
      const ls = {};
      const img = {
        id, complete: false,
        addEventListener: (t, f) => { (ls[t] ??= []).push(f); },
        removeEventListener: (t, f) => { ls[t] = (ls[t] || []).filter((g) => g !== f); },
        set src(v) {
          log.push(['src', id, v, img.crossOrigin, img.fetchPriority]);
          queue.push(() => { const ok = !v.includes('bad'); if (ok) img.complete = true; for (const f of [...(ls[ok ? 'load' : 'error'] || [])]) f.call(img, { type: ok ? 'load' : 'error', id }); });
        },
      };
      return img;
    },
  };
}

// --- TextureLoader / CubeTextureLoader ---
async function imageRun(L, seed) {
  const r = rng(seed);
  const log = [];
  const queue = [];
  const fire = (i) => queue.splice(i, 1)[0]();
  mockDocument(log, queue);
  L.Cache.clear();
  L.Cache.enabled = r.next() < 0.5;
  const m = new L.LoadingManager(() => log.push(['m.load']), (u, a, b) => log.push(['m.progress', u, a, b]), (u) => log.push(['m.error', u]));
  const tl = new L.TextureLoader(m), cl = new L.CubeTextureLoader(m);
  for (const l of [tl, cl]) {
    if (r.next() < 0.5) l.setPath('p/');
    if (r.next() < 0.3) l.setCrossOrigin(r.pick([undefined, 'use-credentials']));
  }
  const names = ['a.png', 'bad.png', 'b.png', 'c.png', 'data:image/png;base64,AA'];
  const texs = [];
  for (let i = 0; i < 6; i++) {
    const id = i;
    if (r.next() < 0.5) {
      const t = tl.load(r.pick(names), r.next() < 0.8 ? (tx) => log.push(['onLoad', id, tx === t, texDesc(tx)]) : undefined, undefined,
        r.next() < 0.8 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
      texs.push(t);
    } else {
      const urls = Array.from({ length: r.pick([6, 6, 6, 5, 7]) }, () => r.pick(names));
      const t = cl.load(urls, r.next() < 0.8 ? (tx) => log.push(['onCube', id, tx === t, texDesc(tx)]) : undefined, undefined,
        r.next() < 0.8 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
      texs.push(t);
    }
    log.push(['ret', id, texDesc(texs[id])]);
    if (r.next() < 0.4 && queue.length) fire(r.int(queue.length));
    if (r.next() < 0.3) await tick();
  }
  while (queue.length) { fire(r.int(queue.length)); await tick(); }
  await tick();
  log.push(['final', texs.map(texDesc)]);
  L.Cache.clear(); L.Cache.enabled = false;
  delete globalThis.document;
  return log;
}
for (let s = 0; s < 200; s++) {
  assertSame(await imageRun(U, s), note(await imageRun(lil, s)), `TextureLoader/CubeTextureLoader seq ${s}`);
  steps++;
}

// --- DataTextureLoader / CompressedTextureLoader with JS subclasses ---
const pickU = (r, vals) => (r.next() < 0.4 ? undefined : r.pick(vals));
function texDataFor(r, name) {
  if (name.includes('throw')) return null;
  const d = {};
  const k = r.int(3);
  if (k === 0) d.image = { data: new Uint8Array([1, 2, 3, 4]), width: 1, height: 1 };
  else if (k === 1) { d.data = new Float32Array([0.5, 1.5]); d.width = 2; d.height = 1; }
  for (const [key, vals] of [['wrapS', [1000, 1001, 1002]], ['wrapT', [1000, 1001, 1002]], ['magFilter', [1003, 1006]], ['minFilter', [1003, 1006, 1008]],
    ['anisotropy', [1, 4, 16]], ['colorSpace', ['srgb', 'srgb-linear', '']], ['flipY', [true, false]], ['format', [1023, 1028]], ['type', [1009, 1015, 1016]],
    ['mipmaps', [[{ data: [1], width: 1, height: 1 }], []]], ['mipmapCount', [1, 2]], ['generateMipmaps', [true, false]]]) {
    const v = pickU(r, vals);
    if (v !== undefined) d[key] = v;
  }
  return d;
}
function compressedFor(r, name) {
  const mipmapCount = r.pick([1, 2, 3]);
  const faces = name.includes('cube') ? 6 : 1;
  const mipmaps = Array.from({ length: mipmapCount * faces }, (_, i) => ({ data: [i], width: 4 >> (i % mipmapCount), height: 4 >> (i % mipmapCount) }));
  return { width: 4, height: 4, format: r.pick([33776, 33777, 37492]), mipmaps, mipmapCount, isCubemap: faces === 6 || (r.next() < 0.1 && mipmapCount === 1) };
}

async function binaryRun(L, seed) {
  const r = rng(seed);
  const log = [];
  const names = ['a.bin', 'b.bin', 'throw.bin', 'c404.bin', 'cube.dds', 'd.dds', 'e.dds', 'f.dds'];
  const datas = Object.fromEntries(names.map((n) => [n, texDataFor(r, n)]));
  const comps = Object.fromEntries(names.map((n) => [n, compressedFor(r, n)]));
  globalThis.fetch = (req) => {
    const name = req.url.replace(/^.*\//, '');
    log.push(['fetch', name, req.credentials, req.cache, [...req.headers]]);
    if (name.includes('404')) return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(new TextEncoder().encode(name), { status: 200 }));
  };
  const nameOf = (buf) => new TextDecoder().decode(buf);
  class DLoader extends L.DataTextureLoader {
    parse(buf) {
      const n = nameOf(buf);
      log.push(['parse', n]);
      if (n.includes('throw')) throw new Error('parse failed');
      return datas[n];
    }
  }
  class CLoader extends L.CompressedTextureLoader {
    parse(buf, loadMipmaps) {
      const n = nameOf(buf);
      log.push(['cparse', n, loadMipmaps]);
      return comps[n];
    }
  }
  const m = new L.LoadingManager(() => log.push(['m.load']), undefined, (u) => log.push(['m.error', u]));
  const dl = new DLoader(m), cl = new CLoader(m);
  for (const l of [dl, cl]) {
    l.setPath('http://h.test/');
    if (r.next() < 0.3) l.setWithCredentials(true);
    if (r.next() < 0.3) l.setRequestHeader({ 'X-C': '3' });
  }
  const out = [];
  const err = console.error; console.error = (...x) => out.push(x.map((v) => errDesc(v)));
  const texs = [];
  if (r.next() < 0.5) {
    const n = r.pick(['a.bin', 'b.bin']);
    const t = dl.createDataTexture(new TextEncoder().encode(n).buffer);
    log.push(['create', texDesc(t)]);
  }
  for (let i = 0; i < 5; i++) {
    const id = i;
    const k = r.int(3);
    let t;
    if (k === 0) {
      t = dl.load(r.pick(['a.bin', 'b.bin', 'throw.bin', 'c404.bin']), r.next() < 0.8 ? (tx, td) => log.push(['onData', id, tx === t, texDesc(tx), td === undefined]) : undefined,
        undefined, r.next() < 0.7 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
    } else if (k === 1) {
      const urls = Array.from({ length: r.pick([6, 6, 5]) }, () => r.pick(['d.dds', 'e.dds', 'f.dds']));
      t = cl.load(urls, r.next() < 0.8 ? (tx) => log.push(['onCompressed', id, tx === t, texDesc(tx)]) : undefined, undefined,
        r.next() < 0.7 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
    } else {
      t = cl.load(r.pick(['cube.dds', 'd.dds', 'c404.bin']), r.next() < 0.8 ? (tx) => log.push(['onSingle', id, tx === t, texDesc(tx)]) : undefined, undefined,
        r.next() < 0.7 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
    }
    texs.push(t);
    log.push(['ret', id, texDesc(t)]);
    if (r.next() < 0.4) await tick();
  }
  for (let i = 0; i < 12; i++) await tick();
  console.error = err;
  log.push(['console', out], ['final', texs.map(texDesc)]);
  return log;
}
for (let s = 0; s < 300; s++) {
  assertSame(await binaryRun(U, s), note(await binaryRun(lil, s)), `DataTextureLoader/CompressedTextureLoader seq ${s}`);
  steps++;
}
globalThis.fetch = realFetch;
for (const k of ['onLoad', 'onCube', 'onError', 'm.load', 'm.error', 'create', 'onData', 'onCompressed', 'onSingle', 'parse', 'cparse']) if (!seen.has(k)) throw new Error(`path not covered: ${k} (${[...seen]})`);
console.log(`loaders-texture: ${steps} differential steps equal`);
