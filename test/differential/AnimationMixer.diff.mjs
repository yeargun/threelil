// AnimationMixer, AnimationAction, AnimationObjectGroup: random clips (vector/quaternion/number/bool tracks, all
// interpolations) over random Object3D-shaped trees, then random sequences of mixer/action/group operations
// (play/stop/reset, fades, cross-fades with warp, warp/halt, loops and repetitions, scheduled starts, weights and
// time scales, update/setTime with any sign, stopAll, uncache clip/root/action, groups as roots with
// add/remove/uncache) through upstream and threelil. Compared after every step: the animated trees, every action's
// state (public fields, loop count, start time, effective weight/time scale, cache indices, endings), the mixer's
// time, stats, active-prefix layout of actions, bindings and control interpolants, the events fired, console output.
import { differential } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as upA from '../../vendor/three/src/animation/AnimationMixer.js';
import * as upB from '../../vendor/three/src/animation/AnimationAction.js';
import * as upC from '../../vendor/three/src/animation/AnimationObjectGroup.js';
import * as upD from '../../vendor/three/src/animation/AnimationClip.js';
import * as upE from '../../vendor/three/src/animation/tracks/VectorKeyframeTrack.js';
import * as upF from '../../vendor/three/src/animation/tracks/QuaternionKeyframeTrack.js';
import * as upG from '../../vendor/three/src/animation/tracks/NumberKeyframeTrack.js';
import * as upH from '../../vendor/three/src/animation/tracks/BooleanKeyframeTrack.js';
import * as lil from '../../dist/three.module.js';

const up = { ...upA, ...upB, ...upC, ...upD, ...upE, ...upF, ...upG, ...upH };
const con = captureConsole();

class Vec { constructor(n) { this.e = new Array(n).fill(0); } fromArray(a, o = 0) { for (let i = 0; i < this.e.length; i++) this.e[i] = a[o + i]; return this; } toArray(a = [], o = 0) { for (let i = 0; i < this.e.length; i++) a[o + i] = this.e[i]; return a; } }

let treeId = 0;
function makeTree(r, prefix) {
  let id = 0;
  const node = (name) => ({ name, uuid: prefix + id++, isObject3D: true, children: [], position: new Vec(3), quaternion: new Vec(4), scale: new Vec(3), visible: true,
    material: { isMaterial: true, opacity: 1 }, morphTargetInfluences: [0, 0], morphTargetDictionary: { smile: 0, frown: 1 }, geometry: { morphAttributes: { position: [] } } });
  const root = node('root');
  const all = [root];
  for (let i = 1 + r.int(4); i > 0; i--) { const n = node(r.pick(['a', 'b', 'c', 'd'])); r.pick(all).children.push(n); all.push(n); }
  return { root, all };
}

const props = [
  ['.position', 'Vector', 3], ['.scale', 'Vector', 3], ['.quaternion', 'Quaternion', 4], ['.material.opacity', 'Number', 1],
  ['.morphTargetInfluences[smile]', 'Number', 1], ['.morphTargetInfluences[1]', 'Number', 1], ['.visible', 'Boolean', 1], ['.nothing', 'Number', 1],
];
function makeClip(L, r, name) {
  const tracks = [];
  for (let k = 1 + r.int(4); k > 0; k--) {
    const [prop, kind, size] = r.pick(props);
    const node = r.pick(['', '', 'a', 'b', 'c', 'zz']);
    const n = 1 + r.int(4);
    const times = []; let t = r.next() < 0.3 ? 0 : r.next();
    for (let i = 0; i < n; i++) { times.push(t); t += 0.1 + r.next() * 2; }
    const values = [];
    for (let i = 0; i < n; i++) {
      if (kind === 'Quaternion') { const a = r.next() * 6, b = r.next() * 6; values.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a) * 0.6, Math.cos(a) * 0.8); }
      else if (kind === 'Boolean') values.push(r.next() < 0.5);
      else for (let j = 0; j < size; j++) values.push((r.next() - 0.5) * 10);
    }
    const interp = kind === 'Boolean' ? undefined : r.pick([undefined, 2300, 2301, 2302]);
    tracks.push(new L[kind + 'KeyframeTrack'](node + prop, times, values, interp));
  }
  const duration = r.pick([-1, -1, 0.5, 1, 2.5]);
  return new L.AnimationClip(name, duration, tracks, r.next() < 0.2 ? 2501 : 2500);
}

