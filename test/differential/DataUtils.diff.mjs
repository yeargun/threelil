import { rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/extras/DataUtils.js';
import * as lil from '../../dist/three.module.js';

const U = up.DataUtils, L = lil.DataUtils;
const con = captureConsole();
const check = (label, f) => {
  const la = [], lb = [];
  const a = con.run(la, () => f(U)), b = con.run(lb, () => f(L));
  if (!Object.is(a, b)) throw new Error(`${label}: upstream ${a} vs threelil ${b}`);
  if (la.join('|') !== lb.join('|')) throw new Error(`${label}: console ${la} vs ${lb}`);
};
let count = 0;
// Every half value (and some out-of-range inputs) through fromHalfFloat, every result back through toHalfFloat.
for (let h = -4; h < 65536 + 2048; h++) {
  check(`fromHalfFloat(${h})`, (D) => D.fromHalfFloat(h));
  const f = U.fromHalfFloat(h);
  check(`toHalfFloat(${f})`, (D) => D.toHalfFloat(f));
  count += 2;
}
const r = rng(5);
const special = [0, -0, NaN, Infinity, -Infinity, 65504, -65504, 65505, 65520, 1e-8, -1e-8, 5.96e-8, 6.1e-5, 2 ** -24, 2 ** -25, 1e300, Math.PI, '3', undefined, null, 1.5, -7.25];
for (const v of special) { check(`toHalfFloat(${String(v)})`, (D) => D.toHalfFloat(v)); check(`fromHalfFloat(${String(v)})`, (D) => D.fromHalfFloat(v)); count += 2; }
for (let i = 0; i < 200000; i++) {
  const v = r.next() < 0.1 ? r.num() : (r.next() - 0.5) * 10 ** (r.next() * 12 - 7);
  check(`toHalfFloat(${v})`, (D) => D.toHalfFloat(v));
  count++;
}
con.restore();
shape('DataUtils', U, L);
for (const k of ['toHalfFloat', 'fromHalfFloat']) if (L[k].length !== 1 || L[k].name !== U[k].name) throw new Error(k + ' length/name');
console.log(`DataUtils: ${count} conversions equal`);
