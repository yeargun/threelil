// Mesh, SkinnedMesh, InstancedMesh: differential sequences against upstream (src/Three.Core.js) covering
// construction, morph targets, getVertexPosition, raycast & _computeIntersections (indexed/non-indexed,
// single/multi-material, groups, drawRange, FrontSide/BackSide/DoubleSide, uv/uv1/normal, interleaved/FP16/
// normalized attributes, near/far culling), intersectsFrustum, SkinnedMesh bind/pose/normalizeSkinWeights/
// updateMatrixWorld/applyBoneTransform (Vector3 & Vector4)/computeBoundingBox/computeBoundingSphere/raycast,
// InstancedMesh matrices/colors/morphTexture/bounds/raycast/dispose, copy/clone/toJSON, console warnings,
// JS subclasses, prototype patching, class shapes, arities, and own-property descriptors.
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

// Builds a unit-ish box-like multi-triangle BufferGeometry (without BoxGeometry, which lives in geometries/).
const makeTriGeom = (L, { indexed = true, withUV = true, withUV1 = false, withNormal = true, withMorphs = false, morphRelative = false, withGroups = false, withSkin = false, interleaved = false, normalized = false } = {}) => {
  const g = new L.BufferGeometry();
  // 8 vertices of a cube [-0.5, 0.5]^3 + 12 triangles (2 per face)
  const verts = [
    -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5,  0.5,  0.5, -0.5,  0.5,  0.5,
    -0.5, -0.5, -0.5,  0.5, -0.5, -0.5,  0.5,  0.5, -0.5, -0.5,  0.5, -0.5,
  ];
  const idx = [
    0, 1, 2,  0, 2, 3, // +Z
    5, 4, 7,  5, 7, 6, // -Z
    1, 5, 6,  1, 6, 2, // +X
    4, 0, 3,  4, 3, 7, // -X
    3, 2, 6,  3, 6, 7, // +Y
    4, 5, 1,  4, 1, 0, // -Y
  ];
  const uvs = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
  const uv1s = [0.1, 0.2, 0.9, 0.2, 0.9, 0.8, 0.1, 0.8, 0.2, 0.1, 0.8, 0.1, 0.8, 0.9, 0.2, 0.9];
  const norms = [
    -0.577, -0.577,  0.577,  0.577, -0.577,  0.577,  0.577,  0.577,  0.577, -0.577,  0.577,  0.577,
    -0.577, -0.577, -0.577,  0.577, -0.577, -0.577,  0.577,  0.577, -0.577, -0.577,  0.577, -0.577,
  ];

  let posData, uvData, uv1Data, normData, vCount;
  if (indexed) {
    posData = verts;
    uvData = uvs;
    uv1Data = uv1s;
    normData = norms;
    vCount = 8;
    g.setIndex(idx);
  } else {
    posData = []; uvData = []; uv1Data = []; normData = [];
    for (const vi of idx) {
      posData.push(verts[vi * 3], verts[vi * 3 + 1], verts[vi * 3 + 2]);
      uvData.push(uvs[vi * 2], uvs[vi * 2 + 1]);
      uv1Data.push(uv1s[vi * 2], uv1s[vi * 2 + 1]);
      normData.push(norms[vi * 3], norms[vi * 3 + 1], norms[vi * 3 + 2]);
    }
    vCount = idx.length;
  }

  if (interleaved) {
    const stride = 5;
    const buf = new Float32Array(vCount * stride);
    for (let i = 0; i < vCount; i++) {
      buf[i * stride] = posData[i * 3];
      buf[i * stride + 1] = posData[i * 3 + 1];
      buf[i * stride + 2] = posData[i * 3 + 2];
      buf[i * stride + 3] = uvData[i * 2];
      buf[i * stride + 4] = uvData[i * 2 + 1];
    }
    const ib = new L.InterleavedBuffer(buf, stride);
    g.setAttribute('position', new L.InterleavedBufferAttribute(ib, 3, 0, false));
    if (withUV) g.setAttribute('uv', new L.InterleavedBufferAttribute(ib, 2, 3, false));
  } else if (normalized) {
    const arr = new Int16Array(posData.length);
    for (let i = 0; i < posData.length; i++) arr[i] = Math.round(posData[i] * 32767);
    g.setAttribute('position', new L.BufferAttribute(arr, 3, true));
    if (withUV) g.setAttribute('uv', new L.Float32BufferAttribute(uvData, 2));
  } else {
    g.setAttribute('position', new L.Float32BufferAttribute(posData, 3));
    if (withUV) g.setAttribute('uv', new L.Float32BufferAttribute(uvData, 2));
  }

  if (withUV1) g.setAttribute('uv1', new L.Float32BufferAttribute(uv1Data, 2));
  if (withNormal) g.setAttribute('normal', new L.Float32BufferAttribute(normData, 3));

  if (withGroups) {
    g.addGroup(0, 12, 0);
    g.addGroup(12, 12, 1);
    g.addGroup(24, 12, 2);
  }

  if (withMorphs) {
    const m0 = new L.Float32BufferAttribute(posData.map((v, i) => v + ((i % 3 === 0) ? 0.4 : -0.2)), 3);
    m0.name = 'expand';
    const m1 = new L.Float32BufferAttribute(posData.map((v, i) => v * 1.5 + ((i % 3 === 1) ? 0.3 : 0)), 3);
    // intentionally unnamed to test fallback String(m)
    const m2 = new L.Float32BufferAttribute(posData.map((v) => -v * 0.5), 3);
    m2.name = '';
    g.morphAttributes.position = [m0, m1, m2];
    g.morphTargetsRelative = morphRelative;
  }

  if (withSkin) {
    const skinIndices = [];
    const skinWeights = [];
    for (let i = 0; i < vCount; i++) {
      const y = posData[i * 3 + 1];
      if (y < 0) {
        skinIndices.push(0, 1, 2, 0);
        skinWeights.push(0.7, 0.25, 0.05, 0.0);
      } else {
        skinIndices.push(1, 2, 0, 2);
        skinWeights.push(0.5, 0.35, 0.1, 0.05);
      }
    }
    g.setAttribute('skinIndex', new L.Uint16BufferAttribute(skinIndices, 4));
    g.setAttribute('skinWeight', new L.Float32BufferAttribute(skinWeights, 4));
  }

  return g;
};

