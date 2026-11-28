// Upstream's WebGLTextures vs threelil's native Textures.lil (test/webgl internal build), on the recording fake
// context (test/webgl/fake-gl.mjs).
//
// Each case builds a context with a random extension set (float-linear, anisotropic, norm16, multisampled
// render-to-texture on or off), small or large texture limits, Oculus or not (framebuffer invalidation), then a
// world of upstream texture objects (Texture over fake DOM images, canvases and ImageBitmaps, VideoTexture,
// DataTexture with mipmaps and update ranges, DataArrayTexture / CompressedArrayTexture with layer updates,
// Data3DTexture, CompressedTexture, CubeTexture over images, data textures and compressed faces with mipmaps,
// DepthTexture, FramebufferTexture, clones sharing a source) and render targets (2D, cube, 3D, array, MRT,
// multisampled, depth textures, mipmapped, XR), and runs a script: set* on every slot kind, edits of every
// cache-key field, needsUpdate, source changes, dispose of textures / render targets / depth textures,
// setupRenderTarget, rebindTextures, setupDepthRenderbuffer, mipmap and multisample resolves, texture units,
// frames, textures.dispose().
//
// Compared after every step: the GL call stream (every call with its arguments), console output, return
// values, throws, info.memory.textures, every `renderer.properties` record of the world's objects (keys and
// values; GL objects by creation id; `__cacheKey` is internal and left out), and the textures' public state
// (version, generateMipmaps, image size, update ranges, layer updates, needsUpdate set by HTML paints).
import { createFakeGL } from '../webgl/fake-gl.mjs';
import { WebGLExtensions } from '../../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { WebGLUtils } from '../../vendor/three/src/renderers/webgl/WebGLUtils.js';
import { WebGLCapabilities } from '../../vendor/three/src/renderers/webgl/WebGLCapabilities.js';
import { WebGLState } from '../../vendor/three/src/renderers/webgl/WebGLState.js';
import { WebGLProperties } from '../../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { WebGLInfo } from '../../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { getByteLength } from '../../vendor/three/src/extras/TextureUtils.js';
import { Texture } from '../../vendor/three/src/textures/Texture.js';
import { DataTexture } from '../../vendor/three/src/textures/DataTexture.js';
import { DataArrayTexture } from '../../vendor/three/src/textures/DataArrayTexture.js';
import { Data3DTexture } from '../../vendor/three/src/textures/Data3DTexture.js';
import { CompressedTexture } from '../../vendor/three/src/textures/CompressedTexture.js';
import { CompressedArrayTexture } from '../../vendor/three/src/textures/CompressedArrayTexture.js';
import { CompressedCubeTexture } from '../../vendor/three/src/textures/CompressedCubeTexture.js';
import { CubeTexture } from '../../vendor/three/src/textures/CubeTexture.js';
import { DepthTexture } from '../../vendor/three/src/textures/DepthTexture.js';
import { FramebufferTexture } from '../../vendor/three/src/textures/FramebufferTexture.js';
import { VideoTexture } from '../../vendor/three/src/textures/VideoTexture.js';
import { WebGLRenderTarget } from '../../vendor/three/src/renderers/WebGLRenderTarget.js';
import { WebGLCubeRenderTarget } from '../../vendor/three/src/renderers/WebGLCubeRenderTarget.js';
import { WebGL3DRenderTarget } from '../../vendor/three/src/renderers/WebGL3DRenderTarget.js';
import { WebGLArrayRenderTarget } from '../../vendor/three/src/renderers/WebGLArrayRenderTarget.js';
import * as C from '../../vendor/three/src/constants.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

