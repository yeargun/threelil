// Loader base, LoadingManager, Cache, LoaderUtils, FileLoader, ImageLoader, AudioContext: upstream vs threelil.
// FileLoader/ImageLoader run against mocked host edges (fetch, ProgressEvent, document) and compare the
// complete event log (manager callbacks, per-request callbacks, Cache contents, fetch requests) in order.
import { shape } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as UCache from '../../vendor/three/src/loaders/Cache.js';
import * as ULM from '../../vendor/three/src/loaders/LoadingManager.js';
import * as ULoader from '../../vendor/three/src/loaders/Loader.js';
import * as ULU from '../../vendor/three/src/loaders/LoaderUtils.js';
import * as UFL from '../../vendor/three/src/loaders/FileLoader.js';
import * as UIL from '../../vendor/three/src/loaders/ImageLoader.js';
import * as UAC from '../../vendor/three/src/audio/AudioContext.js';
import * as lil from '../../dist/three.module.js';

const U = { ...UCache, ...ULM, ...ULoader, ...ULU, ...UFL, ...UIL, ...UAC };

// --- shapes ---
for (const n of ['LoadingManager', 'Loader', 'LoaderUtils', 'FileLoader', 'ImageLoader', 'AudioContext']) shape(n, U[n], lil[n]);
for (const k of ['extractUrlBase', 'resolveURL']) if (lil.LoaderUtils[k].name !== k) throw new Error(`LoaderUtils.${k}.name`);
for (const k of ['getContext', 'setContext']) if (lil.AudioContext[k].name !== k) throw new Error(`AudioContext.${k}.name`);
const fnShape = (o) => Object.keys(o).map((k) => [k, typeof o[k], typeof o[k] === 'function' ? o[k].length : 0]);
assertSame(fnShape(U.Cache), fnShape(lil.Cache), 'Cache keys');
for (const k of ['add', 'get', 'remove', 'clear']) if (lil.Cache[k].name !== k) throw new Error(`Cache.${k}.name`);
assertSame(fnShape(new U.LoadingManager()), fnShape(new lil.LoadingManager()), 'LoadingManager own keys');
if (lil.Loader.DEFAULT_MATERIAL_NAME !== '__DEFAULT') throw new Error('DEFAULT_MATERIAL_NAME');
if (!(new lil.FileLoader().manager === lil.DefaultLoadingManager)) throw new Error('default manager');
let steps = 0;

// --- LoaderUtils on random strings ---
{
  const r = rng(7);
  const parts = ['http://', 'HTTPS://', '//', '/', 'data:', 'a,b', 'blob:', 'x', 'path/', 'h.com', '', 'file.glb', ':', '?q=1'];
  const str = () => { let s = ''; for (let i = r.int(5); i > 0; i--) s += r.pick(parts); return s; };
  const odd = [undefined, null, 3, {}, ''];
  for (let i = 0; i < 20000; i++) {
    const url = r.next() < 0.05 ? r.pick(odd) : str(), path = r.next() < 0.05 ? r.pick(odd) : str();
    const call = (L) => { try { return [L.LoaderUtils.resolveURL(url, path), typeof url === 'string' ? L.LoaderUtils.extractUrlBase(url) : 0]; } catch (e) { return ['throw', e.constructor.name]; } };
    assertSame(call(U), call(lil), `LoaderUtils ${JSON.stringify(url)} ${JSON.stringify(path)}`);
    steps++;
  }
}