const snapHit = (h, objs) => {
  const out = {
    keys: Object.keys(h),
    distance: h.distance,
    point: h.point.toArray(),
    objectIdx: objs ? objs.indexOf(h.object) : h.object?.type,
    faceKeys: h.face ? Object.keys(h.face) : null,
    face: h.face ? [h.face.a, h.face.b, h.face.c, h.face.normal.toArray(), h.face.materialIndex] : null,
    barycoord: h.barycoord ? h.barycoord.toArray() : null,
    faceIndex: h.faceIndex,
    instanceId: h.instanceId,
  };
  if ('uv' in h) out.uv = h.uv.toArray();
  if ('uv1' in h) out.uv1 = h.uv1.toArray();
  if ('normal' in h) out.normal = h.normal.toArray();
  return out;
};

const stripJSON = (j) => {
  const seen = new Map();
  return JSON.parse(JSON.stringify(j).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, (m) => {
    if (!seen.has(m)) seen.set(m, `u${seen.size}`);
    return seen.get(m);
  }));
};

// ============================================================================
// 1. Mesh (differential + JS subclass + raycast variants + morph targets + frustum)
// ============================================================================
const makeMeshLib = (M) => {
  class SubMesh extends M.Mesh {
    constructor(g, m) { super(g, m); this.vCalls = 0; }
    getVertexPosition(i, target) {
      this.vCalls++;
      super.getVertexPosition(i, target);
      target.x += 0.125;
      return target;
    }
  }
  return { ...M, SubMesh };
};
const UM = makeMeshLib(up), LM = makeMeshLib(lil);

const meshSnapshot = (s) => s.meshes.map((m) => [
  Object.keys(m), m.type, m.isMesh, m.count, m.vCalls,
  m.morphTargetDictionary, m.morphTargetInfluences,
  Array.isArray(m.material) ? m.material.map((x) => x?.side) : m.material?.side,
  m.position.toArray(), m.quaternion.toArray(), m.scale.toArray(),
  Array.from(m.matrixWorld.elements),
  m.geometry.boundingBox ? [m.geometry.boundingBox.min.toArray(), m.geometry.boundingBox.max.toArray()] : null,
  m.geometry.boundingSphere ? [m.geometry.boundingSphere.center.toArray(), m.geometry.boundingSphere.radius] : null,
]);