// fake DOM: image, canvas and bitmap classes (resize paths), a document that makes canvases
class FakeImage { constructor(w, h, natural) { this.width = w; this.height = h; if (natural) { this.naturalWidth = w * 2; this.naturalHeight = h * 2; } this.__name = 'Img' + w + 'x' + h; } }
class FakeCanvasEl { constructor() { this.width = 0; this.height = 0; this.__name = 'Canvas'; } getContext() { const c = this; return { drawImage: (im, x, y, w, h) => log.push(`drawImage(${im.__name},${x},${y},${w},${h}->${c.__name})`) }; } }
class FakeBitmap { constructor(w, h) { this.width = w; this.height = h; this.__name = 'Bitmap' + w + 'x' + h; } }
globalThis.HTMLImageElement = FakeImage;
globalThis.HTMLCanvasElement = FakeCanvasEl;
globalThis.ImageBitmap = FakeBitmap;
let canvasCount = 0;
globalThis.document = { createElementNS: () => { const c = new FakeCanvasEl(); c.__name = 'Canvas' + (++canvasCount); return c; } };
const log = [];

const { WebGLTextures } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLTextures.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 500);

let seed = 0x2c5e9a17;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];

const wraps = [C.RepeatWrapping, C.ClampToEdgeWrapping, C.MirroredRepeatWrapping];
const filters = [C.NearestFilter, C.NearestMipmapNearestFilter, C.NearestMipmapLinearFilter, C.LinearFilter, C.LinearMipmapNearestFilter, C.LinearMipmapLinearFilter];
const types = [C.UnsignedByteType, C.ByteType, C.ShortType, C.UnsignedShortType, C.IntType, C.UnsignedIntType, C.FloatType, C.HalfFloatType, C.UnsignedShort4444Type, C.UnsignedShort5551Type, C.UnsignedInt5999Type, C.UnsignedInt101111Type];
const formats = [C.RGBAFormat, C.RedFormat, C.RedIntegerFormat, C.RGFormat, C.RGIntegerFormat, C.RGBFormat, C.RGBIntegerFormat, C.RGBAIntegerFormat, C.AlphaFormat];
const compressedFormats = [C.RGBA_S3TC_DXT5_Format, C.RGB_ETC2_Format, C.RGBA_ASTC_4x4_Format, C.RGBA_BPTC_Format, C.RED_RGTC1_Format, C.RGB_PVRTC_4BPPV1_Format, C.RGBAFormat];
const colorSpaces = [C.NoColorSpace, C.SRGBColorSpace, C.LinearSRGBColorSpace, 'display-p3', 'odd-space'];
const compares = [undefined, null, C.NeverCompare, C.LessCompare, C.LessEqualCompare, C.EqualCompare, C.GreaterEqualCompare, C.GreaterCompare, C.NotEqualCompare, C.AlwaysCompare];
const internalNames = [null, null, null, 'RGBA8', 'R32F', 'RGBA16F', 'NOT_A_FORMAT'];

function pixels(w, h, n = 4) { const a = new Uint8Array(w * h * n); for (let i = 0; i < a.length; i += 7) a[i] = i & 255; return a; }
function domImage() { const u = rnd(); const w = 1 + int(40), h = 1 + int(40); return u < 0.5 ? new FakeImage(w, h, rnd() < 0.3) : u < 0.7 ? Object.assign(new FakeCanvasEl(), { width: w, height: h, __name: 'CanvasImg' }) : u < 0.85 ? new FakeBitmap(w, h) : { width: w, height: h, __name: 'Plain' }; }
function mips(n, w, h, data) { const m = []; for (let i = 0; i < n; i++) m.push(data ? { data: pixels(Math.max(1, w >> i), Math.max(1, h >> i)), width: Math.max(1, w >> i), height: Math.max(1, h >> i) } : domImage()); return m; }

