// DFGLUTData: upstream getDFGLUT() vs threelil's (test/shaders internal build; WebGLRenderer is its only caller).
// The 512 half floats must be equal word for word in a Uint16Array, the texture's own keys, order and values
// equal (Math.random seeded per side so the uuids match), version 1 after `needsUpdate`, the same object on
// every call, and the class threelil's DataTexture.
import { getDFGLUT } from '../../vendor/three/src/renderers/shaders/DFGLUTData.js';
import { assertSame, rng } from './harness.mjs';
import { loadShadersInternal } from '../shaders/load.mjs';

const S = await loadShadersInternal();
const realRandom = Math.random;
const seeded = () => { Math.random = rng(12345).next; };
seeded(); const a = getDFGLUT();
seeded(); const b = S.dfgLUT();
Math.random = realRandom;

const fail = (m) => { throw new Error(`DFGLUTData: ${m}`); };
const da = a.image.data, db = b.image.data;
if (!(db instanceof Uint16Array) || db.length !== 512) fail(`data is ${db?.constructor?.name} of ${db?.length}`);
for (let i = 0; i < 512; i++) if (da[i] !== db[i]) fail(`data[${i}] upstream 0x${da[i].toString(16)} vs threelil 0x${db[i].toString(16)}`);
if (!(b instanceof S.dataTextureClass()) || !b.isDataTexture) fail('not a threelil DataTexture');
if (b.version !== 1 || a.version !== 1) fail(`version ${a.version} vs ${b.version}`);
assertSame(a, b, 'getDFGLUT()');
if (getDFGLUT() !== a || S.dfgLUT() !== b) fail('second call returned a new texture');
console.log(`DFGLUTData: 512 values equal, texture keys/values equal (${Object.keys(b).length} keys), version 1, shared instance`);