const meshOps = [
  { name: 'construct', run: (L, s, r) => {
    const mode = r.int(7);
    let m;
    if (mode === 0) m = new L.Mesh();
    else if (mode === 1) m = new L.Mesh(makeTriGeom(L, { indexed: true, withUV: true, withUV1: true, withNormal: true }));
    else if (mode === 2) m = new L.Mesh(makeTriGeom(L, { indexed: false, withGroups: true, withUV: true, withNormal: true }), [
      new L.MeshBasicMaterial({ side: L.FrontSide }),
      new L.MeshBasicMaterial({ side: L.BackSide }),
      new L.MeshBasicMaterial({ side: L.DoubleSide }),
    ]);
    else if (mode === 3) m = new L.Mesh(makeTriGeom(L, { indexed: r.next() < 0.5, withMorphs: true, morphRelative: r.next() < 0.5 }));
    else if (mode === 4) m = new L.Mesh(makeTriGeom(L, { indexed: r.next() < 0.5, interleaved: true, withUV: true, withNormal: false }));
    else if (mode === 5) m = new L.Mesh(makeTriGeom(L, { indexed: r.next() < 0.5, normalized: true, withUV: false, withNormal: true }));
    else m = new L.SubMesh(makeTriGeom(L, { indexed: true, withMorphs: true }));
    m.name = 'm' + s.meshes.length;
    s.meshes.push(m);
    return [m.type, m.isMesh, m instanceof L.Object3D, m.morphTargetDictionary, m.morphTargetInfluences];
  } },
  { name: 'transform', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    m.position.set((r.next() - 0.5) * 4, (r.next() - 0.5) * 4, (r.next() - 0.5) * 4);
    m.quaternion.setFromAxisAngle(new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.next() * 6);
    m.scale.set(r.pick([1, 2, -1, 0.5]), r.pick([1, 1.5, -0.5]), r.pick([1, 2, 0.25]));
    m.updateMatrixWorld(true);
  } },
  { name: 'morph', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    if (m.morphTargetInfluences) {
      for (let i = 0; i < m.morphTargetInfluences.length; i++) {
        m.morphTargetInfluences[i] = r.pick([0, -0, 0.25, 0.75, -0.5, 1]);
      }
    } else if (r.next() < 0.3) {
      m.geometry.morphAttributes.position = [new L.Float32BufferAttribute(new Float32Array(24), 3)];
      m.updateMorphTargets();
    }
    return [m.morphTargetDictionary, m.morphTargetInfluences];
  } },
  { name: 'getVertexPosition', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    const pos = m.geometry.attributes.position;
    if (!pos) return 'no-pos';
    const idx = r.int(pos.count);
    const v = new L.Vector3();
    const ret = m.getVertexPosition(idx, v);
    return [ret === v, v.toArray()];
  } },
  { name: 'drawRange_bounds', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    if (!m.geometry.attributes.position) return 'empty';
    const mode = r.int(4);
    if (mode === 0) m.geometry.setDrawRange(0, Infinity);
    else if (mode === 1) m.geometry.setDrawRange(r.pick([0, 3, 6, 12]), r.pick([6, 12, 24, Infinity]));
    else if (mode === 2) m.geometry.computeBoundingBox();
    else m.geometry.boundingBox = null;
  } },
  { name: 'raycast', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    if (!m.geometry.attributes.position && r.next() < 0.5) return 'skip-empty';
    const target = m.position.clone().add(new L.Vector3((r.next() - 0.5) * 0.8, (r.next() - 0.5) * 0.8, (r.next() - 0.5) * 0.8));
    const dir = new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
    const origin = target.clone().addScaledVector(dir, -r.pick([0.2, 2, 5, 10]));
    const rc = new L.Raycaster(origin, dir, r.pick([0, 0.5, 4]), r.pick([Infinity, 3, 20]));
    const hits = [];
    m.raycast(rc, hits);
    return hits.map((h) => snapHit(h, s.meshes));
  } },
  { name: 'intersectsFrustum', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    const cam = new L.PerspectiveCamera(60, 1, 0.1, 100);
    cam.position.set((r.next() - 0.5) * 10, 0, 5);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const f = new L.Frustum().setFromProjectionMatrix(new L.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const fa = new L.FrustumArray().setFromArrayCamera(new L.ArrayCamera([cam]));
    return [m.intersectsFrustum(f), m.intersectsFrustum(fa)];
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const a = r.pick(s.meshes), b = r.pick(s.meshes);
    if (a !== b) {
      const ret = a.copy(b, r.pick([undefined, true, false]));
      const c = a.clone(r.pick([undefined, true, false]));
      return [
        ret === a, c.constructor.name, Object.keys(c),
        c.geometry === a.geometry,
        Array.isArray(a.material) ? (c.material !== a.material && c.material.length === a.material.length) : c.material === a.material,
        c.morphTargetInfluences, c.morphTargetDictionary, c.count,
      ];
    }
    return 'same';
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const m = r.pick(s.meshes);
    return stripJSON(m.toJSON(r.pick([undefined, 'x'])), new Map());
  } },
];

const nMesh = differential({
  title: 'Mesh', upstream: UM, threelil: LM, ops: meshOps, sequences: 600, length: 14,
  setup: (L) => {
    const m0 = new L.Mesh(makeTriGeom(L, { indexed: true, withUV: true, withUV1: true, withNormal: true }));
    const m1 = new L.Mesh(makeTriGeom(L, { indexed: false, withGroups: true, withMorphs: true }), [
      new L.MeshBasicMaterial({ side: L.FrontSide }),
      new L.MeshBasicMaterial({ side: L.BackSide }),
      new L.MeshBasicMaterial({ side: L.DoubleSide }),
    ]);
    m0.name = 'init0'; m1.name = 'init1';
    const s = { meshes: [m0, m1] };
    Object.defineProperty(s, 'objects', { get: () => meshSnapshot(s) });
    return s;
  },
});

