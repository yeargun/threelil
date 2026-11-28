// WebGLRenderTarget, WebGLArrayRenderTarget, WebGL3DRenderTarget, WebGLCubeRenderTarget: random construction
// options, setSize/clone/copy/texture swaps, and the cube target's fromEquirectangularTexture and clear driven
// through a recording fake renderer (render target / face / mip calls, the scene CubeCamera renders, the
// temporary mesh's geometry and material, the source texture's minFilter during the render, dispose events).
// Upstream (src) vs threelil (dist); class shapes, descriptors, arity, inheritance and plain-JS subclasses.
// The GLSL of the equirect material is compared with indentation and blank lines removed (threelil ships it compacted).
import { differential, assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as core from '../../vendor/three/src/Three.Core.js';
import { WebGLCubeRenderTarget } from '../../vendor/three/src/renderers/WebGLCubeRenderTarget.js';
import * as lil from '../../dist/three.module.js';

const UPSTREAM = process.env.UPSTREAM_MODULE ? await import(process.env.UPSTREAM_MODULE) : {};
const up = { ...core, WebGLCubeRenderTarget, ...UPSTREAM };
const NAMES = ['WebGLRenderTarget', 'WebGLArrayRenderTarget', 'WebGL3DRenderTarget', 'WebGLCubeRenderTarget'];

const realRandom = Math.random;
const counters = new Map();
const seq = (L) => { const k = L === UL ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); Math.random = rng(n * 2654435761).next; };
const con = captureConsole();

const make = (M) => {
  class SubCube extends M.WebGLCubeRenderTarget {
    constructor(size, o) { super(size, o); this.tag = 'cube'; }
    clear(renderer, ...a) { this.clears = (this.clears ?? 0) + 1; return super.clear(renderer, ...a); }
  }
  class SubArray extends M.WebGLArrayRenderTarget {
    constructor(w, h, d, o) { super(w, h, d, o); this.tag = 'array'; }
  }
  return { ...M, SubCube, SubArray };
};
const UL = make(up), LL = make(lil);

const normGLSL = (s) => typeof s === 'string' ? s.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') : s;

const randOptions = (L, r) => {
  const mode = r.int(6);
  if (mode === 0) return undefined;
  if (mode === 1) return {};
  const o = {};
  if (r.next() < 0.4) o.generateMipmaps = r.next() < 0.5;
  if (r.next() < 0.3) o.mipmapsAutoUpdate = r.next() < 0.5;
  if (r.next() < 0.4) o.magFilter = r.pick([L.NearestFilter, L.LinearFilter]);
  if (r.next() < 0.4) o.minFilter = r.pick([L.NearestFilter, L.LinearFilter, L.LinearMipmapLinearFilter]);
  if (r.next() < 0.4) o.format = r.pick([L.RGBAFormat, L.RedFormat]);
  if (r.next() < 0.4) o.type = r.pick([L.UnsignedByteType, L.HalfFloatType, L.FloatType]);
  if (r.next() < 0.3) o.internalFormat = r.pick([null, 'RGBA16F']);
  if (r.next() < 0.3) o.wrapS = r.pick([L.ClampToEdgeWrapping, L.RepeatWrapping]);
  if (r.next() < 0.3) o.wrapR = r.pick([L.ClampToEdgeWrapping, L.MirroredRepeatWrapping]);
  if (r.next() < 0.3) o.colorSpace = r.pick([L.NoColorSpace, L.SRGBColorSpace]);
  if (r.next() < 0.3) o.flipY = r.next() < 0.5;
  if (r.next() < 0.3) o.mapping = r.pick([L.UVMapping, L.CubeReflectionMapping, L.CubeRefractionMapping]);
  if (r.next() < 0.3) o.depthBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.stencilBuffer = r.next() < 0.5;
  if (r.next() < 0.3) o.depthTexture = new L.DepthTexture(4, 4);
  if (r.next() < 0.3) o.samples = r.pick([0, 4]);
  if (r.next() < 0.4) o.count = r.pick([0, 1, 2]);
  if (r.next() < 0.3) o.depth = r.pick([1, 3]);
  return o;
};

const makeRT = (L, s, r) => {
  const k = r.int(6), w = r.pick([0, 1, 4, 16]), h = r.pick([1, 8]), d = r.pick([1, 2, 5]);
  const o = randOptions(L, r);
  const noArgs = r.next() < 0.15;
  const rt = k === 0 ? (noArgs ? new L.WebGLRenderTarget() : new L.WebGLRenderTarget(w, h, o))
    : k === 1 ? (noArgs ? new L.WebGLArrayRenderTarget() : new L.WebGLArrayRenderTarget(w, h, d, o))
    : k === 2 ? (noArgs ? new L.WebGL3DRenderTarget() : new L.WebGL3DRenderTarget(w, h, d, o))
    : k === 3 ? (noArgs ? new L.WebGLCubeRenderTarget() : new L.WebGLCubeRenderTarget(w, o))
    : k === 4 ? new L.SubCube(w, o) : new L.SubArray(w, h, d, o);
  rt.addEventListener('dispose', (e) => s.log.push(['dispose', s.rts.indexOf(e.target)]));
  return rt;
};

