// PropertyBinding (+ Composite) and PropertyMixer: random scene trees (plain JS objects shaped like Object3D,
// materials, skeletons, morph targets), random track paths, and random mixer accumulate/apply sequences through
// upstream and threelil. Compared after every step: results, the whole tree, binding own state (functions by
// name), the mixer's public state and buffer, console output.
import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { PropertyBinding } from '../../vendor/three/src/animation/PropertyBinding.js';
import { PropertyMixer } from '../../vendor/three/src/animation/PropertyMixer.js';
import * as lil from '../../dist/three.module.js';

const up = { PropertyBinding, PropertyMixer };
const tl = { PropertyBinding: lil.PropertyBinding, PropertyMixer: lil.PropertyMixer };
const con = captureConsole();

class Vec { constructor(n) { this.e = new Array(n).fill(0); } fromArray(a, o = 0) { for (let i = 0; i < this.e.length; i++) this.e[i] = a[o + i]; return this; } toArray(a = [], o = 0) { for (let i = 0; i < this.e.length; i++) a[o + i] = this.e[i]; return a; } }

const names = ['root', 'a', 'b', 'b.c', 'bone1', 'bone2', 'mesh', 'x y', '急須', ''];
function makeTree(r) {
  let id = 0;
  const node = (name) => {
    const n = { name, uuid: 'U' + id++, isObject3D: r.next() < 0.9 ? true : undefined, children: [], position: new Vec(3), quaternion: new Vec(4), visible: r.next() < 0.5, scale: [1, 2, 3] };
    if (r.next() < 0.5) {
      n.material = r.next() < 0.9 ? { isMaterial: r.next() < 0.9 ? true : undefined, opacity: r.num(), color: new Vec(3), map: r.next() < 0.6 ? { offset: new Vec(2), rotation: 0 } : undefined } : null;
      if (n.material && r.next() < 0.4) n.material.materials = [{ isMaterial: true, opacity: 1, color: new Vec(3) }, { isMaterial: true, opacity: 0.5 }];
    }
    if (r.next() < 0.4) {
      n.geometry = r.next() < 0.85 ? { morphAttributes: r.next() < 0.85 ? { position: [] } : undefined } : undefined;
      n.morphTargetInfluences = [0, 0, 0];
      n.morphTargetDictionary = { smile: 1, frown: 2 };
    }
    if (r.next() < 0.2) n.map = { offset: new Vec(2), rotation: 0 };
    return n;
  };
  const root = node('root');
  const all = [root];
  for (let i = 1 + r.int(6); i > 0; i--) {
    const n = node(r.pick(names));
    r.pick(all).children.push(n); all.push(n);
    if (r.next() < 0.25) {
      const bones = [node('bone1'), node('bone2')];
      all.push(...bones);
      n.skeleton = { bones, getBoneByName: (nm) => bones.find((b) => b.name === nm) };
    }
  }
  if (r.next() < 0.3) { const bones = [node('bone1'), node('bone2')]; all.push(...bones); root.skeleton = { bones, getBoneByName: (nm) => bones.find((b) => b.name === nm) }; }
  return { root, all };
}

const nodeParts = ['', '', '', '', 'a', 'b', 'b.c', 'bone1', 'mesh', 'dir/a', 'p:q/b', 'U1', 'nope', '.', 'root'];
const objParts = ['', '', '', '', '.material', '.material', '.materials[0]', '.materials[1]', '.materials[5]', '.bones[bone2]', '.bones[0]', '.bones', '.map', '.material.map', '.skeleton', '.foo'];
const propParts = ['.position', '.quaternion', '.visible', '.scale', '.scale[1]', '.opacity', '.color', '.offset', '.rotation', '.morphTargetInfluences[smile]', '.morphTargetInfluences[2]', '.morphTargetInfluences', '.nothing', '.position[x]', '.isMaterial'];
const randomPath = (r) => r.pick(nodeParts) + r.pick(objParts) + r.pick(propParts);
const badPaths = ['', 'a', 'a.', '[x]', 'a.b[', 'a/b/.c', 'a.material.', 'x.y.z', 'é.ü', 'a:b'];

function snap(x, seen = new Map()) {
  if (typeof x === 'function') return 'fn:' + x.name;
  if (x === null || typeof x !== 'object') return x;
  if (ArrayBuffer.isView(x)) return { T: x.constructor.name, v: Array.from(x) };
  if (x.uuid !== undefined && seen.size > 0) return 'node:' + x.uuid;
  if (seen.has(x)) return '<cycle>';
  seen.set(x, true);
  const o = Array.isArray(x) ? [] : { C: x.constructor?.name };
  for (const k of Object.keys(x)) o[k] = snap(x[k], seen);
  return o;
}
const treeSnap = (t) => t.all.map((n) => { const m = new Map(); m.set(0, 1); const o = {}; for (const k of Object.keys(n)) if (k !== 'children') o[k] = snap(n[k], m); return o; });
const mixerSnap = (m) => m && snap({ buffer: m.buffer, valueSize: m.valueSize, cw: m.cumulativeWeight, cwa: m.cumulativeWeightAdditive, use: m.useCount, ref: m.referenceCount });
const bindingSnap = (b) => b && snap(b);
const w = (r) => r.pick([0, 0.25, 0.5, 1, 1.5, r.next(), -0.5]);