// Deterministic Mesh edge cases: raycast/range (all upstream Mesh.tests.js cases), material=undefined,
// non-indexed without position, NaN drawRange with undefined groupMaterial, FP16 attributes, prototype patches.
{
  const runMeshEdge = (M) => {
    const out = [];
    // 1. Upstream Mesh.tests.js raycast/range scenarios
    const g = makeTriGeom(M, { indexed: true, withUV: true, withUV1: true, withNormal: true });
    const mat = new M.MeshBasicMaterial({ side: M.DoubleSide });
    const mesh = new M.Mesh(g, mat);
    const rc = new M.Raycaster();
    rc.ray.origin.set(0, 0, 0);
    rc.ray.direction.set(1, 0, 0);
    rc.near = 100;
    rc.far = 200;
    for (const [px, sy] of [[150, 1], [100, 1], [200, 1], [150, 9999], [-9999, 1], [9999, 1]]) {
      mesh.matrixWorld.identity();
      mesh.position.set(px, 0, 0);
      mesh.scale.set(1, sy, 1);
      mesh.updateMatrixWorld(true);
      const hits = [];
      mesh.raycast(rc, hits);
      out.push(hits.map((h) => snapHit(h, [mesh])));
    }

    // 2. material === undefined early return
    const mUndef = new M.Mesh(g, undefined);
    mUndef.material = undefined;
    const hUndef = [];
    mUndef.raycast(new M.Raycaster(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1)), hUndef);
    out.push(hUndef.length);

    // 3. index === null && position === undefined
    const mEmpty = new M.Mesh(new M.BufferGeometry(), mat);
    const hEmpty = [];
    mEmpty._computeIntersections(rc, hEmpty, new M.Ray(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1)));
    out.push(hEmpty.length);

    // 4. NaN drawRange with missing groupMaterial must NOT throw
    const gNaN = makeTriGeom(M, { indexed: true, withGroups: true });
    gNaN.setDrawRange(NaN, 12);
    const mNaN = new M.Mesh(gNaN, [mat]); // group 1 & 2 have undefined material
    const hNaN = [];
    mNaN.raycast(new M.Raycaster(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1)), hNaN);
    out.push(hNaN.length);

    // 5. Float16BufferAttribute position
    const gFP16 = new M.BufferGeometry();
    gFP16.setAttribute('position', new M.Float16BufferAttribute([0x0000, 0x0000, 0x0000, 0x3c00, 0x0000, 0x0000, 0x0000, 0x3c00, 0x0000], 3));
    const mFP16 = new M.Mesh(gFP16, new M.MeshBasicMaterial({ side: M.DoubleSide }));
    const hFP16 = [];
    mFP16.raycast(new M.Raycaster(new M.Vector3(0.25, 0.25, 2), new M.Vector3(0, 0, -1)), hFP16);
    out.push(hFP16.map((h) => snapHit(h, [mFP16])));

    // 6. Patched Mesh.prototype.getVertexPosition bypasses fast path
    const origGetVP = M.Mesh.prototype.getVertexPosition;
    let patchHits = 0;
    M.Mesh.prototype.getVertexPosition = function (i, t) { patchHits++; return origGetVP.call(this, i, t); };
    try {
      const mPatch = new M.Mesh(makeTriGeom(M, { indexed: true }), new M.MeshBasicMaterial({ side: M.DoubleSide }));
      const hPatch = [];
      mPatch.raycast(new M.Raycaster(new M.Vector3(0.1, 0.1, 2), new M.Vector3(0, 0, -1)), hPatch);
      out.push(patchHits, hPatch.map((h) => snapHit(h, [mPatch])));
    } finally {
      M.Mesh.prototype.getVertexPosition = origGetVP;
    }

    // 7. Box3.setFromObject(mesh, precise = true)
    const mPrec = new M.Mesh(makeTriGeom(M, { indexed: true, withMorphs: true }));
    mPrec.morphTargetInfluences[0] = 0.5;
    mPrec.position.set(1, 2, 3);
    mPrec.updateMatrixWorld(true);
    const bPrec = new M.Box3().setFromObject(mPrec, true);
    out.push([bPrec.min.toArray(), bPrec.max.toArray()]);

    return out;
  };
  assertSame(runMeshEdge(up), runMeshEdge(lil), 'Mesh edge cases');
}

// ============================================================================
// 2. SkinnedMesh (differential + Vector3/Vector4 applyBoneTransform + warnings + raycast)
// ============================================================================
const makeSkinnedLib = (M) => {
  class SubSkinnedMesh extends M.SkinnedMesh {
    constructor(g, m) { super(g, m); this.boneCalls = 0; }
    applyBoneTransform(index, target) {
      this.boneCalls++;
      return super.applyBoneTransform(index, target);
    }
  }
  return { ...M, SubSkinnedMesh };
};
const US = makeSkinnedLib(up), LS = makeSkinnedLib(lil);

const makeBoundSkinned = (L, r, { sub = false, withMorphs = false, bindMode = L.AttachedBindMode, customBind = false } = {}) => {
  const g = makeTriGeom(L, { indexed: true, withUV: true, withNormal: true, withSkin: true, withMorphs });
  const mat = new L.MeshBasicMaterial({ side: L.DoubleSide });
  const sm = sub ? new L.SubSkinnedMesh(g, mat) : new L.SkinnedMesh(g, mat);
  sm.bindMode = bindMode;
  const b0 = new L.Bone(), b1 = new L.Bone(), b2 = new L.Bone();
  b0.name = 'root'; b1.name = 'mid'; b2.name = 'tip';
  b0.position.set(0, -0.5, 0);
  b1.position.set(0, 0.5, 0);
  b2.position.set(0, 0.5, 0);
  b0.add(b1); b1.add(b2);
  sm.add(b0);
  sm.position.set((r.next() - 0.5) * 2, (r.next() - 0.5) * 2, (r.next() - 0.5) * 2);
  sm.updateMatrixWorld(true);
  const skel = new L.Skeleton([b0, b1, b2]);
  if (customBind) {
    const bm = new L.Matrix4().compose(
      new L.Vector3(0.2, -0.3, 0.4),
      new L.Quaternion().setFromAxisAngle(new L.Vector3(0, 1, 0), 0.3),
      new L.Vector3(1.1, 0.9, 1.0),
    );
    sm.bind(skel, bm);
  } else {
    sm.bind(skel);
  }
  return { sm, skel, bones: [b0, b1, b2] };
};

