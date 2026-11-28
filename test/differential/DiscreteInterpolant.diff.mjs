import { differential } from './harness.mjs';
import { track, commonOps, shape } from './interpolant-common.mjs';
import { DiscreteInterpolant as U } from '../../vendor/three/src/math/interpolants/DiscreteInterpolant.js';
import * as lil from '../../dist/three.module.js';

const ops = [...commonOps(),
  { name: 'tangents', run: (L, s, r) => {
    const n = s.times.length * s.stride * 2;
    const mk = () => { const a = []; for (let k = 0; k < n; k++) a.push(k % 2 ? (r.next() - 0.5) * 4 : s.times[Math.floor(k / (2 * s.stride))] + (r.next() - 0.5)); return r.next() < 0.5 ? a : new Float32Array(a); };
    const u = r.next();
    s.i.inTangents = u < 0.1 ? undefined : u < 0.15 ? null : mk();
    s.i.outTangents = u < 0.2 ? 0 : mk();
  } },
];
const n = differential({
  title: 'DiscreteInterpolant', upstream: { C: U }, threelil: { C: lil.DiscreteInterpolant }, ops,
  setup: (L, r) => {
    const t = track(r, { quaternion: false });
    const s = { i: new L.C(t.pp, t.sv, t.stride, t.result), times: t.times, stride: t.stride };
    s.objects = [s.i];
    return s;
  },
});
shape('DiscreteInterpolant', U, lil.DiscreteInterpolant);
for (const C of [U, lil.DiscreteInterpolant]) { const i = new C([0, 1], new Float32Array(2), 1); if (!(i.resultBuffer instanceof Float32Array)) throw new Error('resultBuffer'); }
if (!(new lil.DiscreteInterpolant([0], [0], 1) instanceof lil.Interpolant)) throw new Error('instanceof');
console.log(`DiscreteInterpolant: ${n} differential steps equal`);