const dts = [0, 0.016, 0.1, 0.5, 1, 3.7, -0.05, -0.7, 12];
const num = (r) => r.pick([0, 0.25, 0.5, 1, 2, -1, r.next() * 3]);
const act = (s, r) => (s.actions.length ? r.pick(s.actions) : null);
const reg = (s, a) => { if (a && !s.actions.includes(a)) s.actions.push(a); return a; };
const aid = (s, a) => (a ? s.actions.indexOf(a) : a);

const ops = [
  ['newClip', (L, s, r) => { const c = makeClip(L, r, 'clip' + s.clips.length); s.clips.push(c); }],
  ['clipAction', (L, s, r) => {
    if (!s.clips.length) return;
    const clip = r.next() < 0.2 ? r.pick(['clip0', 'clip1', 'nope']) : r.pick(s.clips);
    const root = r.next() < 0.2 ? r.pick(s.extraRoots) : undefined;
    return aid(s, reg(s, s.mixer.clipAction(clip, root, r.pick([undefined, undefined, 2500, 2501]))));
  }],
  ['existingAction', (L, s, r) => { if (!s.clips.length) return; return aid(s, s.mixer.existingAction(r.next() < 0.3 ? r.pick(['clip0', 'nope']) : r.pick(s.clips), r.next() < 0.2 ? r.pick(s.extraRoots) : undefined)); }],
  ['play', (L, s, r) => { const a = act(s, r); return a && aid(s, a.play()); }],
  ['play', (L, s, r) => { const a = act(s, r); return a && aid(s, a.play()); }],
  ['stop', (L, s, r) => { const a = act(s, r); return a && aid(s, a.stop()); }],
  ['reset', (L, s, r) => { act(s, r)?.reset(); }],
  ['fade', (L, s, r) => { const a = act(s, r); if (a) r.next() < 0.5 ? a.fadeIn(num(r)) : a.fadeOut(num(r)); }],
  ['crossFade', (L, s, r) => { const a = act(s, r), b = act(s, r); if (a && b) r.next() < 0.5 ? a.crossFadeFrom(b, num(r), r.next() < 0.5) : a.crossFadeTo(b, num(r), r.next() < 0.5); }],
  ['warp', (L, s, r) => { const a = act(s, r); if (a) r.next() < 0.5 ? a.warp(num(r), num(r), num(r)) : a.halt(num(r)); }],
  ['stopFW', (L, s, r) => { const a = act(s, r); if (a) r.next() < 0.5 ? a.stopFading() : a.stopWarping(); }],
  ['setLoop', (L, s, r) => { act(s, r)?.setLoop(r.pick([2200, 2201, 2202]), r.pick([Infinity, 0, 1, 2, 3])); }],
  ['weight', (L, s, r) => { const a = act(s, r); if (a) r.next() < 0.5 ? a.setEffectiveWeight(num(r)) : (a.weight = num(r)); }],
  ['timeScale', (L, s, r) => { const a = act(s, r); if (!a) return; const k = r.int(4); if (k === 0) a.setEffectiveTimeScale(num(r)); else if (k === 1) a.timeScale = num(r); else if (k === 2) a.setDuration(r.pick([1, 2, 0.5])); else { const b = act(s, r); a.syncWith(b); } }],
  ['startAt', (L, s, r) => { act(s, r)?.startAt(s.mixer.time + r.pick([-1, 0, 0.5, 2])); }],
  ['flags', (L, s, r) => { const a = act(s, r); if (a) a[r.pick(['clampWhenFinished', 'zeroSlopeAtStart', 'zeroSlopeAtEnd', 'paused', 'enabled'])] = r.next() < 0.5; }],
  ['setTimeA', (L, s, r) => { const a = act(s, r); if (a) a.time = num(r); }],
  ['query', (L, s, r) => { const a = act(s, r); return a && [a.isRunning(), a.isScheduled(), a.getEffectiveWeight(), a.getEffectiveTimeScale(), a.getMixer() === s.mixer, a.getClip() === null, a.getRoot() === s.group ? 'GROUP' : a.getRoot()?.uuid]; }],
  ['update', (L, s, r) => { for (let i = r.int(4); i >= 0; i--) s.mixer.update(r.pick(dts)); }],
  ['update', (L, s, r) => { s.mixer.update(r.pick(dts)); }],
  ['update', (L, s, r) => { for (let i = 0; i < 10; i++) s.mixer.update(0.05); }],
  ['setTime', (L, s, r) => { s.mixer.setTime(r.pick([0, 0.3, 1.5, 7])); }],
  ['mixerTimeScale', (L, s, r) => { s.mixer.timeScale = r.pick([1, 0, 2, -1, 0.5]); }],
  ['stopAll', (L, s) => { s.mixer.stopAllAction(); }],
  ['uncacheClip', (L, s, r) => { if (s.clips.length) s.mixer.uncacheClip(r.pick(s.clips)); }],
  ['uncacheRoot', (L, s, r) => { s.mixer.uncacheRoot(r.next() < 0.5 ? s.t.root : r.pick(s.extraRoots)); }],
  ['uncacheAction', (L, s, r) => { if (s.clips.length) s.mixer.uncacheAction(r.pick(s.clips), r.next() < 0.3 ? r.pick(s.extraRoots) : undefined); }],
  ['groupOp', (L, s, r) => { const g = s.group; const objs = []; for (let i = r.int(3); i >= 0; i--) objs.push(r.pick(s.groupObjects)); g[r.pick(['add', 'remove', 'uncache', 'add'])](...objs); }],
  ['groupSub', (L, s, r) => { const g = s.group; const p = r.pick(['.position', '.visible', 'a.scale']); if (r.next() < 0.7) return g.subscribe_(p, undefined).length; g.unsubscribe_(p); }],
].map(([name, f]) => ({ name, run: (L, s, r) => { const log = []; s.log = log; return con.run(log, () => f(L, s, r)); } }));