// --- Cache: random operations ---
{
  const r = rng(11);
  const keys = ['file:a', 'file:blob:http://x/1', 'image:b', 'blob:c', 'file:http://h/x', ':', 'zz'];
  const ops = [
    () => undefined,
    (C, k, v) => C.add(k, v),
    (C, k) => C.get(k),
    (C, k) => C.remove(k),
    (C) => C.clear(),
  ];
  for (let s = 0; s < 3000; s++) {
    const op = r.int(ops.length), k = r.pick(keys), v = r.int(100), en = r.next() < 0.7;
    const run = (C) => { const sv = C.enabled; if (op === 0) C.enabled = en; const y = ops[op](C, k, v); return [y, C.enabled, { ...C.files }, sv]; };
    assertSame(run(U.Cache), run(lil.Cache), `Cache op ${op} ${k}`);
    steps++;
  }
  U.Cache.clear(); lil.Cache.clear(); U.Cache.enabled = lil.Cache.enabled = false;
}

// --- LoadingManager: random item sequences, handlers, URL modifier ---
{
  const r = rng(5);
  for (let s = 0; s < 500; s++) {
    const run = (L, rr) => {
      const log = [];
      const m = new L.LoadingManager((...a) => log.push(['load', ...a]), (...a) => log.push(['progress', ...a]), (...a) => log.push(['error', ...a]));
      if (rr.next() < 0.5) m.onStart = (...a) => log.push(['start', ...a]);
      const regs = [/\.jpg$/i, /\.png$/gi, /x/];
      const loaders = [new L.Loader(), new L.Loader(m), 'str'];
      for (let i = 0; i < 20; i++) {
        const k = rr.int(8), url = rr.pick(['a.jpg', 'b.png', 'xx', 'é́.jpg', 'c']);
        if (k === 0) m.itemStart(url);
        else if (k === 1) m.itemEnd(url);
        else if (k === 2) m.itemError(url);
        else if (k === 3) log.push(['resolve', m.resolveURL(url)]);
        else if (k === 4) log.push(['mod', m.setURLModifier(rr.next() < 0.5 ? (u) => 'M' + u : undefined) === m]);
        else if (k === 5) log.push(['add', m.addHandler(rr.pick(regs), rr.pick(loaders)) === m]);
        else if (k === 6) log.push(['rm', m.removeHandler(rr.pick(regs)) === m]);
        else log.push(['get', loaders.indexOf(m.getHandler(url)), m.getHandler(url)]);
      }
      const c = m.abortController;
      log.push(['abort', m._abortController === c, m.abort() === m, c.signal.aborted, m._abortController]);
      return log;
    };
    const seed = r.int(1e9);
    assertSame(run(U, rng(seed)), run(lil, rng(seed)), `LoadingManager seq ${s}`);
    steps++;
  }
}

// --- Loader setters and loadAsync dispatch ---
{
  const run = (L) => {
    const l = new L.Loader();
    const out = [Object.keys(l), l.load(), l.parse(), l.abort() === l];
    for (const [k, v] of [['setCrossOrigin', 'x'], ['setWithCredentials', true], ['setPath', 'p/'], ['setResourcePath', 'r/'], ['setRequestHeader', { a: 1 }], ['setPriority', 'high'], ['setCache', 'no-store']]) out.push(l[k](v) === l);
    out.push({ ...l, manager: 0 });
    class Sub extends L.Loader { load(url, onLoad, onProgress, onError) { out.push(['sub', url, typeof onLoad, onProgress, typeof onError]); onLoad(url + '!'); } }
    return [out, new Sub().loadAsync('u', 7)];
  };
  const [a, pa] = run(U), [b, pb] = run(lil);
  assertSame(a, b, 'Loader');
  assertSame(await pa, await pb, 'loadAsync');
  steps++;
}

// --- AudioContext ---
{
  const run = (L) => {
    let made = 0;
    globalThis.window = { AudioContext: function () { made++; this.k = made; } };
    L.AudioContext.setContext(undefined);
    const a = L.AudioContext.getContext(), b = L.AudioContext.getContext();
    L.AudioContext.setContext(5);
    const c = L.AudioContext.getContext();
    globalThis.window = { webkitAudioContext: function () { this.w = 1; } };
    L.AudioContext.setContext(undefined);
    const d = L.AudioContext.getContext();
    delete globalThis.window;
    return [a === b, a.k, made, c, d.w];
  };
  assertSame(run(U), run(lil), 'AudioContext');
  steps++;
}

