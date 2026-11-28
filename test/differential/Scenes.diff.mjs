// Fog, FogExp2, Scene: random operations through upstream (src) and threelil (dist), including
// construction patterns, mutations, clone, copy (recursive default/true/false), toJSON (root & meta),
// __THREE_DEVTOOLS__ observe event, class shapes, descriptors, arity, and plain-JS subclasses.
import { differential, assertSame, rng } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const counters = new Map();
const seq = (L) => { const k = L === UL ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };

const make = (M) => {
  class SubFog extends M.Fog {
    constructor(c, n, f) { super(c, n, f); this.tag = 'sf'; }
  }
  class SubFogExp2 extends M.FogExp2 {
    constructor(c, d) { super(c, d); this.tag = 'sfe'; }
  }
  class SubScene extends M.Scene {
    constructor() { super(); this.tag = 'ss'; this.copies = 0; }
    copy(source, recursive) { this.copies++; return super.copy(source, recursive); }
    toJSON(meta) { const d = super.toJSON(meta); d.object.tag = this.tag; return d; }
  }
  return { ...M, SubFog, SubFogExp2, SubScene };
};
const UL = make(up), LL = make(lil);

const colorArg = (L, r) => r.pick([
  () => undefined,
  () => r.int(0x1000000),
  () => '#336699',
  () => 'rebeccapurple',
  () => new L.Color(r.next(), r.next(), r.next()),
])();

const makeFog = (L, r) => {
  const kind = r.int(4);
  if (kind === 0) return r.next() < 0.3 ? new L.Fog() : new L.Fog(colorArg(L, r), r.next() < 0.2 ? undefined : r.num(), r.next() < 0.2 ? undefined : r.num());
  if (kind === 1) return r.next() < 0.3 ? new L.FogExp2() : new L.FogExp2(colorArg(L, r), r.next() < 0.2 ? undefined : r.num());
  if (kind === 2) return new L.SubFog(colorArg(L, r), r.num(), r.num());
  return new L.SubFogExp2(colorArg(L, r), r.num());
};

const makeMat = (tag) => {
  const m = { tag, clone() { return makeMat(this.tag + '+'); } };
  return m;
};

const makeTex = (L, r, isRT = false) => {
  const t = new L.DataTexture(new Uint8Array([r.int(255), r.int(255), r.int(255), 255]), 1, 1);
  t.name = 't' + r.int(9);
  t.isRenderTargetTexture = isRT;
  return t;
};

const fogSnap = (f) => f === null ? null : {
  ctor: f.constructor.name,
  keys: Object.keys(f),
  isFog: f.isFog,
  isFogExp2: f.isFogExp2,
  name: f.name,
  color: [f.color.r, f.color.g, f.color.b],
  near: f.near,
  far: f.far,
  density: f.density,
  tag: f.tag,
};

const texSnap = (t) => t === null ? null : (t.isColor ? ['Color', t.r, t.g, t.b] : ['Tex', t.uuid, t.name, t.isRenderTargetTexture]);

const sceneSnap = (sc) => ({
  ctor: sc.constructor.name,
  keys: Object.keys(sc),
  isScene: sc.isScene,
  type: sc.type,
  name: sc.name,
  uuid: sc.uuid,
  background: texSnap(sc.background),
  environment: texSnap(sc.environment),
  fog: fogSnap(sc.fog),
  backgroundBlurriness: sc.backgroundBlurriness,
  backgroundIntensity: sc.backgroundIntensity,
  backgroundRotation: sc.backgroundRotation.toArray(),
  environmentIntensity: sc.environmentIntensity,
  environmentRotation: sc.environmentRotation.toArray(),
  overrideMaterial: sc.overrideMaterial ? sc.overrideMaterial.tag : null,
  matrixAutoUpdate: sc.matrixAutoUpdate,
  children: sc.children.map((c) => [c.name, c.position.toArray(), c.children.length]),
  tag: sc.tag,
  copies: sc.copies,
});

