import { differential } from './harness.mjs';
import { shape } from './class-shape.mjs';
import { Timer as U } from '../../vendor/three/src/core/Timer.js';
import * as lil from '../../dist/three.module.js';

// performance.now is stubbed per side (s.time); documents are fakes recording listener traffic.
let now = 0;
const realNow = performance.now;
performance.now = () => now;
const sub = (T) => class extends T { reset() { this.resets = (this.resets || 0) + 1; return super.reset(); } disconnect() { this.disconnects = (this.disconnects || 0) + 1; super.disconnect(); } };
const UL = { T: U, Sub: sub(U) }, LL = { T: lil.Timer, Sub: sub(lil.Timer) };
const doc = (s) => ({
  hidden: false, handlers: [],
  addEventListener(type, f, capture) { s.log.push(['add', type, capture, f === s.t._pageVisibilityHandler, typeof f, f.name.startsWith('bound ')]); this.handlers.push(f); },
  removeEventListener(type, f, ...rest) { s.log.push(['remove', type, rest.length, f === s.t._pageVisibilityHandler]); this.handlers = this.handlers.filter((h) => h !== f); },
});
const tick = (s, r) => { s.time += r.next() < 0.1 ? r.num() : r.next() * 50; now = s.time; };
const ops = [];
for (const m of ['getDelta', 'getElapsed', 'getTimescale', 'reset', 'dispose', 'disconnect'])
  ops.push({ name: m, run: (L, s, r) => { tick(s, r); const y = s.t[m](); return y === s.t ? 'self' : y; } });
ops.push(
  { name: 'update', run: (L, s, r) => { tick(s, r); return s.t.update() === s.t; } },
  { name: 'updateTs', run: (L, s, r) => { tick(s, r); s.t.update(r.pick([r.num(), s.time + 16, '100', null, NaN])); } },
  { name: 'setTimescale', run: (L, s, r) => s.t.setTimescale(r.pick([0, 1, 2, 0.5, -1, r.num()])) === s.t },
  { name: 'connect', run: (L, s) => { s.t.connect(s.doc); } },
  { name: 'connectNoHidden', run: (L, s) => { s.t.connect({ addEventListener() { s.log.push('bad'); }, removeEventListener() { s.log.push('bad'); } }); } },
  { name: 'hide', run: (L, s, r) => { s.doc.hidden = r.pick([true, false, 1, undefined]); tick(s, r); for (const f of s.doc.handlers) f(); } },
);
const n = differential({
  title: 'Timer', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { log: [], time: 500 + r.int(100) }; now = s.time;
    s.t = r.next() < 0.5 ? new L.T() : new L.Sub();
    s.doc = doc(s);
    s.objects = [s.t, s.log, s.doc.hidden];
    return s;
  },
});
shape('Timer', U, lil.Timer);
performance.now = realNow;
console.log(`Timer: ${n} differential steps equal`);
