import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import { EventDispatcher as U } from '../../vendor/three/src/core/EventDispatcher.js';
import * as lil from '../../dist/three.module.js';

// Targets: the class, a JS subclass, and a plain object the prototype methods are called on (mixin use).
const kinds = (ED) => ({
  ED,
  Sub: class Sub extends ED { constructor() { super(); this.tag = 's'; } },
  mixin: () => { const o = { tag: 'm' }; for (const k of ['addEventListener', 'hasEventListener', 'removeEventListener', 'dispatchEvent']) o[k] = ED.prototype[k]; return o; },
});
const UL = kinds(U), LL = kinds(lil.EventDispatcher);
const types = ['a', 'b', 'dispose', 0, undefined];
// Listener i records its call; some remove themselves, add another or remove a neighbour while dispatching.
const listeners = (s) => Array.from({ length: 5 }, (_, i) => function (event) {
  s.log.push([i, this === s.d, event.target === s.d, event.type, Object.keys(event).join()]);
  if (i === 1) s.d.removeEventListener(event.type, s.ls[1]);
  if (i === 2) s.d.addEventListener(event.type, s.ls[3]);
  if (i === 4) s.d.removeEventListener(event.type, s.ls[0]);
});
const snap = (s) => (s.d._listeners === undefined ? 'none' : Object.entries(s.d._listeners).map(([k, a]) => [k, a.map((f) => s.ls.indexOf(f))]));
const ops = [
  { name: 'add', run: (L, s, r) => s.d.addEventListener(r.pick(types), r.pick(s.ls)) },
  { name: 'has', run: (L, s, r) => s.d.hasEventListener(r.pick(types), r.pick(s.ls)) },
  { name: 'remove', run: (L, s, r) => s.d.removeEventListener(r.pick(types), r.pick(s.ls)) },
  { name: 'dispatch', run: (L, s, r) => { const e = { type: r.pick(types), x: 1 }; if (r.next() < 0.3) e.target = 'old'; const y = s.d.dispatchEvent(e); return [y, Object.keys(e), e.target]; } },
  { name: 'snapshot', run: (L, s) => [snap(s), Object.keys(s.d), s.log.length] },
  { name: 'reset', run: (L, s) => { delete s.d._listeners; } },
];
const n = differential({
  title: 'EventDispatcher', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { log: [] };
    const k = r.int(3);
    s.d = k === 0 ? new L.ED() : k === 1 ? new L.Sub() : L.mixin();
    s.ls = listeners(s);
    s.objects = [s.log];
    return s;
  },
});
shape('EventDispatcher', U, lil.EventDispatcher);
if (Reflect.ownKeys(new lil.EventDispatcher()).length !== 0) throw new Error('own keys');
console.log(`EventDispatcher: ${n} differential steps equal`);