const skinnedSnap = (s) => {
  const sm = s.sm;
  return [
    Object.keys(sm), sm.type, sm.isSkinnedMesh, sm.isMesh, sm.bindMode, sm.boneCalls,
    Array.from(sm.bindMatrix.elements), Array.from(sm.bindMatrixInverse.elements),
    Array.from(sm.matrixWorld.elements),
    sm.boundingBox ? [sm.boundingBox.min.toArray(), sm.boundingBox.max.toArray()] : null,
    sm.boundingSphere ? [sm.boundingSphere.center.toArray(), sm.boundingSphere.radius] : null,
    Array.from(sm.geometry.attributes.skinWeight.array),
    s.console,
  ];
};

const skinnedOps = [
  { name: 'moveBones', run: (L, s, r) => {
    for (const b of s.bones) {
      b.position.x += (r.next() - 0.5) * 0.4;
      b.rotation.set((r.next() - 0.5) * 1.2, (r.next() - 0.5) * 1.2, (r.next() - 0.5) * 1.2);
    }
    s.sm.position.set((r.next() - 0.5) * 2, (r.next() - 0.5) * 2, (r.next() - 0.5) * 2);
    s.sm.updateMatrixWorld(r.pick([true, false]));
  } },
  { name: 'bindMode', run: (L, s, r) => {
    s.sm.bindMode = r.pick([L.AttachedBindMode, L.DetachedBindMode, 'invalidMode']);
    s.sm.updateMatrixWorld(true);
    if (s.sm.bindMode === 'invalidMode') s.sm.bindMode = L.AttachedBindMode;
  } },
  { name: 'bind', run: (L, s, r) => {
    if (r.next() < 0.5) {
      s.sm.bind(s.skel);
    } else {
      const m = new L.Matrix4().makeTranslation(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5);
      s.sm.bind(s.skel, m);
    }
  } },
  { name: 'pose', run: (L, s) => { s.sm.pose(); s.sm.updateMatrixWorld(true); } },
  { name: 'normalizeSkinWeights', run: (L, s, r) => {
    const sw = s.sm.geometry.attributes.skinWeight;
    const i = r.int(sw.count);
    const mode = r.int(4);
    if (mode === 0) sw.setXYZW(i, 2, 3, 1, 4);
    else if (mode === 1) sw.setXYZW(i, 0, -0, 0, -0);
    else if (mode === 2) sw.setXYZW(i, -0.5, 0.5, 0.25, -0.25);
    else sw.setXYZW(i, NaN, 1, 0, 0);
    s.sm.normalizeSkinWeights();
    // restore finite weights if NaN was injected so subsequent bounds stay clean
    if (mode === 3) sw.setXYZW(i, 0.5, 0.5, 0, 0);
  } },
  { name: 'applyBoneTransform', run: (L, s, r) => {
    const idx = r.int(s.sm.geometry.attributes.position.count);
    if (r.next() < 0.5) {
      const v3 = new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5);
      const ret = s.sm.applyBoneTransform(idx, v3);
      return [ret === v3, v3.toArray()];
    } else {
      const v4 = new L.Vector4(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.pick([0, 1, 2.5, -0]));
      const ret = s.sm.applyBoneTransform(idx, v4);
      return [ret === v4, v4.toArray()];
    }
  } },
  { name: 'getVertexPosition', run: (L, s, r) => {
    const idx = r.int(s.sm.geometry.attributes.position.count);
    if (s.sm.morphTargetInfluences) s.sm.morphTargetInfluences[0] = r.pick([0, 0.5, -0.25]);
    const v = new L.Vector3();
    const ret = s.sm.getVertexPosition(idx, v);
    return [ret === v, v.toArray()];
  } },
  { name: 'bounds', run: (L, s, r) => {
    if (r.next() < 0.5) s.sm.computeBoundingBox();
    else s.sm.computeBoundingSphere();
  } },
  { name: 'raycast', run: (L, s, r) => {
    s.sm.computeBoundingSphere();
    if (r.next() < 0.5) s.sm.computeBoundingBox();
    else s.sm.boundingBox = null;
    const center = s.sm.boundingSphere.center.clone().applyMatrix4(s.sm.matrixWorld);
    const dir = new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
    const origin = center.clone().addScaledVector(dir, -4);
    const rc = new L.Raycaster(origin, dir);
    const hits = [];
    s.sm.raycast(rc, hits);
    return hits.map((h) => snapHit(h, [s.sm]));
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const c = s.sm.clone(r.pick([undefined, true, false]));
    const d = new L.SkinnedMesh().copy(s.sm, false);
    return [
      c.constructor.name, Object.keys(c), c.bindMode, c.skeleton === s.sm.skeleton,
      Array.from(c.bindMatrix.elements), Array.from(c.bindMatrixInverse.elements),
      c.boundingBox ? [c.boundingBox !== s.sm.boundingBox, c.boundingBox.min.toArray(), c.boundingBox.max.toArray()] : null,
      c.boundingSphere ? [c.boundingSphere !== s.sm.boundingSphere, c.boundingSphere.center.toArray(), c.boundingSphere.radius] : null,
      d.skeleton === s.sm.skeleton, d.bindMode,
    ];
  } },
  { name: 'toJSON', run: (L, s) => stripJSON(s.sm.toJSON(), new Map()) },
];

