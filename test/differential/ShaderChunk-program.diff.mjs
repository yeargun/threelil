// ShaderChunk stays a public, mutable object: user patches (`ShaderChunk.x = ...`, added chunks, deleted chunks,
// the two chunks WebGLProgram reads directly, onBeforeCompile-style source rewrites) must reach program source
// exactly as upstream's WebGLProgram sees them. Same patch on upstream's and threelil's ShaderChunk, then
// upstream WebGLProgram vs the webgl lane's Program.lil (test/webgl internal build), everything compared as in
// webgl-Program.diff.mjs (harness below copied from it). Shaders lane, round 13.
// Skips until test/webgl/entry.lil exports progNew and progChunks (`ShaderChunk as JsValue`).
// ONLY_UP=1 patches upstream's object only (the test must then fail).
//
// Upstream's WebGLProgram + WebGLShaderCache vs threelil's native Program.lil (test/webgl internal build), on the
// recording fake WebGL2 context.
//
// Programs: random upstream-shaped `parameters` objects (every key WebGLProgram reads, with the value kinds
// WebGLPrograms.getParameters produces plus odd ones: unsupported tone mappings / colour spaces / precisions,
// string channels, falsy numbers), with the real ShaderLib sources, RawShaderMaterial-style sources and random
// custom shaders (#include chains, unroll loops, NUM_* tokens, missing includes). The fake context's link status,
// info logs, active attributes and parallel-compile status are scripted per case so the first-use error paths run
// (default report, onShaderError hook, program-log warning, diagnostics).
//
// Compared: the full GL call stream (shaderSource texts included: the GLSL is still identical to upstream's),
// console output, thrown errors, the public program fields (`type`, `name`, `id`, `cacheKey`, `usedTimes`,
// `program`, `vertexShader`, `fragmentShader`, `diagnostics`), getAttributes(), getUniforms().seq ids,
// isReady() over two calls and destroy().
// Shader cache: random update/remove/dispose scripts over shared code strings; stage ids, codes and usedTimes.
import { WebGLProgram } from '../../vendor/three/src/renderers/webgl/WebGLProgram.js';
import { WebGLShaderCache } from '../../vendor/three/src/renderers/webgl/WebGLShaderCache.js';
import { ShaderChunk as srcChunk } from '../../vendor/three/src/renderers/shaders/ShaderChunk.js';
// `three` ships its GLSL minified at build time (build/three.module.js), and threelil's ShaderChunk equals that
// (ShaderChunk.diff): upstream's source WebGLProgram reads the same strings once its ShaderChunk holds them.
import { ShaderChunk, ShaderLib } from '../../vendor/three/build/three.module.js';
Object.assign(srcChunk, ShaderChunk);
import { createFakeGL, GL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();
if (typeof W.progNew !== 'function' || typeof W.progChunks !== 'function') {
  console.log('ShaderChunk-program: skipped (test/webgl entry has no progNew/progChunks yet)');
  process.exit(0);
}
const N = Number(process.env.CASES || 1000);

let seed = 0x2b7e1516;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);
const coin = (p = 0.5) => rnd() < p;

const FLAGS = 'alphaHash alphaMap alphaTest alphaToCoverage anisotropy anisotropyMap aoMap batching batchingColor bumpMap clearcoat clearcoatMap clearcoatNormalMap clearcoatRoughnessMap decodeVideoTexture decodeVideoTextureEmissive diffuseRoughness diffuseRoughnessMap dispersion displacementMap dithering doubleSided emissiveMap envMap envMapPMREM extensionClipCullDistance extensionMultiDraw flatShading flipSided fog fogExp2 gradientMap hasPositionAttribute instancing instancingColor instancingMorph iridescence iridescenceMap iridescenceThicknessMap lightMap logarithmicDepthBuffer map matcap metalnessMap morphColors morphNormals morphTargets normalMap normalMapObjectSpace normalMapTangentSpace opaque packedNormalMap pointsUvs premultipliedAlpha retroreflection reversedDepthBuffer roughnessMap shadowMapEnabled sheen sheenColorMap sheenRoughnessMap sizeAttenuation skinning specularColorMap specularIntensityMap specularMap thicknessMap transmission transmissionMap useDepthPacking useFog vertexAlphas vertexColors vertexNormals vertexTangents vertexUv1s vertexUv2s vertexUv3s'.split(' ');
const UVS = 'alphaMapUv anisotropyMapUv aoMapUv bumpMapUv clearcoatMapUv clearcoatNormalMapUv clearcoatRoughnessMapUv diffuseRoughnessMapUv displacementMapUv emissiveMapUv iridescenceMapUv iridescenceThicknessMapUv lightMapUv mapUv metalnessMapUv normalMapUv roughnessMapUv sheenColorMapUv sheenRoughnessMapUv specularColorMapUv specularIntensityMapUv specularMapUv thicknessMapUv transmissionMapUv'.split(' ');
const COUNTS = 'numClipIntersection numClippingPlanes numDirLightShadows numDirLights numHemiLights numLightProbeGrids numLightProbes numPointLightShadows numPointLights numRectAreaLights numSpotLightMaps numSpotLightShadows numSpotLightShadowsWithMaps numSpotLights numSunLightShadows numSunLights'.split(' ');
const LIBS = Object.keys(ShaderLib);
const CHUNKS = Object.keys(ShaderChunk);

