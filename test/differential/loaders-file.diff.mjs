// ImageBitmapLoader, AudioLoader and AnimationLoader: upstream vs threelil against mocked host edges (fetch,
// createImageBitmap, WebAudio decodeAudioData), comparing the complete event log in order.
import { shape } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as UCache from '../../vendor/three/src/loaders/Cache.js';
import * as ULM from '../../vendor/three/src/loaders/LoadingManager.js';
import * as UIBL from '../../vendor/three/src/loaders/ImageBitmapLoader.js';
import * as UAL from '../../vendor/three/src/loaders/AudioLoader.js';
import * as UAC from '../../vendor/three/src/audio/AudioContext.js';
import * as UANL from '../../vendor/three/src/loaders/AnimationLoader.js';
import * as UClip from '../../vendor/three/src/animation/AnimationClip.js';
import * as lil from '../../dist/three.module.js';

const U = { ...UCache, ...ULM, ...UIBL, ...UAL, ...UAC, ...UANL, ...UClip };
for (const n of ['ImageBitmapLoader', 'AudioLoader', 'AnimationLoader']) shape(n, U[n], lil[n]);
let steps = 0;
const seen = new Set();
const note = (log) => { for (const e of log) seen.add(e[0] + (e[0] === 'onError' ? ':' + e[2] + ':' + e[3] : '')); return log; };
const tick = () => new Promise((res) => setTimeout(res, 0));
const errDesc = (e) => (e && typeof e === 'object' ? [e.constructor.name, e.message] : e);
const realFetch = globalThis.fetch;
globalThis.ProgressEvent = class { constructor(type, init) { this.type = type; Object.assign(this, init); } };

// --- constructor warnings without host support ---
{
  const run = (L) => {
    const out = [];
    const w = console.warn; console.warn = (...x) => out.push(x.map(String).join(' '));
    const f = globalThis.fetch; delete globalThis.fetch;
    const l = new L.ImageBitmapLoader();
    globalThis.fetch = f; console.warn = w;
    return [out, l.isImageBitmapLoader, l.options, Object.keys(l)];
  };
  assertSame(run(U), run(lil), 'ImageBitmapLoader ctor'); steps++;
}

