import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as upC from '../../vendor/three/src/math/Cylindrical.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as lil from '../../dist/three.module.js';

for (const [name, UC, LC] of [['Cylindrical', upC.Cylindrical, lil.Cylindrical]]) {
  const UL = { C: UC, V3: upV.Vector3 }, LL = { C: LC, V3: lil.Vector3 };
  const mk = (L, r) => (r.next() < 0.2 ? new L.C() : new L.C(r.num(), r.num(), r.num()));
  const ops = [
    { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num(), r.num()) },
    { name: 'copy', run: (L, s) => s.a.copy(s.b) },
    { name: 'clone', run: (L, s) => { const c = s.a.clone(); return [c instanceof L.C, c]; } },
    { name: 'setFromVector3', run: (L, s, r) => s.a.setFromVector3(new L.V3(r.num(), r.num(), r.num())) },
    { name: 'setFromVector3Plain', run: (L, s, r) => s.a.setFromVector3({ x: r.num(), y: r.num(), z: r.num() }) },
    { name: 'setFromCartesianCoords', run: (L, s, r) => s.a.setFromCartesianCoords(r.num(), r.num(), r.num()) },
    { name: 'setFromCartesianUnit', run: (L, s, r) => s.a.setFromCartesianCoords(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5) },
    { name: 'zero', run: (L, s, r) => s.a.setFromCartesianCoords(r.pick([0, -0]), r.pick([0, -0, 1]), r.pick([0, -0])) },
    { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b]; } },
  ];
  if (name === 'Spherical') ops.push({ name: 'makeSafe', run: (L, s) => s.a.makeSafe() });
  const n = differential({
    title: name, upstream: UL, threelil: LL, ops,
    setup: (L, r) => { const s = { a: mk(L, r), b: mk(L, r) }; s.objects = [s.a, s.b]; return s; },
  });
  shape(name, UC, LC);
  console.log(`${name}: ${n} differential steps equal`);
}