function tweak(t) {
  if (rnd() < 0.5) t.wrapS = pick(wraps);
  if (rnd() < 0.3) t.wrapT = pick(wraps);
  if (rnd() < 0.2) t.wrapR = pick(wraps);
  if (rnd() < 0.5) t.minFilter = pick(filters);
  if (rnd() < 0.3) t.magFilter = pick(filters);
  if (rnd() < 0.3) t.anisotropy = pick([1, 2, 4, 16]);
  if (rnd() < 0.3) t.colorSpace = pick(colorSpaces);
  if (rnd() < 0.2) t.generateMipmaps = rnd() < 0.5;
  if (rnd() < 0.1) t.mipmapsAutoUpdate = false;
  if (rnd() < 0.2) t.flipY = rnd() < 0.5;
  if (rnd() < 0.2) t.premultiplyAlpha = rnd() < 0.5;
  if (rnd() < 0.2) t.unpackAlignment = pick([1, 2, 4, 8]);
  if (rnd() < 0.1) t.compareFunction = pick(compares);
  if (rnd() < 0.08) t.internalFormat = pick(internalNames);
  if (rnd() < 0.1) t.normalized = true;
  if (rnd() < 0.15) t.type = pick(types);
  if (rnd() < 0.1) t.format = pick(formats);
  if (rnd() < 0.04) { const k = pick(["wrapS", "minFilter", "magFilter", "compareFunction"]); t[k] = pick([String(t[k]), String(t[k]) + ".0", " " + t[k]]); } // property-key lookups upstream
  if (rnd() < 0.05) t.onUpdate = function (x) { log.push('onUpdate ' + (x === this)); };
  return t;
}

function texture2D() {
  const u = rnd();
  let t;
  if (u < 0.2) { t = new Texture(domImage()); if (rnd() < 0.3) t.mipmaps = mips(1 + int(3)); }
  else if (u < 0.4) {
    const w = 1 + int(16), h = 1 + int(16);
    t = new DataTexture(pixels(w, h), w, h);
    if (rnd() < 0.25) t.mipmaps = mips(1 + int(3), w, h, true);
    if (rnd() < 0.3) for (let i = int(5); i > 0; i--) t.addUpdateRange(int(w * h * 4), 1 + int(20));
  } else if (u < 0.5) { const w = 4 << int(3), h = 4 << int(3); t = new CompressedTexture(mips(1 + int(3), w, h, true), w, h, pick(compressedFormats)); }
  else if (u < 0.6) t = new DepthTexture(1 + int(32), 1 + int(32), pick([C.UnsignedIntType, C.FloatType, C.UnsignedShortType, C.UnsignedInt248Type]), undefined, undefined, undefined, undefined, undefined, undefined, pick([C.DepthFormat, C.DepthStencilFormat]));
  else if (u < 0.7) t = new FramebufferTexture(1 + int(32), 1 + int(32));
  else if (u < 0.8) { const video = { width: 8, height: 8, readyState: int(5), HAVE_CURRENT_DATA: 2, __name: 'Video' }; t = new VideoTexture(video); }
  else { t = new Texture(null); if (rnd() < 0.5) t.image = { complete: false, width: 4, height: 4 }; }
  tweak(t);
  if (rnd() < 0.8) t.needsUpdate = true;
  return t;
}
function textureArray() {
  const w = 1 + int(8), h = 1 + int(8), d = 1 + int(4);
  let t;
  if (rnd() < 0.7) { t = new DataArrayTexture(pixels(w, h * d), w, h, d); if (rnd() < 0.3) for (let i = int(3); i >= 0; i--) t.addLayerUpdate(int(d)); }
  else { const fw = 4 << int(2); t = new CompressedArrayTexture(mips(1 + int(2), fw, fw, true), fw, fw, d, pick(compressedFormats)); if (rnd() < 0.4) for (let i = int(3); i >= 0; i--) t.addLayerUpdate(int(d)); }
  tweak(t); if (rnd() < 0.85) t.needsUpdate = true; return t;
}
function texture3D() { const w = 1 + int(6), h = 1 + int(6), d = 1 + int(6); const t = tweak(new Data3DTexture(pixels(w, h * d), w, h, d)); if (rnd() < 0.85) t.needsUpdate = true; return t; }
function textureCube() {
  const u = rnd(); let t;
  if (u < 0.4) { const imgs = []; const w = 1 + int(30); for (let i = 0; i < 6; i++) imgs.push(rnd() < 0.8 ? new FakeImage(w, w) : domImage()); t = new CubeTexture(rnd() < 0.05 ? imgs.slice(1) : imgs); if (rnd() < 0.3) t.mipmaps = [{ image: imgs.map(() => domImage()) }]; }
  else if (u < 0.7) { const w = 1 + int(8); const faces = []; for (let i = 0; i < 6; i++) faces.push(new DataTexture(pixels(w, w), w, w)); t = new CubeTexture(faces); if (rnd() < 0.3) t.mipmaps = [{ image: faces.map(() => new DataTexture(pixels(1, 1), 1, 1)) }]; }
  else if (u < 0.85) { const w = 4 << int(2); const faces = []; for (let i = 0; i < 6; i++) faces.push({ mipmaps: mips(1 + int(2), w, w, true), width: w, height: w }); t = new CompressedCubeTexture(faces, pick(compressedFormats)); }
  else { t = new DepthTexture(4, 4); t.image = [{ width: 4, height: 4 }, {}, {}, {}, {}, {}]; t.isCubeDepth = true; }
  tweak(t); if (rnd() < 0.85) t.needsUpdate = true; return t;
}
function renderTarget() {
  const u = rnd(); const w = 1 + int(64), h = 1 + int(64);
  const options = { depthBuffer: rnd() < 0.7, stencilBuffer: rnd() < 0.3, samples: pick([0, 0, 2, 4, 8]), count: pick([1, 1, 1, 2, 3]), generateMipmaps: rnd() < 0.3, resolveDepthBuffer: rnd() < 0.8, resolveStencilBuffer: rnd() < 0.8, type: pick([C.UnsignedByteType, C.HalfFloatType, C.FloatType]), colorSpace: pick(colorSpaces.slice(0, 3)) };
  if (rnd() < 0.3) options.minFilter = pick(filters);
  if (rnd() < 0.3) options.depthTexture = new DepthTexture(w, h, pick([C.UnsignedIntType, C.FloatType, C.UnsignedShortType]), undefined, undefined, undefined, undefined, undefined, undefined, pick([C.DepthFormat, C.DepthStencilFormat, C.DepthFormat]));
  let rt;
  if (u < 0.55) rt = new WebGLRenderTarget(w, h, options);
  else if (u < 0.75) { options.count = 1; rt = new WebGLCubeRenderTarget(w, options); if (options.depthTexture) { options.depthTexture.image = [{ width: w, height: w }, {}, {}, {}, {}, {}]; } }
  else if (u < 0.88) rt = new WebGL3DRenderTarget(w, h, 1 + int(4), options);
  else rt = new WebGLArrayRenderTarget(w, h, 1 + int(4), options);
  if (rnd() < 0.15) rt.texture.mipmaps = [{}, {}, {}].slice(0, 1 + int(3));
  if (rnd() < 0.1) rt.isXRRenderTarget = true;
  if (rnd() < 0.15) rt.storeMultisampledDepthBuffer = false;
  return rt;
}

