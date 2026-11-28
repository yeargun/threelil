// Object3D: random scene-graph operation sequences through upstream (src, upstream math) and threelil (dist), with
// plain-JS subclasses (overriding updateMatrix/raycast/copy), pivots, events, toJSON/clone/copy, world-space queries.
// Results, all objects' state (own keys in order, numbers bit-exact), events seen and console output compared.
import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import { setConsoleFunction as upSetConsole } from '../../vendor/three/src/utils.js';
import * as lil from '../../dist/three.module.js';

const con = captureConsole();
const make = (M) => {
  class Sub extends M.Object3D {
    constructor() { super(); this.type = 'Sub'; this.isCamera = undefined; this.updates = 0; }
    updateMatrix() { this.updates++; super.updateMatrix(); }
    raycast(rc, out) { out.push(this.id); }
  }
  class Cam extends M.Object3D { constructor() { super(); this.isCamera = true; } }
  return { ...M, Sub, Cam };
};
const UL = make(up), LL = make(lil);

const pickObj = (s, r) => s.nodes[r.int(s.nodes.length)];
const vec = (L, r) => new L.Vector3(r.num(), r.num(), r.num());
const unit = (L, r) => new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
const listen = (s, o) => { for (const t of ['added', 'removed', 'childadded', 'childremoved', 'dispose']) o.addEventListener(t, (e) => s.events.push([t, s.nodes.indexOf(e.target), e.child ? s.nodes.indexOf(e.child) : -2])); };
const newNode = (L, s, r) => {
  const k = r.int(4);
  const o = k === 0 ? new L.Sub() : k === 1 ? new L.Cam() : new L.Object3D();
  o.name = 'n' + s.nodes.length;
  if (r.next() < 0.3) o.userData = { a: r.int(5), b: [r.num()] };
  s.nodes.push(o); listen(s, o);
  return o;
};
// ids and uuids differ between sides by construction; compare them by node index.
const ix = (s, o) => (o === undefined ? 'undef' : o === null ? 'null' : s.nodes.indexOf(o));
const nums = (o) => [o.position.toArray(), o.quaternion.toArray(), o.rotation.toArray(), o.scale.toArray(), Array.from(o.matrix.elements), Array.from(o.matrixWorld.elements), o.matrixWorldNeedsUpdate, o.layers.mask, o.visible];

