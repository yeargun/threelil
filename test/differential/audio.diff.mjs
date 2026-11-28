// Audio, PositionalAudio, AudioListener, AudioAnalyser: upstream vs threelil over a recording mock of the
// WebAudio graph. The same random operation sequence drives both sides; every call the classes make on the
// host nodes (connect/disconnect targets, AudioParam ramps, source start/stop, panner writes), every warning
// and the public state of each object are compared, step by step. performance.now() is a counter so the
// AudioListener timer is deterministic.
import { shape, captureConsole } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as UA from '../../vendor/three/src/audio/Audio.js';
import * as UPA from '../../vendor/three/src/audio/PositionalAudio.js';
import * as UAL from '../../vendor/three/src/audio/AudioListener.js';
import * as UAA from '../../vendor/three/src/audio/AudioAnalyser.js';
import * as UAC from '../../vendor/three/src/audio/AudioContext.js';
import * as lil from '../../dist/three.module.js';

const U = { ...UA, ...UPA, ...UAL, ...UAA, ...UAC };
let now = 0;
performance.now = () => now;
const con = captureConsole();
const seen = new Set();

// A WebAudio mock: nodes have ids, calls are logged as [node id, method, ...args (nodes as ids)].
function mockContext(log, legacy) {
  let n = 0;
  const arg = (a) => (a && typeof a === 'object' && 'nid' in a ? ['node', a.nid] : typeof a === 'function' ? 'fn' : a);
  const param = (owner, name, value) => {
    const p = { nid: n++, value };
    for (const m of ['setTargetAtTime', 'linearRampToValueAtTime']) p[m] = (...a) => { seen.add(m); log.push([owner, name, m, ...a.map(arg)]); };
    return p;
  };
  const node = (kind, extra = {}) => {
    const o = { nid: n++, kind, ...extra };
    for (const m of ['connect', 'disconnect', 'start', 'stop', 'setPosition', 'setOrientation', 'getByteFrequencyData']) {
      o[m] = (...a) => {
        seen.add(m);
        log.push([o.nid, m, ...a.map(arg)]);
        if (m === 'getByteFrequencyData') for (let i = 0; i < a[0].length; i++) a[0][i] = (i * 37 + o.nid * 11 + log.length) & 255;
      };
    }
    return o;
  };
  const ctx = {
    currentTime: 0,
    destination: node('destination'),
    createGain: () => { const g = node('gain'); g.gain = param(g.nid, 'gain', 1); return g; },
    createBufferSource: () => { const s = node('source'); s.detune = n % 3 ? param(s.nid, 'detune', 0) : undefined; s.playbackRate = param(s.nid, 'rate', 1); return s; },
    createMediaElementSource: (el) => node('mediaElement', { el }),
    createMediaStreamSource: (st) => node('mediaStream', { st }),
    createBiquadFilter: () => node('filter'),
    createAnalyser: () => { const a = node('analyser'); Object.defineProperty(a, 'fftSize', { get: () => a._fft, set: (v) => { log.push([a.nid, 'fftSize', v]); a._fft = v; a.frequencyBinCount = v / 2; } }); return a; },
    createPanner: () => {
      const p = node('panner');
      if (!legacy) for (const k of ['positionX', 'positionY', 'positionZ', 'orientationX', 'orientationY', 'orientationZ']) p[k] = param(p.nid, k, 0);
      return p;
    },
  };
  ctx.listener = node('listener');
  if (!legacy) for (const k of ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ']) ctx.listener[k] = param(ctx.listener.nid, k, 0);
  return ctx;
}

const nodeDesc = (v) => (v && typeof v === 'object' && 'nid' in v ? ['node', v.nid] : Array.isArray(v) ? v.map(nodeDesc) : v);
const SKIP = new Set(['uuid', 'id', 'up', 'position', 'rotation', 'quaternion', 'scale', 'matrix', 'matrixWorld', 'layers', 'userData', 'children', 'parent', 'animations', '_timer']);
function desc(o) {
  if (o === undefined || o === null) return o;
  const out = { keys: Object.keys(o).join(), ctor: o.constructor.name };
  for (const k of Object.keys(o)) if (!SKIP.has(k)) out[k] = k === 'listener' ? 'L' : k === 'data' ? Array.from(o[k]) : nodeDesc(o[k]);
  if (o.isObject3D) { if (!o.matrixWorld) throw new Error("no matrixWorld: " + o.constructor.name + " " + Object.keys(o)); out.mw = Array.from(o.matrixWorld.elements); }
  return out;
}
const pannerDesc = (p) => (p ? [p.panningModel, p.refDistance, p.rolloffFactor, p.distanceModel, p.maxDistance, p.coneInnerAngle, p.coneOuterAngle, p.coneOuterGain] : null);

function setup(L, r, log) {
  const legacy = r.next() < 0.3;
  const ctx = mockContext(log, legacy);
  L.AudioContext.setContext(ctx);
  const listener = new L.AudioListener();
  const objs = [];
  const st = { ctx, listener, objs, analysers: [], buffers: [{ duration: 2 }, { duration: 0.5 }, null] };
  return st;
}

const pick = (r, a) => a[r.int(a.length)];
const val = (r) => pick(r, [0, 1, -1, 0.25, 2, 1e-3, NaN, undefined, 3.5]);
const ops = [
  ['newAudio', (L, s, r) => { const a = r.next() < 0.5 ? new L.Audio(s.listener) : new L.PositionalAudio(s.listener); s.objs.push(a); return a; }],
  ['setBuffer', (L, s, r, a) => a.setBuffer(pick(r, s.buffers))],
  ['play', (L, s, r, a) => a.play(r.next() < 0.5 ? undefined : r.int(3) * 0.5)],
  ['pause', (L, s, r, a) => a.pause()],
  ['stop', (L, s, r, a) => a.stop(r.next() < 0.5 ? undefined : r.int(3) * 0.25)],
  ['tick', (L, s, r) => { s.ctx.currentTime += pick(r, [0.1, 0.7, 1.3, 3]); }],
  ['ended', (L, s, r, a) => { if (a.source && typeof a.source.onended === 'function') { seen.add('ended'); a.source.onended(); } }],
  ['autoplay', (L, s, r, a) => { a.autoplay = r.next() < 0.5; }],
  ['nodeSource', (L, s, r, a) => a.setNodeSource(s.ctx.createGain())],
  ['mediaElement', (L, s, r, a) => a.setMediaElementSource({ el: 1 })],
  ['mediaStream', (L, s, r, a) => a.setMediaStreamSource({ st: 1 })],
  ['setFilters', (L, s, r, a) => a.setFilters(r.next() < 0.2 ? undefined : Array.from({ length: r.int(4) }, () => s.ctx.createBiquadFilter()))],
  ['setFilter', (L, s, r, a) => a.setFilter(r.next() < 0.3 ? null : s.ctx.createBiquadFilter())],
  ['getFilter', (L, s, r, a) => nodeDesc(a.getFilter())],
  ['getFilters', (L, s, r, a) => nodeDesc(a.getFilters())],
  ['connect', (L, s, r, a) => (a.source ? a.connect() : 'nosource')],
  ['disconnect', (L, s, r, a) => (a.source ? a.disconnect() : 'nosource')],
  ['detune', (L, s, r, a) => a.setDetune(val(r))],
  ['getDetune', (L, s, r, a) => a.getDetune()],
  ['rate', (L, s, r, a) => a.setPlaybackRate(pick(r, [0.5, 1, 2]))],
  ['getRate', (L, s, r, a) => a.getPlaybackRate()],
  ['loop', (L, s, r, a) => a.setLoop(r.next() < 0.6)],
  ['getLoop', (L, s, r, a) => a.getLoop()],
  ['loopStart', (L, s, r, a) => a.setLoopStart(val(r))],
  ['loopEnd', (L, s, r, a) => a.setLoopEnd(val(r))],
  ['offset', (L, s, r, a) => { a.offset = pick(r, [0, 0.25, 1]); a.duration = pick(r, [undefined, 1.5, 0]); }],
  ['volume', (L, s, r, a) => a.setVolume(val(r))],
  ['getVolume', (L, s, r, a) => a.getVolume()],
  ['output', (L, s, r, a) => nodeDesc(a.getOutput())],
  ['move', (L, s, r, a) => { const o = r.next() < 0.3 ? s.listener : a; o.position.set(r.num(), r.num(), r.num()); o.rotation.set(r.num(), r.num(), r.num()); }],
  ['update', (L, s, r, a) => { now += pick(r, [0, 16, 1000]); const o = r.next() < 0.4 ? s.listener : a; o.updateMatrixWorld(r.next() < 0.5); }],
  ['attach', (L, s, r, a) => { if (!a.parent) s.listener.add(a); }],
  ['copy', (L, s, r, a) => { const b = pick(r, s.objs); return desc(b.copy(a, r.next() < 0.5)); }],
  ['clone', (L, s, r, a) => { const c = a.clone(r.next() < 0.5); s.objs.push(c); return desc(c); }],
  ['panner', (L, s, r, a) => {
    if (!a.panner) return 'np';
    const k = r.int(5);
    if (k === 0) return a.setRefDistance(val(r)).getRefDistance();
    if (k === 1) return a.setRolloffFactor(val(r)).getRolloffFactor();
    if (k === 2) return a.setDistanceModel(pick(r, ['linear', 'inverse'])).getDistanceModel();
    if (k === 3) return a.setMaxDistance(val(r)).getMaxDistance();
    return pannerDesc(a.setDirectionalCone(val(r), val(r), val(r)).panner);
  }],
  ['lFilter', (L, s, r) => nodeDesc(s.listener.setFilter(s.ctx.createBiquadFilter()).getFilter())],
  ['lRemove', (L, s, r) => nodeDesc(s.listener.removeFilter().getFilter())],
  ['lVolume', (L, s, r) => { s.listener.setMasterVolume(val(r)); return [s.listener.getMasterVolume(), nodeDesc(s.listener.getInput())]; }],
  ['analyser', (L, s, r, a) => { const an = r.next() < 0.3 ? new L.AudioAnalyser(a) : new L.AudioAnalyser(a, pick(r, [32, 64, 256])); s.analysers.push(an); return desc(an); }],
  ['freq', (L, s, r) => { const an = s.analysers.length ? pick(r, s.analysers) : null; return an ? [Array.from(an.getFrequencyData()), an.getAverageFrequency()] : 'na'; }],
];

let steps = 0;
for (let seq = 0; seq < 400; seq++) {
  const ra = rng(seq * 31 + 7), rb = rng(seq * 31 + 7);
  const la = [], lb = [];
  now = 0;
  const sa = setup(U, ra, la);
  now = 0;
  const sb = setup(lil, rb, lb);
  const nowStart = now;
  ops[0][1](U, sa, ra); ops[0][1](lil, sb, rb);
  for (let i = 0; i < 40; i++) {
    const [name, fa] = ops[ra.int(ops.length)]; rb.int(ops.length);
    seen.add(name);
    const ia = ra.int(sa.objs.length), ib = rb.int(sb.objs.length);
    const nowBefore = now;
    const wa = [], wb = [];
    let ya, yb, ea, eb;
    try { ya = con.run(wa, () => fa(U, sa, ra, sa.objs[ia])); } catch (e) { ea = e; }
    const nowA = now;
    now = nowBefore;
    try { yb = con.run(wb, () => fa(lil, sb, rb, sb.objs[ib])); } catch (e) { eb = e; }
    if (now !== nowA) throw new Error('clock drift');
    const where = `audio seq ${seq} step ${i} ${name}`;
    if (ea || eb) {
      if (!ea || !eb || ea.constructor.name !== eb.constructor.name) throw new Error(`${where}: throws ${ea?.message} vs ${eb?.message}`);
      seen.add('throws');
    } else {
      const norm = (y, s) => (y === s.objs[ia] || y === s.objs[ib] || (y && y.isObject3D && y.matrixWorld) ? desc(y) : y === s.listener ? 'listener' : y && y.analyser && y.data ? desc(y) : nodeDesc(y));
      assertSame(norm(ya, sa), norm(yb, sb), `${where} result`);
    }
    if (wa.length) seen.add('warn');
    assertSame(wa, wb, `${where} warnings`);
    assertSame(la, lb, `${where} host calls`);
    assertSame(sa.objs.map(desc).concat([desc(sa.listener)], sa.analysers.map(desc)), sb.objs.map(desc).concat([desc(sb.listener)], sb.analysers.map(desc)), `${where} state`);
    assertSame(sa.objs.map((o) => pannerDesc(o.panner)), sb.objs.map((o) => pannerDesc(o.panner)), `${where} panners`);
    steps++;
  }
  void nowStart;
}

// Class shapes (instances built over a fresh mock).
const mk = () => { const ctx = mockContext([], false); return { context: ctx, getInput: () => ctx.destination }; };
shape('Audio', U.Audio, lil.Audio, (C) => new C(mk()));
shape('PositionalAudio', U.PositionalAudio, lil.PositionalAudio, (C) => new C(mk()));
U.AudioContext.setContext(mockContext([], false)); lil.AudioContext.setContext(mockContext([], false));
shape('AudioListener', U.AudioListener, lil.AudioListener);
shape('AudioAnalyser', U.AudioAnalyser, lil.AudioAnalyser, (C) => new C({ context: mockContext([], false), getOutput: () => ({ connect() {} }) }));

// User subclasses in plain JS: overrides seen through the base class's dynamic calls.
const subWarn = [[], []];
for (const [j, L] of [[0, U], [1, lil]]) con.run(subWarn[j], () => {
  L.AudioContext.setContext(mockContext([], false));
  class MyAudio extends L.Audio { getOutput() { this.hits = (this.hits || 0) + 1; return super.getOutput(); } }
  const a = new MyAudio(new L.AudioListener());
  a.setNodeSource(a.context.createGain());
  a.disconnect();
  if (a.hits !== 2 || !(a.clone() instanceof MyAudio)) throw new Error('subclass override not seen');
});
assertSame(subWarn[0], subWarn[1], 'subclass warnings');
con.restore();
for (const k of [...ops.map((o) => o[0]), 'connect', 'disconnect', 'start', 'stop', 'setPosition', 'setOrientation', 'setTargetAtTime', 'linearRampToValueAtTime', 'getByteFrequencyData', 'ended', 'warn']) {
  if (!seen.has(k)) throw new Error(`path not covered: ${k}`);
}
console.log(`audio: ${steps} differential steps equal`);
