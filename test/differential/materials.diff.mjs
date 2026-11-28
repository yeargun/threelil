// src/materials: every class, upstream (the built `three` package: its GLSL defaults are trimmed) vs threelil.
// Construction with random parameter sets (warnings captured), setValues, copy/clone across classes, toJSON
// (root and with meta, textures included), fromJSON (from either side's JSON), the 0-crossing accessors and
// needsUpdate (version), reflectivity/ior, iridescenceThicknessRange, clipping planes, dispose events,
// customProgramCacheKey's type. Math.random is reseeded per operation and side so generated uuids match.
import { differential, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as U from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';

const names = ['Material', 'LineBasicMaterial', 'LineDashedMaterial', 'PointsMaterial', 'SpriteMaterial', 'ShadowMaterial',
  'MeshBasicMaterial', 'MeshDepthMaterial', 'MeshDistanceMaterial', 'MeshLambertMaterial', 'MeshMatcapMaterial',
  'MeshNormalMaterial', 'MeshPhongMaterial', 'MeshToonMaterial', 'MeshStandardMaterial', 'MeshPhysicalMaterial',
  'ShaderMaterial', 'RawShaderMaterial'];
const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const con = captureConsole();
const counters = new Map();

const keys = ['color', 'map', 'opacity', 'transparent', 'side', 'blending', 'alphaTest', 'roughness', 'metalness', 'emissive',
  'normalScale', 'envMapRotation', 'clearcoat', 'sheen', 'transmission', 'iridescence', 'anisotropy', 'dispersion',
  'reflectivity', 'ior', 'iridescenceThicknessRange', 'linewidth', 'dashSize', 'size', 'rotation', 'wireframe', 'fog',
  'nope', 'userData', 'defines', 'uniforms', 'vertexShader', 'clippingPlanes', 'depthPacking', 'specular', 'shininess',
  'blendSrcAlpha', 'stencilRef', 'sheenColor', 'attenuationColor', 'lightMap', 'normalMap', 'clearcoatNormalMap', 'envMap',
  'matcap', 'gradientMap', 'combine', 'vertexColors', 'name', 'precision', 'extensions', 'glslVersion', 'displacementMap'];
const tex = (L, r) => { const t = new L.Texture(); t.name = 't' + r.int(3); return t; };
const value = (L, r) => r.pick([() => undefined, () => r.num(), () => r.int(3), () => 0, () => 0.5, () => new L.Vector2(r.num(), r.num()),
  () => new L.Vector3(1, 2, 3), () => new L.Euler(0.1, 0.2, 0.3, 'YXZ'), () => new L.Color(r.next(), r.next(), r.next()), () => 0xff8800,
  () => 'red', () => true, () => false, () => null, () => ({ a: r.int(3) }), () => tex(L, r), () => [r.int(500), r.int(500)],
  () => [new L.Plane(new L.Vector3(0, 1, 0), r.num())], () => ({ u: { value: r.pick([1, new L.Color(1, 0, 0), new L.Vector2(1, 2), new L.Matrix4(), null]) } })])();
const params = (L, r) => { if (r.next() < 0.2) return undefined; const v = {}; for (let i = r.int(5); i > 0; i--) v[r.pick(keys)] = value(L, r); return v; };
const make = (L, r, name = r.pick(names)) => new L[name](params(L, r));
const seq = (L) => { const k = L === U ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };

const ops = [
  { name: 'new', run: (L, s, r) => { s.m[r.int(3)] = make(L, r); } },
  { name: 'setValues', run: (L, s, r) => { s.m[r.int(3)].setValues(params(L, r)); } },
  { name: 'set', run: (L, s, r) => { const m = s.m[r.int(3)]; m[r.pick(keys)] = value(L, r); } },
  { name: 'copy', run: (L, s, r) => { const a = s.m[r.int(3)], b = s.m[r.int(3)]; return a.copy(b) === a; } },
  { name: 'clone', run: (L, s, r) => { const c = s.m[r.int(3)].clone(); s.m[r.int(3)] = c; return c.constructor.name; } },
  { name: 'toJSON', run: (L, s, r) => r.next() < 0.6 ? s.m[r.int(3)].toJSON() : (s.m[r.int(3)].toJSON(s.meta), s.meta) },
  { name: 'fromJSON', run: (L, s, r) => {
    const src = s.m[r.int(3)], dst = s.m[r.int(3)];
    const json = JSON.parse(JSON.stringify(src.toJSON()));
    if (r.next() < 0.3) { json.normalScale = r.num(); json.vertexColors = r.int(2); json.iridescenceThicknessRange = [1, 2]; json.sheenColor = 0x123456; }
    const textures = {}; for (const t of json.textures ?? []) textures[t.uuid] = tex(L, r);
    return dst.fromJSON(json, textures) === dst;
  } },
  { name: 'version', run: (L, s, r) => {
    const m = s.m[r.int(3)]; const k = r.pick(['alphaTest', 'clearcoat', 'sheen', 'transmission', 'iridescence', 'anisotropy', 'dispersion', 'diffuseRoughness', 'retroreflectivity']);
    m[k] = r.pick([0, 0.5, -1, 1, null, '1']); m.needsUpdate = r.pick([true, false, 1]); return [m.version, m[k]];
  } },
  { name: 'reflectivity', run: (L, s, r) => { const m = s.m[r.int(3)]; m.reflectivity = r.num(); return [m.reflectivity, m.ior]; } },
  { name: 'dispose', run: (L, s, r) => { const m = s.m[r.int(3)]; const ev = []; m.addEventListener('dispose', (e) => ev.push(e.type, e.target === m)); m.dispose(); return ev; } },
  { name: 'hooks', run: (L, s, r) => { const m = s.m[r.int(3)]; return [typeof m.customProgramCacheKey(), m.onBeforeCompile(), m.onBeforeRender(), m.id - s.m[0].id]; } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => { seq(L); try { return con.run(s.log, () => run(L, s, r)); } catch (e) { if (e instanceof TypeError) throw new TypeError('engine TypeError (message names minified identifiers)'); throw e; } finally { Math.random = realRandom; } }; }

const n = differential({
  title: 'materials', upstream: U, threelil: lil, ops, sequences: 1500, length: 14,
  setup: (L, r) => { seq(L); const log = []; const safe = () => con.run(log, () => { try { return make(L, r); } catch { return new L.MeshBasicMaterial(); } });
    const s = { m: [safe(), safe(), safe()], meta: { textures: {}, images: {} }, log }; Math.random = realRandom; s.objects = [s.m, s.meta, s.log]; return s; },
});
con.restore();
for (const name of names) shape(name, U[name], lil[name]);
for (const name of names) if (Object.getPrototypeOf(lil[name]).name !== Object.getPrototypeOf(U[name]).name) throw new Error(`${name} base class`);
// Own keys in creation order, non-enumerable included. Documented deviations (docs/design/materials.md §4): the
// non-enumerable `id` (last of Material's keys) and MeshPhysicalMaterial's `reflectivity` accessor (last).
const own = (o) => Reflect.ownKeys(o).filter((k) => k !== 'id' && k !== 'reflectivity').join();
for (const name of names) if (own(new U[name]()) !== own(new lil[name]())) throw new Error(`${name} own keys\n${own(new U[name]())}\n${own(new lil[name]())}`);
const d = Object.getOwnPropertyDescriptor(new lil.MeshPhysicalMaterial(), 'reflectivity'), du = Object.getOwnPropertyDescriptor(new U.MeshPhysicalMaterial(), 'reflectivity');
for (const f of ['enumerable', 'configurable']) if (d[f] !== du[f]) throw new Error('reflectivity descriptor ' + f);
console.log(`materials: ${n} differential steps equal, ${names.length} class shapes equal`);
