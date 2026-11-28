// MaterialLoader: upstream (the built `three` package, as materials.diff.mjs) vs threelil. Random materials of
// every class serialized with upstream `toJSON`, textures present / missing in the loader's map, unknown types
// (warnOnce), prototype-key types, registered custom classes (also overriding a built-in name), patched static
// and overridden instance `createMaterialFromType`, malformed JSON; the public state of the result, its toJSON,
// round trips both ways, warnings and thrown errors compare. `load` through a mocked fetch.
import { shape, captureConsole } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as U from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';

shape('MaterialLoader', U.MaterialLoader, lil.MaterialLoader);
for (const k of ['createMaterialFromType', 'registerMaterial']) {
  const a = Object.getOwnPropertyDescriptor(U.MaterialLoader, k), b = Object.getOwnPropertyDescriptor(lil.MaterialLoader, k);
  assertSame([a.writable, a.enumerable, a.configurable, a.value.name, a.value.length], [b.writable, b.enumerable, b.configurable, b.value.name, b.value.length], `static ${k}`);
}
let steps = 0;
const seen = new Set();
const con = captureConsole();
const realRandom = Math.random;
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const errMsg = (m) => String(m).replace(/^.* is not (a constructor|a function|iterable)/, '<expr> is not $1');
const errDesc = (e) => (e && typeof e === 'object' ? [e.constructor.name, errMsg(e.message)] : e);
const tick = () => new Promise((res) => setTimeout(res, 0));

const names = ['Material', 'LineBasicMaterial', 'LineDashedMaterial', 'PointsMaterial', 'SpriteMaterial', 'ShadowMaterial',
  'MeshBasicMaterial', 'MeshDepthMaterial', 'MeshDistanceMaterial', 'MeshLambertMaterial', 'MeshMatcapMaterial',
  'MeshNormalMaterial', 'MeshPhongMaterial', 'MeshToonMaterial', 'MeshStandardMaterial', 'MeshPhysicalMaterial',
  'ShaderMaterial', 'RawShaderMaterial'];
const keys = ['color', 'map', 'opacity', 'transparent', 'side', 'blending', 'alphaTest', 'roughness', 'metalness', 'emissive',
  'normalScale', 'envMapRotation', 'clearcoat', 'sheen', 'transmission', 'iridescence', 'anisotropy', 'dispersion',
  'reflectivity', 'ior', 'iridescenceThicknessRange', 'linewidth', 'dashSize', 'size', 'rotation', 'wireframe', 'fog',
  'userData', 'defines', 'uniforms', 'vertexShader', 'clippingPlanes', 'depthPacking', 'specular', 'shininess',
  'blendSrcAlpha', 'stencilRef', 'sheenColor', 'attenuationColor', 'lightMap', 'normalMap', 'clearcoatNormalMap', 'envMap',
  'matcap', 'gradientMap', 'combine', 'vertexColors', 'name', 'extensions', 'glslVersion', 'displacementMap', 'alphaMap',
  'aoMap', 'bumpMap', 'roughnessMap', 'emissiveMap', 'specularMap', 'sheenColorMap', 'transmissionMap', 'depthWrite',
  'polygonOffset', 'dithering', 'toneMapped', 'visible', 'forceSinglePass', 'premultipliedAlpha', 'colorWrite'];
// Values built with upstream classes (the source of the JSON is always upstream).
const uniform = (r) => r.pick([() => r.num(), () => new U.Color(r.next(), r.next(), r.next()), () => new U.Vector2(r.num(), r.num()),
  () => new U.Vector3(1, r.num(), 3), () => new U.Vector4(1, 2, r.num(), 4), () => new U.Matrix3(), () => new U.Matrix4().makeRotationX(r.num()),
  () => srcTex(r), () => [1, 2, 3], () => true])();
const srcTex = (r) => { const t = new U.Texture(); t.name = 't' + r.int(3); return t; };
const value = (r) => r.pick([() => r.num(), () => r.int(3), () => 0, () => 0.5, () => new U.Vector2(r.num(), r.num()),
  () => new U.Euler(0.1, 0.2, 0.3, 'YXZ'), () => new U.Color(r.next(), r.next(), r.next()), () => 0xff8800, () => true, () => false,
  () => ({ a: r.int(3) }), () => srcTex(r), () => [r.int(500), r.int(500)], () => [new U.Plane(new U.Vector3(0, 1, 0), r.num())],
  () => ({ u: { value: uniform(r) }, w: { value: uniform(r) } }), () => ({ DEF: r.int(3) })])();