const AF = ['blendMode', 'loop', '_loopCount', '_startTime', 'time', 'timeScale', '_effectiveTimeScale', 'weight', '_effectiveWeight', 'repetitions', 'paused', 'enabled', 'clampWhenFinished', 'zeroSlopeAtStart', 'zeroSlopeAtEnd', '_cacheIndex', '_byClipCacheIndex', '_restoreTimeScale'];
const nodeSnap = (n) => [n.uuid, n.position.e, n.quaternion.e, n.scale.e, n.visible, n.material.opacity, n.morphTargetInfluences];
function snapshot(s) {
  const m = s.mixer;
  const ci = (i) => i && [i.__cacheIndex, Array.from(i.parameterPositions), Array.from(i.sampleValues)];
  return {
    trees: [s.t, ...s.extraTrees].map((t) => t.all.map(nodeSnap)),
    actions: s.actions.map((a) => ({ keys: Object.keys(a).join(), ...Object.fromEntries(AF.map((k) => [k, a[k]])), settings: { ...a._interpolantSettings }, wi: ci(a._weightInterpolant), ti: ci(a._timeScaleInterpolant), nb: a._propertyBindings.map((b) => b && b.binding.path) })),
    mixer: { time: m.time, timeScale: m.timeScale, accu: m._accuIndex, stats: JSON.parse(JSON.stringify(m.stats)), na: m._nActiveActions, nb: m._nActiveBindings, nc: m._nActiveControlInterpolants,
      actions: m._actions.map((a) => aid(s, a)), bindings: m._bindings.map((b) => [b.binding.path, b.useCount, b.referenceCount, b._cacheIndex, b.cumulativeWeight, b.cumulativeWeightAdditive, Array.from(b.buffer)]),
      controls: m._controlInterpolants.map(ci), clips: Object.keys(m._actionsByClip).length, roots: Object.keys(m._bindingsByRootAndName).map((u) => (u === s.group.uuid ? 'GROUP' : u)).sort() },
    group: { stats: JSON.parse(JSON.stringify(s.group.stats)), objects: s.group._objects.map((o) => o.uuid), n: s.group.nCachedObjects_, idx: s.group._indicesByUUID, paths: s.group._paths, b: s.group._bindings.map((a) => a.map((b) => b && b.rootNode.uuid)) },
    events: s.events, log: s.log,
  };
}

