// constants.js: every export of upstream, same value (Object.is), objects as plain extensible objects with the same
// keys in the same order; and threelil exports nothing under these names that upstream lacks.
import * as up from '../../vendor/three/src/constants.js';
import * as lil from '../../dist/three.module.js';

let n = 0;
for (const k of Object.keys(up)) {
  const a = lil[k], b = up[k];
  if (typeof b === 'object') {
    if (Object.getPrototypeOf(a) !== Object.prototype || !Object.isExtensible(a) || Object.isFrozen(a)) throw new Error(`${k}: not a plain object`);
    if (Object.keys(a).join() !== Object.keys(b).join()) throw new Error(`${k}: keys`);
    for (const key of Object.keys(b)) {
      if (!Object.is(a[key], b[key])) throw new Error(`${k}.${key}: ${a[key]} !== ${b[key]}`);
      const d = Object.getOwnPropertyDescriptor(a, key);
      if (!d.writable || !d.enumerable || !d.configurable) throw new Error(`${k}.${key}: descriptor`);
    }
  } else if (!Object.is(a, b)) throw new Error(`${k}: ${a} !== ${b}`);
  n++;
}
console.log(`constants: ${n} exports equal`);
