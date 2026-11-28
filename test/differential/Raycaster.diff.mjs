import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { Raycaster as U } from '../../vendor/three/src/core/Raycaster.js';
import { Layers as UL } from '../../vendor/three/src/core/Layers.js';
import { Vector2 as UV2 } from '../../vendor/three/src/math/Vector2.js';
import { Vector3 as UV3 } from '../../vendor/three/src/math/Vector3.js';
import { Matrix4 as UM4 } from '../../vendor/three/src/math/Matrix4.js';
import { Quaternion as UQ } from '../../vendor/three/src/math/Quaternion.js';
import * as lil from '../../dist/three.module.js';

// Fake Object3D: raycast on a per-side prototype (so a run can patch it, as three-mesh-bvh patches
// Mesh.prototype.raycast), own override on some nodes, results pushed with random distances.
const lib = (R, Ls, V2, V3, M4, Q) => {
  class Node {
    constructor(id) { this.id = id; this.children = []; }
    raycast(raycaster, intersects) {
      const r = this.r, n = r.int(3);
      for (let i = 0; i < n; i++) intersects.push({ distance: dist(r), id: this.id, k: i, near: raycaster.near, far: raycaster.far });
      return this.ret;
    }
  }
  const proto = Node.prototype.raycast;
  class Sub extends R {}
  class Sub2 extends R { intersectObject(object, recursive, intersects) { (intersects ||= []).push({ distance: -1, id: 'override' }); return intersects; } }
  return { R, Ls, V2, V3, M4, Q, Node, proto, Sub, Sub2 };
};
const UU = lib(U, UL, UV2, UV3, UM4, UQ);
const LLL = lib(lil.Raycaster, lil.Layers, lil.Vector2, lil.Vector3, lil.Matrix4, lil.Quaternion);

const dist = (r) => (r.next() < 0.1 ? r.pick([NaN, Infinity, -0, 0, 1, undefined, '2']) : r.next() < 0.2 ? r.int(4) : r.next() * 100);
const coord = (r) => (r.next() < 0.05 ? r.num() : (r.next() - 0.5) * 4);
const v3 = (L, r) => new L.V3(coord(r), coord(r), coord(r));
const dir = (L, r) => v3(L, r).normalize();
const layers = (L, r) => {
  const l = new L.Ls();
  const u = r.next();
  if (u < 0.3) l.set(r.int(4)); else if (u < 0.5) l.enable(r.int(4)); else if (u < 0.6) l.disableAll(); else if (u < 0.7) l.enableAll();
  return l;
};
const tree = (L, r, s, depth = 0) => {
  const n = new L.Node(s.nextId++);
  n.r = r;
  n.layers = layers(L, r);
  n.ret = r.next() < 0.2 ? r.pick([false, 0, null, true, 'false']) : undefined;
  if (r.next() < 0.1) n.raycast = function (raycaster, intersects) { intersects.push({ distance: dist(this.r), id: 'own' + this.id }); return false; };
  if (depth < 3) { const c = r.int(4); for (let i = 0; i < c; i++) n.children.push(tree(L, r, s, depth + 1)); }
  return n;
};
const matrix = (L, r) => new L.M4().compose(v3(L, r), new L.Q(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), new L.V3(1 + r.next(), 1 + r.next(), r.next() < 0.1 ? -1 : 1 + r.next()));
const camera = (L, r) => {
  const u = r.next();
  const matrixWorld = matrix(L, r);
  if (u < 0.4) {
    const projectionMatrix = new L.M4().makePerspective(-1 - r.next(), 1 + r.next(), 1 + r.next(), -1 - r.next(), 0.1 + r.next(), 10 + r.next() * 100);
    return { type: 'PerspectiveCamera', isPerspectiveCamera: true, matrixWorld, projectionMatrix, projectionMatrixInverse: projectionMatrix.clone().invert() };
  }
  if (u < 0.8) {
    const projectionMatrix = new L.M4().makeOrthographic(-1 - r.next(), 1 + r.next(), 1 + r.next(), -1 - r.next(), r.next(), 10 + r.next() * 100);
    return { type: 'OrthographicCamera', isOrthographicCamera: true, matrixWorld, projectionMatrix, projectionMatrixInverse: projectionMatrix.clone().invert() };
  }
  return r.pick([{ type: 'ArrayCamera' }, {}, { type: 'Camera', isPerspectiveCamera: 0, isOrthographicCamera: '' }, { isPerspectiveCamera: 1, matrixWorld, projectionMatrix: matrix(L, r), projectionMatrixInverse: matrix(L, r) }]);
};
const recursive = (r) => r.pick([true, false, undefined, undefined, 1, 'yes', null]);
const target = (r) => (r.next() < 0.5 ? undefined : [{ distance: dist(r), id: 'pre' }]);

