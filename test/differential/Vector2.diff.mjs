import { differential } from './harness.mjs';
import * as upstream from '../../vendor/three/src/math/Vector2.js';
import * as lil from '../../dist/three.module.js';

const { Vector2: U } = upstream;
const lib = (m) => ({ V: m.Vector2 });
const UL = lib(upstream), LL = lib(lil);
const V = (L, r) => new L.V(r.num(), r.num());
const anyIndex = (r) => r.pick([0, 1, 2, -1, 0.5, '0', NaN]);
const mat3 = (r) => ({ elements: Array.from({ length: 9 }, () => r.num()) });
const attr = (r) => { const x = r.num(), y = r.num(); return { getX: () => x, getY: () => y }; };

const ops = [];
const unary = ['clone', 'floor', 'ceil', 'round', 'roundToZero', 'negate', 'lengthSq', 'length', 'manhattanLength', 'normalize', 'angle', 'random_skip', 'toArray'];
for (const m of unary) if (!m.endsWith('_skip')) ops.push({ name: m, run: (L, s) => s.a[m]() });
const withVec = ['copy', 'add', 'sub', 'multiply', 'divide', 'min', 'max', 'dot', 'cross', 'angleTo', 'distanceTo', 'distanceToSquared', 'manhattanDistanceTo', 'equals'];
for (const m of withVec) ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
const withScalar = ['setScalar', 'setX', 'setY', 'addScalar', 'subScalar', 'multiplyScalar', 'divideScalar', 'setLength'];
for (const m of withScalar) ops.push({ name: m, run: (L, s, r) => s.a[m](r.num()) });
ops.push(
  { name: 'set', run: (L, s, r) => s.a.set(r.num(), r.num()) },
  { name: 'setComponent', run: (L, s, r) => s.a.setComponent(anyIndex(r), r.num()) },
  { name: 'getComponent', run: (L, s, r) => s.a.getComponent(anyIndex(r)) },
  { name: 'addVectors', run: (L, s) => s.a.addVectors(s.b, s.c) },
  { name: 'subVectors', run: (L, s) => s.a.subVectors(s.c, s.b) },
  { name: 'addScaledVector', run: (L, s, r) => s.a.addScaledVector(s.b, r.num()) },
  { name: 'applyMatrix3', run: (L, s, r) => s.a.applyMatrix3(mat3(r)) },
  { name: 'clamp', run: (L, s) => s.a.clamp(s.b, s.c) },
  { name: 'clampScalar', run: (L, s, r) => s.a.clampScalar(r.num(), r.num()) },
  { name: 'clampLength', run: (L, s, r) => s.a.clampLength(r.num(), r.num()) },
  { name: 'lerp', run: (L, s, r) => s.a.lerp(s.b, r.num()) },
  { name: 'lerpVectors', run: (L, s, r) => s.a.lerpVectors(s.b, s.c, r.num()) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray([r.num(), r.num(), r.num()], r.int(3)) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'fromBufferAttribute', run: (L, s, r) => s.a.fromBufferAttribute(attr(r), 0) },
  { name: 'rotateAround', run: (L, s, r) => s.a.rotateAround(s.b, r.num()) },
  { name: 'width', run: (L, s, r) => { s.a.width = r.num(); return s.a.width + s.a.height; } },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c]; } },
);

const n = differential({
  title: 'Vector2', upstream: UL, threelil: LL, ops,
  setup: (L, r) => { const s = { a: V(L, r), b: V(L, r), c: V(L, r) }; s.objects = [s.a, s.b, s.c]; return s; },
});

// Shape of the class: prototype members, flags, descriptors, arity.
const P = (C) => Object.getOwnPropertyNames(C.prototype).sort().join();
if (P(U) !== P(lil.Vector2)) throw new Error(`Vector2 prototype members differ:\n${P(U)}\n${P(lil.Vector2)}`);
for (const k of [...Object.getOwnPropertyNames(U.prototype), Symbol.iterator]) {
  const a = Object.getOwnPropertyDescriptor(U.prototype, k), b = Object.getOwnPropertyDescriptor(lil.Vector2.prototype, k);
  for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`Vector2.prototype.${String(k)} ${f}`);
  if (typeof a.value === 'function' && a.value.length !== b.value.length) throw new Error(`Vector2.prototype.${String(k)}.length ${a.value.length} vs ${b.value.length}`);
}
if (U.length !== lil.Vector2.length || U.name !== lil.Vector2.name) throw new Error('Vector2 constructor shape');
console.log(`Vector2: ${n} differential steps equal`);
