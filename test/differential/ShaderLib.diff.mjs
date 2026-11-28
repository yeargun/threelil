// UniformsLib and ShaderLib: the same object graph as `three` ships (build/three.module.js): keys in order, every
// number, every math object's class and components, which objects are shared and which are distinct (one walk
// over UniformsLib then ShaderLib numbers each object the first time it is seen; both sides must number alike),
// ShaderLib shader strings === ShaderChunk strings, and the graph is independent from the other side's.
import * as up from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';

function walk(T, root) {
  const ids = new Map(), out = [];
  const classes = ['Color', 'Vector2', 'Vector3', 'Vector4', 'Matrix3', 'Matrix4'];
  const visit = (v, path) => {
    if (v === null || typeof v !== 'object') { out.push(`${path}=${typeof v}:${Object.is(v, -0) ? '-0' : String(v)}`); return; }
    if (ids.has(v)) { out.push(`${path}=#${ids.get(v)}`); return; }
    ids.set(v, ids.size);
    const cls = classes.find((c) => v instanceof T[c]);
    if (cls) { out.push(`${path}=${cls}#${ids.get(v)}(${cls === 'Color' ? [v.r, v.g, v.b] : cls.startsWith('Matrix') ? v.elements : v.toArray()})`); return; }
    const proto = Object.getPrototypeOf(v);
    out.push(`${path}=${Array.isArray(v) ? 'array' : proto === Object.prototype ? 'object' : 'other'}#${ids.get(v)}[${Object.keys(v).length}]${Object.isExtensible(v)}`);
    for (const k of Object.keys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d.writable || !d.enumerable || !d.configurable) out.push(`${path}.${k}:descriptor`);
      visit(v[k], `${path}.${k}`);
    }
  };
  visit(root.UniformsLib, 'UniformsLib');
  visit(root.ShaderLib, 'ShaderLib');
  return out;
}
const a = walk(up, up), b = walk(lil, lil);
for (let i = 0; i < Math.max(a.length, b.length); i++) {
  if (a[i] !== b[i]) throw new Error(`ShaderLib/UniformsLib differ at line ${i}:\n  three:    ${a[i]}\n  threelil: ${b[i]}`);
}
const lines = a.length;
let shaders = 0;
for (const [name, entry] of Object.entries(lil.ShaderLib)) {
  for (const k of ['vertexShader', 'fragmentShader']) {
    if (entry[k] !== up.ShaderLib[name][k]) throw new Error(`ShaderLib.${name}.${k} differs`);
    if (!Object.values(lil.ShaderChunk).includes(entry[k])) throw new Error(`ShaderLib.${name}.${k} not a ShaderChunk value`);
    shaders++;
  }
}
// The shipped objects belong to threelil's own classes (materials clone them through the redirected classes).
if (!(lil.UniformsLib.common.diffuse.value instanceof lil.Color) || !(lil.ShaderLib.physical.uniforms.mapTransform.value instanceof lil.Matrix3)) throw new Error('math objects are not threelil classes');
// Mutable: users patch entries.
lil.ShaderLib.custom = { uniforms: {} }; delete lil.ShaderLib.custom;
lil.UniformsLib.common.extra = { value: 1 }; delete lil.UniformsLib.common.extra;
console.log(`ShaderLib/UniformsLib: ${lines} graph lines equal, ${Object.keys(lil.ShaderLib).length} libs, ${shaders} shader strings === build`);
