// RenderTarget & RenderTarget3D: random operations through upstream (src) and threelil (dist), checking
// constructor options, MRT count, texture/depthTexture accessors & ownership, _setTextureOptions, setSize
// (including #31693 isArrayTexture behavior), clone (#20328 source/image independence), copy, dispose events,
// class shapes, descriptors, arity, and plain-JS subclasses.
import { differential, assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const con = captureConsole();
const counters = new Map();
const seq = (L) => { const k = L === UL ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };

const make = (M) => {
  class SubRT extends M.RenderTarget {
    constructor(w, h, o) { super(w, h, o); this.tag = 'srt'; this.disposes = 0; }
    dispose() { this.disposes++; super.dispose(); }
  }
  class SubRT3D extends M.RenderTarget3D {
    constructor(w, h, d, o) { super(w, h, d, o); this.tag = 'srt3'; }
  }
  return { ...M, SubRT, SubRT3D };
};
const UL = make(up), LL = make(lil);

const randOptions = (L, s, r) => {
  const mode = r.int(5);
  if (mode === 0) return undefined;
  if (mode === 1) return {};
  if (mode === 2) return null;
  const o = {};
  if (r.next() < 0.4) o.generateMipmaps = r.next() < 0.5;
  if (r.next() < 0.4) o.mipmapsAutoUpdate = r.next() < 0.5;
  if (r.next() < 0.4) o.magFilter = r.pick([L.NearestFilter, L.LinearFilter]);
  if (r.next() < 0.4) o.minFilter = r.pick([L.NearestFilter, L.LinearFilter, L.LinearMipmapLinearFilter]);
  if (r.next() < 0.4) o.format = r.pick([L.RGBAFormat, L.RedFormat, L.RGFormat]);
  if (r.next() < 0.4) o.type = r.pick([L.UnsignedByteType, L.HalfFloatType, L.FloatType]);
  if (r.next() < 0.3) o.internalFormat = r.pick([null, 'RGBA8', 'RGBA16F']);
  if (r.next() < 0.4) o.wrapS = r.pick([L.ClampToEdgeWrapping, L.RepeatWrapping, L.MirroredRepeatWrapping]);
  if (r.next() < 0.4) o.wrapT = r.pick([L.ClampToEdgeWrapping, L.RepeatWrapping]);
  if (r.next() < 0.3) o.wrapR = r.pick([L.ClampToEdgeWrapping, L.RepeatWrapping]);
  if (r.next() < 0.3) o.anisotropy = r.pick([1, 2, 4, 8]);
  if (r.next() < 0.3) o.colorSpace = r.pick([L.NoColorSpace, L.SRGBColorSpace]);
  if (r.next() < 0.3) o.flipY = r.next() < 0.5;
  if (r.next() < 0.3) o.mapping = r.pick([L.UVMapping, L.CubeReflectionMapping]);
  if (r.next() < 0.4) o.depthBuffer = r.next() < 0.5;
  if (r.next() < 0.4) o.stencilBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.resolveColorBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.resolveDepthBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.resolveStencilBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.storeMultisampledColorBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.storeMultisampledDepthBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.storeMultisampledStencilBuffer = r.next() < 0.5;
  if (r.next() < 0.4) o.depthTexture = r.pick([null, s.depths[r.int(s.depths.length)], new L.DepthTexture(4, 4)]);
  if (r.next() < 0.4) o.samples = r.pick([0, 2, 4]);
  if (r.next() < 0.5) o.count = r.pick([0, 1, 2, 3]);
  if (r.next() < 0.4) o.depth = r.pick([1, 2, 4]);
  if (r.next() < 0.3) o.multiview = r.next() < 0.5;
  if (r.next() < 0.3) o.useArrayDepthTexture = r.next() < 0.5;
  return o;
};

const listen = (s, rt) => {
  rt.addEventListener('dispose', (e) => s.events.push([e.type, s.rts.indexOf(e.target)]));
};

const makeRT = (L, s, r) => {
  const kind = r.int(4);
  const w = r.pick([0, 1, 4, 16]), h = r.pick([0, 1, 4, 8]), d = r.pick([1, 2, 4]);
  const opts = randOptions(L, s, r);
  let rt;
  if (kind === 0) rt = r.next() < 0.25 ? new L.RenderTarget() : new L.RenderTarget(w, h, opts);
  else if (kind === 1) rt = r.next() < 0.25 ? new L.RenderTarget3D() : new L.RenderTarget3D(w, h, d, opts);
  else if (kind === 2) rt = new L.SubRT(w, h, opts);
  else rt = new L.SubRT3D(w, h, d, opts);
  listen(s, rt);
  return rt;
};

const rtIdx = (s, rt) => (rt === null ? 'null' : rt === undefined ? 'undef' : s.rts.indexOf(rt));

const texSnap = (s, t) => t === undefined ? 'undef' : t === null ? null : {
  ctor: t.constructor.name,
  uuid: t.uuid,
  srcUuid: t.source ? t.source.uuid : null,
  image: t.image ? { width: t.image.width, height: t.image.height, depth: t.image.depth } : t.image,
  isRenderTargetTexture: t.isRenderTargetTexture,
  isData3DTexture: t.isData3DTexture,
  isArrayTexture: t.isArrayTexture,
  isDepthTexture: t.isDepthTexture,
  rt: rtIdx(s, t.renderTarget),
  mapping: t.mapping,
  wrapS: t.wrapS,
  wrapT: t.wrapT,
  wrapR: t.wrapR,
  magFilter: t.magFilter,
  minFilter: t.minFilter,
  format: t.format,
  type: t.type,
  anisotropy: t.anisotropy,
  colorSpace: t.colorSpace,
  flipY: t.flipY,
  generateMipmaps: t.generateMipmaps,
  mipmapsAutoUpdate: t.mipmapsAutoUpdate,
  internalFormat: t.internalFormat,
};

const rtSnap = (s, rt) => ({
  ctor: rt.constructor.name,
  keys: Object.keys(rt),
  isRenderTarget: rt.isRenderTarget,
  isRenderTarget3D: rt.isRenderTarget3D,
  width: rt.width,
  height: rt.height,
  depth: rt.depth,
  scissor: rt.scissor.toArray(),
  scissorTest: rt.scissorTest,
  viewport: rt.viewport.toArray(),
  textures: rt.textures.map((t) => texSnap(s, t)),
  textureSame: rt.texture === rt.textures[0],
  depthBuffer: rt.depthBuffer,
  stencilBuffer: rt.stencilBuffer,
  resolveColorBuffer: rt.resolveColorBuffer,
  resolveDepthBuffer: rt.resolveDepthBuffer,
  resolveStencilBuffer: rt.resolveStencilBuffer,
  storeMultisampledColorBuffer: rt.storeMultisampledColorBuffer,
  storeMultisampledDepthBuffer: rt.storeMultisampledDepthBuffer,
  storeMultisampledStencilBuffer: rt.storeMultisampledStencilBuffer,
  depthTexture: texSnap(s, rt.depthTexture),
  samples: rt.samples,
  multiview: rt.multiview,
  useArrayDepthTexture: rt.useArrayDepthTexture,
  tag: rt.tag,
  disposes: rt.disposes,
});

const ops = [
  { name: 'new', run: (L, s, r) => { s.rts[r.int(s.rts.length)] = makeRT(L, s, r); } },
  { name: 'setSize', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    rt.viewport.set(1, 2, 3, 4);
    rt.scissor.set(5, 6, 7, 8);
    if (r.next() < 0.25) rt.setSize(rt.width, rt.height, rt.depth);
    else if (r.next() < 0.5) rt.setSize(r.pick([1, 8, 32]), r.pick([1, 8, 16]));
    else rt.setSize(r.pick([1, 8, 32]), r.pick([1, 8, 16]), r.pick([1, 2, 8]));
  } },
  { name: 'setTexture', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    const t = r.next() < 0.5 ? new L.Texture({ width: 2, height: 2, depth: 1 }) : new L.Data3DTexture(null, 2, 2, 2);
    rt.texture = t;
    return rt.texture === rt.textures[0];
  } },
  { name: 'setDepthTexture', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    const mode = r.int(4);
    if (mode === 0) rt.depthTexture = null;
    else if (mode === 1) rt.depthTexture = s.depths[r.int(s.depths.length)];
    else if (mode === 2) rt.depthTexture = rt.depthTexture;
    else { const dt = new L.DepthTexture(4, 4); s.depths[r.int(s.depths.length)] = dt; rt.depthTexture = dt; }
  } },
  { name: 'setTexOpts', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    const o = randOptions(L, s, r);
    if (o !== null) rt._setTextureOptions(o);
  } },
  { name: 'clone', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    const c = rt.clone();
    for (let i = 0; i < c.textures.length; i++) {
      if (c.textures[i] === rt.textures[i]) throw new Error('clone shared texture');
      if (c.textures[i].source === rt.textures[i].source) throw new Error('clone shared source');
      if (c.textures[i].image === rt.textures[i].image) throw new Error('clone shared image');
      if (c.textures[i].renderTarget !== c) throw new Error('clone texture renderTarget');
    }
    if (rt.depthTexture !== null && rt.depthTexture.renderTarget === rt) {
      if (c.depthTexture === rt.depthTexture || c.depthTexture.renderTarget !== c) throw new Error('clone owned depthTexture');
    } else if (rt.depthTexture !== null) {
      if (c.depthTexture !== rt.depthTexture) throw new Error('clone unowned depthTexture');
    }
    return rtSnap(s, c);
  } },
  { name: 'copy', run: (L, s, r) => {
    const a = s.rts[r.int(s.rts.length)], b = s.rts[r.int(s.rts.length)];
    return a.copy(b) === a;
  } },
  { name: 'dispose', run: (L, s, r) => { s.rts[r.int(s.rts.length)].dispose(); } },
  { name: 'scissor', run: (L, s, r) => {
    const rt = s.rts[r.int(s.rts.length)];
    rt.scissor.set(r.int(4), r.int(4), r.int(16), r.int(16));
    rt.scissorTest = r.next() < 0.5;
    rt.viewport.set(r.int(4), r.int(4), r.int(16), r.int(16));
  } },
];