// --- FileLoader against a mocked fetch ---
const realFetch = globalThis.fetch;
class MockProgressEvent { constructor(type, init) { this.type = type; Object.assign(this, init); } }
globalThis.ProgressEvent = MockProgressEvent;
const chunks = (n, size) => new ReadableStream({ start(c) { for (let i = 0; i < n; i++) c.enqueue(new Uint8Array(size).fill(65 + i)); c.close(); } });
const scenarios = {
  'text.txt': () => new Response(chunks(3, 4), { status: 200, headers: { 'Content-Length': '12' } }),
  'nolen.txt': () => new Response(chunks(2, 3), { status: 200 }),
  'size.bin': () => new Response(chunks(2, 5), { status: 200, headers: { 'X-File-Size': '10', 'Content-Length': '99' } }),
  'data.json': () => new Response('{"a":[1,2]}', { status: 200 }),
  'latin.txt': () => new Response(new Uint8Array([0xe9, 0x41]), { status: 200 }),
  'missing.txt': () => new Response('nope', { status: 404, statusText: 'Not Found' }),
  'zero.txt': () => ({ status: 0, url: 'zero', body: undefined, headers: new Headers(), text: () => Promise.resolve('z'), arrayBuffer: () => Promise.resolve(new ArrayBuffer(2)), json: () => Promise.resolve(1), blob: () => Promise.resolve('blob') }),
  'neterr.txt': () => Promise.reject(new TypeError('network down')),
  'bad.json': () => new Response('{', { status: 200 }),
};
async function fileRun(L, seed) {
  const r = rng(seed);
  const log = [];
  const tick = () => new Promise((res) => setTimeout(res, 0));
  globalThis.fetch = (req) => {
    log.push(['fetch', req.url.replace(/^.*\//, ''), req.credentials, req.cache, [...req.headers], req.signal.aborted]);
    const f = scenarios[req.url.replace(/^.*\//, '')];
    return f ? Promise.resolve().then(f) : Promise.reject(new TypeError('no route'));
  };
  L.Cache.clear();
  L.Cache.enabled = r.next() < 0.5;
  const m = new L.LoadingManager(() => log.push(['m.load']), (u, a, b) => log.push(['m.progress', u, a, b]), (u) => log.push(['m.error', u]));
  m.onStart = (u, a, b) => log.push(['m.start', u, a, b]);
  const loader = new L.FileLoader(m);
  loader.setPath('http://h.test/');
  const describe = (d) => (d instanceof ArrayBuffer ? ['ab', [...new Uint8Array(d)]] : typeof d === 'object' && d !== null && !Array.isArray(d) && d.constructor?.name === 'Blob' ? ['blob', d.size] : d);
  const errDesc = (e) => [e.constructor.name, e.message, e instanceof Error, e.response ? e.response.status : null];
  const names = Object.keys(scenarios).concat(['unknown.txt']);
  const pending = [];
  for (let i = 0; i < 12; i++) {
    const k = r.int(10);
    if (k < 7) {
      const name = r.pick(names), id = i;
      if (r.next() < 0.3) loader.setResponseType(r.pick(['', 'arraybuffer', 'json', 'blob', 'text']));
      if (r.next() < 0.2) loader.setMimeType(r.pick(['', 'text/plain; charset=ISO-8859-1', 'text/plain; charset="utf-8"', 'text/plain']));
      if (r.next() < 0.2) loader.setRequestHeader({ 'X-A': String(i) });
      if (r.next() < 0.2) loader.setWithCredentials(r.next() < 0.5);
      let done;
      pending.push(new Promise((res) => { done = res; }));
      loader.load(name, (d) => { log.push(['onLoad', id, describe(d)]); done(); }, (e) => log.push(['onProgress', id, e.type, e.loaded, e.total, e.lengthComputable]), (e) => { log.push(['onError', id, ...errDesc(e)]); done(); });
      if (r.next() < 0.3) done();
    } else if (k === 7) {
      log.push(['abort', loader.abort() === loader]);
    } else if (k === 8) {
      await tick();
    } else {
      log.push(['cache', Object.keys(L.Cache.files)]);
    }
  }
  const unhandled = [];
  const onUnhandled = (e) => unhandled.push(errDesc(e));
  process.on('unhandledRejection', onUnhandled);
  await Promise.race([Promise.all(pending), new Promise((res) => setTimeout(res, 200))]);
  for (let i = 0; i < 5; i++) await tick();
  process.off('unhandledRejection', onUnhandled);
  log.push(['end', Object.keys(L.Cache.files), unhandled]);
  L.Cache.clear(); L.Cache.enabled = false;
  return log;
}
for (let s = 0; s < 150; s++) {
  const a = [], b = [];
  const realWarn = console.warn;
  console.warn = (...x) => a.push(x.map(String).join(' '));
  const la = await fileRun(U, s);
  console.warn = (...x) => b.push(x.map(String).join(' '));
  const lb = await fileRun(lil, s);
  console.warn = realWarn;
  assertSame(la, lb, `FileLoader seq ${s}`);
  assertSame(a, b, `FileLoader console seq ${s}`);
  steps++;
}
globalThis.fetch = realFetch;

// --- ImageLoader against a mocked document ---
async function imageRun(L, seed) {
  const r = rng(seed);
  const log = [];
  const queue = [];
  const tick = () => new Promise((res) => setTimeout(res, 0));
  const fire = (i) => queue.splice(i, 1)[0]();
  let n = 0;
  globalThis.document = {
    createElementNS: (ns, name) => {
      const id = n++;
      const ls = {};
      const img = {
        id, complete: false,
        addEventListener: (t, f, c) => { log.push(['add', id, t, c]); (ls[t] ??= []).push(f); },
        removeEventListener: (t, f, c) => { log.push(['remove', id, t, c]); ls[t] = (ls[t] || []).filter((g) => g !== f); },
        set src(v) {
          log.push(['src', id, v, img.crossOrigin, img.fetchPriority]);
          queue.push(() => { const ok = !v.includes('bad'); if (ok) img.complete = true; for (const f of [...(ls[ok ? 'load' : 'error'] || [])]) f.call(img, { type: ok ? 'load' : 'error', id }); });
        },
      };
      return img;
    },
  };
  L.Cache.clear();
  L.Cache.enabled = r.next() < 0.7;
  const m = new L.LoadingManager(() => log.push(['m.load']), (u, a, b) => log.push(['m.progress', u, a, b]), (u) => log.push(['m.error', u]));
  const loader = new L.ImageLoader(m);
  if (r.next() < 0.5) loader.setPath('p/');
  if (r.next() < 0.3) loader.setCrossOrigin(r.pick([undefined, 'use-credentials']));
  for (let i = 0; i < 8; i++) {
    const id = i;
    const img = loader.load(r.pick(['a.png', 'bad.png', 'data:image/png;base64,AA', 'b.png']), (im) => log.push(['onLoad', id, im.id]), undefined, (e) => log.push(['onError', id, e.type, e.id]));
    log.push(['ret', id, img.id]);
    if (r.next() < 0.4 && queue.length) fire(r.int(queue.length));
    if (r.next() < 0.3) await tick();
  }
  while (queue.length) { fire(r.int(queue.length)); await tick(); }
  await tick();
  log.push(['cache', Object.keys(L.Cache.files)]);
  L.Cache.clear(); L.Cache.enabled = false;
  delete globalThis.document;
  return log;
}
for (let s = 0; s < 150; s++) {
  assertSame(await imageRun(U, s), await imageRun(lil, s), `ImageLoader seq ${s}`);
  steps++;
}
console.log(`loaders-base: ${steps} differential steps equal`);