const n = differential({
  title: 'AnimationMixer/Action/ObjectGroup', upstream: up, threelil: lil, ops, sequences: Number(process.env.SEQ ?? 1200), length: 24,
  setup: (L, r) => {
    const s = { log: [], events: [], clips: [], actions: [] };
    s.t = makeTree(r, 'R');
    s.extraTrees = [makeTree(r, 'X'), makeTree(r, 'Y')];
    s.groupObjects = [makeTree(r, 'G1').root, makeTree(r, 'G2').root, makeTree(r, 'G3').root];
    s.group = new L.AnimationObjectGroup(s.groupObjects[0], s.groupObjects[1]);
    s.extraTrees.push({ all: s.groupObjects });
    s.extraRoots = [s.extraTrees[0].root, s.extraTrees[1].root, s.group];
    s.t.root.animations = s.clips;
    s.mixer = new L.AnimationMixer(s.t.root);
    for (const type of ['finished', 'loop']) s.mixer.addEventListener(type, (e) => s.events.push([e.type, aid(s, e.action), e.direction, e.loopDelta, Object.keys(e).join()]));
    Object.defineProperty(s, 'objects', { get: () => snapshot(s) });
    return s;
  },
});
con.restore();

shape('AnimationMixer', up.AnimationMixer, lil.AnimationMixer, (C) => new C({ uuid: 'r' }));
shape('AnimationAction', up.AnimationAction, lil.AnimationAction, (C) => new C(new (C === up.AnimationAction ? up.AnimationMixer : lil.AnimationMixer)({ uuid: 'r' }), new (C === up.AnimationAction ? up.AnimationClip : lil.AnimationClip)('c', 1, [])));
shape('AnimationObjectGroup', up.AnimationObjectGroup, lil.AnimationObjectGroup, (C) => new C({ uuid: 'a' }, { uuid: 'b' }));
for (const [C, k] of [['AnimationMixer', 'stats'], ['AnimationObjectGroup', 'stats']]) {
  const desc = (o) => JSON.stringify(Object.entries(Object.getOwnPropertyDescriptors(o)).map(([k, d]) => [k, typeof d.get, d.enumerable, d.configurable, typeof d.value]));
  const a = new up[C]({ uuid: 'r' }), b = new lil[C]({ uuid: 'r' });
  if (desc(a[k]) !== desc(b[k])) throw new Error(C + '.stats descriptors');
  for (const sub of Object.keys(a[k])) if (typeof a[k][sub] === 'object' && desc(a[k][sub]) !== desc(b[k][sub])) throw new Error(C + '.stats.' + sub + ' descriptors');
}
if (!(new lil.AnimationMixer({}) instanceof lil.EventDispatcher)) throw new Error('AnimationMixer instanceof EventDispatcher');
console.log(`AnimationMixer/AnimationAction/AnimationObjectGroup: ${n} differential steps equal`);
