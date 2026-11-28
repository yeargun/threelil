import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import { Uniform as U } from '../../vendor/three/src/core/Uniform.js';
import { Vector3 as UV } from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

const UL = { U, V: UV }, LL = { U: lil.Uniform, V: lil.Vector3 };
const value = (L, r) => r.pick([() => r.num(), () => new L.V(r.num(), 1, 2), () => [1, 2], () => 'str', () => ({ k: 1 }),
  () => ({ k: 2, clone() { return { cloned: this.k }; } }), () => null, () => undefined, () => true])();
const ops = [
  { name: 'clone', run: (L, s) => { const c = s.u.clone(); return [c instanceof L.U, c.constructor === L.U, c.value === s.u.value, c]; } },
  { name: 'set', run: (L, s, r) => { s.u.value = value(L, r); } },
  { name: 'new', run: (L, s, r) => { s.u = r.next() < 0.5 ? new L.U(value(L, r)) : new L.U(); s.objects[0] = s.u; } },
];
const n = differential({
  title: 'Uniform', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { u: new L.U(value(L, r)) }; s.objects = [s.u]; return s; },
});
shape('Uniform', U, lil.Uniform, (C) => new C(1));
console.log(`Uniform: ${n} differential steps equal`);