function build() {
  const world = { t2: [], ta: [], t3: [], tc: [], rt: [] };
  for (let i = 0; i < 5; i++) world.t2.push(texture2D());
  for (let i = 0; i < 2; i++) world.ta.push(textureArray());
  world.t3.push(texture3D());
  for (let i = 0; i < 2; i++) world.tc.push(textureCube());
  // clones share a source (one GL texture per equal parameter set)
  for (let i = 0; i < 2; i++) { const c = world.t2[int(5)].clone(); if (rnd() < 0.5) tweak(c); world.t2.push(c); }
  { const c = world.t2[int(5)].clone(); c.anisotropy = pick([2, 4, 16]); world.t2.push(c); } // differs only in a cache-key field
  for (let i = 0; i < 3; i++) world.rt.push(renderTarget());
  return world;
}

const KINDS = ['t2', 't2', 't2', 'ta', 't3', 'tc'];
function script() {
  const steps = [];
  const n = 5 + int(30);
  for (let i = 0; i < n; i++) {
    const u = rnd();
    const r = rnd(), slot = int(20), k = pick(KINDS), j = int(8), q = int(1000000);
    if (u < 0.35) steps.push({ op: 'set', k, j, slot, as: rnd() < 0.08 ? pick(['t2', 'ta', 't3', 'tc']) : k });
    else if (u < 0.45) steps.push({ op: 'edit', k, j, q });
    else if (u < 0.5) steps.push({ op: 'needsUpdate', k, j, r });
    else if (u < 0.53) steps.push({ op: 'dispose', k, j });
    else if (u < 0.6) steps.push({ op: 'rtSetup', j });
    else if (u < 0.63) steps.push({ op: 'rtRebind', j, r });
    else if (u < 0.66) steps.push({ op: 'rtDepth', j, r });
    else if (u < 0.7) steps.push({ op: 'rtMipmap', j });
    else if (u < 0.75) steps.push({ op: 'rtResolve', j });
    else if (u < 0.77) steps.push({ op: 'rtMSRTT', j });
    else if (u < 0.8) steps.push({ op: 'rtDispose', j, r });
    else if (u < 0.83) steps.push({ op: 'rtFBT', j, slot });
    else if (u < 0.9) steps.push({ op: 'units', r, slot });
    else if (u < 0.95) steps.push({ op: 'frame', r: int(4) });
    else if (u < 0.97) steps.push({ op: 'edit', k, j, q });
    else steps.push({ op: 'disposeAll' });
  }
  return steps;
}