for (const op of ops) {
  const run = op.run;
  op.run = (L, s, r) => {
    seq(L);
    try { return con.run(s.log, () => run(L, s, r)); } finally { Math.random = realRandom; }
  };
}

const n = differential({
  title: 'RenderTarget', upstream: UL, threelil: LL, ops, sequences: 1000, length: 14,
  setup: (L, r) => {
    seq(L);
    const s = { rts: [], depths: [new L.DepthTexture(2, 2), new L.DepthTexture(4, 4), new L.DepthTexture(8, 8)], events: [], log: [] };
    con.run(s.log, () => {
      s.rts.push(new L.RenderTarget(4, 4), new L.RenderTarget3D(4, 4, 2), new L.SubRT(2, 2, { count: 2 }), new L.SubRT3D(2, 2, 3));
      for (const rt of s.rts) listen(s, rt);
    });
    Math.random = realRandom;
    Object.defineProperty(s, 'objects', { get: () => [s.rts.map((rt) => rtSnap(s, rt)), s.depths.map((d) => texSnap(s, d)), s.events, s.log] });
    return s;
  },
});
con.restore();

// Class shapes, descriptors, arity, inheritance.
for (const name of ['RenderTarget', 'RenderTarget3D']) shape(name, up[name], lil[name]);
const desc = (o) => Reflect.ownKeys(o).map((k) => { const p = Object.getOwnPropertyDescriptor(o, k); return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`; }).join();
for (const name of ['RenderTarget', 'RenderTarget3D']) assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own descriptors`);
if (Object.getPrototypeOf(lil.RenderTarget) !== lil.EventDispatcher) throw new Error('RenderTarget base class');
if (Object.getPrototypeOf(lil.RenderTarget3D) !== lil.RenderTarget) throw new Error('RenderTarget3D base class');
if (!(new lil.RenderTarget3D() instanceof lil.RenderTarget) || !(new lil.RenderTarget3D() instanceof lil.EventDispatcher)) throw new Error('RenderTarget3D instanceof');

// Verify #31693 (Data3DTexture must NOT flip isArrayTexture on setSize, 2D Texture MUST).
for (const M of [up, lil]) {
  const rt2d = new M.RenderTarget(4, 4);
  rt2d.setSize(8, 8, 4);
  if (rt2d.texture.isArrayTexture !== true) throw new Error('RenderTarget.setSize depth>1 should set isArrayTexture');
  rt2d.setSize(8, 8, 1);
  if (rt2d.texture.isArrayTexture !== false) throw new Error('RenderTarget.setSize depth=1 should clear isArrayTexture');
  const rt3d = new M.RenderTarget3D(4, 4, 2);
  rt3d.setSize(8, 8, 4);
  if (rt3d.texture.isArrayTexture !== false) throw new Error('RenderTarget3D.setSize must keep isArrayTexture false');
}

// Subclass clone & accessor checks.
for (const M of [UL, LL]) {
  if (!(new M.SubRT(2, 2).clone() instanceof M.SubRT)) throw new Error('SubRT.clone lost subclass');
  if (!(new M.SubRT3D(2, 2, 2).clone() instanceof M.SubRT3D)) throw new Error('SubRT3D.clone lost subclass');
}

console.log(`RenderTarget: ${n} differential steps equal, 2 class shapes equal`);