const rtIdx = (s, x) => x === null ? 'null' : x === undefined ? 'undef' : s.rts.indexOf(x);
const imgSnap = (i) => i === null || i === undefined ? i : Array.isArray(i) ? i.map(imgSnap).concat(['same', i.every((x) => x === i[0])]) : { width: i.width, height: i.height, depth: i.depth, data: i.data === null ? null : typeof i.data };
const texSnap = (s, t) => t === null || t === undefined ? t : {
  ctor: t.constructor.name, uuid: t.uuid, image: imgSnap(t.image), rt: rtIdx(s, t.renderTarget),
  isRenderTargetTexture: t.isRenderTargetTexture, isArrayTexture: t.isArrayTexture, isCubeTexture: t.isCubeTexture,
  mapping: t.mapping, wrapS: t.wrapS, wrapT: t.wrapT, wrapR: t.wrapR, magFilter: t.magFilter, minFilter: t.minFilter,
  format: t.format, type: t.type, colorSpace: t.colorSpace, flipY: t.flipY, generateMipmaps: t.generateMipmaps,
  mipmapsAutoUpdate: t.mipmapsAutoUpdate, internalFormat: t.internalFormat, version: t.version, keys: Object.keys(t).join(),
};
const rtSnap = (s, rt) => ({
  ctor: rt.constructor.name, keys: Object.keys(rt).join(), width: rt.width, height: rt.height, depth: rt.depth,
  flags: [rt.isRenderTarget, rt.isWebGLRenderTarget, rt.isWebGLArrayRenderTarget, rt.isWebGL3DRenderTarget, rt.isWebGLCubeRenderTarget],
  viewport: rt.viewport.toArray(), scissor: rt.scissor.toArray(), textures: rt.textures.map((t) => texSnap(s, t)),
  depthTexture: texSnap(s, rt.depthTexture), depthBuffer: rt.depthBuffer, stencilBuffer: rt.stencilBuffer, samples: rt.samples,
  tag: rt.tag, clears: rt.clears,
});

// Recording fake renderer: the calls CubeCamera.update and clear make, with what is visible at each.
const fakeRenderer = (L, s, r) => {
  let current = null, face = 0, mip = 0;
  const rd = {
    isWebGLRenderer: r.next() < 0.5,
    coordinateSystem: r.pick([L.WebGLCoordinateSystem, L.WebGPUCoordinateSystem]),
    reversedDepthBuffer: r.next() < 0.3,
    xr: { enabled: r.next() < 0.3 },
    state: { buffers: { depth: { getReversed: () => false } } },
    autoClear: true,
    getRenderTarget: () => current,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => mip,
    setRenderTarget: (t, f = 0, m = 0) => { current = t; face = f; mip = m; s.log.push(['setRT', rtIdx(s, t), f, m]); },
    clear: (...a) => s.log.push(['clear', ...a]),
    render: (scene, camera) => {
      const mesh = scene;
      const g = mesh.geometry, m = mesh.material;
      if (!s.seen.has(g)) { s.seen.add(g); g.addEventListener('dispose', () => s.log.push(['geometry dispose', g.type])); }
      if (!s.seen.has(m)) { s.seen.add(m); m.addEventListener('dispose', () => s.log.push(['material dispose', m.name])); }
      const src = m.uniforms.tEquirect.value;
      s.log.push(['render', rtIdx(s, current), face, mip, mesh.type, g.type, JSON.stringify(g.parameters), g.attributes.position.count,
        m.type, m.name, m.side, m.blending, Object.keys(m.uniforms).join(), Object.keys(m.uniforms.tEquirect).join(), src === s.src,
        src.minFilter, normGLSL(m.vertexShader), normGLSL(m.fragmentShader), camera.type, camera.fov, camera.near, camera.far,
        camera.matrixWorld.elements.join(), camera.projectionMatrix.elements.join(), rd.xr.enabled,
        current && current.texture.mipmapsAutoUpdate, current && current.texture.generateMipmaps]);
    },
  };
  return rd;
};

