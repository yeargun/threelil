import { differential } from './harness.mjs';
import { track, commonOps, shape } from './interpolant-common.mjs';
import { Interpolant as U } from '../../vendor/three/src/math/Interpolant.js';
import * as lil from '../../dist/three.module.js';

// JS subclasses (as KeyframeTrack users write them): the override points must be reached dynamically.
const mock = (Base) => {
  class Mock extends Base {
    constructor(...a) { super(...a); this.calls = []; }
    intervalChanged_(i1, t0, t1) { this.calls.push(['intervalChanged', i1, t0, t1]); }
    interpolate_(i1, t0, t, t1) { this.calls.push(['interpolate', i1, t0, t, t1]); return this.copySampleValue_(i1 - 1); }
    copySampleValue_(index) { this.calls.push(['copy', index]); return super.copySampleValue_(index); }
  }
  return Mock;
};
const Bare = (Base) => class extends Base {};
const UL = { C: mock(U), B: Bare(U) }, LL = { C: mock(lil.Interpolant), B: Bare(lil.Interpolant) };

const ops = [...commonOps(),
  { name: 'abstract', run: (L, s, r) => new L.B(s.i.parameterPositions, s.i.sampleValues, s.stride).evaluate(r.num()) },
  { name: 'patchProto', run: (L, s) => { s.i.interpolate_ = function (i1, t0, t, t1) { return [i1, t0, t, t1]; }; } },
];
const n = differential({
  title: 'Interpolant', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    const t = track(r);
    const s = { i: new L.C(t.pp, t.sv, t.stride, t.result), times: t.times, stride: t.stride };
    s.objects = [s.i];
    return s;
  },
});
shape('Interpolant', U, lil.Interpolant);
const ka = Object.keys(new U(null, [], 1, null)).join(), kb = Object.keys(new lil.Interpolant(null, [], 1, null)).join();
if (ka !== kb) throw new Error(`instance keys ${ka} vs ${kb}`);
try { new lil.Interpolant(null, null, 1); throw 0; } catch (e) { if (!(e instanceof TypeError)) throw new Error('constructor without buffer'); }
console.log(`Interpolant: ${n} differential steps equal`);
