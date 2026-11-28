// Group, Bone, LOD, Skeleton: differential sequences against upstream (src/Three.Core.js) covering
// construction, hierarchy/transforms, LOD levels/hysteresis/update/raycast/copy/clone/toJSON,
// Skeleton init/calculateInverses/pose/update/clone/computeBoneTexture/getBoneByName/dispose/fromJSON/toJSON,
// console warnings, JS subclasses, prototype patching, shape, arity, and own-property descriptors.
import { differential, assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import { setConsoleFunction as upSetConsole } from '../../vendor/three/src/utils.js';
import * as lil from '../../dist/three.module.js';

const con = captureConsole();
const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };

const desc = (o) => Reflect.ownKeys(o).map((k) => {
  const p = Object.getOwnPropertyDescriptor(o, k);
  return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`;
}).join();

// ============================================================================
// 1. Group & Bone (differential + JS subclasses)
// ============================================================================
const makeGB = (M) => {
  class SubGroup extends M.Group {
    constructor() { super(); this.updates = 0; }
    updateMatrix() { this.updates++; super.updateMatrix(); }
  }
  class SubBone extends M.Bone {
    constructor() { super(); this.updates = 0; }
    updateMatrix() { this.updates++; super.updateMatrix(); }
  }
  return { ...M, SubGroup, SubBone };
};
const UGB = makeGB(up), LGB = makeGB(lil);
const isAncestor = (a, b) => { for (let p = b; p; p = p.parent) if (p === a) return true; return false; };
const ix = (nodes, o) => (o === undefined ? 'undef' : o === null ? 'null' : nodes.indexOf(o));
const nodeNums = (o) => [
  o.position.toArray(), o.quaternion.toArray(), o.scale.toArray(),
  Array.from(o.matrix.elements), Array.from(o.matrixWorld.elements), o.visible,
];
const stripNodes = (j, nodes) => {
  const byUuid = new Map(nodes.map((n, i) => [n.uuid, i]));
  return JSON.parse(JSON.stringify(j, (k, v) => (k === 'uuid' ? (byUuid.has(v) ? byUuid.get(v) : 'clone') : v)));
};

const gbOps = [
  { name: 'new', run: (L, s, r) => {
    const o = new (r.pick([L.Group, L.Bone, L.SubGroup, L.SubBone, L.Object3D]))();
    o.name = 'gb' + s.nodes.length;
    s.nodes.push(o);
    return [o.type, !!o.isGroup, !!o.isBone, o instanceof L.Object3D];
  } },
  { name: 'add', run: (L, s, r) => {
    const a = r.pick(s.nodes), b = r.pick(s.nodes);
    if (a !== b && !isAncestor(b, a)) a.add(b);
  } },
  { name: 'remove', run: (L, s, r) => { r.pick(s.nodes).remove(r.pick(s.nodes)); } },
  { name: 'transform', run: (L, s, r) => {
    const o = r.pick(s.nodes);
    o.position.set(r.num(), r.num(), r.num());
    o.quaternion.setFromAxisAngle(new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.num());
    o.scale.set(r.next() + 0.2, r.next() + 0.2, r.next() + 0.2);
    o.updateMatrixWorld(r.pick([true, false]));
  } },
  { name: 'clone', run: (L, s, r) => {
    const c = r.pick(s.nodes).clone(r.pick([undefined, true, false]));
    const out = [];
    c.traverse((x) => out.push(x.name, x.type, !!x.isGroup, !!x.isBone, x.constructor.name, Object.keys(x), nodeNums(x)));
    return out;
  } },
  { name: 'copy', run: (L, s, r) => {
    const a = r.pick(s.nodes), b = r.pick(s.nodes);
    if (a !== b && !isAncestor(b, a) && !isAncestor(a, b)) a.copy(b, r.pick([false, true]));
  } },
  { name: 'toJSON', run: (L, s, r) => stripNodes(r.pick(s.nodes).toJSON(r.pick([undefined, 'x'])), s.nodes) },
];

const nGB = differential({
  title: 'Group/Bone', upstream: UGB, threelil: LGB, ops: gbOps, sequences: 600, length: 12,
  setup: (L) => {
    const s = { nodes: [new L.Group(), new L.Bone(), new L.SubGroup(), new L.SubBone()] };
    s.nodes.forEach((n, i) => { n.name = 'init' + i; });
    Object.defineProperty(s, 'objects', {
      get: () => s.nodes.map((o) => [
        o.type, !!o.isGroup, !!o.isBone, Object.keys(o), nodeNums(o),
        ix(s.nodes, o.parent), o.children.map((c) => ix(s.nodes, c)), o.updates,
      ]),
    });
    return s;
  },
});

// ============================================================================
// 2. LOD (differential + JS subclasses + raycast + hysteresis + toJSON)
// ============================================================================
const makeLOD = (M) => {
  class HitNode extends M.Object3D {
    constructor(name) { super(); this.name = name; }
    raycast(rc, intersects) {
      intersects.push({ name: this.name, origin: rc.ray.origin.toArray(), near: rc.near });
    }
  }
  class SubLOD extends M.LOD {
    constructor() { super(); this.addedCount = 0; this.lookupCount = 0; }
    addLevel(obj, dist, hyst) { this.addedCount++; return super.addLevel(obj, dist, hyst); }
    getObjectForDistance(d) { this.lookupCount++; return super.getObjectForDistance(d); }
  }
  return { ...M, HitNode, SubLOD };
};
const ULOD = makeLOD(up), LLOD = makeLOD(lil);

const lodDist = (r) => r.pick([0, -0, 5, -5, 10, 25, -25.5, 50, 100, Infinity, NaN, r.next() * 60]);
const lodHyst = (r) => r.pick([undefined, 0, 0.05, 0.1, 0.25, -0.05]);
const makeLevelObj = (L, s, r) => {
  const o = new L.HitNode('lvl' + s.objs.length);
  o.position.set(r.next() * 2, r.next() * 2, r.next() * 2);
  s.objs.push(o);
  return o;
};
const lodState = (s, lod) => [
  Object.keys(lod), lod.type, lod.isLOD, lod.autoUpdate, lod._currentLevel, lod.getCurrentLevel(),
  lod.addedCount, lod.lookupCount,
  lod.levels.map((e) => [Object.keys(e), e.distance, e.hysteresis, ix(s.objs, e.object), e.object.name, e.object.visible]),
  lod.children.map((c) => [ix(s.objs, c), c.name, c.visible]),
  nodeNums(lod),
];
const stripLOD = (j, s) => {
  const map = new Map();
  s.lods.forEach((o, i) => map.set(o.uuid, 'lod' + i));
  s.objs.forEach((o, i) => map.set(o.uuid, 'obj' + i));
  return JSON.parse(JSON.stringify(j, (k, v) => ((k === 'uuid' || k === 'object') && typeof v === 'string' ? (map.has(v) ? map.get(v) : 'clone') : v)));
};

const lodOps = [
  { name: 'addLevel', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    const obj = makeLevelObj(L, s, r);
    const d = r.next() < 0.15 ? undefined : lodDist(r);
    const h = lodHyst(r);
    const ret = h === undefined && d === undefined ? lod.addLevel(obj)
      : h === undefined ? lod.addLevel(obj, d)
      : lod.addLevel(obj, d, h);
    return ret === lod;
  } },
  { name: 'removeLevel', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    const d = lod.levels.length > 0 && r.next() < 0.65 ? r.pick(lod.levels).distance : lodDist(r);
    return lod.removeLevel(d);
  } },
  { name: 'getCurrentLevel', run: (L, s, r) => r.pick(s.lods).getCurrentLevel() },
  { name: 'getObjectForDistance', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    const res = lod.getObjectForDistance(lodDist(r));
    return res === null ? null : [ix(s.objs, res), res.name];
  } },
  { name: 'update', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    lod.position.set((r.next() - 0.5) * 40, (r.next() - 0.5) * 40, (r.next() - 0.5) * 40);
    lod.updateMatrixWorld(true);
    const camPos = new L.Vector3((r.next() - 0.5) * 80, (r.next() - 0.5) * 80, (r.next() - 0.5) * 80);
    const cam = { matrixWorld: new L.Matrix4().makeTranslation(camPos.x, camPos.y, camPos.z), zoom: r.pick([1, 1, 0.5, 2, 0.25, 0, NaN]) };
    lod.update(cam);
    // Second update slightly closer/farther to exercise hysteresis paths
    const cam2 = { matrixWorld: new L.Matrix4().makeTranslation(camPos.x * 0.92, camPos.y * 0.92, camPos.z * 0.92), zoom: cam.zoom };
    lod.update(cam2);
    return lod.getCurrentLevel();
  } },
  { name: 'raycast', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    lod.position.set((r.next() - 0.5) * 30, 0, 0);
    lod.updateMatrixWorld(true);
    const rc = new L.Raycaster(new L.Vector3((r.next() - 0.5) * 80, 0, 0), new L.Vector3(1, 0, 0));
    const hits = [];
    lod.raycast(rc, hits);
    return hits;
  } },
  { name: 'autoUpdate', run: (L, s, r) => { r.pick(s.lods).autoUpdate = r.pick([true, false, 0, 1]); } },
  { name: 'visible', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    if (lod.levels.length > 0) r.pick(lod.levels).object.visible = r.pick([true, false, 0, 1]);
  } },
  { name: 'copy', run: (L, s, r) => {
    const a = r.pick(s.lods), b = r.pick(s.lods);
    if (a !== b) {
      const ret = a.copy(b);
      return [ret === a, a.levels.length, a.autoUpdate];
    }
    return 'same';
  } },
  { name: 'clone', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    const c = lod.clone();
    return [
      c.constructor.name, Object.keys(c), c.autoUpdate, c._currentLevel,
      c.levels.map((e) => [Object.keys(e), e.distance, e.hysteresis, e.object.name, e.object !== lod.levels[0]?.object]),
      c.children.length,
    ];
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const lod = r.pick(s.lods);
    if (r.next() < 0.5) return stripLOD(lod.toJSON(r.pick([undefined, 'x'])), s);
    const g = new L.Group();
    g.name = 'wrap';
    g.add(lod.clone());
    return stripLOD(g.toJSON(), s);
  } },
];

const nLOD = differential({
  title: 'LOD', upstream: ULOD, threelil: LLOD, ops: lodOps, sequences: 1200, length: 16,
  setup: (L, r) => {
    const s = { lods: [new L.LOD(), new L.SubLOD()], objs: [] };
    s.lods[0].name = 'lod0';
    s.lods[1].name = 'lod1';
    for (let i = 0; i < 3; i++) {
      s.lods[0].addLevel(makeLevelObj(L, s, r), i * 20, i * 0.05);
    }
    Object.defineProperty(s, 'objects', { get: () => s.lods.map((lod) => lodState(s, lod)) });
    return s;
  },
});

// Deterministic LOD hysteresis & boundary verification
{
  const runHyst = (M) => {
    const lod = new M.LOD();
    const a = new M.Object3D(), b = new M.Object3D(), c = new M.Object3D();
    a.name = 'a'; b.name = 'b'; c.name = 'c';
    lod.addLevel(c, 50, 0.2); // out-of-order insertion
    lod.addLevel(a, 0, 0);
    lod.addLevel(b, 20, 0.1);
    const out = [];
    const camAt = (x, zoom = 1) => ({ matrixWorld: new M.Matrix4().makeTranslation(x, 0, 0), zoom });
    for (const [x, z] of [[0, 1], [19.9, 1], [20, 1], [19, 1], [18.1, 1], [17.9, 1], [50, 1], [41, 1], [39.9, 1], [10, 0.5]]) {
      lod.update(camAt(x, z));
      out.push([lod.getCurrentLevel(), a.visible, b.visible, c.visible, lod.getObjectForDistance(x / z).name]);
    }
    return out;
  };
  assertSame(runHyst(up), runHyst(lil), 'LOD hysteresis transitions');
}
// LOD.levels non-writable/non-configurable check
for (const M of [up, lil]) {
  const lod = new M.LOD();
  const orig = lod.levels;
  try { 'use strict'; lod.levels = []; } catch {}
  if (lod.levels !== orig) throw new Error('LOD.levels was overwritten');
}

// ============================================================================
// 3. Skeleton (differential + JS subclasses + console warnings + extreme floats)
// ============================================================================
const makeSkel = (M) => {
  class SubSkeleton extends M.Skeleton {
    constructor(bones, boneInverses) {
      super(bones, boneInverses);
    }
    init() { this.initCalls = (this.initCalls ?? 0) + 1; super.init(); }
    calculateInverses() { this.calcCalls = (this.calcCalls ?? 0) + 1; super.calculateInverses(); }
  }
  return { ...M, SubSkeleton };
};
const USK = makeSkel(up), LSK = makeSkel(lil);

const makeRig = (L, r, count) => {
  const bones = [];
  const rootGroup = new L.Group();
  rootGroup.position.set(r.next() * 4 - 2, r.next() * 4 - 2, r.next() * 4 - 2);
  for (let i = 0; i < count; i++) {
    const b = new L.Bone();
    b.name = 'b' + i;
    b.position.set((r.next() - 0.5) * 6, (r.next() - 0.5) * 6, (r.next() - 0.5) * 6);
    b.quaternion.setFromAxisAngle(new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.next() * 6);
    b.scale.set(0.5 + r.next(), 0.5 + r.next(), 0.5 + r.next());
    if (i === 0) rootGroup.add(b);
    else if (r.next() < 0.75) bones[r.int(i)].add(b);
    bones.push(b);
  }
  rootGroup.updateMatrixWorld(true);
  for (const b of bones) if (!b.parent) b.updateMatrixWorld(true);
  return { rootGroup, bones };
};

const skelSnapshot = (s) => {
  const sk = s.skel;
  return [
    Object.keys(sk),
    sk.initCalls, sk.calcCalls,
    sk.bones.map((b) => (b ? [b.name, b.type, nodeNums(b)] : b)),
    sk.boneInverses.map((m) => Array.from(m.elements)),
    sk.boneMatrices ? [sk.boneMatrices.constructor.name, Array.from(sk.boneMatrices)] : sk.boneMatrices,
    sk.previousBoneMatrices ? Array.from(sk.previousBoneMatrices) : sk.previousBoneMatrices,
    sk.boneTexture ? [
      sk.boneTexture.isDataTexture, sk.boneTexture.image.width, sk.boneTexture.image.height,
      sk.boneTexture.format, sk.boneTexture.type, sk.boneTexture.version,
      sk.boneTexture.image.data === sk.boneMatrices,
    ] : sk.boneTexture,
    sk.previousBoneTexture === null,
    s.console,
    s.events,
  ];
};

const skelOps = [
  { name: 'construct', run: (L, s, r) => {
    const C = r.pick([L.Skeleton, L.Skeleton, L.SubSkeleton]);
    const mode = r.int(5);
    const rig = makeRig(L, r, r.int(5));
    s.rig = rig;
    if (mode === 0) {
      s.skel = new C();
    } else if (mode === 1) {
      s.skel = new C(rig.bones);
    } else if (mode === 2) {
      const invs = rig.bones.map((b) => b.matrixWorld.clone().invert());
      s.skel = new C(rig.bones, invs);
    } else if (mode === 3) {
      // Mismatched non-empty boneInverses -> triggers warn!
      const invs = [new L.Matrix4().makeTranslation(1, 2, 3), new L.Matrix4().makeScale(2, 2, 2)];
      s.skel = new C(rig.bones, invs);
    } else {
      // Bones array with null/undefined gap
      const sparse = rig.bones.slice();
      if (sparse.length > 0) sparse[r.int(sparse.length)] = r.pick([null, undefined]);
      s.skel = new C(sparse);
    }
  } },
  { name: 'moveBones', run: (L, s, r) => {
    for (const b of s.skel.bones) {
      if (!b) continue;
      b.position.set(r.num(), r.num(), r.num());
      b.quaternion.setFromAxisAngle(new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.next() * 6);
      b.scale.set(0.5 + r.next(), 0.5 + r.next(), 0.5 + r.next());
    }
    s.rig.rootGroup.updateMatrixWorld(true);
    for (const b of s.skel.bones) if (b && !b.parent) b.updateMatrixWorld(true);
  } },
  { name: 'init', run: (L, s, r) => {
    if (r.next() < 0.3) s.skel.boneInverses = [];
    else if (r.next() < 0.3) s.skel.boneInverses = [new L.Matrix4()];
    s.skel.init();
  } },
  { name: 'calculateInverses', run: (L, s) => { s.skel.calculateInverses(); } },
  { name: 'pose', run: (L, s) => {
    if (s.skel.bones.length === s.skel.boneInverses.length) s.skel.pose();
  } },
  { name: 'update', run: (L, s) => {
    if (s.skel.bones.length === s.skel.boneInverses.length) s.skel.update();
  } },
  { name: 'clone', run: (L, s) => {
    if (s.skel.bones.length !== s.skel.boneInverses.length) return 'skip';
    const c = s.skel.clone();
    return [
      c.constructor.name,
      c.bones !== s.skel.bones,
      c.bones.length === s.skel.bones.length,
      c.boneInverses === s.skel.boneInverses,
      Array.from(c.boneMatrices),
    ];
  } },
  { name: 'computeBoneTexture', run: (L, s) => {
    if (s.skel.boneMatrices.length > 0 && s.skel.bones.length * 16 > s.skel.boneMatrices.length) return 'skip';
    const ret = s.skel.computeBoneTexture();
    s.skel.boneTexture.addEventListener('dispose', () => s.events.push('dispose:boneTexture'));
    return [ret === s.skel, s.skel.boneTexture.image.width, s.skel.boneTexture.image.height];
  } },
  { name: 'getBoneByName', run: (L, s, r) => {
    if (s.skel.bones.some((b) => !b)) return 'skip';
    const name = r.pick(['b0', 'b1', 'b2', 'missing', '']);
    const b = s.skel.getBoneByName(name);
    return b === undefined ? 'undef' : s.skel.bones.indexOf(b);
  } },
  { name: 'dispose', run: (L, s, r) => {
    if (r.next() < 0.4 && s.skel.previousBoneTexture === null) {
      const prev = new L.DataTexture(new Float32Array(64), 4, 4, L.RGBAFormat, L.FloatType);
      prev.addEventListener('dispose', () => s.events.push('dispose:prevBoneTexture'));
      s.skel.previousBoneTexture = prev;
    }
    s.skel.dispose();
  } },
  { name: 'toJSON_fromJSON', run: (L, s, r) => {
    if (s.skel.bones.some((b) => !b) || s.skel.bones.length !== s.skel.boneInverses.length) return 'skip';
    const j = s.skel.toJSON();
    const boneMap = {};
    for (let i = 0; i < s.skel.bones.length; i++) {
      // Occasionally drop one bone to exercise missing-UUID warning + fallback new Bone()
      if (i === 0 && r.next() < 0.35) continue;
      boneMap[s.skel.bones[i].uuid] = s.skel.bones[i];
    }
    const C = r.pick([L.Skeleton, L.SubSkeleton]);
    const restored = new C().fromJSON(j, boneMap);
    return [
      Object.keys(j), Object.keys(j.metadata), j.metadata,
      j.bones.length, j.boneInverses,
      restored.uuid === j.uuid,
      restored.bones.map((b) => [b.type, b.name]),
      restored.boneInverses.map((m) => Array.from(m.elements)),
      Array.from(restored.boneMatrices),
      restored.initCalls,
    ];
  } },
];

const skelCounters = new Map();
const seedSkel = (L) => {
  const k = L === USK ? 'u' : 'l';
  const n = (skelCounters.get(k) ?? 0) + 1;
  skelCounters.set(k, n);
  seeded(n);
};
for (const op of skelOps) {
  const run = op.run;
  op.run = (L, s, r) => {
    seedSkel(L);
    try { return con.run(s.console, () => run(L, s, r)); }
    finally { Math.random = realRandom; }
  };
}

const nSkel = differential({
  title: 'Skeleton', upstream: USK, threelil: LSK, ops: skelOps, sequences: 1200, length: 14,
  setup: (L, r) => {
    seedSkel(L);
    const rig = makeRig(L, r, 3);
    const skel = new L.Skeleton(rig.bones);
    Math.random = realRandom;
    const s = { rig, skel, console: [], events: [] };
    Object.defineProperty(s, 'objects', { get: () => skelSnapshot(s) });
    return s;
  },
});

// Skeleton computeBoneTexture sizes across thresholds (0, 1, 4, 5, 16, 17, 65 bones)
for (const count of [0, 1, 4, 5, 16, 17, 65]) {
  const run = (M) => {
    const bones = Array.from({ length: count }, (_, i) => {
      const b = new M.Bone();
      b.position.set(i, -i * 0.5, i * 0.25);
      b.updateMatrixWorld(true);
      return b;
    });
    const sk = new M.Skeleton(bones);
    bones.forEach((b, i) => { b.position.x += i * 0.1 + 1; b.updateMatrixWorld(true); });
    sk.update();
    sk.computeBoneTexture();
    const tex = sk.boneTexture;
    return [tex.image.width, tex.image.height, tex.format, tex.type, tex.version, sk.boneMatrices.length, Array.from(sk.boneMatrices)];
  };
  assertSame(run(up), run(lil), `Skeleton.computeBoneTexture(${count})`);
}

// Skeleton.update bit-exactness with special IEEE-754 floats (NaN, -0, Infinity) and null bone
{
  const run = (M) => {
    const b0 = new M.Bone();
    b0.matrixWorld.set(1, -0, 0.5, Infinity, -1, 2, 0, -0, 0.25, -0.75, 3, 4, 5, 6, 7, 1);
    const inv0 = new M.Matrix4().set(-0, 1, 2, 3, 4, -5, 6, 7, 8, 9, NaN, 11, 12, 13, 14, 15);
    const inv1 = new M.Matrix4().set(-0, 2, 3, -0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, NaN);
    const sk = new M.Skeleton([b0, null], [inv0, inv1]);
    sk.update();
    return Array.from(sk.boneMatrices);
  };
  assertSame(run(up), run(lil), 'Skeleton.update special floats');
}

// ============================================================================
// 4. Class shape, arity, descriptors, prototype chains
// ============================================================================
shape('Group', up.Group, lil.Group);
shape('Bone', up.Bone, lil.Bone);
shape('LOD', up.LOD, lil.LOD);
shape('Skeleton', up.Skeleton, lil.Skeleton);

for (const name of ['Group', 'Bone', 'LOD', 'Skeleton']) {
  assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own property descriptors`);
  assertSame(Object.getPrototypeOf(up[name]).name, Object.getPrototypeOf(lil[name]).name, `${name} static prototype`);
  assertSame(Object.getPrototypeOf(up[name].prototype).constructor.name, Object.getPrototypeOf(lil[name].prototype).constructor.name, `${name} prototype chain`);
}
assertSame(up.LOD.prototype.raycast.length, lil.LOD.prototype.raycast.length, 'LOD.prototype.raycast.length');
assertSame(up.Skeleton.prototype.init.length, lil.Skeleton.prototype.init.length, 'Skeleton.prototype.init.length');

// setConsoleFunction integration for Skeleton warnings
{
  const logsU = [], logsL = [];
  upSetConsole((...a) => logsU.push(a));
  lil.setConsoleFunction((...a) => logsL.push(a));
  new up.Skeleton([new up.Bone()], [new up.Matrix4(), new up.Matrix4()]);
  new lil.Skeleton([new lil.Bone()], [new lil.Matrix4(), new lil.Matrix4()]);
  new up.Skeleton().fromJSON({ uuid: 'u1', bones: ['missing-1'], boneInverses: [new up.Matrix4().toArray()] }, {});
  new lil.Skeleton().fromJSON({ uuid: 'u1', bones: ['missing-1'], boneInverses: [new lil.Matrix4().toArray()] }, {});
  upSetConsole(null);
  lil.setConsoleFunction(null);
  assertSame(logsU, logsL, 'Skeleton setConsoleFunction warnings');
}

con.restore();
console.log(`ObjectsCore: ${nGB + nLOD + nSkel} differential steps equal (Group/Bone ${nGB}, LOD ${nLOD}, Skeleton ${nSkel}), 4 class shapes equal`);
