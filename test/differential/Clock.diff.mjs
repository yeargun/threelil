import { differential } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { Clock as U } from '../../vendor/three/src/core/Clock.js';
import * as lil from '../../dist/three.module.js';

// performance.now is stubbed: each side keeps its own time (s.time), installed before each op.
let now = 0;
const realNow = performance.now;
performance.now = () => now;
const con = captureConsole();
const UL = { C: U, Sub: class extends U { start() { this.subStarts = (this.subStarts || 0) + 1; super.start(); } } };
const LL = { C: lil.Clock, Sub: class extends lil.Clock { start() { this.subStarts = (this.subStarts || 0) + 1; super.start(); } } };
const tick = (s, r) => { s.time += r.next() < 0.1 ? r.num() : r.next() * 50; now = s.time; };
const ops = [];
for (const m of ['start', 'stop', 'getElapsedTime', 'getDelta'])
  ops.push({ name: m, run: (L, s, r) => { tick(s, r); return s.c[m](); } });
ops.push({ name: 'autoStart', run: (L, s, r) => { s.c.autoStart = r.pick([true, false, 0, 1]); } });
const n = differential({
  title: 'Clock', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const s = { console: [], time: 1000 }; now = s.time;
    const k = r.int(4);
    s.c = con.run(s.console, () => (k === 0 ? new L.C() : k === 1 ? new L.C(false) : k === 2 ? new L.C(r.pick([0, 1, undefined])) : new L.Sub()));
    s.objects = [s.c, s.console];
    return s;
  },
});
con.run([], () => shape('Clock', U, lil.Clock));
performance.now = realNow;
con.restore();
console.log(`Clock: ${n} differential steps equal`);
