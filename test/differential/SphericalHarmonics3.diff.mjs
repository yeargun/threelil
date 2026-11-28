import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/math/SphericalHarmonics3.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

const UL = { SH: up.SphericalHarmonics3, V3: upV.Vector3 }, LL = { SH: lil.SphericalHarmonics3, V3: lil.Vector3 };
const arr = (r, n = 30) => Array.from({ length: n }, () => (r.next() < 0.8 ? r.next() * 2 - 1 : r.num()));
const mk = (L, r) => (r.next() < 0.2 ? new L.SH() : new L.SH().fromArray(arr(r)));
const normal = (L, r) => (r.next() < 0.8 ? new L.V3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize() : new L.V3(r.num(), r.num(), r.num()));
const ops = [
  { name: 'set', run: (L, s) => s.a.set(s.b.coefficients) },
  { name: 'zero', run: (L, s) => s.a.zero() },
  { name: 'getAt', run: (L, s, r) => s.a.getAt(normal(L, r), new L.V3()) },
  { name: 'getIrradianceAt', run: (L, s, r) => s.a.getIrradianceAt(normal(L, r), new L.V3(r.num(), r.num(), r.num())) },
  { name: 'add', run: (L, s) => s.a.add(s.b) },
  { name: 'addScaledSH', run: (L, s, r) => s.a.addScaledSH(s.b, r.num()) },
  { name: 'scale', run: (L, s, r) => s.a.scale(r.num()) },
  { name: 'lerp', run: (L, s, r) => s.a.lerp(s.b, r.num()) },
  { name: 'equals', run: (L, s) => s.a.equals(s.b) },
  { name: 'equalsSelf', run: (L, s) => s.a.equals(s.a.clone()) },
  { name: 'copy', run: (L, s) => s.a.copy(s.b) },
  { name: 'clone', run: (L, s) => { const c = s.a.clone(); return [c instanceof L.SH, c]; } },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray(arr(r, 33), r.int(3)) },
  { name: 'toArray', run: (L, s) => s.a.toArray() },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'getBasisAt', run: (L, s, r) => { const b = new Array(9).fill(0); const ret = L.SH.getBasisAt(normal(L, r), b); return [ret, b]; } },
  { name: 'getBasisAtF32', run: (L, s, r) => { const b = new Float32Array(9); L.SH.getBasisAt(normal(L, r), b); return [...b]; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b]; } },
];
const n = differential({
  title: 'SphericalHarmonics3', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: mk(L, r), b: mk(L, r) }; s.objects = [s.a, s.b]; return s; },
});
shape('SphericalHarmonics3', up.SphericalHarmonics3, lil.SphericalHarmonics3);
console.log(`SphericalHarmonics3: ${n} differential steps equal`);
