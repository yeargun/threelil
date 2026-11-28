// Upstream's WebGLPrograms vs threelil's native Programs.lil (test/webgl internal build), on the recording fake
// WebGL2 context.
//
// Each case builds a small world (materials of every ShaderLib type plus ShaderMaterial / RawShaderMaterial with
// shared custom sources, objects of every kind with random attributes and morph targets, scenes with fog and
// environments, light states, render targets, renderer settings) and runs a random script of getParameters /
// getProgramCacheKey / getUniforms / acquireProgram / releaseProgram / releaseShaderCache / dispose and material
// edits through both. Flag and scalar values include odd ones (0, '1', -1, undefined, non-boolean truthy values).
//
// Compared after every step: the parameters object (key order, values; input objects by identity), the cache
// key string, cloned uniforms (structure and values; a fresh clone each time), program ids, usedTimes, cacheKey,
// `programs` in order, thrown errors, console output and the full GL call stream (extension queries, program
// builds with their shader sources).
import { WebGLPrograms } from '../../vendor/three/src/renderers/webgl/WebGLPrograms.js';
import { WebGLExtensions } from '../../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { ShaderChunk as srcChunk } from '../../vendor/three/src/renderers/shaders/ShaderChunk.js';
import { ShaderLib as srcLib } from '../../vendor/three/src/renderers/shaders/ShaderLib.js';
// `three` ships its GLSL minified (build/three.module.js) and threelil's ShaderChunk / ShaderLib equal that
// (ShaderChunk.diff, ShaderLib.diff): upstream's source modules read the same strings once they hold them.
import { ShaderChunk, ShaderLib } from '../../vendor/three/build/three.module.js';
import { createFakeGL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';
Object.assign(srcChunk, ShaderChunk);
for (const k in srcLib) { srcLib[k].vertexShader = ShaderLib[k].vertexShader; srcLib[k].fragmentShader = ShaderLib[k].fragmentShader; }

const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 600);

let seed = 0x3c6ef372;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);
const coin = (p = 0.5) => rnd() < p;

const TYPES = {
  MeshDepthMaterial: [], MeshDistanceMaterial: [], MeshNormalMaterial: [], MeshBasicMaterial: [],
  MeshLambertMaterial: ['isMeshLambertMaterial'], MeshPhongMaterial: ['isMeshPhongMaterial'], MeshToonMaterial: [],
  MeshStandardMaterial: ['isMeshStandardMaterial'], MeshPhysicalMaterial: ['isMeshStandardMaterial', 'isMeshPhysicalMaterial'],
  MeshMatcapMaterial: [], LineBasicMaterial: [], LineDashedMaterial: [], PointsMaterial: [], ShadowMaterial: [],
  SpriteMaterial: [], ShaderMaterial: [], RawShaderMaterial: ['isRawShaderMaterial'],
};
const MAPS = 'map matcap aoMap lightMap bumpMap normalMap displacementMap emissiveMap metalnessMap roughnessMap anisotropyMap clearcoatMap clearcoatNormalMap clearcoatRoughnessMap diffuseRoughnessMap iridescenceMap iridescenceThicknessMap sheenColorMap sheenRoughnessMap specularMap specularColorMap specularIntensityMap transmissionMap thicknessMap gradientMap alphaMap'.split(' ');
const SCALARS = 'anisotropy clearcoat diffuseRoughness dispersion retroreflectivity iridescence sheen transmission alphaTest'.split(' ');
const BOOLS = 'alphaHash alphaToCoverage toneMapped transparent vertexColors fog wireframe flatShading sizeAttenuation dithering premultipliedAlpha'.split(' ');
const odd = () => pick([true, false, true, false, 0, 1, '', 'x', undefined, null]);
const SOURCES = ['void main() { gl_Position = vec4( 0.0 ); }', 'void main() { gl_FragColor = vec4( 1.0 ); }', '#include <common>\nvoid main() {}', 'precision highp float;\nvoid main() {}'];

