// ShaderChunk: same keys in the same order and every string byte for byte equal to what `three` ships
// (build/three.module.js, whose GLSL is minified at build time); a plain, extensible, writable object.
import { ShaderChunk as up } from '../../vendor/three/build/three.module.js';
import { ShaderChunk as lil } from '../../dist/three.module.js';

if (Object.getPrototypeOf(lil) !== Object.prototype || !Object.isExtensible(lil)) throw new Error('ShaderChunk: not a plain extensible object');
const ka = Object.keys(up), kb = Object.keys(lil);
if (ka.join() !== kb.join()) throw new Error(`ShaderChunk: keys differ (${ka.length} vs ${kb.length})`);
let bytes = 0;
for (const k of ka) {
  if (typeof lil[k] !== 'string' || lil[k] !== up[k]) throw new Error(`ShaderChunk.${k}: string differs`);
  const d = Object.getOwnPropertyDescriptor(lil, k);
  if (!d.writable || !d.enumerable || !d.configurable) throw new Error(`ShaderChunk.${k}: descriptor`);
  bytes += Buffer.byteLength(up[k]);
}
console.log(`ShaderChunk: ${ka.length} chunks equal (${bytes} bytes)`);