// --- ImageBitmapLoader ---
async function bitmapRun(L, seed) {
  const r = rng(seed);
  const log = [];
  let n = 0;
  globalThis.createImageBitmap = (blob, opts) => {
    log.push(['cib', blob.tag, JSON.stringify(opts)]);
    return blob.tag.includes('badimg') ? Promise.reject(new TypeError('decode failed')) : Promise.resolve({ bitmap: n++, tag: blob.tag });
  };
  globalThis.fetch = (url, o) => {
    log.push(['fetch', url, o.credentials, JSON.stringify(o.headers), o.priority, o.cache, o.signal.aborted]);
    if (url.includes('neterr')) return Promise.reject(new TypeError('network down'));
    return Promise.resolve({ blob: () => Promise.resolve({ tag: url }) });
  };
  L.Cache.clear();
  L.Cache.enabled = r.next() < 0.6;
  const m = new L.LoadingManager(() => log.push(['m.load']), (u, a, b) => log.push(['m.progress', u, a, b]), (u) => log.push(['m.error', u]));
  const loader = new L.ImageBitmapLoader(m);
  if (r.next() < 0.5) loader.setPath('p/');
  if (r.next() < 0.3) loader.setCrossOrigin(r.pick(['use-credentials', 'anonymous']));
  if (r.next() < 0.3) loader.setWithCredentials(true);
  if (r.next() < 0.3) log.push(['opts', loader.setOptions({ imageOrientation: 'flipY' }) === loader]);
  if (r.next() < 0.2) loader.setRequestHeader({ 'X-A': '1' });
  for (let i = 0; i < 10; i++) {
    const id = i;
    const k = r.int(10);
    if (k < 7) {
      const ret = loader.load(r.pick(['a.png', 'b.png', 'badimg.png', 'neterr.png', undefined]),
        r.next() < 0.9 ? (b) => log.push(['onLoad', id, b.bitmap, b.tag]) : undefined, undefined,
        r.next() < 0.9 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
      log.push(['ret', id, ret]);
    } else if (k === 7) {
      log.push(['abort', loader.abort() === loader]);
    } else {
      await tick();
    }
  }
  for (let i = 0; i < 8; i++) await tick();
  log.push(['cache', Object.keys(L.Cache.files)]);
  L.Cache.clear(); L.Cache.enabled = false;
  delete globalThis.createImageBitmap;
  return log;
}
for (let s = 0; s < 200; s++) {
  assertSame(await bitmapRun(U, s), note(await bitmapRun(lil, s)), `ImageBitmapLoader seq ${s}`);
  steps++;
}

// --- AudioLoader (FileLoader + shared AudioContext) ---
async function audioRun(L, seed) {
  const r = rng(seed);
  const log = [];
  globalThis.fetch = (req) => {
    const name = req.url.replace(/^.*\//, '');
    log.push(['fetch', name, req.credentials, req.cache, [...req.headers]]);
    if (name.includes('404')) return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(new Uint8Array([1, 2, name.length]), { status: 200 }));
  };
  const ctx = {
    decodeAudioData: (buf, ok) => {
      const bytes = [...new Uint8Array(buf)];
      log.push(['decode', bytes]);
      if (bytes[2] === 7) throw new Error('sync decode throw'); // "xxx.ogg"
      return new Promise((res, rej) => setTimeout(() => {
        if (bytes[2] === 5) rej(new Error('bad audio')); // "b.ogg"
        else { ok({ audio: bytes }); res(); }
      }, 0));
    },
  };
  L.AudioContext.setContext(ctx);
  const m = new L.LoadingManager(() => log.push(['m.load']), (u, a, b) => log.push(['m.progress', u, a, b]), (u) => log.push(['m.error', u]));
  const loader = new L.AudioLoader(m);
  loader.setPath('http://h.test/');
  if (r.next() < 0.3) loader.setWithCredentials(true);
  if (r.next() < 0.3) loader.setRequestHeader({ 'X-B': '2' });
  const out = [];
  const err = console.error; console.error = (...x) => out.push(x.map((v) => errDesc(v)));
  for (let i = 0; i < 6; i++) {
    const id = i;
    loader.load(r.pick(['a.ogg', 'b.ogg', 'xxx.ogg', 'c404.ogg']), (b) => log.push(['onLoad', id, b.audio]), undefined,
      r.next() < 0.7 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
    if (r.next() < 0.4) await tick();
  }
  for (let i = 0; i < 10; i++) await tick();
  console.error = err;
  log.push(['console', out]);
  L.AudioContext.setContext(undefined);
  return log;
}
for (let s = 0; s < 200; s++) {
  assertSame(await audioRun(U, s), note(await audioRun(lil, s)), `AudioLoader seq ${s}`);
  steps++;
}
// --- AnimationLoader: JSON clips through a mocked fetch, parse, errors ---
function clipsJSON(r) {
  const types = ['number', 'vector', 'quaternion', 'color', 'bool', 'string'];
  const out = [];
  for (let c = 0, nc = 1 + r.int(3); c < nc; c++) {
    const tracks = [];
    for (let t = 0, nt = r.int(4); t < nt; t++) {
      const type = r.pick(types), n = 1 + r.int(4);
      const size = { number: 1, vector: 3, quaternion: 4, color: 3, bool: 1, string: 1 }[type];
      const times = Array.from({ length: n }, (_, i) => i * 0.5 + r.int(3) * 0.25);
      const values = Array.from({ length: n * size }, () => (type === 'bool' ? r.next() < 0.5 : type === 'string' ? 's' + r.int(9) : Math.round(r.next() * 100) / 10));
      const tr = { name: `obj${t}.${type === 'quaternion' ? 'quaternion' : 'position'}`, type, times, values };
      if (r.next() < 0.3) tr.interpolation = r.pick([2300, 2301, 2302]);
      tracks.push(tr);
    }
    const clip = { name: 'clip' + c, duration: r.next() < 0.3 ? -1 : 2, tracks, uuid: 'u' + c, blendMode: r.pick([2500, 2501]) };
    if (r.next() < 0.3) clip.userData = JSON.stringify({ k: c });
    out.push(clip);
  }
  return out;
}
async function animRun(L, seed) {
  const r = rng(seed);
  const log = [];
  const payload = JSON.stringify(clipsJSON(r));
  globalThis.fetch = (req) => {
    const name = req.url.replace(/^.*\//, '');
    log.push(['fetch', name, req.credentials, [...req.headers]]);
    if (name === 'bad.json') return Promise.resolve(new Response('{', { status: 200 }));
    if (name === 'badtrack.json') return Promise.resolve(new Response('[{"name":"x","tracks":[{"name":"a.b","times":[0],"values":[1]}]}]', { status: 200 }));
    if (name === 'gone.json') return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(payload, { status: 200 }));
  };
  const dump = (clips) => clips.map((c) => { const j = L.AnimationClip.toJSON(c); delete j.uuid; return [c.constructor.name, j, c.tracks.map((t) => [t.constructor.name, t.ValueTypeName, t.getInterpolation(), [...t.times], [...t.values]])]; });
  const m = new L.LoadingManager(() => log.push(['m.load']), undefined, (u) => log.push(['m.error', u]));
  const loader = new L.AnimationLoader(m);
  loader.setPath('http://h.test/');
  if (r.next() < 0.3) loader.setWithCredentials(true);
  const out = [];
  const err = console.error; console.error = (...x) => out.push(x.map((v) => errDesc(v)));
  const warn = console.warn; console.warn = (...x) => out.push(['warn', ...x.map(String)]);
  log.push(['parse', dump(loader.parse(JSON.parse(payload)))]);
  for (let i = 0; i < 4; i++) {
    const id = i;
    loader.load(r.pick(['a.json', 'bad.json', 'badtrack.json', 'gone.json']), (clips) => log.push(['onLoad', id, dump(clips)]), undefined,
      r.next() < 0.7 ? (e) => log.push(['onError', id, ...errDesc(e)]) : undefined);
  }
  for (let i = 0; i < 10; i++) await tick();
  console.error = err; console.warn = warn;
  log.push(['console', out]);
  return log;
}
for (let s = 0; s < 200; s++) {
  assertSame(await animRun(U, s), note(await animRun(lil, s)), `AnimationLoader seq ${s}`);
  steps++;
}
// Every path must have been exercised.
for (const k of ['fetch', 'cib', 'onLoad', 'onError:TypeError:decode failed', 'onError:TypeError:network down', 'onError:Error:bad audio', 'onError:Error:sync decode throw', 'onError:HttpError', 'abort', 'm.load', 'm.error', 'decode', 'parse', 'onError:SyntaxError', 'onError:Error:THREE.KeyframeTrack']) if (![...seen].some((x) => x.startsWith(k))) throw new Error(`path not covered: ${k} (${[...seen]})`);
globalThis.fetch = realFetch;
console.log(`loaders-file: ${steps} differential steps equal`);

// --- devtools probe: defined after load, every loader constructor reports to it ---
{
  globalThis.CustomEvent ??= class { constructor(t, i) { this.type = t; this.detail = i.detail; } };
  const run = (L) => {
    const seen = [];
    new L.ImageBitmapLoader(); new L.AudioLoader();
    globalThis.__THREE_DEVTOOLS__ = { dispatchEvent: (e) => seen.push([e.type, e.detail.constructor.name]) };
    new L.ImageBitmapLoader(); new L.AudioLoader();
    delete globalThis.__THREE_DEVTOOLS__;
    new L.AudioLoader();
    return seen;
  };
  const w = console.warn; console.warn = () => {};
  assertSame(run(U), run(lil), 'devtools probe');
  console.warn = w;
  console.log('loaders-file: devtools probe equal');
}