function texture() {
  return { channel: pick([0, 0, 0, 1, 2, 3, '1', 4, undefined]), format: pick([1023, 1023, 1030, 37490, 36285]), isVideoTexture: coin(0.15) ? pick([true, 1]) : undefined, colorSpace: pick(['', 'srgb', 'srgb-linear']) };
}
function envTexture() {
  const t = { mapping: pick([301, 302, 303, 304, 306]), isPMREMTexture: coin(0.6) ? true : pick([1, undefined]), isCompressedCubeTexture: coin(0.2), mipmaps: [{ width: pick([256, 512]) }, {}, {}], image: [{ mipmaps: [{ width: 64 }, {}] }] };
  if (coin(0.5)) t.pmrem = { mapping: 306, isPMREMTexture: true, mipmaps: [{ width: 128 }, {}, {}, {}], image: [] };
  return t;
}
function material() {
  const type = coin(0.02) ? 'toString' : pick(Object.keys(TYPES));
  const m = { type, name: pick(['', 'm', undefined]) };
  for (const f of Object.hasOwn(TYPES, type) ? TYPES[type] : []) m[f] = true;
  if (coin(0.05)) m.isMeshLambertMaterial = pick([true, 1]);
  m.precision = coin(0.8) ? null : pick(['highp', 'mediump', 'lowp']);
  for (const k of MAPS) if (coin(0.15)) m[k] = coin(0.9) ? texture() : pick([1, 'x']);
  if (coin(0.25)) m.envMap = envTexture();
  for (const k of SCALARS) m[k] = coin(0.7) ? 0 : pick([0.5, 1, -1, '1', undefined]);
  for (const k of BOOLS) m[k] = coin(0.15) ? odd() : coin(0.4);
  m.normalMapType = pick([0, 0, 1, 2]);
  m.blending = pick([0, 1, 1, 2]);
  m.combine = pick([0, 1, 2, undefined]);
  m.side = pick([0, 1, 2, '2']);
  m.depthPacking = pick([undefined, 3200, 3201, 0, -1, null]);
  m.index0AttributeName = coin(0.1) ? 'position' : undefined;
  m.glslVersion = pick([null, null, '300 es']);
  m.defines = coin(0.5) ? undefined : Object.fromEntries(Array.from({ length: int(4) }, (_, i) => ['D' + i, pick([true, false, 0, 1, 2.5, '', 'x', null, undefined])]));
  m.extensions = coin(0.6) ? undefined : { clipCullDistance: pick([true, false, 1]), multiDraw: pick([true, false]) };
  m.vertexShader = pick(SOURCES);
  m.fragmentShader = pick(SOURCES);
  m.uniforms = { u: { value: int(5) } };
  const ck = pick(['', 'k1', 1, undefined, null, { toString: () => 'obj' }, [1, 2]]);
  m.customProgramCacheKey = () => ck;
  return m;
}
function geometry() {
  const attributes = {};
  for (const k of ['position', 'normal', 'tangent', 'uv']) if (coin(k === 'position' ? 0.9 : 0.5)) attributes[k] = { itemSize: 3 };
  if (coin(0.4)) attributes.color = { itemSize: pick([3, 4]) };
  const morphAttributes = {};
  for (const k of ['position', 'normal', 'color']) if (coin(0.2)) morphAttributes[k] = Array.from({ length: int(5) }, () => ({}));
  if (coin(0.03)) morphAttributes.position = null;
  return { attributes, morphAttributes };
}
function object() {
  const o = { geometry: geometry() };
  const kind = pick(['mesh', 'mesh', 'instanced', 'batched', 'skinned', 'points']);
  if (kind === 'instanced') { o.isInstancedMesh = true; o.instanceColor = pick([null, {}]); o.morphTexture = pick([null, {}]); }
  if (kind === 'batched') { o.isBatchedMesh = true; o._colorsTexture = pick([null, {}]); }
  if (kind === 'skinned') o.isSkinnedMesh = true;
  if (kind === 'points') o.isPoints = true;
  return o;
}
const arr = (n) => Array.from({ length: n }, () => ({}));
function lights() {
  const l = {};
  for (const k of ['sun', 'directional', 'point', 'spot', 'spotLightMap', 'rectArea', 'hemi', 'sunShadowMap', 'directionalShadowMap', 'pointShadowMap', 'spotShadowMap']) l[k] = arr(coin(0.5) ? 0 : int(4));
  l.numSpotLightShadowsWithMaps = int(3);
  l.numLightProbes = int(3);
  return l;
}
function scene() { return { fog: pick([null, null, { isFogExp2: true }, { isFog: true }, { isFogExp2: 0 }]), environment: coin(0.3) ? envTexture() : null }; }