const ops = [
  { name: 'new', run: (L, s, r) => { s.rts[r.int(s.rts.length)] = makeRT(L, s, r); } },
  { name: 'setSize', run: (L, s, r) => { const rt = s.rts[r.int(s.rts.length)]; rt.setSize(r.pick([1, 8]), r.pick([1, 4]), r.pick([undefined, 1, 3])); } },
  { name: 'clone', run: (L, s, r) => rtSnap(s, s.rts[r.int(s.rts.length)].clone()) },
  { name: 'copy', run: (L, s, r) => { const a = s.rts[r.int(s.rts.length)]; return a.copy(s.rts[r.int(s.rts.length)]) === a; } },
  { name: 'setTexture', run: (L, s, r) => { s.rts[r.int(s.rts.length)].texture = new L.Texture({ width: 2, height: 2, depth: 1 }); } },
  { name: 'texOpts', run: (L, s, r) => { const o = randOptions(L, r); s.rts[r.int(s.rts.length)]._setTextureOptions(o ?? {}); } },
  { name: 'dispose', run: (L, s, r) => { s.rts[r.int(s.rts.length)].dispose(); } },
  { name: 'equirect', run: (L, s, r) => {
    const cubes = s.rts.filter((x) => x.isWebGLCubeRenderTarget);
    if (!cubes.length) return 'none';
    const cube = r.pick(cubes);
    const tex = s.src = new L.Texture({ width: 8, height: 4 });
    tex.type = r.pick([L.UnsignedByteType, L.HalfFloatType, L.FloatType]);
    tex.colorSpace = r.pick([L.NoColorSpace, L.SRGBColorSpace, L.LinearSRGBColorSpace]);
    tex.generateMipmaps = r.next() < 0.5;
    tex.minFilter = r.pick([L.LinearMipmapLinearFilter, L.LinearFilter, L.NearestFilter, L.LinearMipmapNearestFilter]);
    tex.magFilter = r.pick([L.LinearFilter, L.NearestFilter]);
    const rd = fakeRenderer(L, s, r);
    if (r.next() < 0.3) rd.setRenderTarget(r.pick(s.rts), r.int(6), r.int(3));
    const ret = cube.fromEquirectangularTexture(rd, tex);
    return [ret === cube, texSnap(s, tex), texSnap(s, cube.texture), rtIdx(s, rd.getRenderTarget()), rd.getActiveCubeFace(), rd.getActiveMipmapLevel(), rd.xr.enabled];
  } },
  { name: 'clear', run: (L, s, r) => {
    const cubes = s.rts.filter((x) => x.isWebGLCubeRenderTarget);
    if (!cubes.length) return 'none';
    const rd = fakeRenderer(L, s, r);
    if (r.next() < 0.5) rd.setRenderTarget(r.pick(s.rts), r.int(6));
    const args = [[], [false], [true, false], [false, true, false], [0, '', null]][r.int(5)];
    const ret = r.pick(cubes).clear(rd, ...args);
    return [ret, rtIdx(s, rd.getRenderTarget()), rd.getActiveCubeFace()];
  } },
];
for (const op of ops) {
  const run = op.run;
  op.run = (L, s, r) => { seq(L); try { return con.run(s.log, () => run(L, s, r)); } finally { Math.random = realRandom; } };
}

const n = differential({
  title: 'WebGLRenderTarget', upstream: UL, threelil: LL, ops, sequences: 800, length: 14,
  setup: (L, r) => {
    seq(L);
    const s = { rts: [], log: [], seen: new Set(), src: null };
    con.run(s.log, () => {
      s.rts.push(new L.WebGLRenderTarget(4, 4), new L.WebGLArrayRenderTarget(4, 4, 3), new L.WebGL3DRenderTarget(2, 2, 2), new L.WebGLCubeRenderTarget(8), new L.SubCube(4, { generateMipmaps: true }));
      for (const rt of s.rts) rt.addEventListener('dispose', (e) => s.log.push(['dispose', s.rts.indexOf(e.target)]));
    });
    Math.random = realRandom;
    Object.defineProperty(s, 'objects', { get: () => [s.rts.map((rt) => rtSnap(s, rt)), s.log] });
    return s;
  },
});
con.restore();

const desc = (o) => Reflect.ownKeys(o).map((k) => { const p = Object.getOwnPropertyDescriptor(o, k); return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`; }).join();
const bases = { WebGLRenderTarget: 'RenderTarget', WebGLArrayRenderTarget: 'WebGLRenderTarget', WebGL3DRenderTarget: 'WebGLRenderTarget', WebGLCubeRenderTarget: 'WebGLRenderTarget' };
for (const name of NAMES) {
  shape(name, up[name], lil[name]);
  assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own descriptors`);
  if (Object.getPrototypeOf(lil[name]) !== lil[bases[name]]) throw new Error(`${name} base class`);
  if (!(new lil[name]() instanceof lil.RenderTarget) || !(new lil[name]() instanceof lil.EventDispatcher)) throw new Error(`${name} instanceof`);
}
for (const M of [UL, LL]) {
  if (!(new M.SubCube(2).clone() instanceof M.SubCube) || !(new M.SubArray(2, 2, 2).clone() instanceof M.SubArray)) throw new Error('subclass clone');
}
console.log(`WebGLRenderTarget: ${n} differential steps equal, ${NAMES.length} class shapes equal`);