function newBinding(L, s, r) {
  const path = r.next() < 0.1 ? r.pick(badPaths) : randomPath(r);
  const group = r.next() < 0.15;
  if (group) {
    const members = [];
    const g = { isAnimationObjectGroup: true, nCachedObjects_: r.int(2), subscribe_: (p, pp) => { for (let i = 0; i < 3; i++) members.push(new L.PropertyBinding(makeTree(s.r2()).root, p, pp)); return members; } };
    s.b = L.PropertyBinding.create(g, path, r.next() < 0.3 ? L.PropertyBinding.parseTrackName('a.position') : undefined);
    s.members = members;
  } else {
    s.b = L.PropertyBinding.create(s.t.root, path, undefined);
    s.members = [];
  }
  return path;
}

const ops = [
  ['parse', (L, s, r) => { try { return L.PropertyBinding.parseTrackName(r.next() < 0.3 ? r.pick(badPaths) : randomPath(r)); } catch (e) { return e.message; } }],
  ['sanitize', (L, s, r) => L.PropertyBinding.sanitizeNodeName(r.pick(['valid-name-123_', ' a b\tc\n', '[x].y:z/w', '"Mátyás" %_* 😇', '急須', ''])),],
  ['findNode', (L, s, r) => snap(L.PropertyBinding.findNode(s.t.root, r.pick([undefined, '', '.', -1, 'root', 'U0', 'U3', 'b.c', 'bone2', 'zz', 'x y'])), new Map([[0, 1]]))],
  ['newBinding', (L, s, r) => { try { newBinding(L, s, r); } catch (e) { s.b = null; return e.message; } }],
  ['goodBinding', (L, s, r) => {
    const n = r.pick(s.t.all);
    const o = r.pick(['', '', '', '.material', '.materials[0]', '.map', '.bones[bone1]']);
    const path = (n === s.t.root && r.next() < 0.5 ? '' : r.pick([n.name, n.uuid])) + o + r.pick(['.position', '.quaternion', '.visible', '.scale', '.scale[2]', '.opacity', '.color', '.offset', '.morphTargetInfluences[smile]', '.morphTargetInfluences[0]', '.morphTargetInfluences']);
    try { s.b = L.PropertyBinding.create(s.t.root, path); } catch (e) { s.b = null; return e.message; }
    s.members = []; return path;
  }],
  ['bind', (L, s) => { s.b?.bind(); }],
  ['unbind', (L, s) => { s.b?.unbind(); }],
  ['getValue', (L, s, r) => { if (!s.b) return; const a = r.next() < 0.5 ? [9, 9, 9, 9, 9, 9] : new Float64Array(6); s.b.getValue(a, r.int(2)); return snap(a); }],
  ['setValue', (L, s, r) => { if (!s.b) return; const a = r.next() < 0.3 ? [true, false, 1] : [r.num(), r.num(), r.num(), r.num(), r.num(), r.num()]; s.b.setValue(a, r.int(2)); }],
  ['newMixer', (L, s, r) => { if (!s.b) return; s.m = new L.PropertyMixer(s.b, r.pick(['quaternion', 'vector', 'number', 'bool', 'string', 'color', undefined]), r.pick([1, 2, 3, 4, 4, 8])); }],
  ['incoming', (L, s, r) => { if (!s.m) return; const q = s.m.buffer; for (let i = 0; i < s.m.valueSize; i++) q[i] = q instanceof Float64Array ? r.num() : r.pick([true, false, 'a', 'b']); }],
  ['unitQuat', (L, s, r) => { if (!s.m) return; const q = s.m.buffer; for (let i = 0; i + 3 < s.m.valueSize; i += 4) { const a = r.next() * 6, b = r.next() * 6; q[i] = Math.sin(a) * Math.cos(b); q[i + 1] = Math.sin(a) * Math.sin(b); q[i + 2] = Math.cos(a) * 0.6; q[i + 3] = Math.cos(a) * 0.8; } }],
  ['accumulate', (L, s, r) => { s.m?.accumulate(r.int(2), w(r)); }],
  ['accumulateAdditive', (L, s, r) => { s.m?.accumulateAdditive(w(r)); }],
  ['apply', (L, s, r) => { s.m?.apply(r.int(2)); }],
  ['save', (L, s) => { s.m?.saveOriginalState(); }],
  ['restore', (L, s) => { s.m?.restoreOriginalState(); }],
  ['frame', (L, s, r) => { if (!s.m) return; const k = r.int(2); for (let i = r.int(3); i >= 0; i--) { if (r.next() < 0.3) s.m.accumulateAdditive(w(r)); else s.m.accumulate(k, w(r)); } s.m.apply(k); }],
  ['newTree', (L, s, r) => { s.t = makeTree(r); }],
].map(([name, f]) => ({ name, run: (L, s, r) => { const log = []; s.log = log; return snap(con.run(log, () => f(L, s, r))); } }));