for (const op of skinnedOps) {
  const run = op.run;
  op.run = (L, s, r) => con.run(s.console, () => run(L, s, r));
}

const nSkinned = differential({
  title: 'SkinnedMesh', upstream: US, threelil: LS, ops: skinnedOps, sequences: 500, length: 14,
  setup: (L, r) => {
    const built = makeBoundSkinned(L, r, {
      sub: r.next() < 0.35,
      withMorphs: r.next() < 0.5,
      bindMode: r.pick([L.AttachedBindMode, L.DetachedBindMode]),
      customBind: r.next() < 0.5,
    });
    const s = { ...built, console: [] };
    Object.defineProperty(s, 'objects', { get: () => skinnedSnap(s) });
    return s;
  },
});

// SkinnedMesh setConsoleFunction warning check & material=undefined raycast
{
  const logsU = [], logsL = [];
  upSetConsole((...a) => logsU.push(a));
  lil.setConsoleFunction((...a) => logsL.push(a));
  const su = new up.SkinnedMesh(); su.bindMode = 'bogus'; su.updateMatrixWorld(true);
  const sl = new lil.SkinnedMesh(); sl.bindMode = 'bogus'; sl.updateMatrixWorld(true);
  upSetConsole(null);
  lil.setConsoleFunction(null);
  assertSame(logsU, logsL, 'SkinnedMesh setConsoleFunction warning');

  const runUndef = (M) => {
    const sm = new M.SkinnedMesh();
    sm.material = undefined;
    const h = [];
    sm.raycast(new M.Raycaster(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1)), h);
    return h.length;
  };
  assertSame(runUndef(up), runUndef(lil), 'SkinnedMesh material=undefined raycast');
}

// ============================================================================
// 3. InstancedMesh (differential + colors + morphTexture + bounds + raycast + dispose)
// ============================================================================
const makeInstLib = (M) => {
  class SubInstancedMesh extends M.InstancedMesh {
    constructor(g, m, c) {
      super(g, m, c);
      this.setCalls = (this.setCalls ?? 0);
      this.getCalls = (this.getCalls ?? 0);
    }
    setMatrixAt(i, mat) { this.setCalls = (this.setCalls ?? 0) + 1; return super.setMatrixAt(i, mat); }
    getMatrixAt(i, mat) { this.getCalls = (this.getCalls ?? 0) + 1; return super.getMatrixAt(i, mat); }
  }
  return { ...M, SubInstancedMesh };
};
const UI = makeInstLib(up), LI = makeInstLib(lil);

const instSnap = (s) => {
  const im = s.im;
  return [
    Object.keys(im), im.type, im.isInstancedMesh, im.isMesh, im.count,
    im.morphTargetDictionary, im.morphTargetInfluences,
    im.setCalls, im.getCalls,
    im.instanceMatrix.count, Array.from(im.instanceMatrix.array),
    im.instanceColor ? [im.instanceColor.count, Array.from(im.instanceColor.array)] : null,
    im.morphTexture ? [
      im.morphTexture.isDataTexture, im.morphTexture.image.width, im.morphTexture.image.height,
      im.morphTexture.format, im.morphTexture.type, Array.from(im.morphTexture.source.data.data),
    ] : null,
    im.boundingBox ? [im.boundingBox.min.toArray(), im.boundingBox.max.toArray()] : null,
    im.boundingSphere ? [im.boundingSphere.center.toArray(), im.boundingSphere.radius] : null,
    s.events,
  ];
};