const ops = [
  { name: 'newFog', run: (L, s, r) => { s.fogs[r.int(s.fogs.length)] = makeFog(L, r); } },
  { name: 'mutFog', run: (L, s, r) => {
    const f = s.fogs[r.int(s.fogs.length)];
    f.name = 'f' + r.int(10);
    f.color.setHex(r.int(0x1000000));
    if (f.isFog) { f.near = r.num(); f.far = r.num(); } else { f.density = r.num(); }
  } },
  { name: 'cloneFog', run: (L, s, r) => {
    const f = s.fogs[r.int(s.fogs.length)];
    const c = f.clone();
    assertSame(c !== f && c.color !== f.color, true, 'fog clone fresh');
    return fogSnap(c);
  } },
  { name: 'fogToJSON', run: (L, s, r) => s.fogs[r.int(s.fogs.length)].toJSON(r.pick([undefined, 'meta', {}])) },
  { name: 'newScene', run: (L, s, r) => {
    const sc = r.next() < 0.35 ? new L.SubScene() : new L.Scene();
    sc.name = 'sc' + r.int(10);
    s.scenes[r.int(s.scenes.length)] = sc;
  } },
  { name: 'setBackground', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    sc.background = r.pick([() => null, () => new L.Color(colorArg(L, r)), () => makeTex(L, r, false)])();
  } },
  { name: 'setEnvironment', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    sc.environment = r.pick([() => null, () => makeTex(L, r, false), () => makeTex(L, r, true)])();
  } },
  { name: 'setFog', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    sc.fog = r.next() < 0.25 ? null : s.fogs[r.int(s.fogs.length)].clone();
  } },
  { name: 'setProps', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    sc.name = 's' + r.int(20);
    sc.backgroundBlurriness = r.num();
    sc.backgroundIntensity = r.num();
    sc.backgroundRotation.set(r.num(), r.num(), r.num(), r.pick(['XYZ', 'YXZ', 'ZYX']));
    sc.environmentIntensity = r.num();
    sc.environmentRotation.set(r.num(), r.num(), r.num(), r.pick(['XYZ', 'ZXY', 'YZX']));
    sc.overrideMaterial = r.next() < 0.4 ? null : makeMat('m' + r.int(5));
    sc.matrixAutoUpdate = r.pick([true, false, 1, 0]);
  } },
  { name: 'addChild', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    const o = new L.Object3D();
    o.name = 'c' + r.int(10);
    o.position.set(r.num(), r.num(), r.num());
    if (r.next() < 0.4) { const g = new L.Object3D(); g.name = 'gc' + r.int(5); o.add(g); }
    sc.add(o);
  } },
  { name: 'clearChildren', run: (L, s, r) => { s.scenes[r.int(s.scenes.length)].clear(); } },
  { name: 'copyScene', run: (L, s, r) => {
    const a = s.scenes[r.int(s.scenes.length)], b = s.scenes[r.int(s.scenes.length)];
    if (a === b) return 'self';
    const mode = r.int(4);
    const res = mode === 0 ? a.copy(b) : a.copy(b, [undefined, true, false][mode - 1]);
    return res === a;
  } },
  { name: 'cloneScene', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    const mode = r.int(3);
    const c = mode === 0 ? sc.clone() : sc.clone(mode === 1);
    return sceneSnap(c);
  } },
  { name: 'sceneToJSON', run: (L, s, r) => {
    const sc = s.scenes[r.int(s.scenes.length)];
    return r.next() < 0.6 ? sc.toJSON() : sc.toJSON('');
  } },
];

for (const op of ops) {
  const run = op.run;
  op.run = (L, s, r) => {
    seq(L);
    try { return run(L, s, r); } finally { Math.random = realRandom; }
  };
}

const n = differential({
  title: 'Scenes', upstream: UL, threelil: LL, ops, sequences: 1000, length: 14,
  setup: (L, r) => {
    seq(L);
    const s = {
      fogs: [makeFog(L, r), makeFog(L, r), makeFog(L, r)],
      scenes: [new L.Scene(), new L.SubScene(), new L.Scene()],
    };
    Math.random = realRandom;
    Object.defineProperty(s, 'objects', { get: () => [s.fogs.map(fogSnap), s.scenes.map(sceneSnap)] });
    return s;
  },
});

// Class shapes, descriptors, arity, inheritance.
for (const name of ['Fog', 'FogExp2', 'Scene']) shape(name, up[name], lil[name]);
const desc = (o) => Reflect.ownKeys(o).map((k) => { const p = Object.getOwnPropertyDescriptor(o, k); return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`; }).join();
for (const name of ['Fog', 'FogExp2', 'Scene']) assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own descriptors`);
if (Object.getPrototypeOf(lil.Scene) !== lil.Object3D) throw new Error('Scene base class');
if (!(new lil.Scene() instanceof lil.Object3D) || !(new lil.Scene() instanceof lil.EventDispatcher)) throw new Error('Scene instanceof');

// Arity checks explicitly (Fog=1, FogExp2=1, Scene=0, Scene.prototype.copy=2, Scene.prototype.toJSON=1).
assertSame([up.Fog.length, up.FogExp2.length, up.Scene.length, up.Scene.prototype.copy.length, up.Scene.prototype.toJSON.length],
  [lil.Fog.length, lil.FogExp2.length, lil.Scene.length, lil.Scene.prototype.copy.length, lil.Scene.prototype.toJSON.length], 'arities');

// Clone independence & subclass checks.
for (const M of [UL, LL]) {
  const s1 = new M.Scene();
  s1.background = new M.Color(0x112233);
  s1.environment = new M.Texture();
  s1.fog = new M.Fog(0x445566, 2, 50);
  s1.overrideMaterial = makeMat('ov');
  const s2 = s1.clone();
  if (s2.background === s1.background || s2.environment === s1.environment || s2.fog === s1.fog || s2.overrideMaterial === s1.overrideMaterial) {
    throw new Error('Scene.clone shared references');
  }
  if (!(new M.SubScene().clone() instanceof M.SubScene)) throw new Error('SubScene.clone lost subclass');
  if (new M.SubFog(0xffffff).clone().constructor !== M.Fog) throw new Error('SubFog.clone should return Fog');
  if (new M.SubFogExp2(0xffffff).clone().constructor !== M.FogExp2) throw new Error('SubFogExp2.clone should return FogExp2');
}

// __THREE_DEVTOOLS__ hook.
const devEvents = (M) => {
  const seen = [];
  globalThis.__THREE_DEVTOOLS__ = { dispatchEvent(e) { seen.push([e.type, e.detail instanceof M.Scene, e.detail.isScene]); } };
  try { new M.Scene(); } finally { delete globalThis.__THREE_DEVTOOLS__; }
  return seen;
};
assertSame(devEvents(up), devEvents(lil), '__THREE_DEVTOOLS__ observe');

console.log(`Scenes: ${n} differential steps equal, 3 class shapes equal`);