function world() {
  return {
    materials: Array.from({ length: 2 + int(5) }, material),
    objects: Array.from({ length: 1 + int(4) }, object),
    scenes: Array.from({ length: 1 + int(2) }, scene),
    lights: Array.from({ length: 1 + int(2) }, lights),
    renderTarget: pick([null, null, { isXRRenderTarget: true, texture: { colorSpace: coin(0.1) ? 'display-p3' : pick(['srgb', 'srgb-linear']) } }, { texture: {} }]),
    reversed: coin(0.2),
    toneMapping: pick([0, 1, 4, 7]),
    outputColorSpace: pick(['srgb', 'srgb-linear']),
    shadowMap: { enabled: pick([true, false, 0]), type: pick([0, 1, 2, 3]) },
    capabilities: { precision: pick(['highp', 'mediump']), logarithmicDepthBuffer: coin(0.2) },
    clipping: { numPlanes: int(4), numIntersection: int(2) },
    hasParallel: coin(0.5), hasClip: coin(0.5), hasMulti: coin(0.5),
  };
}

const consoleLog = [];
const orig = { warn: console.warn, error: console.error, log: console.log };
function capture() { for (const k of ['warn', 'error', 'log']) console[k] = (...a) => consoleLog.push(k + ':' + a.map((x) => String(x)).join(' ')); }
function release() { Object.assign(console, orig); }

// Input objects are labelled on first sight (upstream's side runs first, so equal outputs get equal labels);
// objects made by the implementation are compared by structure.
const labels = new WeakMap();
let nextLabel = 0;
function label(o) { if (!labels.has(o)) labels.set(o, nextLabel++); return '#' + labels.get(o); }
const inputs = new WeakSet();
function markInputs(v) { if (v && typeof v === 'object' && !inputs.has(v)) { inputs.add(v); for (const k in v) markInputs(v[k]); } }
function ser(v, depth = 0) {
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? 'fn' : typeof v + ':' + String(v);
  if (inputs.has(v)) return label(v);
  if (depth > 6) return '...';
  if (Array.isArray(v)) return '[' + v.map((x) => ser(x, depth + 1)).join(',') + ']';
  const keys = Object.keys(v).filter((k) => k !== 'uuid');
  return '{' + keys.map((k) => k + '=' + ser(v[k], depth + 1)).join(',') + '}';
}

function side(impl, w) {
  const { gl, calls } = createFakeGL();
  const base = gl.getExtension;
  gl.getExtension = function (name) {
    base.apply(this, arguments);
    if (name === 'KHR_parallel_shader_compile') return w.hasParallel ? {} : null;
    if (name === 'WEBGL_clip_cull_distance') return w.hasClip ? {} : null;
    if (name === 'WEBGL_multi_draw') return w.hasMulti ? {} : null;
    return {};
  };
  const renderer = {
    getContext: () => gl, getRenderTarget: () => w.renderTarget, state: { buffers: { depth: { getReversed: () => w.reversed } } },
    debug: { checkShaderErrors: true, onShaderError: null },
  };
  for (const k of ['toneMapping', 'outputColorSpace', 'shadowMap']) Object.defineProperty(renderer, k, { get: () => w[k] });
  const envLog = [];
  // WebGLEnvironments.get only tests `usePMREM` for truthiness (default `false`), so it is compared as a boolean.
  const environments = { get(t, pmrem) { pmrem = !!pmrem; envLog.push(ser(t) + ':' + pmrem); return t == null ? null : pmrem ? (t.pmrem ?? null) : t; } };
  const capabilities = { ...w.capabilities, getMaxPrecision: (p) => (p === 'lowp' ? 'mediump' : p) };
  let programs;
  if (impl === 'up') {
    const extensions = new WebGLExtensions(gl);
    extensions.init();
    programs = new WebGLPrograms(renderer, environments, extensions, capabilities, { releaseStatesOfProgram() {} }, w.clipping);
  } else {
    programs = W.progsNew(renderer, gl, environments, capabilities, w.clipping);
  }
  // Construction calls differ by design of the harness (upstream gets a stub binding-state cache, threelil a real
  // one that reads MAX_VERTEX_ATTRIBS); extension init is covered by webgl-Context.diff.
  calls.length = 0;
  return { programs, calls, envLog, held: [] };
}

const view = (ps) => ps.map((p) => p.id + ':' + p.usedTimes + ':' + p.cacheKey + ':' + p.name).join('|');

