// Upstream's WebGLMaterials vs threelil's native Materials.lil (test/webgl internal build).
//
// Each case builds two structurally identical worlds from one seed (upstream classes on both sides): a material of
// a random kind (every built-in material, ShaderMaterial, RawShaderMaterial, a node-material stand-in, plain
// objects), its uniforms cloned from upstream's ShaderLib (as the renderer does), random field values (0, -0, NaN,
// Infinity, negatives), random maps whose `updateMatrix` is logged, both sides (BackSide flips), material
// properties `envMap` (cube, render-target cube, 2D) / `envMapRotation` / distance `light`, a fog, the renderer's
// render target and output colour space, a transmission target. Then a script of refreshMaterialUniforms /
// refreshFogUniforms calls with field edits in between.
//
// Compared after every step: every uniform value (numbers with -0 and NaN told apart, colours, vectors,
// matrices, textures by name, identity of shared objects), `uniformsNeedUpdate`, the updateMatrix log, throws.
import { WebGLProperties } from '../../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { ShaderLib } from '../../vendor/three/src/renderers/shaders/ShaderLib.js';
import { cloneUniforms } from '../../vendor/three/src/renderers/shaders/UniformsUtils.js';
import * as M from '../../vendor/three/src/materials/Materials.js';
import { Texture } from '../../vendor/three/src/textures/Texture.js';
import { CubeTexture } from '../../vendor/three/src/textures/CubeTexture.js';
import { Fog } from '../../vendor/three/src/scenes/Fog.js';
import { FogExp2 } from '../../vendor/three/src/scenes/FogExp2.js';
import { Color } from '../../vendor/three/src/math/Color.js';
import { Euler } from '../../vendor/three/src/math/Euler.js';
import { Matrix4 } from '../../vendor/three/src/math/Matrix4.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import { Quaternion } from '../../vendor/three/src/math/Quaternion.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

// UPSTREAM_MODULE swaps in a mutated copy of upstream's module (mutation checks of this test).
const { WebGLMaterials } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLMaterials.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 2000);

let seed = 0x6d417e21;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const num = () => { const u = rnd(); return u < 0.06 ? 0 : u < 0.09 ? -0 : u < 0.11 ? NaN : u < 0.13 ? Infinity : u < 0.17 ? -rnd() : rnd() * 3; };

const KINDS = [
  ['MeshBasicMaterial', 'basic'], ['MeshLambertMaterial', 'lambert'], ['MeshToonMaterial', 'toon'], ['MeshPhongMaterial', 'phong'],
  ['MeshStandardMaterial', 'standard'], ['MeshPhysicalMaterial', 'physical'], ['MeshMatcapMaterial', 'matcap'],
  ['MeshDepthMaterial', 'depth'], ['MeshDistanceMaterial', 'distance'], ['MeshNormalMaterial', 'normal'],
  ['LineBasicMaterial', 'basic'], ['LineDashedMaterial', 'dashed'], ['PointsMaterial', 'points'], ['SpriteMaterial', 'sprite'],
  ['ShadowMaterial', 'shadow'], ['ShaderMaterial', null], ['RawShaderMaterial', null], ['node', 'basic'], ['plain', 'standard'],
];
const MAPS = ['map', 'alphaMap', 'bumpMap', 'normalMap', 'displacementMap', 'emissiveMap', 'specularMap', 'lightMap', 'aoMap',
  'gradientMap', 'matcap', 'metalnessMap', 'roughnessMap', 'diffuseRoughnessMap', 'sheenColorMap', 'sheenRoughnessMap',
  'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap', 'iridescenceMap', 'iridescenceThicknessMap', 'transmissionMap',
  'thicknessMap', 'anisotropyMap', 'specularColorMap', 'specularIntensityMap', 'envMap'];
const NUMS = ['opacity', 'emissiveIntensity', 'bumpScale', 'displacementScale', 'displacementBias', 'alphaTest', 'reflectivity', 'ior',
  'refractionRatio', 'lightMapIntensity', 'aoMapIntensity', 'envMapIntensity', 'shininess', 'metalness', 'roughness', 'diffuseRoughness',
  'sheen', 'sheenRoughness', 'clearcoat', 'clearcoatRoughness', 'dispersion', 'retroreflectivity', 'iridescence', 'iridescenceIOR',
  'iridescenceThicknessMinimum', 'iridescenceThicknessMaximum', 'transmission', 'thickness', 'attenuationDistance', 'anisotropy',
  'anisotropyRotation', 'specularIntensity', 'dashSize', 'gapSize', 'scale', 'size', 'rotation'];