const cons = captureConsole();
const ops = [
  { name: 'intersectObject', run: (L, s, r) => (s.last = s.rc.intersectObject(r.pick(s.all), recursive(r), target(r))) },
  { name: 'intersectObjectDefault', run: (L, s, r) => (s.last = s.rc.intersectObject(s.root)) },
  { name: 'intersectObjects', run: (L, s, r) => (s.last = s.rc.intersectObjects([r.pick(s.all), r.pick(s.all), s.root].slice(r.int(3)), recursive(r), target(r))) },
  { name: 'intersectObjectsEmpty', run: (L, s, r) => (s.last = s.rc.intersectObjects([], undefined, target(r))) },
  { name: 'set', run: (L, s, r) => s.rc.set(v3(L, r), dir(L, r)) },
  { name: 'setFromCamera', run: (L, s, r) => { const c = r.next() < 0.5 ? new L.V2(coord(r), coord(r)) : { x: coord(r), y: coord(r) }; const cam = camera(L, r); return cons.run(s.log, () => s.rc.setFromCamera(c, cam)); } },
  { name: 'setFromXRController', run: (L, s, r) => s.rc.setFromXRController({ matrixWorld: matrix(L, r) }) === s.rc },
  { name: 'nearFar', run: (L, s, r) => { s.rc.near = r.next() * 5; s.rc.far = r.next() < 0.3 ? Infinity : 5 + r.next() * 50; } },
  { name: 'layers', run: (L, s, r) => { const u = r.next(); if (u < 0.4) s.rc.layers.set(r.int(4)); else if (u < 0.7) s.rc.layers.enable(r.int(4)); else s.rc.layers.enableAll(); } },
  { name: 'params', run: (L, s, r) => { s.rc.params.Line.threshold = r.next(); s.rc.params.Points.threshold = r.next(); } },
  { name: 'patchProto', run: (L, s, r) => { L.Node.prototype.raycast = r.next() < 0.5 ? L.proto : function (raycaster, intersects) { intersects.push({ distance: dist(this.r), id: 'patched' + this.id, n: raycaster.params.Line.threshold }); }; } },
];
const n = differential({
  title: 'Raycaster', upstream: UU, threelil: LLL, ops,
  setup: (L, r) => {
    L.Node.prototype.raycast = L.proto;
    const u = r.next();
    const C = r.pick([L.R, L.R, L.Sub, L.Sub2]);
    const rc = u < 0.3 ? new C() : u < 0.6 ? new C(v3(L, r), dir(L, r)) : new C(v3(L, r), dir(L, r), r.next() * 2, r.next() < 0.5 ? undefined : 2 + r.next() * 20);
    const s = { rc, nextId: 0, log: [], last: null };
    s.root = tree(L, r, s);
    s.all = [];
    const walk = (o) => { s.all.push(o); o.children.forEach(walk); };
    walk(s.root);
    s.objects = [rc, s.log];
    return s;
  },
});
UU.Node.prototype.raycast = UU.proto; LLL.Node.prototype.raycast = LLL.proto;

// Sub2 overrides intersectObject; intersectObjects must not call it (upstream uses the module `intersect`).
{
  const res = [UU, LLL].map((L) => { const rc = new L.Sub2(); const o = new L.Node(0); o.layers = new L.Ls(); o.r = { int: () => 1, next: () => 0.5, pick: (a) => a[0] }; return rc.intersectObjects([o]).map((i) => i.id); });
  assertSame(res[0], res[1], 'Sub2.intersectObjects');
  if (res[0].includes('override')) throw new Error('upstream calls intersectObject from intersectObjects?');
}
// Default params shape and key order; constructor defaults.
for (const [a, b] of [[new U(), new lil.Raycaster()], [new U(new UV3(1, 2, 3), new UV3(0, 1, 0), 2, 9), new lil.Raycaster(new lil.Vector3(1, 2, 3), new lil.Vector3(0, 1, 0), 2, 9)]]) assertSame(a, b, 'new Raycaster');
cons.restore();
shape('Raycaster', U, lil.Raycaster);
console.log(`Raycaster: ${n} differential steps equal`);