const instOps = [
  { name: 'setMatrixAt', run: (L, s, r) => {
    if (s.maxCount === 0) return 'empty';
    const idx = r.int(s.maxCount);
    const m = new L.Matrix4().compose(
      new L.Vector3((r.next() - 0.5) * 10, (r.next() - 0.5) * 10, (r.next() - 0.5) * 10),
      new L.Quaternion().setFromAxisAngle(new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize(), r.next() * 6),
      new L.Vector3(0.5 + r.next(), 0.5 + r.next(), 0.5 + r.next()),
    );
    const ret = s.im.setMatrixAt(idx, m);
    const out = new L.Matrix4();
    const got = s.im.getMatrixAt(idx, out);
    return [ret === s.im, got === out, Array.from(out.elements)];
  } },
  { name: 'setColorAt', run: (L, s, r) => {
    if (s.maxCount === 0) return 'empty';
    const idx = r.int(s.maxCount);
    const c = new L.Color(r.next(), r.next(), r.next());
    const hadColor = s.im.instanceColor !== null;
    const ret = s.im.setColorAt(idx, c);
    if (!hadColor && s.im.instanceColor !== null) {
      s.im.instanceColor.addEventListener('dispose', () => s.events.push('dispose:instanceColor'));
    }
    const out = new L.Color();
    const got = s.im.getColorAt(idx, out);
    return [ret === s.im, got === out, out.toArray()];
  } },
  { name: 'getColorAt', run: (L, s, r) => {
    if (s.maxCount === 0) return 'empty';
    const out = new L.Color(0.2, 0.3, 0.4);
    const got = s.im.getColorAt(r.int(s.maxCount), out);
    return [got === out, out.toArray()];
  } },
  { name: 'setMorphAt_getMorphAt', run: (L, s, r) => {
    if (s.maxCount === 0 || s.im.count === 0) return 'empty';
    const idx = r.int(s.im.count);
    const hadTex = s.im.morphTexture !== null;
    const dummy = { morphTargetInfluences: [r.next() * 0.5, r.next() * 0.5, r.next() * 0.25] };
    const ret = s.im.setMorphAt(idx, dummy);
    if (!hadTex && s.im.morphTexture !== null) {
      s.im.morphTexture.addEventListener('dispose', () => s.events.push('dispose:morphTexture'));
    }
    const readBack = { morphTargetInfluences: [0, 0, 0] };
    s.im.getMorphAt(idx, readBack);
    return [ret === s.im, readBack.morphTargetInfluences];
  } },
  { name: 'adjustCount', run: (L, s, r) => {
    if (s.im.morphTexture === null) {
      s.im.count = r.int(s.maxCount + 1);
    }
    return s.im.count;
  } },
  { name: 'bounds', run: (L, s, r) => {
    if (r.next() < 0.5) s.im.computeBoundingBox();
    else s.im.computeBoundingSphere();
  } },
  { name: 'raycast', run: (L, s, r) => {
    s.im.position.set((r.next() - 0.5) * 2, (r.next() - 0.5) * 2, (r.next() - 0.5) * 2);
    s.im.updateMatrixWorld(true);
    s.im.computeBoundingSphere();
    const targetIdx = s.im.count > 0 ? r.int(s.im.count) : 0;
    const mat = new L.Matrix4();
    if (s.im.count > 0) s.im.getMatrixAt(targetIdx, mat);
    mat.premultiply(s.im.matrixWorld);
    const center = new L.Vector3().setFromMatrixPosition(mat);
    const dir = new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
    const origin = center.clone().addScaledVector(dir, -8);
    const rc = new L.Raycaster(origin, dir);
    const hits = [];
    s.im.raycast(rc, hits);
    return hits.map((h) => snapHit(h, [s.im]));
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const c = new L.InstancedMesh(s.im.geometry, s.im.material, s.maxCount).copy(s.im, r.pick([undefined, true, false]));
    return [
      c.constructor.name, Object.keys(c), c.count,
      Array.from(c.instanceMatrix.array),
      c.instanceColor ? [c.instanceColor !== s.im.instanceColor, Array.from(c.instanceColor.array)] : null,
      c.morphTexture ? [c.morphTexture !== s.im.morphTexture, Array.from(c.morphTexture.source.data.data)] : null,
      c.boundingBox ? [c.boundingBox !== s.im.boundingBox, c.boundingBox.min.toArray(), c.boundingBox.max.toArray()] : null,
      c.boundingSphere ? [c.boundingSphere !== s.im.boundingSphere, c.boundingSphere.center.toArray(), c.boundingSphere.radius] : null,
    ];
  } },
  { name: 'dispose', run: (L, s) => {
    s.im.dispose();
    return s.im.morphTexture === null;
  } },
  { name: 'toJSON', run: (L, s) => stripJSON(s.im.toJSON(), new Map()) },
];

const nInst = differential({
  title: 'InstancedMesh', upstream: UI, threelil: LI, ops: instOps, sequences: 500, length: 14,
  setup: (L, r) => {
    const maxCount = r.pick([0, 1, 3, 5]);
    const g = makeTriGeom(L, { indexed: true, withUV: true, withNormal: true, withMorphs: true, morphRelative: r.next() < 0.5 });
    const mat = new L.MeshBasicMaterial({ side: L.DoubleSide });
    const im = r.next() < 0.35 ? new L.SubInstancedMesh(g, mat, maxCount) : new L.InstancedMesh(g, mat, maxCount);
    const events = [];
    im.addEventListener('dispose', () => events.push('dispose:self'));
    im.instanceMatrix.addEventListener('dispose', () => events.push('dispose:instanceMatrix'));
    const s = { im, maxCount, events };
    Object.defineProperty(s, 'objects', { get: () => instSnap(s) });
    return s;
  },
});