const COLORS = ['color', 'emissive', 'specular', 'sheenColor', 'attenuationColor', 'specularColor'];

function texture(world, cube) {
  const t = cube ? new CubeTexture() : new Texture();
  t.name = 't' + world.textures++;
  t.offset.set(num(), num()); t.repeat.set(num(), num()); t.center.set(rnd(), rnd()); t.rotation = num();
  t.matrixAutoUpdate = rnd() < 0.65 ? true : pick([false, 1, 0]);
  if (rnd() < 0.5) t.matrix.set(rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), 1);
  const log = world.log;
  const up = t.updateMatrix;
  t.updateMatrix = function () { log.push('update ' + this.name); return up.call(this); };
  return t;
}

function setField(world, m, k) {
  if (MAPS.includes(k)) m[k] = rnd() < 0.5 ? null : texture(world, false);
  else if (COLORS.includes(k)) { if (rnd() < 0.08) m[k] = null; else (m[k] ??= new Color()).setRGB(num(), num(), num()); }
  else if (k === 'side') m.side = pick([0, 1, 2]);
  else if (k === 'normalScale' || k === 'clearcoatNormalScale') (m[k] ??= { x: 0, y: 0, isVector2: true }).x = num(), m[k].y = num();
  else m[k] = num();
}

function build() {
  const world = { textures: 0, log: [] };
  const [kind, lib] = pick(KINDS);
  let m;
  if (kind === 'node') { m = new M.MeshBasicMaterial(); m.isNodeMaterial = true; }
  else if (kind === 'plain') m = { isMeshStandardMaterial: true, isMeshPhysicalMaterial: rnd() < 0.5 };
  else m = new M[kind]();
  const uniforms = lib ? cloneUniforms(ShaderLib[lib].uniforms) : { custom: { value: 1 } };
  if (kind === 'plain' && m.isMeshPhysicalMaterial) Object.assign(uniforms, cloneUniforms(ShaderLib.physical.uniforms));
  // fields the material has (a plain object has all), and now and then one it lacks (the uniform write throws)
  const own = (k) => kind === 'plain' || k in m || rnd() < 0.01;
  for (const k of [...COLORS, ...NUMS, 'side', 'normalScale', 'clearcoatNormalScale']) if (own(k) && rnd() < 0.8) setField(world, m, k);
  for (const k of MAPS) if (own(k) && rnd() < 0.45) setField(world, m, k);
  if (!m.normalScale) m.normalScale = { x: 1, y: 1 };
  if (!m.clearcoatNormalScale) m.clearcoatNormalScale = { x: 1, y: 1 };
  const props = {};
  const hasEnv = 'envMap' in uniforms;
  if (hasEnv ? rnd() < 0.5 : rnd() < 0.03) {
    const u = rnd();
    props.envMap = u < 0.4 ? texture(world, true) : u < 0.7 ? Object.assign(texture(world, true), { isRenderTargetTexture: pick([true, false, undefined, 0]) }) : texture(world, false);
    props.envMapRotation = new Euler(num(), num(), num(), pick(['XYZ', 'YXZ', 'ZXY', 'ZYX', 'YZX', 'XZY']));
  }
  if (kind === 'MeshDistanceMaterial' || rnd() < 0.02) {
    const mw = new Matrix4().compose(new Vector3(num(), num(), num()), new Quaternion(rnd(), rnd(), rnd(), rnd()).normalize(), new Vector3(1, 1, 1));
    props.light = { matrixWorld: mw, shadow: { camera: { near: num(), far: num() } } };
  }
  const fogKind = rnd();
  const fog = fogKind < 0.4 ? new Fog(new Color(rnd(), rnd(), rnd()), num(), num()) : fogKind < 0.8 ? new FogExp2(new Color(rnd(), rnd(), rnd()), num()) : { color: new Color(rnd(), rnd(), rnd()), near: 1, density: 2 };
  const rt = { texture: texture(world, false), width: Math.floor(rnd() * 2048), height: num() };
  const rtKind = rnd();
  const renderTarget = rtKind < 0.5 ? null : rtKind < 0.75 ? { isXRRenderTarget: true, texture: { colorSpace: pick(['srgb', 'srgb-linear', '']) } } : {};
  const renderer = { getRenderTarget: () => renderTarget, outputColorSpace: pick(['srgb', 'srgb-linear']) };
  return Object.assign(world, { kind, m, uniforms, props, fog, rt, renderer });
}