function step(s, op, w) {
  const out = [];
  const P = s.programs;
  try {
    if (op.kind === 'params') {
      const p = P.getParameters(op.material, op.lights, op.shadows, op.scene, op.object, op.grids);
      out.push('params ' + ser(p));
      const key = P.getProgramCacheKey(p);
      out.push('key ' + key);
      if (op.acquire) {
        const u = P.getUniforms(op.material);
        out.push('uniforms ' + ser(u) + ' ' + (u === op.material.uniforms));
        p.uniforms = u;
        const prog = P.acquireProgram(p, key);
        s.held.push(prog);
        out.push('acquired ' + prog.id + ':' + prog.usedTimes + ':' + prog.cacheKey);
      }
    } else if (op.kind === 'release') {
      if (s.held.length) {
        const prog = s.held.splice(op.index % s.held.length, 1)[0];
        P.releaseProgram(prog);
        out.push('released ' + prog.id + ' ' + String(prog.program));
      }
    } else if (op.kind === 'releaseShaderCache') {
      P.releaseShaderCache(op.material);
      out.push('releasedShaderCache');
    } else if (op.kind === 'dispose') {
      P.dispose();
      out.push('disposed');
    }
  } catch (e) {
    out.push('threw ' + e.constructor.name);
  }
  out.push('programs ' + view(P.programs));
  out.push(...s.envLog.splice(0));
  return out;
}

const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };
let steps = 0, lines = 0, builds = 0, keys = new Set();
const seen = { threw: 0, warn: 0, acquired: 0, reused: 0, released: 0, flatUndefined: 0 };
for (let c = 0; c < N; c++) {
  const w = world();
  markInputs(w);
  const up = side('up', w), lil = side('lil', w);
  for (let i = 0, n = 2 + int(14); i < n; i++) {
    const u = rnd();
    let op;
    if (u < 0.7) {
      const shadows = arr(int(3));
      const grids = Array.from({ length: int(3) }, () => ({ texture: pick([null, {}]) }));
      markInputs(shadows); markInputs(grids);
      op = { kind: 'params', material: pick(w.materials), object: pick(w.objects), scene: pick(w.scenes), lights: pick(w.lights), shadows, grids, acquire: coin(0.7) };
    } else if (u < 0.85) op = { kind: 'release', index: int(8) };
    else if (u < 0.9) op = { kind: 'releaseShaderCache', material: pick(w.materials) };
    else if (u < 0.92) op = { kind: 'dispose' };
    else {
      const m = pick(w.materials);
      const k = pick([...MAPS, ...SCALARS, ...BOOLS, 'vertexShader', 'fragmentShader', 'side', 'precision']);
      m[k] = k.endsWith('Shader') ? pick(SOURCES) + (coin(0.3) ? '\n' : '') : k === 'precision' ? pick([null, 'lowp', 'highp']) : MAPS.includes(k) ? (coin(0.5) ? texture() : null) : odd();
      markInputs(m);
      op = { kind: 'edit' };
    }
    if (op.kind === 'edit') continue;
    consoleLog.length = 0;
    capture();
    const a = [...step(up, op, w), ...consoleLog.splice(0), ...up.calls.splice(0)];
    const b = [...step(lil, op, w), ...consoleLog.splice(0), ...lil.calls.splice(0)];
    release();
    const len = Math.max(a.length, b.length);
    for (let j = 0; j < len; j++) {
      if (a[j] !== b[j]) {
        const d = [...String(a[j])].findIndex((ch, x) => ch !== String(b[j])[x]);
        fail(`case ${c} step ${i} (${op.kind}) line ${j}:\n  up : ${String(a[j]).slice(Math.max(0, d - 300), d + 200)}\n  lil: ${String(b[j]).slice(Math.max(0, d - 300), d + 200)}`);
      }
    }
    steps++;
    lines += a.length;
    for (const l of a) {
      if (l.startsWith('threw')) seen.threw++;
      else if (l.startsWith('warn:')) seen.warn++;
      else if (l.startsWith('acquired ')) { seen.acquired++; if (!l.endsWith(':1:' + l.split(':').slice(2).join(':')) && l.split(':')[1] !== '1') seen.reused++; keys.add(l.split(':').slice(2).join(':')); }
      else if (l.startsWith('released ')) seen.released++;
      else if (l.startsWith('params ') && l.includes('flatShading=undefined')) seen.flatUndefined++;
      else if (l.startsWith('createProgram')) builds++;
    }
  }
}
console.log(`webgl-Programs: ${N} worlds, ${steps} steps, ${lines} lines (parameters, keys, uniforms, programs, console, GL calls) identical; ${builds} program builds, ${keys.size} distinct cache keys (paths: ${JSON.stringify(seen)})`);