function upstreamTextures(gl, parameters) {
  const extensions = new WebGLExtensions(gl);
  extensions.init();
  const utils = new WebGLUtils(gl, extensions);
  const capabilities = new WebGLCapabilities(gl, extensions, parameters, utils);
  const state = new WebGLState(gl, extensions);
  const properties = new WebGLProperties();
  const info = new WebGLInfo(gl);
  const textures = new WebGLTextures(gl, extensions, state, properties, capabilities, utils, info);
  return { textures, properties, info, state, extensions, capabilities, frame: (f) => { info.render.frame = f; } };
}

function makeContext(env) {
  const { gl, calls } = createFakeGL({ params: { [0x0D33]: env.maxTex, [0x851C]: env.maxCube, [0x8D57]: env.maxSamples, [0x8872]: env.units } });
  const orig = gl.getExtension;
  gl.getExtension = (name) => {
    const x = orig(name);
    if (env.off.includes(name)) return null;
    if (name === 'EXT_texture_norm16' && env.norm16) return { __name: 'norm16', R16_EXT: 33322, R16_SNORM_EXT: 36760, RG16_EXT: 33324, RG16_SNORM_EXT: 36761, RGB16_EXT: 32852, RGB16_SNORM_EXT: 36762, RGBA16_EXT: 32859, RGBA16_SNORM_EXT: 36763 };
    if (name === 'WEBGL_multisampled_render_to_texture' && env.msrtt) return { __name: 'msrtt', framebufferTexture2DMultisampleEXT: (...a) => calls.push('msrtt.ft2dms(' + a.map(String) + ')'), renderbufferStorageMultisampleEXT: (...a) => calls.push('msrtt.rbsms(' + a.map(String) + ')') };
    return x;
  };
  if (env.textureMaxAnisotropy) gl.getExtension('EXT_texture_filter_anisotropic');
  if (env.html) {
    gl.texElementImage2D = env.html === 3 ? function (a, b, c) { calls.push(`texElementImage2D(${a},${b},${c.__name})`); } : function (a, b, c, d, e, f) { calls.push(`texElementImage2D(${a},${b},${c},${d},${e},${f.__name})`); };
    gl.canvas.attrs = {};
    gl.canvas.hasAttribute = (n) => n in gl.canvas.attrs;
    gl.canvas.setAttribute = (n, v) => { gl.canvas.attrs[n] = v; calls.push('setAttribute ' + n); };
    gl.canvas.appendChild = (c) => { c.parentNode = gl.canvas; calls.push('appendChild ' + c.__name); };
    gl.canvas.requestPaint = () => calls.push('requestPaint');
  }
  calls.length = 0;
  return { gl, calls };
}