// Deterministic InstancedMesh edge cases:
// - no-arg new InstancedMesh() & dispose()
// - float count (2.5)
// - Mesh.prototype.raycast patch (three-mesh-bvh pattern) invoked by InstancedMesh.raycast
// - material === undefined early return
// - Raycaster.intersectObject sorting multiple instance hits
// - Frustum.intersectsObject & Box3.setFromObject
{
  const runInstEdge = (M) => {
    const out = [];
    const bare = new M.InstancedMesh();
    out.push([bare.count, bare.instanceMatrix.count, bare.instanceMatrix.array.length, bare.isInstancedMesh]);
    bare.dispose();

    const frac = new M.InstancedMesh(makeTriGeom(M), new M.MeshBasicMaterial(), 2.5);
    out.push([frac.count, frac.instanceMatrix.array.length, Array.from(frac.instanceMatrix.array)]);

    // Multi-instance raycast + Raycaster sorting + Mesh.prototype.raycast patching
    const g = makeTriGeom(M, { indexed: true, withUV: true, withNormal: true });
    const mat = new M.MeshBasicMaterial({ side: M.DoubleSide });
    const im = new M.InstancedMesh(g, mat, 3);
    im.setMatrixAt(0, new M.Matrix4().makeTranslation(0, 0, -10));
    im.setMatrixAt(1, new M.Matrix4().makeTranslation(0, 0, -2));
    im.setMatrixAt(2, new M.Matrix4().makeTranslation(0, 0, -6));
    im.updateMatrixWorld(true);
    const rc = new M.Raycaster(new M.Vector3(0.1, 0.1, 2), new M.Vector3(0, 0, -1));
    const sorted = rc.intersectObject(im);
    out.push(sorted.map((h) => snapHit(h, [im])));

    // Patch Mesh.prototype.raycast (three-mesh-bvh compatibility)
    const origRay = M.Mesh.prototype.raycast;
    const seen = [];
    M.Mesh.prototype.raycast = function (r, hits) {
      seen.push([this instanceof M.Mesh, this.isMesh, this.isObject3D, this.geometry === im.geometry, this.material === im.material]);
      return origRay.call(this, r, hits);
    };
    try {
      const h = [];
      im.raycast(rc, h);
      out.push(seen, h.length);
    } finally {
      M.Mesh.prototype.raycast = origRay;
    }

    // material === undefined
    const imUndef = new M.InstancedMesh(g, mat, 2);
    imUndef.material = undefined;
    const hU = [];
    imUndef.raycast(rc, hU);
    out.push(hU.length);

    // Frustum & Box3
    const cam = new M.PerspectiveCamera(60, 1, 0.1, 50);
    cam.position.set(0, 0, 5);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const fr = new M.Frustum().setFromProjectionMatrix(new M.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const b3 = new M.Box3().setFromObject(im);
    out.push(im.intersectsFrustum(fr), b3.min.toArray(), b3.max.toArray());

    return out;
  };
  assertSame(runInstEdge(up), runInstEdge(lil), 'InstancedMesh edge cases');
}

// ============================================================================
// 4. Class shapes, arities, descriptors, prototype chains
// ============================================================================
shape('Mesh', up.Mesh, lil.Mesh);
shape('SkinnedMesh', up.SkinnedMesh, lil.SkinnedMesh);
shape('InstancedMesh', up.InstancedMesh, lil.InstancedMesh);
shape('InstancedMesh(3)', up.InstancedMesh, lil.InstancedMesh, (C) => new C(undefined, undefined, 3));

for (const name of ['Mesh', 'SkinnedMesh', 'InstancedMesh']) {
  assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own property descriptors`);
  assertSame(Object.getPrototypeOf(up[name]).name, Object.getPrototypeOf(lil[name]).name, `${name} static prototype`);
  assertSame(Object.getPrototypeOf(up[name].prototype).constructor.name, Object.getPrototypeOf(lil[name].prototype).constructor.name, `${name} prototype chain`);
}

// Explicit arity checks for every overridden/installed method
assertSame(up.Mesh.prototype.copy.length, lil.Mesh.prototype.copy.length, 'Mesh.prototype.copy.length');
assertSame(up.Mesh.prototype.intersectsFrustum.length, lil.Mesh.prototype.intersectsFrustum.length, 'Mesh.prototype.intersectsFrustum.length');
assertSame(up.Mesh.prototype.raycast.length, lil.Mesh.prototype.raycast.length, 'Mesh.prototype.raycast.length');
assertSame(up.Mesh.prototype._computeIntersections.length, lil.Mesh.prototype._computeIntersections.length, 'Mesh.prototype._computeIntersections.length');
assertSame(up.SkinnedMesh.prototype.copy.length, lil.SkinnedMesh.prototype.copy.length, 'SkinnedMesh.prototype.copy.length');
assertSame(up.SkinnedMesh.prototype.raycast.length, lil.SkinnedMesh.prototype.raycast.length, 'SkinnedMesh.prototype.raycast.length');
assertSame(up.InstancedMesh.prototype.copy.length, lil.InstancedMesh.prototype.copy.length, 'InstancedMesh.prototype.copy.length');
assertSame(up.InstancedMesh.prototype.raycast.length, lil.InstancedMesh.prototype.raycast.length, 'InstancedMesh.prototype.raycast.length');

con.restore();
console.log(`ObjectsMesh: ${nMesh + nSkinned + nInst} differential steps equal (Mesh ${nMesh}, SkinnedMesh ${nSkinned}, InstancedMesh ${nInst}), 3 class shapes equal`);
