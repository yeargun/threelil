// UniformsUtils.clone / merge, which run on every material creation (ShaderMaterial, WebGLPrograms.getUniforms).
// The uniform sets mirror ShaderLib.physical / ShaderLib.basic of upstream r187 (same keys, same value kinds),
// rebuilt with each side's own math classes so clone() dispatch is native to the side being measured.
import { ShaderLib } from '../vendor/three/build/three.module.js';
function rebuild(T, src) {
  const out = {};
  for (const k in src) {
    const d = {};
    for (const p in src[k]) {
      const v = src[k][p];
      const kind = v && (v.isColor ? 'Color' : v.isMatrix3 ? 'Matrix3' : v.isMatrix4 ? 'Matrix4' : v.isVector2 ? 'Vector2' : v.isVector3 ? 'Vector3' : v.isVector4 ? 'Vector4' : null);
      d[p] = kind ? new T[kind]().copy(v) : Array.isArray(v) ? v.slice() : (v && typeof v === 'object') ? { ...v } : v;
    }
    out[k] = d;
  }
  return out;
}
const sum = (u) => { let s = 0; for (const k in u) { const v = u[k].value; s += v && v.isColor ? v.r + v.g : v && v.isMatrix3 ? v.elements[0] : typeof v === 'number' ? v : 1; } return s; };
export const workloads = {
  'clone physical uniforms x100': (T) => { const u = rebuild(T, ShaderLib.physical.uniforms); return () => { let s = 0; for (let i = 0; i < 100; i++) s += sum(T.UniformsUtils.clone(u)); return s; }; },
  'clone basic uniforms x1000': (T) => { const u = rebuild(T, ShaderLib.basic.uniforms); return () => { let s = 0; for (let i = 0; i < 1000; i++) s += sum(T.UniformsUtils.clone(u)); return s; }; },
  'merge 4 groups x300': (T) => { const p = rebuild(T, ShaderLib.physical.uniforms); const ks = Object.keys(p); const g = [0, 1, 2, 3].map((j) => Object.fromEntries(ks.filter((_, i) => i % 4 === j).map((k) => [k, p[k]]))); return () => { let s = 0; for (let i = 0; i < 300; i++) s += sum(T.UniformsUtils.merge(g)); return s; }; },
};
// Each side's own ShaderLib (threelil ships its own since shaders round 2): what ShaderMaterial/WebGLPrograms clone.
workloads['clone own ShaderLib.physical x100'] = (T) => () => { let s = 0; for (let i = 0; i < 100; i++) s += sum(T.UniformsUtils.clone(T.ShaderLib.physical.uniforms)); return s; };
workloads['clone own ShaderLib.lambert x100'] = (T) => () => { let s = 0; for (let i = 0; i < 100; i++) s += sum(T.UniformsUtils.clone(T.ShaderLib.lambert.uniforms)); return s; };
