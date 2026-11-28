// The public build exports only names `three` exports (no internal helpers), each of the same kind.
import * as three from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';
const extra = Object.keys(lil).filter((n) => !(n in three));
if (extra.length) throw new Error(`dist exports names three does not: ${extra.join(', ')}`);
const kind = (v) => (typeof v === 'function' ? `function/${v.length}/${v.name}` : v === null ? 'null' : typeof v);
for (const n of Object.keys(lil)) if (kind(lil[n]) !== kind(three[n])) throw new Error(`${n}: ${kind(three[n])} vs ${kind(lil[n])}`);
console.log(`exports: ${Object.keys(lil).length}/${Object.keys(three).length} of three's names, no extras, same kinds`);