function oddFlag() { return pick([true, false, true, false, 0, 1, '', 'x', undefined, null, NaN]); }

function customShader() {
  const parts = [];
  for (let i = 0, n = 1 + int(6); i < n; i++) {
    const u = rnd();
    if (u < 0.3) parts.push(pick([' ', '\t', '', '  \t']) + '#include ' + pick(['', ' ']) + '<' + (coin(0.97) ? pick(CHUNKS) : 'nope_chunk') + '>' + pick(['', ' trailing', '\r']));
    else if (u < 0.5) {
      const a = int(3), b = a + int(4);
      parts.push(`#pragma unroll_loop_start\n\tfor ( int i = ${a}; i < ${pick([String(b), 'NUM_DIR_LIGHTS', 'NUM_CLIPPING_PLANES'])}; i ++ ) {\n\t\tx[ i ] += y[i] * UNROLLED_LOOP_INDEX;\n\t}\n\t#pragma unroll_loop_end`);
    } else if (u < 0.7) parts.push('int a = ' + pick(['NUM_SPOT_LIGHT_COORDS', 'NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS', 'NUM_SPOT_LIGHT_SHADOWS', 'NUM_SPOT_LIGHT_MAPS', 'UNION_CLIPPING_PLANES', 'NUM_LIGHT_PROBE_GRIDS', 'NUM_POINT_LIGHT_SHADOWS']) + ';');
    else parts.push('void main() { gl_Position = vec4( ' + int(100) + ' ); }');
  }
  return parts.join(pick(['\n', '\n\n', ' ']));
}

function makeParameters() {
  const p = {};
  const u = rnd();
  let kind;
  if (u < 0.55) { kind = pick(LIBS); p.vertexShader = ShaderLib[kind].vertexShader; p.fragmentShader = ShaderLib[kind].fragmentShader; p.shaderType = 'Mesh' + kind; }
  else { kind = 'custom'; p.vertexShader = customShader(); p.fragmentShader = customShader(); p.shaderType = 'ShaderMaterial'; }
  p.shaderName = pick(['', 'MeshStandardMaterial', 'my shader', undefined]);
  p.isRawShaderMaterial = kind === 'custom' && coin(0.3) ? pick([true, 1]) : false;
  p.glslVersion = pick([null, null, '300 es', '100', undefined]);
  p.precision = pick(['highp', 'highp', 'mediump', 'lowp', 'weird']);
  p.defines = coin(0.5) ? undefined : Object.fromEntries(Array.from({ length: int(5) }, (_, i) => ['D' + i, pick([true, false, 0, 1, 2.5, '', 'x', null])]));
  for (const f of FLAGS) p[f] = coin(0.12) ? oddFlag() : coin(0.3);
  for (const k of UVS) p[k] = coin(0.6) ? false : pick(['uv', 'uv1', 'uv2', 'uv3', 0, '']);
  for (const k of COUNTS) p[k] = coin(0.5) ? 0 : int(5);
  p.morphTargetsCount = coin(0.6) ? 0 : int(9);
  p.morphTextureStride = int(4);
  p.shadowMapType = pick([0, 1, 2, 3, 4, '1']);
  p.envMapMode = pick([301, 302, 303, 304, '302', false]);
  if (coin(0.15)) p.envMap = false;
  p.combine = pick([0, 1, 2, 3, '1', undefined]);
  p.envMapMaxLod = int(9); p.envMapSize = 256 * int(4);
  p.toneMapping = pick([0, 0, 1, 2, 3, 4, 5, 6, 7, 8, '1', '0']);
  p.outputColorSpace = coin(0.05) ? pick(['', 'display-p3']) : pick(['srgb', 'srgb-linear']);
  p.depthPacking = pick([3200, 3201, 3202, 3203]);
  p.index0AttributeName = coin(0.15) ? pick(['position', 'myAttr']) : undefined;
  p.rendererExtensionParallelShaderCompile = coin(0.5);
  return p;
}