const opsW = ops.concat(ops.filter((o) => ['goodBinding', 'newMixer', 'frame', 'accumulate', 'apply', 'save'].includes(o.name)));
const n = differential({
  title: 'PropertyBinding/PropertyMixer', upstream: up, threelil: tl, ops: opsW, sequences: Number(process.env.SEQ ?? 1500), length: 16,
  setup: (L, r) => {
    let seed2 = 0; const s = { log: [], m: null, b: null, members: [] };
    s.r2 = () => { const x = r.next; let k = 0; return { next: () => ((seed2 * 31 + ++k) % 97) / 97, int: (n) => (seed2++ + k++) % n, num: () => (seed2++ % 7) - 3, pick: (a) => a[(seed2++ + k++) % a.length] }; };
    s.t = makeTree(r);
    Object.defineProperty(s, 'objects', { get: () => [treeSnap(s.t), bindingSnap(s.b), s.members.map((b) => bindingSnap(b)), mixerSnap(s.m), s.log] });
    return s;
  },
});
con.restore();

shape('PropertyBinding', up.PropertyBinding, tl.PropertyBinding, (C) => new C({ name: 'r', children: [] }, '.position'));
for (const k of ['BindingType', 'Versioning']) assertSame(up.PropertyBinding.prototype[k], tl.PropertyBinding.prototype[k], k);
assertSame(up.PropertyBinding.prototype.GetterByBindingType.map((f) => f.name), tl.PropertyBinding.prototype.GetterByBindingType.map((f) => f.name), 'GetterByBindingType');
assertSame(up.PropertyBinding.prototype.SetterByBindingTypeAndVersioning.map((a) => a.map((f) => f.name)), tl.PropertyBinding.prototype.SetterByBindingTypeAndVersioning.map((a) => a.map((f) => f.name)), 'SetterByBindingTypeAndVersioning');
for (const k of ['create', 'sanitizeNodeName', 'parseTrackName', 'findNode']) assertSame([tl.PropertyBinding[k].name, tl.PropertyBinding[k].length], [up.PropertyBinding[k].name, up.PropertyBinding[k].length], k);
if (tl.PropertyBinding.Composite.name !== 'Composite') throw new Error('Composite name');
for (const k of ['accumulate', 'accumulateAdditive', 'apply', 'saveOriginalState', 'restoreOriginalState']) if (typeof tl.PropertyMixer.prototype[k] !== 'function') throw new Error('PropertyMixer.' + k);
// a binding's own getValue/setValue are the prototype's functions, by identity, at every state
const b = new tl.PropertyBinding({ name: 'r', children: [], position: new Vec(3), isObject3D: true }, '.position');
if (b.setValue !== tl.PropertyBinding.prototype._setValue_unbound) throw new Error('unbound identity');
b.bind();
if (b.setValue !== tl.PropertyBinding.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate) throw new Error('bound identity');
// Open world: addons replace the public statics (@needle-tools/three-animation-pointer swaps
// PropertyBinding.findNode), and the constructor, bind() and Composite call them through the class, as upstream.
const patched = (L) => {
  const calls = [], saved = { findNode: L.PropertyBinding.findNode, parseTrackName: L.PropertyBinding.parseTrackName };
  const target = { name: 'patched', position: new Vec(3), isObject3D: true };
  L.PropertyBinding.findNode = function (root, name) { calls.push(['findNode', this === L.PropertyBinding, name]); return name === 'ptr' && calls.length > 1 ? target : saved.findNode(root, name); };
  L.PropertyBinding.parseTrackName = function (path) { calls.push(['parseTrackName', this === L.PropertyBinding, path]); return saved.parseTrackName(path); };
  try {
    const root = { name: 'r', children: [], position: new Vec(3), isObject3D: true };
    const pb = new L.PropertyBinding(root, 'ptr.position');
    pb.bind(); pb.setValue([1, 2, 3], 0);
    const group = { isAnimationObjectGroup: true, nCachedObjects_: 0, subscribe_: (path, parsed) => { calls.push(['subscribe_', path, parsed.nodeName]); return []; } };
    L.PropertyBinding.create(group, 'g.scale');
    return [calls, target.position.e, pb.node === target];
  } finally { Object.assign(L.PropertyBinding, saved); }
};
assertSame(patched(tl), patched(up), 'patched PropertyBinding.findNode/parseTrackName');
console.log(`PropertyBinding/PropertyMixer: ${n} differential steps equal`);
