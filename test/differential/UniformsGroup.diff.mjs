import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import { UniformsGroup as U } from '../../vendor/three/src/core/UniformsGroup.js';
import { Uniform as UU } from '../../vendor/three/src/core/Uniform.js';
import { EventDispatcher as UE } from '../../vendor/three/src/core/EventDispatcher.js';
import * as lil from '../../dist/three.module.js';

const sub = (G) => class SubGroup extends G { constructor() { super(); this.extra = 1; } dispatchEvent(e) { this.seen = e.type; super.dispatchEvent(e); } };
const UL = { G: U, Sub: sub(U), U: UU, E: UE }, LL = { G: lil.UniformsGroup, Sub: sub(lil.UniformsGroup), U: lil.Uniform, E: lil.EventDispatcher };
const uniform = (L, r) => (r.next() < 0.2 ? [new L.U(r.num()), new L.U([r.num()])] : r.next() < 0.1 ? { value: 7, clone() { return { value: 'c' }; } } : new L.U(r.num()));
const desc = (o) => { const d = Object.getOwnPropertyDescriptor(o, 'id'); return [typeof d.value, d.writable, d.enumerable, d.configurable]; };
// V8's TypeError text quotes the call site's source (`uniform.clone is not a function`), so only the class is compared.
const guard = (f) => { try { return f(); } catch (e) { return e.constructor.name; } };
const ops = [
  { name: 'add', run: (L, s, r) => s.a.add(s.pool[r.int(s.pool.length)]) === s.a },
  { name: 'addNew', run: (L, s, r) => { const u = uniform(L, r); s.pool.push(u); return s.a.add(u) === s.a; } },
  { name: 'remove', run: (L, s, r) => s.a.remove(r.next() < 0.2 ? {} : s.pool[r.int(s.pool.length)]) === s.a },
  { name: 'setName', run: (L, s, r) => s.a.setName(r.pick(['g', '', 'x y', 3])) === s.a },
  { name: 'setUsage', run: (L, s, r) => s.a.setUsage(r.pick([35044, 35048, 35040, 35045])) === s.a },
  { name: 'copy', run: (L, s) => guard(() => { const y = s.a.copy(s.b); return [y === s.a, s.a.uniforms.map((u) => (Array.isArray(u) ? u.map((v) => v instanceof L.U) : [u instanceof L.U, s.pool.includes(u)]))]; }) },
  { name: 'clone', run: (L, s) => guard(() => { const c = s.a.clone(); return [c.constructor === s.a.constructor, c.id - s.a.id, Reflect.ownKeys(c), desc(c), c]; }) },
  { name: 'dispose', run: (L, s) => { s.a.dispose(); return [s.events.slice(), s.a.seen]; } },
  { name: 'id', run: (L, s) => [s.a.id - s.base, desc(s.a), Reflect.ownKeys(s.a), (() => { try { s.a.id = 5; return 'no throw'; } catch (e) { return e.constructor.name; } })()] },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b, s.events]; } },
];
const n = differential({
  title: 'UniformsGroup', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { events: [], pool: [] };
    s.a = r.next() < 0.7 ? new L.G() : new L.Sub();
    s.base = s.a.id;
    s.b = new L.G();
    for (let i = r.int(4); i > 0; i--) { const u = uniform(L, r); s.pool.push(u); s.b.add(u); }
    for (const g of [s.a, s.b]) g.addEventListener('dispose', (e) => s.events.push([e.type, e.target === s.a]));
    s.objects = [s.a, s.b, s.events];
    return s;
  },
});
shape('UniformsGroup', U, lil.UniformsGroup);
if (!(new lil.UniformsGroup() instanceof lil.EventDispatcher)) throw new Error('extends');
if (Reflect.ownKeys(new U()).join() !== Reflect.ownKeys(new lil.UniformsGroup()).join()) throw new Error('own keys order');
console.log(`UniformsGroup: ${n} differential steps equal`);