const n2s = (v) => Object.is(v, -0) ? '-0' : String(v);
function ser(v, seen) {
  if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'string') return String(v);
  if (typeof v === 'number') return n2s(v);
  if (seen.has(v)) return '@' + seen.get(v);
  seen.set(v, seen.size);
  if (v.isTexture) return 'T' + v.name;
  if (v.isColor) return `C(${n2s(v.r)},${n2s(v.g)},${n2s(v.b)})`;
  if (v.isVector2) return `V2(${n2s(v.x)},${n2s(v.y)})`;
  if (v.isVector3) return `V3(${n2s(v.x)},${n2s(v.y)},${n2s(v.z)})`;
  if (v.isMatrix3 || v.isMatrix4) return `M(${Array.from(v.elements, n2s)})`;
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return `[${Array.from(v, (x) => ser(x, seen))}]`;
  return `{${Object.keys(v).map((k) => k + ':' + ser(v[k], seen))}}`;
}
const view = (w) => {
  const seen = new Map();
  return `${ser(w.uniforms, seen)} need=${w.m.uniformsNeedUpdate} log=${w.log.join(',')}`;
};

function script() {
  const steps = [];
  const n = 1 + Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.55) steps.push({ op: 'mat', pixelRatio: pick([1, 2, 1.5, num()]), height: num() * 500 });
    else if (u < 0.75) steps.push({ op: 'fog' });
    else steps.push({ op: 'edit', k: pick([...COLORS, ...NUMS, ...MAPS, 'side']), seed: Math.floor(rnd() * 2 ** 32) | 1 });
  }
  return steps;
}

function run(side, w, steps) {
  const out = [];
  const p = side.properties.get(w.m);
  Object.assign(p, w.props);
  for (const s of steps) {
    try {
      if (s.op === 'mat') side.refreshMaterialUniforms(w.uniforms, w.m, s.pixelRatio, s.height, w.rt);
      else if (s.op === 'fog') { if ('fogColor' in w.uniforms || s.pixelRatio === undefined && w.textures % 31 === 0) side.refreshFogUniforms(w.uniforms, w.fog); }
      else if (w.kind === 'plain' || s.k in w.m) { const keep = seed; seed = s.seed; setField(w, w.m, s.k); seed = keep; }
      out.push(view(w));
    } catch (err) {
      out.push('throw ' + err.constructor.name + ' ' + view(w)); if (process.env.WHY) console.error(err.message);
    }
  }
  return out;
}

let lines = 0, throws = 0, updates = 0;
const kinds = new Map();
for (let t = 0; t < N; t++) {
  const worldSeed = seed;
  seed = worldSeed; const wa = build();
  seed = worldSeed; const wb = build();
  const steps = script();
  const after = seed;
  const upProps = new WebGLProperties();
  const upstream = WebGLMaterials(wa.renderer, upProps);
  const a = run({ properties: upProps, ...upstream }, wa, steps);
  const b = run(W.matNew(wb.renderer), wb, steps);
  seed = after;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) {
      const x = a[i] ?? '', y = b[i] ?? '';
      let c = 0; while (x[c] === y[c]) c++;
      throw new Error(`case ${t} (${wa.kind}) step ${i} (${steps[i]?.op}) differs at ${c}:\nupstream …${x.slice(Math.max(0, c - 300), c + 200)}\nthreelil …${y.slice(Math.max(0, c - 300), c + 200)}`);
    }
  }
  lines += a.length; throws += a.filter((x) => x.startsWith('throw')).length; updates += wa.log.length;
  kinds.set(wa.kind, (kinds.get(wa.kind) || 0) + 1);
}
console.log(`webgl Materials: ${lines} steps identical over ${N} worlds (${kinds.size} material kinds, ${updates} updateMatrix calls, ${throws} throws)`);
