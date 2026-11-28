// JS subclasses with prototype accessors on construction fields (examples/jsm/lines/LineMaterial.js does this for
// `linewidth`, `opacity`, ...): every material and texture class constructs with the same sequence of setter calls
// (property, value kind) as upstream, including the throw if one happens. Guards against field pre-fill
// (docs/compiler-issues/materials.md 1), which calls such setters with defaults before the real values.
import * as U from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';

const classes = [['Material'], ['LineBasicMaterial'], ['LineDashedMaterial'], ['PointsMaterial'], ['SpriteMaterial'],
  ['ShadowMaterial'], ['MeshBasicMaterial'], ['MeshDepthMaterial'], ['MeshDistanceMaterial'], ['MeshLambertMaterial'],
  ['MeshMatcapMaterial'], ['MeshNormalMaterial'], ['MeshPhongMaterial'], ['MeshToonMaterial'], ['MeshStandardMaterial'],
  ['MeshPhysicalMaterial'], ['ShaderMaterial'], ['RawShaderMaterial'], ['Texture'], ['DataTexture'], ['Data3DTexture'],
  ['DataArrayTexture'], ['CompressedTexture'], ['CompressedArrayTexture', [], 1, 1, 1], ['CompressedCubeTexture', [{ width: 1, height: 1 }]],
  ['CubeTexture'], ['CanvasTexture'], ['FramebufferTexture', 1, 1], ['ExternalTexture'], ['DepthTexture', 1, 1],
  ['CubeDepthTexture', 1], ['TextureSource'], ['Source']];
const kind = (k, v) => k === 'uuid' ? 'uuid' : v === null ? 'null' : typeof v === 'object' ? v.constructor?.name : typeof v + ':' + String(v);
function trace(L, name, args) {
  const keys = Reflect.ownKeys(new U[name](...args)).filter((k) => typeof k === 'string' && k !== 'id');
  const log = [];
  class Sub extends L[name] {}
  for (const k of keys) Object.defineProperty(Sub.prototype, k, { configurable: true,
    get() { return this['_t_' + k]; },
    set(v) { log.push(k + '=' + kind(k, v)); Object.defineProperty(this, '_t_' + k, { value: v, writable: true, configurable: true }); } });
  try { new Sub(...args); } catch (e) { log.push('throw ' + e.message); }
  return log.join(' ');
}
// The upstream addon itself: LineMaterial's `linewidth` setter reads `this.uniforms.linewidth`.
function lineMaterialLike(L) {
  class LineLike extends L.ShaderMaterial {
    constructor(p) { super({ uniforms: { linewidth: { value: 1 } } }); this.setValues(p); }
    get linewidth() { return this.uniforms.linewidth.value; }
    set linewidth(v) { if (!this.uniforms.linewidth) return; this.uniforms.linewidth.value = v; }
  }
  return new LineLike({ linewidth: 3 }).uniforms.linewidth.value;
}
for (const [name, ...args] of classes) {
  const a = trace(U, name, args), b = trace(lil, name, args);
  if (a !== b) throw new Error(`${name} setter calls\nupstream: ${a}\nthreelil: ${b}`);
}
if (lineMaterialLike(U) !== lineMaterialLike(lil)) throw new Error('LineMaterial-like subclass');
console.log(`subclass-setters: ${classes.length} classes construct with upstream's setter calls`);
