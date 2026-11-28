import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/math/Matrix2.js';
import * as lil from '../../dist/three.module.js';

const UL = { M: up.Matrix2 }, LL = { M: lil.Matrix2 };
const mk = (L, r) => (r.next() < 0.3 ? new L.M() : new L.M(r.num(), r.num(), r.num(), r.num()));
const ops = [
  { name: 'identity', run: (L, s) => s.a.identity() },
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num(), r.num()) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(Array.from({ length: 6 }, () => r.num()), r.int(3)) },
  { name: 'fromArrayDefault', run: (L, s, r) => s.a.fromArray(new Float32Array([r.num(), r.num(), r.num(), r.num()])) },
  { name: 'fromArrayShort', run: (L, s, r) => s.a.fromArray([r.num(), r.num()]) },
  { name: 'partialCtor', run: (L, s, r) => { s.a = new L.M(r.num()); s.objects = [s.a, s.b]; return s.a.elements.map(String); } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b]; } },
];
const n = differential({
  title: 'Matrix2', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: mk(L, r), b: mk(L, r) }; s.objects = [s.a, s.b]; return s; },
});
shape('Matrix2', up.Matrix2, lil.Matrix2);
if (lil.Matrix2.prototype.isMatrix2 !== true) throw new Error('isMatrix2');
console.log(`Matrix2: ${n} differential steps equal`);