function sourceJSON(r) {
  const name = r.pick(names);
  let m;
  con.run([], () => {
    try { m = new U[name](); } catch { m = new U.MeshBasicMaterial(); }
    for (let i = r.int(8); i > 0; i--) { try { m[r.pick(keys)] = value(r); } catch { /* setter refused */ } }
  });
  let json;
  try { json = JSON.parse(JSON.stringify(m.toJSON())); } catch { json = JSON.parse(JSON.stringify(new U.MeshBasicMaterial().toJSON())); }
  delete json.metadata;
  if (r.next() < 0.15) { json.normalScale = r.num(); json.vertexColors = r.int(2); json.iridescenceThicknessRange = [1, 2]; json.sheenColor = 0x123456; }
  return json;
}
function brokenJSON(r) {
  return r.pick([() => ({}), () => ({ type: 'Nope' + r.int(2) }), () => ({ type: r.pick(['constructor', 'toString', 'hasOwnProperty', '__proto__']) }),
    () => ({ type: 'MeshBasicMaterial', color: 'x', map: 'missing', uniforms: 3 }), () => ({ type: 'ShaderMaterial', uniforms: { a: { type: 't', value: 'gone' } } }),
    () => ({ type: 'MeshStandardMaterial', normalScale: [1], envMapRotation: 'x' }), () => null, () => 5])();
}
// Public state: constructor, enumerable keys in order and their values (functions by type only), and toJSON.
const desc = (m) => [m.constructor.name, Object.getPrototypeOf(m.constructor).name, m, JSON.parse(JSON.stringify(m.toJSON()))];

function texturesFor(L, json, r) {
  const t = {};
  const uuids = new Set((json && json.textures || []).map((x) => x.uuid));
  for (const k of Object.keys(json && typeof json === 'object' ? json : {})) if (typeof json[k] === 'string' && json[k].length === 36) uuids.add(json[k]);
  for (const u of uuids) if (r.next() < 0.85) { const x = new L.Texture(); x.uuid = u; x.name = 'n' + r.int(3); t[u] = x; }
  return t;
}

class Custom {}
function parseRun(L, json, seed, mode) {
  const r = rng(seed);
  const log = [];
  Math.random = seeded(seed);
  try {
    return con.run(log, () => {
      let loader = new L.MaterialLoader();
      if (mode === 'override') {
        loader = new (class extends L.MaterialLoader { createMaterialFromType(t) { seen.add('override'); return new L.MeshLambertMaterial(); } })();
      }
      if (r.next() < 0.8) { const t = texturesFor(L, json, r); assertSame(loader.setTextures(t) === loader, true); }
      try {
        const m = loader.parse(json);
        seen.add('parse:' + m.type);
        return ['ok', desc(m), loader.textures === loader.textures, log];
      } catch (e) {
        seen.add('throw:' + (e && e.constructor.name));
        return ['throw', errDesc(e), log];
      }
    });
  } finally {
    Math.random = realRandom;
  }
}

const strip = (j) => { const c = JSON.parse(JSON.stringify(j)); delete c.uuid; delete c.metadata; return c; };
const trip = (L, j, seed) => { Math.random = seeded(seed); try { return con.run([], () => JSON.parse(JSON.stringify(new L.MaterialLoader().parse(JSON.parse(JSON.stringify(j))).toJSON()))); } finally { Math.random = realRandom; } };

for (let s = 0; s < 1200; s++) {
  const r = rng(s);
  const broken = s % 8 === 7;
  const json = broken ? brokenJSON(r) : sourceJSON(r);
  const a = parseRun(U, JSON.parse(JSON.stringify(json)), s);
  const b = parseRun(lil, JSON.parse(JSON.stringify(json)), s);
  assertSame(a, b, `MaterialLoader.parse seq ${s}`);
  if (a[0] === 'ok' && a[a.length - 1].length) seen.add('warn');
  steps++;
  if (a[0] === 'ok' && !broken) {
    const there = trip(lil, json, 1e6 + s);
    assertSame(there, trip(U, json, 1e6 + s), `round trip upstream->threelil seq ${s}`);
    assertSame(trip(U, there, 2e6 + s), trip(lil, there, 2e6 + s), `round trip threelil->upstream seq ${s}`);
    seen.add('roundtrip');
    steps++;
  }
}

