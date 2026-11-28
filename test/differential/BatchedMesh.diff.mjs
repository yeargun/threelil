// BatchedMesh: differential verification against upstream (src/Three.Core.js) covering
// class shape/descriptors/arity/names, constructor variants (incl. 0-arg for clone),
// addGeometry/setGeometryAt/deleteGeometry/optimize (indexed, non-indexed, interleaved, mismatched typed arrays,
// reserved space, zero-fill, updateRanges, version bumps, ascending ID reuse),
// addInstance/deleteInstance/setMatrixAt/getMatrixAt/setColorAt/getColorAt (Color & Vector4)/
// setVisibleAt/getVisibleAt/setGeometryIdAt/getGeometryIdAt/getGeometryRangeAt,
// getters (maxInstanceCount, instanceCount, unusedVertexCount, unusedIndexCount),
// getBoundingBoxAt/getBoundingSphereAt/computeBoundingBox/computeBoundingSphere,
// setInstanceCount & setGeometrySize (incl. Uint16 -> Uint32 transition at >65535 vertices and all error paths),
// _updateDrawParameters (multiDraw, merged, opaque/transparent sort, customSort, perObjectFrustumCulled,
// wireframe <=65535 & >65535, PerspectiveCamera & ArrayCamera, non-identity matrixWorld),
// onBeforeRender & onBeforeShadow (WebGL vs WebGPU), raycast (indexed, non-indexed, FrontSide/BackSide/DoubleSide,
// hidden/deleted instances, transforms), copy/clone/dispose/toJSON, JS subclassing, and randomized differential fuzzing.
import { differential, assertSame, rng } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const desc = (o) => Reflect.ownKeys(o).map((k) => {
  const p = Object.getOwnPropertyDescriptor(o, k);
  return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`;
}).join();

// Builds an indexed unit box (8 vertices, 36 indices) with position + normal + uv attributes
function makeBoxGeom(L, sx = 1, sy = 1, sz = 1, ox = 0, oy = 0, oz = 0, { indexed = true, extraAttr = false, withBounds = false } = {}) {
  const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
  const verts = [
    [-hx + ox, -hy + oy, -hz + oz],
    [ hx + ox, -hy + oy, -hz + oz],
    [ hx + ox,  hy + oy, -hz + oz],
    [-hx + ox,  hy + oy, -hz + oz],
    [-hx + ox, -hy + oy,  hz + oz],
    [ hx + ox, -hy + oy,  hz + oz],
    [ hx + ox,  hy + oy,  hz + oz],
    [-hx + ox,  hy + oy,  hz + oz],
  ];
  const idx = [
    4, 5, 6,  4, 6, 7, // +z
    1, 0, 3,  1, 3, 2, // -z
    5, 1, 2,  5, 2, 6, // +x
    0, 4, 7,  0, 7, 3, // -x
    7, 6, 2,  7, 2, 3, // +y
    0, 1, 5,  0, 5, 4, // -y
  ];
  const g = new L.BufferGeometry();
  if (indexed) {
    const pos = new Float32Array(verts.length * 3);
    const norm = new Float32Array(verts.length * 3);
    const uv = new Float32Array(verts.length * 2);
    for (let i = 0; i < verts.length; i++) {
      pos[i * 3] = verts[i][0]; pos[i * 3 + 1] = verts[i][1]; pos[i * 3 + 2] = verts[i][2];
      const len = Math.hypot(verts[i][0] - ox, verts[i][1] - oy, verts[i][2] - oz) || 1;
      norm[i * 3] = (verts[i][0] - ox) / len; norm[i * 3 + 1] = (verts[i][1] - oy) / len; norm[i * 3 + 2] = (verts[i][2] - oz) / len;
      uv[i * 2] = (i & 1); uv[i * 2 + 1] = ((i >> 1) & 1);
    }
    g.setAttribute('position', new L.BufferAttribute(pos, 3));
    g.setAttribute('normal', new L.BufferAttribute(norm, 3));
    g.setAttribute('uv', new L.BufferAttribute(uv, 2));
    g.setIndex(idx);
  } else {
    const pos = new Float32Array(idx.length * 3);
    const norm = new Float32Array(idx.length * 3);
    const uv = new Float32Array(idx.length * 2);
    for (let i = 0; i < idx.length; i++) {
      const v = verts[idx[i]];
      pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2];
      norm[i * 3] = 0; norm[i * 3 + 1] = 0; norm[i * 3 + 2] = 1;
      uv[i * 2] = (i % 3) * 0.5; uv[i * 2 + 1] = ((i + 1) % 3) * 0.5;
    }
    g.setAttribute('position', new L.BufferAttribute(pos, 3));
    g.setAttribute('normal', new L.BufferAttribute(norm, 3));
    g.setAttribute('uv', new L.BufferAttribute(uv, 2));
  }
  if (extraAttr) {
    const c = g.getAttribute('position').count;
    g.setAttribute('extra', new L.BufferAttribute(new Float32Array(c).fill(7), 1));
  }
  if (withBounds) {
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  return g;
}

function makeTriGeom(L, verts, { indexed = true, interleaved = false, float64 = false, withBounds = false } = {}) {
  const g = new L.BufferGeometry();
  const n = verts.length;
  if (interleaved) {
    // stride 5: xyz + uv
    const buf = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      buf[i * 5] = verts[i][0];
      buf[i * 5 + 1] = verts[i][1];
      buf[i * 5 + 2] = verts[i][2];
      buf[i * 5 + 3] = i * 0.25;
      buf[i * 5 + 4] = i * 0.5;
    }
    const ib = new L.InterleavedBuffer(buf, 5);
    g.setAttribute('position', new L.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('normal', new L.BufferAttribute(new Float32Array(n * 3).fill(0), 3));
    g.setAttribute('uv', new L.InterleavedBufferAttribute(ib, 2, 3));
  } else {
    const Arr = float64 ? Float64Array : Float32Array;
    const pos = new Arr(n * 3);
    const norm = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = verts[i][0]; pos[i * 3 + 1] = verts[i][1]; pos[i * 3 + 2] = verts[i][2];
      norm[i * 3 + 2] = 1;
      uv[i * 2] = i * 0.1; uv[i * 2 + 1] = i * 0.2;
    }
    g.setAttribute('position', new L.BufferAttribute(pos, 3));
    g.setAttribute('normal', new L.BufferAttribute(norm, 3));
    g.setAttribute('uv', new L.BufferAttribute(uv, 2));
  }
  if (indexed) {
    const idx = [];
    for (let i = 0; i < n; i++) idx.push(i);
    g.setIndex(idx);
  }
  if (withBounds) {
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  return g;
}

function snapBox(b) {
  return b === null ? null : [b.min.toArray(), b.max.toArray()];
}
function snapSphere(s) {
  return s === null ? null : [s.center.toArray(), s.radius];
}
function snapTex(t) {
  if (t === null) return null;
  return {
    width: t.image.width,
    height: t.image.height,
    format: t.format,
    type: t.type,
    colorSpace: t.colorSpace,
    version: t.version,
    dataType: t.image.data.constructor.name,
    data: Array.from(t.image.data),
  };
}
function snapGeom(g) {
  const attrs = {};
  for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k];
    attrs[k] = {
      itemSize: a.itemSize,
      count: a.count,
      normalized: a.normalized,
      version: a.version,
      updateRanges: a.updateRanges.map((u) => [u.start, u.count]),
      type: a.array.constructor.name,
      array: Array.from(a.array),
    };
  }
  return {
    index: g.index === null ? null : {
      count: g.index.count,
      version: g.index.version,
      updateRanges: g.index.updateRanges.map((u) => [u.start, u.count]),
      type: g.index.array.constructor.name,
      array: Array.from(g.index.array),
    },
    attributes: attrs,
  };
}
function snapBatch(bm) {
  return {
    keys: Object.keys(bm),
    type: bm.type,
    isBatchedMesh: bm.isBatchedMesh,
    isMesh: bm.isMesh,
    perObjectFrustumCulled: bm.perObjectFrustumCulled,
    sortObjects: bm.sortObjects,
    boundingBox: snapBox(bm.boundingBox),
    boundingSphere: snapSphere(bm.boundingSphere),
    maxInstanceCount: bm.maxInstanceCount,
    instanceCount: bm.instanceCount,
    unusedVertexCount: bm.unusedVertexCount,
    unusedIndexCount: bm.unusedIndexCount,
    _nextIndexStart: bm._nextIndexStart,
    _nextVertexStart: bm._nextVertexStart,
    _geometryCount: bm._geometryCount,
    _visibilityChanged: bm._visibilityChanged,
    _geometryInitialized: bm._geometryInitialized,
    _maxInstanceCount: bm._maxInstanceCount,
    _maxVertexCount: bm._maxVertexCount,
    _maxIndexCount: bm._maxIndexCount,
    _multiDrawCounts: Array.from(bm._multiDrawCounts),
    _multiDrawStarts: Array.from(bm._multiDrawStarts),
    _multiDrawCount: bm._multiDrawCount,
    _multiDrawBytesPerElement: bm._multiDrawBytesPerElement,
    _mergedDrawCounts: Array.from(bm._mergedDrawCounts),
    _mergedDrawStarts: Array.from(bm._mergedDrawStarts),
    _mergedDrawInstanceCounts: Array.from(bm._mergedDrawInstanceCounts),
    _mergedDrawCount: bm._mergedDrawCount,
    _availableInstanceIds: bm._availableInstanceIds.slice(),
    _availableGeometryIds: bm._availableGeometryIds.slice(),
    _instanceInfo: bm._instanceInfo.map((x) => ({ ...x })),
    _geometryInfo: bm._geometryInfo.map((g) => ({
      ...g,
      boundingBox: snapBox(g.boundingBox),
      boundingSphere: snapSphere(g.boundingSphere),
    })),
    _matricesTexture: snapTex(bm._matricesTexture),
    _indirectTexture: snapTex(bm._indirectTexture),
    _colorsTexture: snapTex(bm._colorsTexture),
    geometry: snapGeom(bm.geometry),
  };
}
function snapHits(hits, bm) {
  return hits.map((h) => ({
    sameObj: h.object === bm,
    batchId: h.batchId,
    distance: h.distance,
    point: h.point.toArray(),
    faceIndex: h.faceIndex,
    face: h.face ? { a: h.face.a, b: h.face.b, c: h.face.c, normal: h.face.normal.toArray(), materialIndex: h.face.materialIndex } : null,
    uv: h.uv ? h.uv.toArray() : null,
    normal: h.normal ? h.normal.toArray() : null,
    barycoord: h.barycoord ? h.barycoord.toArray() : null,
  }));
}
function stripJSON(j) {
  const seen = new Map();
  let next = 0;
  const mapId = (v) => {
    if (!seen.has(v)) seen.set(v, 'u' + (next++));
    return seen.get(v);
  };
  return JSON.parse(JSON.stringify(j, (k, v) => {
    if ((k === 'uuid' || k === 'geometry' || k === 'material' || k === 'image') && typeof v === 'string') return mapId(v);
    return v;
  }));
}

function assertThrowsSame(fnA, fnB, label) {
  let ea, eb;
  try { fnA(); } catch (e) { ea = e; }
  try { fnB(); } catch (e) { eb = e; }
  if (!ea || !eb) throw new Error(`${label}: expected both to throw (${ea} vs ${eb})`);
  assertSame([ea.constructor.name, ea.message], [eb.constructor.name, eb.message], `${label} error`);
}

// ============================================================================
// 1. Class shape, descriptors, names, arity, constructor variants
// ============================================================================
shape('BatchedMesh', up.BatchedMesh, lil.BatchedMesh, (C) => new C(4, 100));

for (const args of [[4, 100], [8, 200, 300], [0, 0], []]) {
  const a = new up.BatchedMesh(...args);
  const b = new lil.BatchedMesh(...args);
  assertSame(desc(a), desc(b), `BatchedMesh(${args.join(',')}) own descriptors`);
  assertSame(a instanceof up.Mesh && a instanceof up.Object3D && a instanceof up.EventDispatcher,
             b instanceof lil.Mesh && b instanceof lil.Object3D && b instanceof lil.EventDispatcher,
             `BatchedMesh(${args.join(',')}) instanceof`);
  assertSame(snapBatch(a), snapBatch(b), `BatchedMesh(${args.join(',')}) initial state`);
}

for (const k of ['maxInstanceCount', 'instanceCount', 'unusedVertexCount', 'unusedIndexCount']) {
  const da = Object.getOwnPropertyDescriptor(up.BatchedMesh.prototype, k);
  const db = Object.getOwnPropertyDescriptor(lil.BatchedMesh.prototype, k);
  assertSame(da.get.name, db.get.name, `getter ${k} name`);
}
for (const k of ['copy', 'raycast', 'dispose', 'onBeforeRender', 'onBeforeShadow']) {
  const da = Object.getOwnPropertyDescriptor(up.BatchedMesh.prototype, k);
  const db = Object.getOwnPropertyDescriptor(lil.BatchedMesh.prototype, k);
  assertSame(da.value.name, db.value.name, `method ${k} name`);
}

// ============================================================================
// 2. Upstream unit tests parity (setInstanceCount, setGeometrySize > 65535)
// ============================================================================
{
  const runUnit1 = (L) => {
    const box = makeBoxGeom(L);
    const mat = new L.MeshBasicMaterial({ color: 0x00ff00 });
    const bm = new L.BatchedMesh(4, 5000, 10000, mat);
    const gid = bm.addGeometry(box);
    const ids = [];
    for (let i = 0; i < 4; i++) ids.push(bm.addInstance(gid));
    bm.deleteInstance(ids[2]);
    bm.deleteInstance(ids[3]);
    bm.setInstanceCount(2);
    return [bm.instanceCount, bm.maxInstanceCount, snapBatch(bm)];
  };
  assertSame(runUnit1(up), runUnit1(lil), 'unit setInstanceCount');

  const runUnit2 = (L) => {
    const mat = new L.MeshBasicMaterial();
    const cam = new L.PerspectiveCamera();
    cam.updateMatrixWorld();
    const bm = new L.BatchedMesh(4, 1000, 2000, mat);
    bm.perObjectFrustumCulled = false;
    bm.sortObjects = false;
    bm.addGeometry(makeBoxGeom(L));
    const gid = bm.addGeometry(makeBoxGeom(L));
    bm.addInstance(gid);
    bm.onBeforeRender({}, null, cam, bm.geometry, mat);
    const before = { start0: bm._multiDrawStarts[0], bpe: bm._multiDrawBytesPerElement, idxType: bm.geometry.index.array.constructor.name };
    bm.setGeometrySize(70000, 2000);
    bm.onBeforeRender({}, null, cam, bm.geometry, mat);
    const range = bm.getGeometryRangeAt(gid);
    const after = { start0: bm._multiDrawStarts[0], expected: range.start * 4, bpe: bm._multiDrawBytesPerElement, idxType: bm.geometry.index.array.constructor.name };
    let errMsg = null;
    try { bm.setGeometrySize(10, 2000); } catch (e) { errMsg = e.message; }
    // Also test shrinking index below required
    let idxErrMsg = null;
    try { bm.setGeometrySize(70000, 10); } catch (e) { idxErrMsg = e.message; }
    // And setGeometrySize before _geometryInitialized
    const bmEmpty = new L.BatchedMesh(2, 100, 200, mat);
    bmEmpty.setGeometrySize(50, 100);
    return { before, after, errMsg, idxErrMsg, empty: snapBatch(bmEmpty) };
  };
  assertSame(runUnit2(up), runUnit2(lil), 'unit setGeometrySize > 65535');
}

// ============================================================================
// 3. Deterministic coverage of all features, edge cases, and error paths
// ============================================================================
{
  // 3a. Validation errors, interleaved + float64 copyAttributeData, reserved space, zero-fill, optimize
  const runGeomOps = (L) => {
    const out = {};
    const bm = new L.BatchedMesh(6, 60, 120, new L.MeshBasicMaterial());
    const g0 = makeBoxGeom(L, 1, 1, 1, 0, 0, 0, { indexed: true, extraAttr: false, withBounds: true });
    const g1 = makeTriGeom(L, [[0, 0, 0], [2, 0, 0], [0, 2, 0]], { indexed: true, interleaved: true });
    const g2 = makeTriGeom(L, [[1, 1, 1], [3, 1, 1], [1, 4, 1]], { indexed: true, float64: true });
    g2.setAttribute('extra', new L.BufferAttribute(new Float32Array(3).fill(7), 1)); // ignored extra attr on subsequent geometry

    const id0 = bm.addGeometry(g0, 12, 48); // extra reserved space -> zero-fill
    const id1 = bm.addGeometry(g1, 6, 9);
    const id2 = bm.addGeometry(g2);
    out.ids = [id0, id1, id2];
    out.rangesBefore = [bm.getGeometryRangeAt(id0), bm.getGeometryRangeAt(id1, {}), bm.getGeometryRangeAt(id2)];
    out.unusedBefore = [bm.unusedVertexCount, bm.unusedIndexCount];

    // Validation errors
    const gNoIdx = makeBoxGeom(L, 1, 1, 1, 0, 0, 0, { indexed: false });
    const gMissingAttr = new L.BufferGeometry();
    gMissingAttr.setAttribute('position', new L.BufferAttribute(new Float32Array(9), 3));
    gMissingAttr.setIndex([0, 1, 2]);
    const gBadItemSize = new L.BufferGeometry();
    gBadItemSize.setAttribute('position', new L.BufferAttribute(new Float32Array(12), 4));
    gBadItemSize.setAttribute('normal', new L.BufferAttribute(new Float32Array(9), 3));
    gBadItemSize.setAttribute('uv', new L.BufferAttribute(new Float32Array(6), 2));
    gBadItemSize.setIndex([0, 1, 2]);
    const gBadNorm = new L.BufferGeometry();
    gBadNorm.setAttribute('position', new L.BufferAttribute(new Float32Array(9), 3, true));
    gBadNorm.setAttribute('normal', new L.BufferAttribute(new Float32Array(9), 3));
    gBadNorm.setAttribute('uv', new L.BufferAttribute(new Float32Array(6), 2));
    gBadNorm.setIndex([0, 1, 2]);

    const errs = [];
    for (const fn of [
      () => bm.addGeometry(gNoIdx),
      () => bm.addGeometry(gMissingAttr),
      () => bm.addGeometry(gBadItemSize),
      () => bm.addGeometry(gBadNorm),
      () => bm.addGeometry(g2, 999, 10),
      () => bm.addGeometry(g2, 10, 999),
      () => bm.setGeometryAt(99, g2),
      () => bm.setGeometryAt(id1, g0), // g0 has 8 verts > reserved 6
      () => bm.validateGeometryId(-1),
      () => bm.validateGeometryId(99),
      () => bm.validateInstanceId(-1),
      () => bm.validateInstanceId(0),
    ]) {
      try { fn(); errs.push('no-throw'); } catch (e) { errs.push([e.constructor.name, e.message]); }
    }
    out.errs = errs;

    // Add instances, delete geometry id1 (and its instance), optimize, reuse geometry id
    const inst0 = bm.addInstance(id0);
    const inst1 = bm.addInstance(id1);
    const inst2 = bm.addInstance(id2);
    bm.setMatrixAt(inst0, new L.Matrix4().makeTranslation(1, 2, 3));
    bm.setMatrixAt(inst2, new L.Matrix4().makeTranslation(-4, 0, 5));
    bm.setColorAt(inst0, new L.Color(0.2, 0.4, 0.6));
    bm.setColorAt(inst2, new L.Vector4(0.1, 0.2, 0.3, 0.5));
    out.color0 = bm.getColorAt(inst0, new L.Color()).toArray();
    out.color2 = bm.getColorAt(inst2, new L.Vector4()).toArray();

    bm.deleteGeometry(id1);
    bm.deleteGeometry(id1); // deleting already-deleted is no-op
    bm.deleteGeometry(99); // out of range is no-op
    out.afterDeleteGeom = snapBatch(bm);

    bm.optimize();
    out.afterOptimize = snapBatch(bm);

    // Re-add geometry into freed id1 slot
    const idReused = bm.addGeometry(g1);
    out.idReused = idReused;
    // Re-add instance into freed inst1 slot -> color resets RGB to white
    const instReused = bm.addInstance(idReused);
    out.instReused = instReused;
    out.colorReused = bm.getColorAt(instReused, new L.Vector4()).toArray();

    // Bounding boxes & spheres
    out.bb0 = snapBox(bm.getBoundingBoxAt(id0, new L.Box3()));
    out.bs0 = snapSphere(bm.getBoundingSphereAt(id0, new L.Sphere()));
    out.bb2 = snapBox(bm.getBoundingBoxAt(id2, new L.Box3()));
    out.bs2 = snapSphere(bm.getBoundingSphereAt(id2, new L.Sphere()));
    out.bbOob = bm.getBoundingBoxAt(99, new L.Box3());
    out.bsOob = bm.getBoundingSphereAt(99, new L.Sphere());
    bm.computeBoundingBox();
    bm.computeBoundingSphere();
    out.batchBounds = [snapBox(bm.boundingBox), snapSphere(bm.boundingSphere)];

    // setVisibleAt no-op vs change
    bm._visibilityChanged = false;
    bm.setVisibleAt(inst0, true);
    out.visNoOp = bm._visibilityChanged;
    bm.setVisibleAt(inst0, false);
    out.visChanged = [bm._visibilityChanged, bm.getVisibleAt(inst0)];
    bm.setGeometryIdAt(inst0, id2);
    out.geomIdChanged = bm.getGeometryIdAt(inst0);

    // copy, clone, toJSON, dispose
    const child = new L.Object3D();
    child.name = 'kid';
    bm.add(child);
    const cloned = bm.clone();
    out.cloned = snapBatch(cloned);
    out.clonedChildNames = cloned.children.map((c) => c.name);
    const clonedNoRec = bm.clone(false); // BatchedMesh.copy ignores recursive -> still clones children!
    out.clonedNoRecChildNames = clonedNoRec.children.map((c) => c.name);
    out.json = stripJSON(bm.toJSON());

    // dispose events (including _previousMatricesTexture)
    const disposed = [];
    bm._previousMatricesTexture = new L.DataTexture(new Float32Array(16), 2, 2);
    bm.addEventListener('dispose', () => disposed.push('bm'));
    bm.geometry.addEventListener('dispose', () => disposed.push('geom'));
    bm._matricesTexture.addEventListener('dispose', () => disposed.push('mat'));
    bm._indirectTexture.addEventListener('dispose', () => disposed.push('ind'));
    bm._colorsTexture.addEventListener('dispose', () => disposed.push('col'));
    bm._previousMatricesTexture.addEventListener('dispose', () => disposed.push('prev'));
    bm.dispose();
    out.disposed = disposed;
    out.nullAfterDispose = [bm._matricesTexture, bm._indirectTexture, bm._colorsTexture, bm._previousMatricesTexture];

    return out;
  };
  assertSame(runGeomOps(up), runGeomOps(lil), 'geometry/instance/optimize/copy/clone/toJSON/dispose');

  // 3b. Non-indexed geometry + colorsTexture === null getColorAt + non-indexed optimize + raycast
  const runNonIndexed = (L) => {
    const bm = new L.BatchedMesh(4, 150, 0, new L.MeshBasicMaterial({ side: L.DoubleSide }));
    const g0 = makeBoxGeom(L, 2, 2, 2, 0, 0, 0, { indexed: false });
    const g1 = makeBoxGeom(L, 1, 1, 1, 0, 0, 0, { indexed: false });
    const id0 = bm.addGeometry(g0, 40);
    const id1 = bm.addGeometry(g1);
    const i0 = bm.addInstance(id0);
    const i1 = bm.addInstance(id1);

    // getColorAt before _colorsTexture exists
    const cDef = bm.getColorAt(i0, new L.Color(0.2, 0.3, 0.4)).toArray();
    const vDef = bm.getColorAt(i0, new L.Vector4(0.2, 0.3, 0.4, 0.5)).toArray();

    bm.setMatrixAt(i0, new L.Matrix4().makeTranslation(0, 0, -5));
    bm.setMatrixAt(i1, new L.Matrix4().makeTranslation(0, 0, -10));
    bm.position.set(1, 0, 0);
    bm.updateMatrixWorld(true);

    const rc = new L.Raycaster(new L.Vector3(1, 0, 5), new L.Vector3(0, 0, -1));
    const hits = [];
    bm.raycast(rc, hits);

    bm.deleteGeometry(id0);
    bm.optimize();
    const hitsAfterOpt = [];
    bm.raycast(rc, hitsAfterOpt);

    return {
      cDef, vDef,
      hits: snapHits(hits, bm),
      hitsAfterOpt: snapHits(hitsAfterOpt, bm),
      state: snapBatch(bm),
    };
  };
  assertSame(runNonIndexed(up), runNonIndexed(lil), 'non-indexed + default colors + raycast');

  // 3c. _updateDrawParameters: opaque/transparent sort, customSort, merged, wireframe, ArrayCamera, WebGPU, shadow
  const runDrawParams = (L) => {
    const out = {};
    const mat = new L.MeshBasicMaterial();
    const bm = new L.BatchedMesh(8, 200, 400, mat);
    const g0 = makeBoxGeom(L, 1, 1, 1);
    const g1 = makeBoxGeom(L, 2, 2, 2);
    const id0 = bm.addGeometry(g0);
    const id1 = bm.addGeometry(g1);

    const insts = [
      bm.addInstance(id0), // z = -10
      bm.addInstance(id0), // z = -3
      bm.addInstance(id1), // z = -6
      bm.addInstance(id0), // z = +20 (behind camera -> culled!)
      bm.addInstance(id1), // z = -6, hidden
    ];
    bm.setMatrixAt(insts[0], new L.Matrix4().makeTranslation(0, 0, -10));
    bm.setMatrixAt(insts[1], new L.Matrix4().makeTranslation(0, 0, -3));
    bm.setMatrixAt(insts[2], new L.Matrix4().makeTranslation(0, 0, -6));
    bm.setMatrixAt(insts[3], new L.Matrix4().makeTranslation(0, 0, 20));
    bm.setMatrixAt(insts[4], new L.Matrix4().makeTranslation(0, 0, -6));
    bm.setVisibleAt(insts[4], false);

    bm.position.set(0.5, -0.25, 0);
    bm.rotation.y = 0.1;
    bm.updateMatrixWorld(true);

    const cam = new L.PerspectiveCamera(60, 1, 0.1, 100);
    cam.position.set(0, 0, 5);
    cam.updateMatrixWorld(true);

    // 1. Opaque sorted + frustum culled (multiDraw)
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw');
    out.opaqueMulti = snapBatch(bm);

    // 2. Transparent sorted + merged
    mat.transparent = true;
    bm._updateDrawParameters(cam, bm.geometry, mat, 'merged');
    out.transMerged = snapBatch(bm);

    // 3. Custom sort (group by geometry start so merged combines consecutive draws!)
    const seenCustom = [];
    bm.setCustomSort(function (list, c) {
      seenCustom.push([this === bm, c === cam, list.map((it) => ({ ...it }))]);
      list.sort((a, b) => a.start - b.start || a.index - b.index);
    });
    bm._updateDrawParameters(cam, bm.geometry, mat, 'merged');
    out.customSeen = seenCustom;
    out.customMerged = snapBatch(bm);
    bm.setCustomSort(null);

    // 4. Unsorted + culled + merged (exercises else branch with merging)
    bm.sortObjects = false;
    bm._updateDrawParameters(cam, bm.geometry, mat, 'merged');
    out.unsortedCulledMerged = snapBatch(bm);

    // 5. Unsorted + unculled + early exit
    bm.perObjectFrustumCulled = false;
    bm._visibilityChanged = true;
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw');
    out.unsortedUnculled = snapBatch(bm);
    const vBefore = bm._indirectTexture.version;
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw'); // should early exit!
    out.earlyExitVersionUnchanged = bm._indirectTexture.version === vBefore;

    // 6. Wireframe mode (both <= 65535 and > 65535)
    mat.wireframe = true;
    bm._visibilityChanged = true;
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw');
    out.wireframe16 = [bm._multiDrawBytesPerElement, Array.from(bm._multiDrawStarts), Array.from(bm._multiDrawCounts)];

    // Wireframe > 65535 vertices -> bytesPerElement = 4
    const bmBig = new L.BatchedMesh(2, 70000, 100, mat);
    bmBig.perObjectFrustumCulled = false;
    bmBig.sortObjects = false;
    const bigGid = bmBig.addGeometry(makeBoxGeom(L));
    bmBig.addInstance(bigGid);
    bmBig._updateDrawParameters(cam, bmBig.geometry, mat, 'multiDraw');
    out.wireframe32 = [bmBig._multiDrawBytesPerElement, bmBig._multiDrawStarts[0], bmBig._multiDrawCounts[0]];

    // setInstanceCount with _colorsTexture & _previousMatricesTexture & hole-in-middle error
    const bmResize = new L.BatchedMesh(5, 100, 200, new L.MeshBasicMaterial());
    const rgid = bmResize.addGeometry(makeBoxGeom(L));
    const r0 = bmResize.addInstance(rgid);
    const r1 = bmResize.addInstance(rgid);
    const r2 = bmResize.addInstance(rgid);
    const r3 = bmResize.addInstance(rgid);
    bmResize.setColorAt(r0, new L.Color(0.25, 0.5, 0.75));
    bmResize.setColorAt(r2, new L.Color(0.8, 0.1, 0.2));
    bmResize.setMatrixAt(r2, new L.Matrix4().makeTranslation(3, 4, 5));
    let prevDisposed = false;
    bmResize._previousMatricesTexture = new L.DataTexture(new Float32Array(16), 2, 2);
    bmResize._previousMatricesTexture.addEventListener('dispose', () => { prevDisposed = true; });
    bmResize.deleteInstance(r1);
    bmResize.deleteInstance(r3);
    // r2 is still active at index 2 -> shrinking to 2 must throw!
    let shrinkErr = null;
    try { bmResize.setInstanceCount(2); } catch (e) { shrinkErr = e.message; }
    // shrinking to 3 pops trailing r3 and succeeds, disposing _previousMatricesTexture & preserving r0/r2 colors+matrices!
    bmResize.setInstanceCount(3);
    out.resize = [
      shrinkErr,
      prevDisposed,
      bmResize._previousMatricesTexture,
      bmResize.maxInstanceCount,
      bmResize.instanceCount,
      bmResize.getColorAt(r0, new L.Color()).toArray(),
      bmResize.getColorAt(r2, new L.Color()).toArray(),
      Array.from(bmResize.getMatrixAt(r2, new L.Matrix4()).elements),
    ];

    // Multi-frame customSort truncating list & reusing _renderList pool
    bm.perObjectFrustumCulled = false;
    bm.sortObjects = true;
    mat.wireframe = false;
    bm.setCustomSort((list) => { list.reverse(); list.length = Math.min(list.length, 2); });
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw');
    const frame1 = [bm._multiDrawCount, Array.from(bm._indirectTexture.image.data)];
    bm.setCustomSort(null);
    bm._updateDrawParameters(cam, bm.geometry, mat, 'multiDraw');
    const frame2 = [bm._multiDrawCount, Array.from(bm._indirectTexture.image.data)];
    out.multiFramePool = [frame1, frame2];

    // 7. ArrayCamera frustum culling (both sortObjects true & false)
    mat.wireframe = false;
    mat.transparent = false;
    const subCam1 = new L.PerspectiveCamera(60, 1, 0.1, 100);
    subCam1.position.set(0, 0, 5);
    subCam1.updateMatrixWorld(true);
    const subCam2 = new L.PerspectiveCamera(60, 1, 0.1, 100);
    subCam2.position.set(0, 0, 50);
    subCam2.lookAt(0, 0, 0);
    subCam2.updateMatrixWorld(true);
    const arrCam = new L.ArrayCamera([subCam1, subCam2]);
    arrCam.updateMatrixWorld(true);
    bm.perObjectFrustumCulled = true;
    bm.sortObjects = true;
    bm._updateDrawParameters(arrCam, bm.geometry, mat, 'multiDraw');
    out.arrayCamSorted = snapBatch(bm);
    bm.sortObjects = false;
    bm._updateDrawParameters(arrCam, bm.geometry, mat, 'multiDraw');
    out.arrayCamUnsorted = snapBatch(bm);

    // 8. onBeforeRender (WebGL vs WebGPU) & onBeforeShadow (WebGL vs WebGPU)
    bm.perObjectFrustumCulled = false;
    bm.sortObjects = false;
    bm._visibilityChanged = false;
    const v0 = bm._indirectTexture.version;
    bm.onBeforeRender({ isWebGPURenderer: true }, null, cam, bm.geometry, mat);
    const v1 = bm._indirectTexture.version;
    bm._visibilityChanged = true;
    bm.onBeforeRender({ isWebGPURenderer: true }, null, cam, bm.geometry, mat);
    const v2 = bm._indirectTexture.version;
    bm.onBeforeShadow({ isWebGPURenderer: true }, bm, cam, cam, bm.geometry, mat);
    const v3 = bm._indirectTexture.version;
    bm.onBeforeShadow({}, bm, cam, cam, bm.geometry, mat);
    const v4 = bm._indirectTexture.version;
    out.webgpuVersions = [v1 - v0, v2 - v1, v3 - v2, v4 - v3, bm._visibilityChanged];

    return out;
  };
  assertSame(runDrawParams(up), runDrawParams(lil), 'drawParameters/sorting/culling/merged/wireframe/ArrayCamera/WebGPU/shadow');

  // 3d. Raycast across FrontSide, BackSide, DoubleSide, transformed instances & deleted/hidden instances
  const runRaycast = (L) => {
    const results = [];
    for (const side of [L.FrontSide, L.BackSide, L.DoubleSide]) {
      const mat = new L.MeshBasicMaterial({ side });
      const bm = new L.BatchedMesh(5, 100, 200, mat);
      const g0 = makeBoxGeom(L, 2, 2, 2);
      const g1 = makeBoxGeom(L, 1, 1, 1);
      const id0 = bm.addGeometry(g0);
      const id1 = bm.addGeometry(g1);
      const i0 = bm.addInstance(id0);
      const i1 = bm.addInstance(id1);
      const i2 = bm.addInstance(id0);
      const i3 = bm.addInstance(id1);
      bm.setMatrixAt(i0, new L.Matrix4().makeTranslation(0, 0, -4));
      bm.setMatrixAt(i1, new L.Matrix4().makeTranslation(0, 0, -8));
      bm.setMatrixAt(i2, new L.Matrix4().makeTranslation(0, 0, -2));
      bm.setMatrixAt(i3, new L.Matrix4().makeTranslation(0, 0, -1));
      bm.setVisibleAt(i2, false);
      bm.deleteInstance(i3);
      bm.position.set(0.2, 0.1, 0);
      bm.updateMatrixWorld(true);
      const rc = new L.Raycaster(new L.Vector3(0.2, 0.1, 5), new L.Vector3(0, 0, -1));
      const hits = [];
      bm.raycast(rc, hits);
      results.push(snapHits(hits, bm));
    }
    // Also test raycast when material === undefined (no-op in Mesh.raycast)
    const bmNoMat = new L.BatchedMesh(2, 50, 100);
    bmNoMat.material = undefined;
    const gidNoMat = bmNoMat.addGeometry(makeBoxGeom(L));
    bmNoMat.addInstance(gidNoMat);
    const hitsNoMat = [];
    bmNoMat.raycast(new L.Raycaster(new L.Vector3(0, 0, 5), new L.Vector3(0, 0, -1)), hitsNoMat);
    results.push(hitsNoMat);
    return results;
  };
  assertSame(runRaycast(up), runRaycast(lil), 'raycast FrontSide/BackSide/DoubleSide');

  // 3e. JS Subclass overriding methods
  const runSub = (L) => {
    class SubBatchedMesh extends L.BatchedMesh {
      constructor(a, b, c, d) {
        super(a, b, c, d);
        this.log = [];
      }
      validateInstanceId(id) {
        this.log.push('val:' + id);
        return super.validateInstanceId(id);
      }
      getMatrixAt(id, m) {
        this.log.push('gm:' + id);
        return super.getMatrixAt(id, m);
      }
    }
    const bm = new SubBatchedMesh(4, 100, 200, new L.MeshBasicMaterial());
    const gid = bm.addGeometry(makeBoxGeom(L));
    const iid = bm.addInstance(gid);
    bm.setMatrixAt(iid, new L.Matrix4().makeTranslation(2, 3, 4));
    bm.computeBoundingBox();
    bm.computeBoundingSphere();
    return [bm.log, snapBatch(bm)];
  };
  assertSame(runSub(up), runSub(lil), 'JS subclass of BatchedMesh');
}

// ============================================================================
// 4. Randomized differential fuzzing (indexed + non-indexed)
// ============================================================================
function makeRandOps(indexed) {
  return [
    { name: 'addGeometry', run: (L, s, r) => {
      const sx = 0.5 + r.next() * 2, sy = 0.5 + r.next() * 2, sz = 0.5 + r.next() * 2;
      const g = r.next() < 0.7
        ? makeBoxGeom(L, sx, sy, sz, (r.next() - 0.5) * 2, (r.next() - 0.5) * 2, (r.next() - 0.5) * 2, { indexed, withBounds: r.next() < 0.4 })
        : makeTriGeom(L, [[r.next(), r.next(), 0], [r.next() + 1, r.next(), 0], [r.next(), r.next() + 1, 0]], { indexed, interleaved: r.next() < 0.4, float64: r.next() < 0.3, withBounds: r.next() < 0.4 });
      const rv = r.next() < 0.4 ? -1 : g.getAttribute('position').count + r.int(4);
      const ri = r.next() < 0.4 ? -1 : (indexed ? g.getIndex().count + r.int(6) : -1);
      const gid = s.bm.addGeometry(g, rv, ri);
      if (!s.gids.includes(gid)) s.gids.push(gid);
      return gid;
    } },
    { name: 'setGeometryAt', run: (L, s, r) => {
      const gid = s.gids.length && r.next() < 0.8 ? r.pick(s.gids) : r.int(6);
      const g = makeTriGeom(L, [[r.next(), 0, 0], [1, r.next(), 0], [0, 1, r.next()]], { indexed, withBounds: r.next() < 0.5 });
      return s.bm.setGeometryAt(gid, g);
    } },
    { name: 'deleteGeometry', run: (L, s, r) => {
      const gid = s.gids.length && r.next() < 0.8 ? r.pick(s.gids) : r.int(6);
      return s.bm.deleteGeometry(gid) === s.bm;
    } },
    { name: 'optimize', run: (L, s) => s.bm.optimize() === s.bm },
    { name: 'addInstance', run: (L, s, r) => {
      const activeGids = s.bm._geometryInfo.map((g, i) => (g.active ? i : -1)).filter((i) => i >= 0);
      if (activeGids.length === 0) return 'none';
      const iid = s.bm.addInstance(r.pick(activeGids));
      if (!s.iids.includes(iid)) s.iids.push(iid);
      return iid;
    } },
    { name: 'deleteInstance', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      return s.bm.deleteInstance(iid) === s.bm;
    } },
    { name: 'setMatrixAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      const m = new L.Matrix4().makeTranslation((r.next() - 0.5) * 10, (r.next() - 0.5) * 10, -2 - r.next() * 15);
      return s.bm.setMatrixAt(iid, m) === s.bm;
    } },
    { name: 'getMatrixAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      return Array.from(s.bm.getMatrixAt(iid, new L.Matrix4()).elements);
    } },
    { name: 'setColorAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      const c = r.next() < 0.5
        ? new L.Color(r.next(), r.next(), r.next())
        : new L.Vector4(r.next(), r.next(), r.next(), r.next());
      return s.bm.setColorAt(iid, c) === s.bm;
    } },
    { name: 'getColorAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      return r.next() < 0.5
        ? s.bm.getColorAt(iid, new L.Color()).toArray()
        : s.bm.getColorAt(iid, new L.Vector4()).toArray();
    } },
    { name: 'setVisibleAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      return s.bm.setVisibleAt(iid, r.pick([true, false])) === s.bm;
    } },
    { name: 'getVisibleAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(8) - 1;
      return s.bm.getVisibleAt(iid);
    } },
    { name: 'setGeometryIdAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(6) - 1;
      const gid = s.gids.length && r.next() < 0.8 ? r.pick(s.gids) : r.int(6) - 1;
      return s.bm.setGeometryIdAt(iid, gid) === s.bm;
    } },
    { name: 'getGeometryIdAt', run: (L, s, r) => {
      const iid = s.iids.length && r.next() < 0.8 ? r.pick(s.iids) : r.int(6) - 1;
      return s.bm.getGeometryIdAt(iid);
    } },
    { name: 'getGeometryRangeAt', run: (L, s, r) => {
      const gid = s.gids.length && r.next() < 0.8 ? r.pick(s.gids) : r.int(6) - 1;
      return r.next() < 0.5 ? s.bm.getGeometryRangeAt(gid) : s.bm.getGeometryRangeAt(gid, {});
    } },
    { name: 'bounds', run: (L, s) => {
      s.bm.computeBoundingBox();
      s.bm.computeBoundingSphere();
      return [snapBox(s.bm.boundingBox), snapSphere(s.bm.boundingSphere)];
    } },
    { name: 'setInstanceCount', run: (L, s, r) => {
      s.bm.setInstanceCount(r.int(12) + 1);
    } },
    { name: 'setGeometrySize', run: (L, s, r) => {
      s.bm.setGeometrySize(r.int(200) + 10, r.int(400) + 10);
    } },
    { name: 'updateDraw', run: (L, s, r) => {
      s.bm.perObjectFrustumCulled = r.pick([true, false]);
      s.bm.sortObjects = r.pick([true, false]);
      s.mat.transparent = r.pick([true, false]);
      s.mat.wireframe = r.pick([true, false]);
      const fmt = r.pick(['multiDraw', 'merged']);
      s.bm._updateDrawParameters(s.cam, s.bm.geometry, s.mat, fmt);
    } },
    { name: 'raycast', run: (L, s, r) => {
      const rc = new L.Raycaster(
        new L.Vector3((r.next() - 0.5) * 4, (r.next() - 0.5) * 4, 5),
        new L.Vector3(0, 0, -1),
      );
      const hits = [];
      s.bm.raycast(rc, hits);
      return snapHits(hits, s.bm);
    } },
    { name: 'cloneAndJSON', run: (L, s) => {
      const c = s.bm.clone();
      return [snapBatch(c), stripJSON(s.bm.toJSON())];
    } },
  ];
}

const makeSetup = (indexed) => (L) => {
  const mat = new L.MeshBasicMaterial();
  const bm = new L.BatchedMesh(6, 120, 240, mat);
  const cam = new L.PerspectiveCamera(60, 1, 0.1, 100);
  cam.position.set(0, 0, 5);
  cam.updateMatrixWorld(true);
  const g0 = makeBoxGeom(L, 1, 1, 1, 0, 0, 0, { indexed });
  const gid0 = bm.addGeometry(g0, indexed ? 10 : 40, indexed ? 42 : -1);
  const iid0 = bm.addInstance(gid0);
  bm.setMatrixAt(iid0, new L.Matrix4().makeTranslation(0, 0, -5));
  const s = { bm, mat, cam, gids: [gid0], iids: [iid0], self: bm };
  Object.defineProperty(s, 'objects', { get: () => snapBatch(s.bm) });
  return s;
};

const nIdx = differential({
  title: 'BatchedMesh(indexed)', upstream: up, threelil: lil,
  setup: makeSetup(true), ops: makeRandOps(true), sequences: 250, length: 14, seed: 101,
});
const nNonIdx = differential({
  title: 'BatchedMesh(non-indexed)', upstream: up, threelil: lil,
  setup: makeSetup(false), ops: makeRandOps(false), sequences: 200, length: 12, seed: 202,
});

console.log(`BatchedMesh differential OK (${nIdx} indexed + ${nNonIdx} non-indexed steps + shape/unit/edge/raycast/WebGPU/subclass tests)`);