function run(make, w, steps, env) {
  const out = [];
  const { gl, calls } = makeContext(env);
  const ctx = make(gl, { logarithmicDepthBuffer: false, reversedDepthBuffer: false });
  const setupCalls = calls.splice(0).join(' ');
  out.push('setup ' + setupCalls);
  const T = ctx.textures;
  const objects = [...w.t2, ...w.ta, ...w.t3, ...w.tc, ...w.rt, ...w.rt.flatMap((r) => r.textures), ...w.rt.map((r) => r.depthTexture).filter(Boolean)];
  const fmt = (v) => {
    if (v === undefined || v === null || typeof v !== 'object' && typeof v !== 'function') return Object.is(v, -0) ? '-0' : String(v);
    if (typeof v === 'function') return 'fn';
    if (Array.isArray(v)) return '[' + v.map(fmt) + ']';
    if (v.kind) return String(v);
    if (v.isRenderTarget) return 'rt' + w.rt.indexOf(v);
    if (v.isTexture) return 'tex' + objects.indexOf(v);
    return 'obj';
  };
  const snapshot = () => {
    const s = [];
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (!ctx.properties.has(o)) continue;
      const p = ctx.properties.get(o);
      s.push(i + '{' + Object.keys(p).filter((k) => k !== '__cacheKey').sort().map((k) => k + ':' + fmt(p[k])) + '}');
      if (o.source && ctx.properties.has(o.source)) s.push('src' + i + ':' + ctx.properties.get(o.source).__version);
      if (o.isTexture) s.push(`t${i}:v${o.version},g${o.generateMipmaps},${o.image ? o.image.width + 'x' + o.image.height : '-'},u${o.updateRanges.length},l${o.layerUpdates ? o.layerUpdates.size : '-'}`);
    }
    return s.join(' ');
  };
  const list = (k) => w[k];
  const get = (k, j) => { const a = list(k); return a[j % a.length]; };
  for (const s of steps) {
    let r = '';
    try {
      if (s.op === 'set') {
        const t = get(s.k, s.j);
        const f = { t2: 'setTexture2D', ta: 'setTexture2DArray', t3: 'setTexture3D', tc: 'setTextureCube' }[s.as];
        T[f](t, s.slot);
      } else if (s.op === 'edit') {
        const t = get(s.k, s.j); seed = s.q | 1; tweak(t);
        if (s.q % 3 === 0) t.needsUpdate = true;
        if (s.q % 5 === 0 && t.isDataTexture) t.addUpdateRange(s.q % 64, 1 + (s.q % 9));
        if (s.q % 7 === 0 && t.layerUpdates) t.addLayerUpdate(s.q % (t.image.depth || 1));
        if (s.q % 11 === 0 && t.source) t.source.needsUpdate = true;
        if (s.q % 13 === 0 && t.source) t.source.dataReady = !t.source.dataReady;
      } else if (s.op === 'needsUpdate') { const t = get(s.k, s.j); if (s.r < 0.5) t.needsUpdate = true; else t.source.needsUpdate = true; }
      else if (s.op === 'dispose') get(s.k, s.j).dispose();
      else if (s.op === 'rtSetup') T.setupRenderTarget(get('rt', s.j));
      else if (s.op === 'rtRebind') { const rt = get('rt', s.j); T.rebindTextures(rt, s.r < 0.7 ? 1 : undefined, s.r > 0.3 ? 1 : undefined); }
      else if (s.op === 'rtDepth') { const rt = get('rt', s.j); if (s.r < 0.3) { rt.depthTexture = new DepthTexture(rt.width, rt.height); objects.push(rt.depthTexture); } else if (s.r < 0.4 && rt.depthTexture) rt.depthTexture.dispose(); else if (s.r < 0.5) ctx.properties.get(rt).__autoAllocateDepthBuffer = true; T.setupDepthRenderbuffer(rt); }
      else if (s.op === 'rtMipmap') T.updateRenderTargetMipmap(get('rt', s.j));
      else if (s.op === 'rtResolve') T.updateMultisampleRenderTarget(get('rt', s.j));
      else if (s.op === 'rtMSRTT') r = ' ' + T.useMultisampledRTT(get('rt', s.j));
      else if (s.op === 'rtDispose') { const rt = get('rt', s.j); if (s.r < 0.5) rt.dispose(); else rt.texture.dispose(); }
      else if (s.op === 'rtFBT') { const rt = get('rt', s.j); const p = ctx.properties.get(rt); T.setupFrameBufferTexture(p.__webglFramebuffer, rt, rt.texture, 36064 + (s.slot % 3), 3553, s.slot % 2); }
      else if (s.op === 'units') {
        if (s.r < 0.5) r = ' ' + T.allocateTextureUnit();
        else if (s.r < 0.7) T.resetTextureUnits();
        else if (s.r < 0.85) r = ' ' + T.getTextureUnits();
        else T.setTextureUnits(s.slot);
      } else if (s.op === 'frame') ctx.frame(s.r);
      else if (s.op === 'disposeAll') T.dispose();
    } catch (err) {
      r = ' throw ' + err.constructor.name + ':' + err.message; if (process.env.WHY && make === upstreamTextures && err.message.includes(process.env.WHY)) process.stderr.write(err.stack.split("\n").slice(0,4).join(" ") + "\n");
    }
    out.push(`${s.op}${r} | ${calls.splice(0).join(' ')} | ${log.splice(0).join(' ')} | mem ${ctx.info.memory.textures} | ${snapshot()}`);
  }
  return out;
}