// Static createMaterialFromType for every name, unknown names twice (warnOnce), and a non-string type.
for (const t of [...names, 'Nope0', 'Nope0', undefined, 7]) {
  const run = (L) => { const log = []; Math.random = seeded(9); try { return con.run(log, () => [desc(L.MaterialLoader.createMaterialFromType(t)), log]); } finally { Math.random = realRandom; } };
  assertSame(run(U), run(lil), `createMaterialFromType ${t}`);
  steps++;
}
// Instance override, then a patched static seen through the instance method.
for (let s = 0; s < 40; s++) {
  const json = sourceJSON(rng(5e6 + s));
  assertSame(parseRun(U, json, s, 'override'), parseRun(lil, json, s, 'override'), `override seq ${s}`);
  steps++;
}
for (const L of [U, lil]) { L.MaterialLoader._saved = L.MaterialLoader.createMaterialFromType; L.MaterialLoader.createMaterialFromType = (t) => { seen.add('static'); return new L.PointsMaterial(); }; }
for (let s = 0; s < 40; s++) {
  const json = sourceJSON(rng(6e6 + s));
  assertSame(parseRun(U, json, s), parseRun(lil, json, s), `patched static seq ${s}`);
  steps++;
}
for (const L of [U, lil]) { L.MaterialLoader.createMaterialFromType = L.MaterialLoader._saved; delete L.MaterialLoader._saved; }
// Registered classes: a new name, then one shadowing a built-in (registered names win, as upstream's spread).
for (const L of [U, lil]) {
  const Mine = class MyMaterial extends L.MeshPhongMaterial { constructor() { super(); this.type = 'MyMaterial'; this.extra = 1; } };
  assertSame(L.MaterialLoader.registerMaterial('MyMaterial', Mine), undefined);
  L.MaterialLoader.registerMaterial('MeshBasicMaterial', class Shadowed extends L.MeshToonMaterial {});
}
for (let s = 0; s < 120; s++) {
  const r = rng(7e6 + s);
  const json = sourceJSON(r);
  if (s % 3 === 0) json.type = 'MyMaterial';
  if (s % 3 === 1) json.type = 'MeshBasicMaterial';
  const a = parseRun(U, json, s), b = parseRun(lil, json, s);
  assertSame(a, b, `registered seq ${s}`);
  if (a[0] === 'ok') seen.add('registered:' + a[1][0]);
  steps++;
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
    if (name === 'null.json') return Promise.resolve(new Response('null', { status: 200 }));
    if (name === 'gone.json') return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(payload, { status: 200 }));
  };
  Math.random = seeded(seed);
  const m = new L.LoadingManager(() => log.push(['m.load']), undefined, (u) => log.push(['m.error', u]));
  const loader = new L.MaterialLoader(m);
  loader.setPath('http://h.test/');
  if (r.next() < 0.3) loader.setWithCredentials(true);
  if (r.next() < 0.3) loader.setRequestHeader({ 'X-A': '1' });
  const out = [];
  const err = console.error, warn = console.warn;
  console.error = (...x) => out.push(['e', ...x.map((v) => errDesc(v))]);
  console.warn = (...x) => out.push(['w', ...x.map((v) => errDesc(v))]);
  for (let i = 0; i < 4; i++) {
    const id = i;
    loader.load(r.pick(['a.json', 'bad.json', 'null.json', 'gone.json']), (mat) => { seen.add('onLoad'); log.push(['onLoad', id, desc(mat)]); }, undefined,
      r.next() < 0.7 ? (e) => { seen.add('onError:' + e.constructor.name); log.push(['onError', id, ...errDesc(e)]); } : undefined);
  }
  for (let i = 0; i < 10; i++) await tick();
  console.error = err; console.warn = warn; Math.random = realRandom;
  if (out.some((x) => x[0] === 'e')) seen.add('console.error');
  log.push(['console', out]);
  return log;
}
for (let s = 0; s < 150; s++) {
  assertSame(await loadRun(U, s), await loadRun(lil, s), `MaterialLoader.load seq ${s}`);
  steps++;
}
globalThis.fetch = realFetch;
con.restore();

for (const k of [...names.map((n) => 'parse:' + n), 'roundtrip', 'warn', 'throw:TypeError', 'override', 'static', 'registered:MyMaterial',
  'registered:Shadowed', 'onLoad', 'onError:SyntaxError', 'onError:TypeError', 'onError:HttpError', 'console.error']) {
  if (!seen.has(k)) throw new Error(`path not covered: ${k} (${[...seen]})`);
}
console.log(`loaders-material: ${steps} differential steps equal`);