const ops = [
  { name: 'new', run: (L, s, r) => { newNode(L, s, r); } },
  { name: 'add', run: (L, s, r) => { const a = pickObj(s, r), b = safe(a, pickObj(s, r)); return ix(s, a.add(b)); } },
  { name: 'addMany', run: (L, s, r) => { const a = pickObj(s, r); a.add(safe(a, pickObj(s, r)), safe(a, pickObj(s, r)), r.next() < 0.3 ? {} : safe(a, pickObj(s, r))); } },
  { name: 'addBad', run: (L, s, r) => { pickObj(s, r).add(r.pick([null, undefined, {}, { isObject3D: false }])); } },
  { name: 'remove', run: (L, s, r) => { const a = pickObj(s, r); a.remove(pickObj(s, r)); } },
  { name: 'removeMany', run: (L, s, r) => { const a = pickObj(s, r); a.remove(pickObj(s, r), pickObj(s, r)); } },
  { name: 'removeFromParent', run: (L, s, r) => ix(s, pickObj(s, r).removeFromParent()) },
  { name: 'clear', run: (L, s, r) => { pickObj(s, r).clear(); } },
  { name: 'attach', run: (L, s, r) => { const a = pickObj(s, r), b = pickObj(s, r); if (a !== b && !isAncestor(b, a)) a.attach(b); } },
  { name: 'position', run: (L, s, r) => { pickObj(s, r).position.set(r.num(), r.num(), r.num()); } },
  { name: 'rotationXYZ', run: (L, s, r) => { const o = pickObj(s, r); o.rotation.x = r.num(); o.rotation.set(r.num(), r.num(), r.num(), r.pick(['XYZ', 'ZYX', 'YXZ'])); } },
  { name: 'quaternion', run: (L, s, r) => { pickObj(s, r).quaternion.setFromAxisAngle(unit(L, r), r.num()); } },
  { name: 'scale', run: (L, s, r) => { pickObj(s, r).scale.set(r.num(), r.next() + 0.5, r.next() + 0.5); } },
  { name: 'pivot', run: (L, s, r) => { pickObj(s, r).pivot = r.next() < 0.5 ? null : vec(L, r); } },
  { name: 'flags', run: (L, s, r) => { const o = pickObj(s, r); o.matrixAutoUpdate = r.pick([true, false, 1, 0]); o.matrixWorldAutoUpdate = r.pick([true, true, false, 1]); o.visible = r.pick([true, false, 0]); } },
  { name: 'applyMatrix4', run: (L, s, r) => { const m = new L.Matrix4().compose(vec(L, r), new L.Quaternion().setFromAxisAngle(unit(L, r), r.num()), new L.Vector3(r.next() + 0.1, r.next() + 0.1, r.next() + 0.1)); return pickObj(s, r).applyMatrix4(m); } },
  { name: 'applyQuaternion', run: (L, s, r) => ix(s, pickObj(s, r).applyQuaternion(new L.Quaternion().setFromAxisAngle(unit(L, r), r.num()))) },
  { name: 'setRotationFrom', run: (L, s, r) => { const o = pickObj(s, r); o.setRotationFromAxisAngle(unit(L, r), r.num()); o.setRotationFromEuler(new L.Euler(r.num(), r.num(), r.num())); if (r.next() < 0.5) o.setRotationFromMatrix(new L.Matrix4().makeRotationY(r.num())); else o.setRotationFromQuaternion(new L.Quaternion(r.next(), r.next(), r.next(), r.next()).normalize()); } },
  { name: 'rotate', run: (L, s, r) => { const o = pickObj(s, r); o.rotateX(r.num()).rotateY(r.num()).rotateZ(r.num()); o.rotateOnAxis(unit(L, r), r.num()); return ix(s, o.rotateOnWorldAxis(unit(L, r), r.num())); } },
  { name: 'translate', run: (L, s, r) => { const o = pickObj(s, r); o.translateX(r.num()).translateY(r.num()).translateZ(r.num()); return ix(s, o.translateOnAxis(unit(L, r), r.num())); } },
  { name: 'localWorld', run: (L, s, r) => { const o = pickObj(s, r); return [o.localToWorld(vec(L, r)).toArray(), o.worldToLocal(vec(L, r)).toArray()]; } },
  { name: 'lookAt', run: (L, s, r) => { const o = pickObj(s, r); if (r.next() < 0.5) o.lookAt(vec(L, r)); else o.lookAt(r.num(), r.num(), r.num()); } },
  { name: 'world', run: (L, s, r) => { const o = pickObj(s, r); return [o.getWorldPosition(new L.Vector3()).toArray(), o.getWorldQuaternion(new L.Quaternion()).toArray(), o.getWorldScale(new L.Vector3()).toArray(), o.getWorldDirection(new L.Vector3()).toArray()]; } },
  { name: 'updateMatrix', run: (L, s, r) => { pickObj(s, r).updateMatrix(); } },
  { name: 'updateMatrixWorld', run: (L, s, r) => { pickObj(s, r).updateMatrixWorld(r.pick([undefined, true, false, 1])); } },
  { name: 'updateWorldMatrix', run: (L, s, r) => { pickObj(s, r).updateWorldMatrix(r.pick([true, false, 1]), r.pick([true, false]), r.pick([undefined, true, false])); } },
  { name: 'getBy', run: (L, s, r) => { const o = pickObj(s, r), t = pickObj(s, r); return [ix(s, o.getObjectById(t.id)), ix(s, o.getObjectByName(r.pick([t.name, 'nope']))), ix(s, o.getObjectByProperty('type', r.pick(['Sub', 'Object3D', 'x']))), o.getObjectsByProperty('visible', false).map((x) => ix(s, x))]; } },
  { name: 'traverse', run: (L, s, r) => { const o = pickObj(s, r), seen = []; o.traverse((x) => seen.push(ix(s, x))); o.traverseVisible((x) => seen.push(ix(s, x))); o.traverseAncestors((x) => seen.push(ix(s, x))); return seen; } },
  { name: 'raycast', run: (L, s, r) => { const out = []; pickObj(s, r).raycast({}, out); return [out.length, pickObj(s, r).intersectsFrustum({})]; } },
  { name: 'layers', run: (L, s, r) => { pickObj(s, r).layers.set(r.int(32)); } },
  { name: 'clone', run: (L, s, r) => { const o = pickObj(s, r); const c = o.clone(r.pick([undefined, true, false])); const all = []; c.traverse((x) => all.push(x.name, nums(x), Object.keys(x), x.userData, x.constructor.name)); return all; } },
  { name: 'copy', run: (L, s, r) => { const a = pickObj(s, r), b = pickObj(s, r); if (a !== b && !isAncestor(b, a) && !isAncestor(a, b)) a.copy(b, r.pick([false, false, true])); } },
  { name: 'toJSON', run: (L, s, r) => { const o = pickObj(s, r); const j = o.toJSON(r.pick([undefined, 'x'])); return strip(j, s); } },
  { name: 'dispose', run: (L, s, r) => { pickObj(s, r).dispose(); } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => con.run(s.console, () => run(L, s, r)); }

// A child that would close a cycle (upstream loops forever on those) becomes the parent itself (an error path).
const safe = (a, b) => (b !== a && isAncestor(b, a) ? a : b);
function isAncestor(a, b) { for (let p = b; p; p = p.parent) if (p === a) return true; return false; }
// toJSON carries uuids: replace with node indexes.
function strip(j, s) {
  const byUuid = new Map(s.nodes.map((n, i) => [n.uuid, i]));
  return JSON.parse(JSON.stringify(j, (k, v) => (k === 'uuid' ? (byUuid.has(v) ? byUuid.get(v) : 'clone') : v)));
}

const n = differential({
  title: 'Object3D', upstream: UL, threelil: LL, ops, sequences: 1500, length: 16,
  setup: (L, r) => {
    const s = { nodes: [], events: [], console: [] };
    for (let i = 0; i < 4; i++) newNode(L, s, r);
    // Compared state: uuids differ per side by construction, so nodes are described, not compared raw.
    Object.defineProperty(s, 'objects', { get: () => [s.nodes.map((o) => [nums(o), Object.keys(o), o.name, o.type, o.userData, ix(s, o.parent), o.children.map((c) => ix(s, c)), o.updates]), s.events, s.console] });
    return s;
  },
});

// Statics and shape.
shape('Object3D', up.Object3D, lil.Object3D);
const desc = (o) => Reflect.ownKeys(o).map((k) => { const p = Object.getOwnPropertyDescriptor(o, k); return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`; }).join();
assertSame(desc(new up.Object3D()), desc(new lil.Object3D()), 'own property descriptors');
for (const k of ['DEFAULT_MATRIX_AUTO_UPDATE', 'DEFAULT_MATRIX_WORLD_AUTO_UPDATE']) assertSame(up.Object3D[k], lil.Object3D[k], k);
assertSame(up.Object3D.DEFAULT_UP.toArray(), lil.Object3D.DEFAULT_UP.toArray(), 'DEFAULT_UP');
// Statics are read at construction.
for (const M of [up, lil]) { M.Object3D.DEFAULT_UP.set(0, 0, 1); M.Object3D.DEFAULT_MATRIX_AUTO_UPDATE = false; }
assertSame([new up.Object3D().up.toArray(), new up.Object3D().matrixAutoUpdate], [new lil.Object3D().up.toArray(), new lil.Object3D().matrixAutoUpdate], 'statics read');
for (const M of [up, lil]) { M.Object3D.DEFAULT_UP.set(0, 1, 0); M.Object3D.DEFAULT_MATRIX_AUTO_UPDATE = true; }
// Read-only transforms.
for (const M of [up, lil]) { const o = new M.Object3D(); try { 'use strict'; o.position = 1; } catch (e) { /* strict module: TypeError on both */ } if (!o.position.isVector3) throw new Error('position overwritten'); }
// Prototype patching reaches internal calls (three-mesh-bvh style).
for (const M of [up, lil]) { const o = new M.Object3D(), c = new M.Object3D(); o.add(c); const orig = M.Object3D.prototype.updateMatrix; let n = 0; M.Object3D.prototype.updateMatrix = function () { n++; return orig.call(this); }; o.updateMatrixWorld(); M.Object3D.prototype.updateMatrix = orig; if (n !== 2) throw new Error('patched updateMatrix not reached'); }
upSetConsole(null); lil.setConsoleFunction(null);
con.restore();
console.log(`Object3D: ${n} differential steps equal`);
