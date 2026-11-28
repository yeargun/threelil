import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import { Layers as U } from '../../vendor/three/src/core/Layers.js';
import * as lil from '../../dist/three.module.js';

const UL = { L: U, Sub: class extends U {} }, LL = { L: lil.Layers, Sub: class extends lil.Layers {} };
const layer = (r) => (r.next() < 0.8 ? r.int(34) : r.pick([-1, 31, 32, 33, 63, 1.7, -0, NaN, '5', undefined, 2 ** 32 + 3]));
const mask = (r) => r.pick([0, 1, -1, 0xffffffff, 2147483648, 3.5, -7, NaN, undefined, '6', 2 ** 40 + 5]);
const ops = [];
for (const m of ['set', 'enable', 'toggle', 'disable', 'isEnabled'])
  ops.push({ name: m, run: (L, s, r) => s.a[m](layer(r)) });
for (const m of ['enableAll', 'disableAll'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
ops.push(
  { name: 'test', run: (L, s) => s.a.test(s.b) },
  { name: 'testPlain', run: (L, s, r) => s.a.test({ mask: mask(r) }) },
  { name: 'assignMask', run: (L, s, r) => { s.a.mask = mask(r); } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; } },
);
const n = differential({
  title: 'Layers', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: new L.L(), b: r.next() < 0.5 ? new L.L() : new L.Sub() }; s.objects = [s.a, s.b]; return s; },
});
shape('Layers', U, lil.Layers);
console.log(`Layers: ${n} differential steps equal`);