function makeContext(script) {
  const { gl, calls } = createFakeGL();
  const base = {};
  for (const m of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveAttrib', 'getAttribLocation', 'getShaderSource', 'shaderSource', 'getActiveUniform', 'getUniformLocation']) base[m] = gl[m];
  const sources = new Map();
  gl.shaderSource = function (s, src) { sources.set(s, src); return base.shaderSource.apply(this, arguments); };
  gl.getShaderSource = function (s) { base.getShaderSource.apply(this, arguments); return sources.get(s); };
  gl.getProgramParameter = function (p, pname) {
    base.getProgramParameter.apply(this, arguments);
    if (pname === GL.LINK_STATUS) return script.link;
    if (pname === GL.ACTIVE_ATTRIBUTES) return script.attribs.length;
    if (pname === GL.ACTIVE_UNIFORMS) return script.uniforms.length;
    if (pname === 0x91B1) return script.completion;
    return script.validate;
  };
  gl.getShaderParameter = function () { base.getShaderParameter.apply(this, arguments); return script.compile; };
  gl.getProgramInfoLog = function () { base.getProgramInfoLog.apply(this, arguments); return script.programLog; };
  gl.getShaderInfoLog = function (s) { base.getShaderInfoLog.apply(this, arguments); return s.id % 2 ? script.vertexLog : script.fragmentLog; };
  gl.getActiveAttrib = function (p, i) { base.getActiveAttrib.apply(this, arguments); return script.attribs[i]; };
  gl.getAttribLocation = function (p, name) { base.getAttribLocation.apply(this, arguments); return script.attribs.findIndex((a) => a.name === name) * 3 - 1; };
  gl.getActiveUniform = function (p, i) { base.getActiveUniform.apply(this, arguments); return script.uniforms[i]; };
  gl.getUniformLocation = function (p, name) { base.getUniformLocation.apply(this, arguments); return { loc: name }; };
  return { gl, calls };
}

const LOGS = ['', '', '  ', null, 'warning: x', 'ERROR: 0:3: bad thing\nERROR: 0:7: more', 'ERROR: 0:1: first line', 'ERROR: 0:500: past the end', 'some error'];
function makeScript() {
  const attribs = [];
  for (let i = 0, n = int(5); i < n; i++) attribs.push({ name: pick(['position', 'normal', 'uv', 'instanceMatrix', 'color', 'skinIndex']) + i, type: pick([GL.FLOAT_VEC3, GL.FLOAT_VEC2, GL.FLOAT_MAT2, GL.FLOAT_MAT3, GL.FLOAT_MAT4, GL.FLOAT]), size: 1 });
  const uniforms = [];
  for (let i = 0, n = int(4); i < n; i++) uniforms.push({ name: 'u' + i, type: pick([GL.FLOAT, GL.FLOAT_VEC3, GL.FLOAT_MAT4, GL.SAMPLER_2D]), size: 1 });
  return {
    link: coin(0.75) ? true : pick([false, 0, null]),
    compile: coin(0.7),
    validate: pick([true, false]),
    completion: pick([true, false, null]),
    programLog: pick(LOGS), vertexLog: pick(LOGS), fragmentLog: pick(LOGS),
    attribs, uniforms,
    check: coin(0.8),
    hook: coin(0.2),
  };
}

const consoleLog = [];
const orig = { warn: console.warn, error: console.error, log: console.log };
function capture() { for (const k of ['warn', 'error', 'log']) console[k] = (...a) => consoleLog.push(k + ':' + a.map((x) => (typeof x === 'string' ? x : String(x))).join(' ')); }
function release() { Object.assign(console, orig); }

const fmtVal = (v) => (v === undefined ? 'undefined' : v && typeof v === 'object' && 'kind' in v ? v.kind + '#' + v.id : JSON.stringify(v));

function run(impl, params, script, cacheKey) {
  const out = [];
  const { gl, calls } = makeContext(script);
  const hookCalls = [];
  const debug = { checkShaderErrors: script.check, onShaderError: script.hook ? (...a) => hookCalls.push(a.map(fmtVal).join(',')) : null };
  const renderer = { getContext: () => gl, debug };
  const bindings = impl === 'up' ? null : W.progBindings(gl);
  calls.length = 0;
  consoleLog.length = 0;
  capture();
  let prog;
  try {
    prog = impl === 'up' ? new WebGLProgram(renderer, cacheKey, params, { releaseStatesOfProgram() {} }) : W.progNew(renderer, gl, cacheKey, params, bindings);
  } catch (e) {
    release();
    return ['threw ' + e.constructor.name + ': ' + e.message, ...consoleLog, ...calls];
  }
  try {
    out.push('fields ' + [prog.type, prog.name, prog.id, prog.cacheKey, prog.usedTimes].map(fmtVal).join('|') + ' ' + [prog.program, prog.vertexShader, prog.fragmentShader].map(fmtVal).join(','));
    out.push('ready ' + prog.isReady() + ' ' + prog.isReady());
    const order = coin() ? ['a', 'u'] : ['u', 'a'];
    for (const o of order) {
      if (o === 'a') out.push('attributes ' + JSON.stringify(prog.getAttributes()));
      else out.push('uniforms ' + prog.getUniforms().seq.map((u) => u.id).join(','));
    }
    out.push('again ' + (prog.getAttributes() === prog.getAttributes()) + (prog.getUniforms() === prog.getUniforms()));
    out.push('diagnostics ' + JSON.stringify(prog.diagnostics));
    out.push('hook ' + hookCalls.join(';'));
    prog.destroy();
    out.push('destroyed ' + fmtVal(prog.program));
  } catch (e) {
    out.push('threw ' + e.constructor.name + ': ' + e.message);
  }
  release();
  return [...out, ...consoleLog, ...calls];
}

const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };

// --- shaders lane: user patches to ShaderChunk (same patch applied to upstream's and threelil's object).
const lilChunk = W.progChunks();
if (lilChunk === srcChunk || lilChunk === ShaderChunk) fail('threelil ShaderChunk is upstream object');
const MUT = ['append', 'replace', 'addNew', 'nested', 'delete', 'tonemap', 'colorspace', 'onBeforeCompile', 'none'];
const seenM = Object.fromEntries(MUT.map((m) => [m, 0]));
let throwsM = 0, linesM = 0, visible = 0, deleted = 0;
for (let c = 0; c < N; c++) {
  const params = makeParameters();
  if (coin(0.3)) params.toneMapping = pick([1, 2, 3, 4, 6, 7]);
  const script = makeScript();
  const m = pick(MUT);
  seenM[m]++;
  const target = pick(CHUNKS);
  const saved = new Map();
  const set = (k, v) => {
    for (const o of [srcChunk, lilChunk]) { if (!saved.has(o)) saved.set(o, new Map()); if (!saved.get(o).has(k)) saved.get(o).set(k, Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined); }
    for (const o of (process.env.ONLY_UP ? [srcChunk] : [srcChunk, lilChunk])) { if (v === undefined) delete o[k]; else o[k] = v; }
  };
  const tag = '// patched ' + c;
  if (m === 'append') set(target, srcChunk[target] + '\n' + tag);
  else if (m === 'replace') set(target, tag);
  else if (m === 'addNew') { set('my_chunk_' + c, tag); params.vertexShader = '#include <my_chunk_' + c + '>\n' + params.vertexShader; }
  else if (m === 'nested') { set('my_chunk_' + c, '#include <' + target + '>\n' + tag); set(target, srcChunk[target] + '\n' + tag + 'b'); params.fragmentShader = '#include <my_chunk_' + c + '>\n' + params.fragmentShader; }
  else if (m === 'delete') { set(target, undefined); params.vertexShader = '#include <' + target + '>\n' + params.vertexShader; }
  else if (m === 'tonemap') { params.toneMapping = pick([1, 2, 3, 4, 6, 7]); set('tonemapping_pars_fragment', tag + ' tonemap'); }
  else if (m === 'colorspace') set('colorspace_pars_fragment', tag + ' colorspace');
  else if (m === 'onBeforeCompile') { params.vertexShader = params.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + tag); params.fragmentShader = params.fragmentShader.replace(/#include <(\w+)>/, (s, k) => srcChunk[k] + '\n' + tag); }
  const key = 'key' + c;
  const s0 = seed;
  const a = run('up', params, script, key);
  seed = s0;
  const b = run('lil', params, script, key);
  for (const [o, mp] of saved) for (const [k, v] of mp) { if (v === undefined) delete o[k]; else o[k] = v; }
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) fail(`chunk mutation ${m} case ${c} line ${i}:\n  up : ${String(a[i]).slice(0, 300)}\n  lil: ${String(b[i]).slice(0, 300)}`);
  if (a.some((l) => l.startsWith('shaderSource') && l.includes(tag))) visible++;
  else if ((m === 'addNew' || m === 'nested' || m === 'colorspace') && !a[0].startsWith('threw') && !params.isRawShaderMaterial) fail(`mutation ${m} case ${c} not visible in upstream source`);
  if (m === 'delete' && a[0].startsWith('threw') && a[0].includes(target)) deleted++;
  if (a[0].startsWith('threw')) throwsM++;
  linesM += a.length;
}
for (const k of CHUNKS) if (srcChunk[k] !== lilChunk[k]) fail('chunk not restored: ' + k);
console.log(`ShaderChunk-program: ${N} programs under ShaderChunk patches ${JSON.stringify(seenM)} (${throwsM} throwing, patch in shader source ${visible}, deleted-chunk throws ${deleted}), ${linesM} lines identical`);