const origWarn = console.warn, origError = console.error, origLog = console.log;
console.warn = (...a) => log.push('warn:' + a.map(String).join(' '));
console.error = (...a) => log.push('error:' + a.map(String).join(' '));
let lines = 0, glCalls = 0, throws = 0, warns = 0;
for (let t = 0; t < N; t++) {
  const env = {
    maxTex: pick([8192, 8192, 16, 32]), maxCube: pick([8192, 16, 24]), maxSamples: pick([4, 8, 2]), units: pick([16, 4]),
    off: ['OES_texture_float_linear', 'EXT_texture_filter_anisotropic', 'EXT_color_buffer_float'].filter(() => rnd() < 0.3),
    norm16: rnd() < 0.5, msrtt: rnd() < 0.3, html: pick([0, 0, 0, 3, 6]), oculus: rnd() < 0.2,
  };
  const worldSeed = seed;
  build();
  const scriptSeed = seed;
  const steps = script();
  const after = seed;
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  if (env.oculus) Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla OculusBrowser/30' }, configurable: true });
  const runSide = (make) => { seed = worldSeed; const w = build(); if (env.html && rnd() < 2) { const h = new Texture({ __name: 'Html', width: 4, height: 4 }); h.isHTMLTexture = true; h.needsUpdate = true; w.t2.push(h); } canvasCount = 0; log.length = 0; return run(make, w, steps, env); };
  const a = runSide(upstreamTextures);
  const b = runSide((gl, p) => W.texNew(gl, p, getByteLength));
  if (nav) Object.defineProperty(globalThis, 'navigator', nav); else delete globalThis.navigator;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) {
      console.warn = origWarn; console.error = origError;
      throw new Error(`case ${t} step ${i} (${steps[i - 1]?.op}) differs:\nupstream ${a[i]}\nthreelil ${b[i]}`);
    }
  }
  seed = after;
  lines += a.length; if (process.env.COV) for (const x of a) process.stderr.write(x + "\n");
  for (const x of a.slice(1)) { glCalls += (x.split(' | ')[1].match(/\(/g) || []).length; if (x.includes(' throw ')) throws++; warns += (x.match(/warn:|error:/g) || []).length; }
}
console.warn = origWarn; console.error = origError;
origLog(`webgl Textures: ${lines} steps identical over ${N} cases (${glCalls} GL calls, ${warns} console messages, ${throws} throws)`);
