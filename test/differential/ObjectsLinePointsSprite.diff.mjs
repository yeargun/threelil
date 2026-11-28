// Line, LineSegments, LineLoop, Points, Sprite: differential sequences against upstream
// (vendor/three/src/Three.Core.js) covering construction, shared Sprite geometry, morph targets,
// computeLineDistances (indexed/non-indexed/odd/interleaved/Float16/NaN), raycasting (indexed,
// non-indexed, drawRange, LineSegments step=2, LineLoop closing segment, Points distanceToRay,
// Sprite Perspective/Orthographic + sizeAttenuation + rotation + center + both triangles + null camera),
// intersectsFrustum, copy/clone (material arrays, morph targets, recursive default/true/false),
// toJSON, setConsoleFunction, JS subclasses, class shapes, descriptors, arities, and prototype chains.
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

const stripJson = (j) => {
  const uuids = new Map();
  let nextId = 0;
  const tag = (v) => {
    if (!uuids.has(v)) uuids.set(v, 'u' + (nextId++));
    return uuids.get(v);
  };
  return JSON.parse(JSON.stringify(j, (k, v) => {
    if ((k === 'uuid' || k === 'geometry' || k === 'material') && typeof v === 'string') return tag(v);
    if (k === 'material' && Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? tag(x) : x));
    return v;
  }));
};

const hitSnap = (hits) => hits.map((h) => {
  const o = { keys: Object.keys(h) };
  for (const k of Object.keys(h)) {
    const v = h[k];
    if (k === 'object') o[k] = v ? [v.type, v.name] : v;
    else if (v && (v.isVector3 || v.isVector2)) o[k] = v.toArray();
    else o[k] = v;
  }
  return o;
});

const makeGeom = (L, r, { forceNonIndexed = false, morphs = false } = {}) => {
  const g = new L.BufferGeometry();
  const count = r.pick([0, 1, 2, 3, 4, 5, 6]);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < arr.length; i++) arr[i] = (r.next() - 0.5) * 8;
  g.setAttribute('position', new L.BufferAttribute(arr, 3));
  if (!forceNonIndexed && count >= 2 && r.next() < 0.45) {
    const idx = [];
    const nIdx = r.int(count * 2) + 2;
    for (let i = 0; i < nIdx; i++) idx.push(r.int(count));
    g.setIndex(idx);
  }
  if (morphs && count > 0) {
    const m0 = new L.Float32BufferAttribute(Array.from({ length: count * 3 }, () => r.next() - 0.5), 3);
    if (r.next() < 0.6) m0.name = 'smile';
    const m1 = new L.Float32BufferAttribute(Array.from({ length: count * 3 }, () => r.next() - 0.5), 3);
    if (r.next() < 0.3) m1.name = '';
    g.morphAttributes.position = [m0, m1];
  }
  return g;
};

// ============================================================================
// 1. Line, LineSegments, LineLoop (differential + JS subclasses + console)
// ============================================================================
const makeLineEnv = (M) => {
  class SubLine extends M.Line {
    constructor(g, m) { super(g, m); this.subTag = 'L'; }
    updateMorphTargets() { this.morphCalls = (this.morphCalls ?? 0) + 1; super.updateMorphTargets(); }
    copy(source, recursive) { super.copy(source, recursive); this.subTag = source.subTag; return this; }
  }
  class SubLineSegments extends M.LineSegments {
    constructor(g, m) { super(g, m); this.subTag = 'LS'; }
    computeLineDistances() { this.distCalls = (this.distCalls ?? 0) + 1; return super.computeLineDistances(); }
  }
  class SubLineLoop extends M.LineLoop {
    constructor(g, m) { super(g, m); this.subTag = 'LL'; }
  }
  return { ...M, SubLine, SubLineSegments, SubLineLoop };
};
const ULine = makeLineEnv(up), LLine = makeLineEnv(lil);

const lineSnap = (s) => s.lines.map((o) => {
  const ld = o.geometry?.attributes?.lineDistance;
  return [
    Object.keys(o), o.type, !!o.isLine, !!o.isLineSegments, !!o.isLineLoop,
    o.morphTargetDictionary, o.morphTargetInfluences,
    Array.isArray(o.material) ? o.material.map((m) => m.type) : o.material?.type,
    o.position.toArray(), o.scale.toArray(), o.children.length,
    ld ? [ld.constructor.name, ld.itemSize, Array.from(ld.array)] : null,
    o.morphCalls, o.distCalls, o.subTag,
  ];
});

const lineOps = [
  { name: 'new', run: (L, s, r) => {
    const C = r.pick([L.Line, L.LineSegments, L.LineLoop, L.SubLine, L.SubLineSegments, L.SubLineLoop]);
    const mode = r.int(5);
    let o;
    if (mode === 0) o = new C();
    else if (mode === 1) o = new C(makeGeom(L, r, { morphs: r.next() < 0.5 }));
    else if (mode === 2) o = new C(makeGeom(L, r, { morphs: r.next() < 0.5 }), new L.LineBasicMaterial({ color: 0xff00aa }));
    else if (mode === 3) o = new C(makeGeom(L, r, { morphs: true }), [new L.LineBasicMaterial(), new L.LineDashedMaterial()]);
    else o = new C(undefined, undefined);
    o.name = 'ln' + s.lines.length;
    s.lines.push(o);
    return [o.type, !!o.isLine, !!o.isLineSegments, !!o.isLineLoop, o instanceof L.Line, o instanceof L.Object3D];
  } },
  { name: 'computeLineDistances', run: (L, s, r) => {
    const o = r.pick(s.lines);
    if (!o.geometry.attributes.position) {
      o.geometry = makeGeom(L, r, { forceNonIndexed: r.next() < 0.7 });
    }
    const ret = o.computeLineDistances();
    const ld = o.geometry.attributes.lineDistance;
    return [ret === o, ld ? [ld instanceof L.Float32BufferAttribute, Array.from(ld.array)] : null];
  } },
  { name: 'transform', run: (L, s, r) => {
    const o = r.pick(s.lines);
    o.position.set((r.next() - 0.5) * 6, (r.next() - 0.5) * 6, (r.next() - 0.5) * 6);
    o.rotation.set(r.next() * 3, r.next() * 3, r.next() * 3);
    o.scale.set(0.3 + r.next() * 2, 0.3 + r.next() * 2, 0.3 + r.next() * 2);
    o.updateMatrixWorld(true);
  } },
  { name: 'raycast', run: (L, s, r) => {
    const o = r.pick(s.lines);
    if (!o.geometry.attributes.position) {
      o.geometry = makeGeom(L, r, { forceNonIndexed: r.next() < 0.5 });
    }
    if (r.next() < 0.4) o.geometry.boundingSphere = null;
    if (r.next() < 0.35) {
      o.geometry.setDrawRange(r.pick([-2, 0, 1, 2]), r.pick([0, 2, 3, 5, Infinity]));
    } else {
      o.geometry.setDrawRange(0, Infinity);
    }
    o.updateMatrixWorld(true);
    const origin = new L.Vector3((r.next() - 0.5) * 6, (r.next() - 0.5) * 6, 8);
    const dir = new L.Vector3((r.next() - 0.5) * 0.4, (r.next() - 0.5) * 0.4, -1).normalize();
    const rc = new L.Raycaster(origin, dir, r.pick([0, 2, 5]), r.pick([Infinity, 12, 20]));
    rc.params.Line.threshold = r.pick([0, 0.25, 1, 3]);
    const hits = [];
    o.raycast(rc, hits);
    return hitSnap(hits);
  } },
  { name: 'intersectsFrustum', run: (L, s, r) => {
    const o = r.pick(s.lines);
    if (!o.geometry.attributes.position) o.geometry = makeGeom(L, r);
    o.updateMatrixWorld(true);
    const cam = new L.PerspectiveCamera(60, 1, 0.5, 50);
    cam.position.set(0, 0, r.pick([5, 10, 100]));
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const frustum = new L.Frustum().setFromProjectionMatrix(
      new L.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
    return o.intersectsFrustum(frustum);
  } },
  { name: 'updateMorphTargets', run: (L, s, r) => {
    const o = r.pick(s.lines);
    if (r.next() < 0.5) o.geometry = makeGeom(L, r, { morphs: r.next() < 0.7 });
    o.updateMorphTargets();
    if (o.morphTargetInfluences && o.morphTargetInfluences.length > 0) {
      o.morphTargetInfluences[0] = r.next();
    }
    return [o.morphTargetDictionary, o.morphTargetInfluences];
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const a = r.pick(s.lines), b = r.pick(s.lines);
    if (a !== b) {
      const child = new L.Object3D();
      child.name = 'ch';
      if (b.children.length === 0 && r.next() < 0.5) b.add(child);
      const rec = r.pick([undefined, true, false]);
      const ret = rec === undefined ? a.copy(b) : a.copy(b, rec);
      const cl = b.clone(rec);
      return [
        ret === a,
        a.geometry === b.geometry,
        Array.isArray(b.material) ? a.material !== b.material && a.material.length === b.material.length : a.material === b.material,
        b.morphTargetInfluences ? a.morphTargetInfluences !== b.morphTargetInfluences : a.morphTargetInfluences === undefined,
        b.morphTargetDictionary ? a.morphTargetDictionary !== b.morphTargetDictionary : a.morphTargetDictionary === undefined,
        cl.constructor.name, cl.children.length, cl.morphTargetDictionary, cl.morphTargetInfluences,
      ];
    }
    return 'same';
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const o = r.pick(s.lines);
    if (r.next() < 0.5) return stripJson(o.toJSON());
    const g = new L.Group();
    g.add(o.clone());
    return stripJson(g.toJSON());
  } },
];

const lineCounters = new Map();
const seedLine = (L) => {
  const k = L === ULine ? 'u' : 'l';
  const n = (lineCounters.get(k) ?? 0) + 1;
  lineCounters.set(k, n);
  seeded(n);
};
for (const op of lineOps) {
  const run = op.run;
  op.run = (L, s, r) => {
    seedLine(L);
    try { return con.run(s.console, () => run(L, s, r)); }
    finally { Math.random = realRandom; }
  };
}

const nLine = differential({
  title: 'Line/LineSegments/LineLoop', upstream: ULine, threelil: LLine, ops: lineOps, sequences: 800, length: 12,
  setup: (L, r) => {
    seedLine(L);
    const s = {
      lines: [
        new L.Line(makeGeom(L, r, { forceNonIndexed: true, morphs: true })),
        new L.LineSegments(makeGeom(L, r, { forceNonIndexed: true })),
        new L.LineLoop(makeGeom(L, r, { forceNonIndexed: false })),
      ],
      console: [],
    };
    Math.random = realRandom;
    s.lines.forEach((o, i) => { o.name = 'init' + i; });
    Object.defineProperty(s, 'objects', { get: () => [lineSnap(s), s.console] });
    return s;
  },
});

// Deterministic Line & LineSegments computeLineDistances edge cases:
// count = 0, 1, 2, 3 (odd), 4, 5, InterleavedBufferAttribute, Float16BufferAttribute, normalized, special floats
{
  const runDistances = (M) => {
    const results = [];
    // 1. Counts 0..5 + float64 accumulation precision test (many small segments where float32 drift would diverge!)
    const bigCoords = [];
    for (let i = 0; i < 64; i++) bigCoords.push(i * 0.13333333333333333, Math.sin(i) * 0.37, Math.cos(i) * 0.71);
    const cases = [
      [],
      [1, 2, 3],
      [0, 0, 0, 3, 4, 0],
      [0, 0, 0, 1, 0, 0, 1, 2, 0],
      [0, 0, 0, 1, 0, 0, 5, 0, 0, 5, 3, 4],
      [-0, 0, 0, 0, -0, 0, 1e-10, 1e-10, 0, 1e6, 0, 0, 1e6 + 0.1, 0, 0],
      [0, 0, 0, NaN, 1, 2, 3, 4, 5],
      bigCoords,
    ];
    for (const coords of cases) {
      for (const C of [M.Line, M.LineSegments, M.LineLoop]) {
        const g = new M.BufferGeometry();
        g.setAttribute('position', new M.Float32BufferAttribute(coords, 3));
        const obj = new C(g);
        const ret = obj.computeLineDistances();
        const attr = g.attributes.lineDistance;
        results.push([ret === obj, attr instanceof M.Float32BufferAttribute, attr.itemSize, attr.count, Array.from(attr.array)]);
      }
    }
    // 2. InterleavedBufferAttribute as position
    {
      const f32 = new Float32Array([0, 0, 0, 9, 9, 1, 2, 2, 8, 8, 4, 6, 2, 7, 7, 4, 6, 5, 6, 6]);
      const ib = new M.InterleavedBuffer(f32, 5);
      for (const C of [M.Line, M.LineSegments]) {
        const g = new M.BufferGeometry();
        g.setAttribute('position', new M.InterleavedBufferAttribute(ib, 3, 0, false));
        new C(g).computeLineDistances();
        results.push(Array.from(g.attributes.lineDistance.array));
      }
    }
    // 3. Normalized Int16BufferAttribute & Float16BufferAttribute as position
    {
      for (const C of [M.Line, M.LineSegments]) {
        const g1 = new M.BufferGeometry();
        g1.setAttribute('position', new M.Int16BufferAttribute([0, 0, 0, 32767, 0, 0, 32767, 32767, 0, 0, 32767, 0], 3, true));
        new C(g1).computeLineDistances();
        results.push(Array.from(g1.attributes.lineDistance.array));

        const g2 = new M.BufferGeometry();
        // Half-float encodings: 0=0x0000, 1.0=0x3c00, 2.0=0x4000, 3.0=0x4200
        g2.setAttribute('position', new M.Float16BufferAttribute([0x0000, 0x0000, 0x0000, 0x3c00, 0x4000, 0x0000, 0x4200, 0x4000, 0x3c00], 3));
        new C(g2).computeLineDistances();
        results.push(Array.from(g2.attributes.lineDistance.array));
      }
    }
    return results;
  };
  assertSame(runDistances(up), runDistances(lil), 'Line/LineSegments computeLineDistances edge cases');
}

// Deterministic Line / LineSegments / LineLoop raycast verification (closing segment, step=2, indexed, drawRange)
{
  const runLineRaycast = (M) => {
    const out = [];
    // Square in XY plane: (0,0,0) -> (2,0,0) -> (2,2,0) -> (0,2,0)
    // Closing edge of LineLoop is (0,2,0) -> (0,0,0), middle at (0,1,0)
    // Segment 1->2 is NOT drawn by LineSegments (segments are 0-1 and 2-3), middle at (2,1,0)
    const verts = [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0];
    const rays = [
      [[1, 0, 5], [0, 0, -1]],    // hits 0-1
      [[2, 1, 5], [0, 0, -1]],    // hits 1-2 (Line & LineLoop only, NOT LineSegments)
      [[1, 2, 5], [0, 0, -1]],    // hits 2-3
      [[0, 1, 5], [0, 0, -1]],    // hits 3-0 (LineLoop only!)
      [[10, 10, 5], [0, 0, -1]],  // misses bounding sphere
    ];
    for (const indexed of [false, true]) {
      for (const C of [M.Line, M.LineSegments, M.LineLoop]) {
        const g = new M.BufferGeometry();
        g.setAttribute('position', new M.Float32BufferAttribute(verts, 3));
        if (indexed) g.setIndex([0, 1, 2, 3]);
        const obj = new C(g);
        obj.scale.set(1, 2, 1);
        obj.position.set(0.5, -0.5, 0);
        obj.updateMatrixWorld(true);
        for (const [o, d] of rays) {
          // Transform ray into world coords to hit transformed edges
          const rc = new M.Raycaster(
            new M.Vector3(o[0] + 0.5, o[1] * 2 - 0.5, o[2]),
            new M.Vector3(d[0], d[1], d[2])
          );
          rc.params.Line.threshold = 0.2;
          out.push(hitSnap(rc.intersectObject(obj)));
        }
      }
    }
    return out;
  };
  assertSame(runLineRaycast(up), runLineRaycast(lil), 'Line/LineSegments/LineLoop raycast exact');
}

// ============================================================================
// 2. Points (differential + JS subclass + exact raycast boundary)
// ============================================================================
const makePointsEnv = (M) => {
  class SubPoints extends M.Points {
    constructor(g, m) { super(g, m); this.subTag = 'P'; }
    updateMorphTargets() { this.morphCalls = (this.morphCalls ?? 0) + 1; super.updateMorphTargets(); }
    copy(source, recursive) { super.copy(source, recursive); this.subTag = source.subTag; return this; }
  }
  return { ...M, SubPoints };
};
const UPts = makePointsEnv(up), LPts = makePointsEnv(lil);

const ptsSnap = (s) => s.pts.map((o) => [
  Object.keys(o), o.type, !!o.isPoints,
  o.morphTargetDictionary, o.morphTargetInfluences,
  Array.isArray(o.material) ? o.material.map((m) => m.type) : o.material?.type,
  o.position.toArray(), o.scale.toArray(), o.children.length,
  o.morphCalls, o.subTag,
]);

const ptsOps = [
  { name: 'new', run: (L, s, r) => {
    const C = r.pick([L.Points, L.Points, L.SubPoints]);
    const mode = r.int(5);
    let o;
    if (mode === 0) o = new C();
    else if (mode === 1) o = new C(makeGeom(L, r, { morphs: r.next() < 0.5 }));
    else if (mode === 2) o = new C(makeGeom(L, r, { morphs: r.next() < 0.5 }), new L.PointsMaterial({ size: 2 }));
    else if (mode === 3) o = new C(makeGeom(L, r, { morphs: true }), [new L.PointsMaterial(), new L.PointsMaterial({ color: 0x00ff00 })]);
    else o = new C(undefined, undefined);
    o.name = 'pt' + s.pts.length;
    s.pts.push(o);
    return [o.type, !!o.isPoints, o instanceof L.Object3D];
  } },
  { name: 'transform', run: (L, s, r) => {
    const o = r.pick(s.pts);
    o.position.set((r.next() - 0.5) * 6, (r.next() - 0.5) * 6, (r.next() - 0.5) * 6);
    o.rotation.set(r.next() * 3, r.next() * 3, r.next() * 3);
    o.scale.set(0.3 + r.next() * 2, 0.3 + r.next() * 2, 0.3 + r.next() * 2);
    o.updateMatrixWorld(true);
  } },
  { name: 'raycast', run: (L, s, r) => {
    const o = r.pick(s.pts);
    if (!o.geometry.attributes.position) o.geometry = makeGeom(L, r);
    if (r.next() < 0.4) o.geometry.boundingSphere = null;
    if (r.next() < 0.35) {
      o.geometry.setDrawRange(r.pick([-1, 0, 1, 2]), r.pick([0, 1, 3, Infinity]));
    } else {
      o.geometry.setDrawRange(0, Infinity);
    }
    o.updateMatrixWorld(true);
    const origin = new L.Vector3((r.next() - 0.5) * 6, (r.next() - 0.5) * 6, 8);
    const dir = new L.Vector3((r.next() - 0.5) * 0.4, (r.next() - 0.5) * 0.4, -1).normalize();
    const rc = new L.Raycaster(origin, dir, r.pick([0, 2, 5]), r.pick([Infinity, 10, 20]));
    rc.params.Points.threshold = r.pick([0, 0.5, 1, 3]);
    const hits = [];
    o.raycast(rc, hits);
    return hitSnap(hits);
  } },
  { name: 'intersectsFrustum', run: (L, s, r) => {
    const o = r.pick(s.pts);
    if (!o.geometry.attributes.position) o.geometry = makeGeom(L, r);
    o.updateMatrixWorld(true);
    const cam = new L.PerspectiveCamera(60, 1, 0.5, 50);
    cam.position.set(0, 0, r.pick([5, 10, 100]));
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const frustum = new L.Frustum().setFromProjectionMatrix(
      new L.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
    return o.intersectsFrustum(frustum);
  } },
  { name: 'updateMorphTargets', run: (L, s, r) => {
    const o = r.pick(s.pts);
    if (r.next() < 0.5) o.geometry = makeGeom(L, r, { morphs: r.next() < 0.7 });
    o.updateMorphTargets();
    if (o.morphTargetInfluences && o.morphTargetInfluences.length > 0) o.morphTargetInfluences[0] = r.next();
    return [o.morphTargetDictionary, o.morphTargetInfluences];
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const a = r.pick(s.pts), b = r.pick(s.pts);
    if (a !== b) {
      const child = new L.Object3D();
      child.name = 'ch';
      if (b.children.length === 0 && r.next() < 0.5) b.add(child);
      const rec = r.pick([undefined, true, false]);
      const ret = rec === undefined ? a.copy(b) : a.copy(b, rec);
      const cl = b.clone(rec);
      return [
        ret === a,
        a.geometry === b.geometry,
        Array.isArray(b.material) ? a.material !== b.material && a.material.length === b.material.length : a.material === b.material,
        b.morphTargetInfluences ? a.morphTargetInfluences !== b.morphTargetInfluences : a.morphTargetInfluences === undefined,
        b.morphTargetDictionary ? a.morphTargetDictionary !== b.morphTargetDictionary : a.morphTargetDictionary === undefined,
        cl.constructor.name, cl.children.length, cl.morphTargetDictionary, cl.morphTargetInfluences,
      ];
    }
    return 'same';
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const o = r.pick(s.pts);
    if (r.next() < 0.5) return stripJson(o.toJSON());
    const g = new L.Group();
    g.add(o.clone());
    return stripJson(g.toJSON());
  } },
];

const nPoints = differential({
  title: 'Points', upstream: UPts, threelil: LPts, ops: ptsOps, sequences: 600, length: 12,
  setup: (L, r) => {
    const s = {
      pts: [
        new L.Points(makeGeom(L, r, { forceNonIndexed: true, morphs: true })),
        new L.Points(makeGeom(L, r, { forceNonIndexed: false })),
      ],
    };
    s.pts.forEach((o, i) => { o.name = 'ptInit' + i; });
    Object.defineProperty(s, 'objects', { get: () => ptsSnap(s) });
    return s;
  },
});

// Deterministic Points raycast: strict `<` threshold boundary & indexed `index` = `a`
{
  const runPtsBoundary = (M) => {
    const g = new M.BufferGeometry();
    g.setAttribute('position', new M.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0.5, 0, 0], 3));
    g.setIndex([2, 1]);
    const p = new M.Points(g);
    p.updateMatrixWorld(true);
    const out = [];
    for (const th of [0.5, 0.500001, 1.0, 1.000001]) {
      const rc = new M.Raycaster(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1));
      rc.params.Points.threshold = th;
      out.push(hitSnap(rc.intersectObject(p)));
    }
    return out;
  };
  assertSame(runPtsBoundary(up), runPtsBoundary(lil), 'Points raycast strict < boundary & indexed index');
}

// ============================================================================
// 3. Sprite (differential + JS subclass + shared geometry + null camera error)
// ============================================================================
const makeSpriteEnv = (M) => {
  class SubSprite extends M.Sprite {
    constructor(m) { super(m); this.subTag = 'S'; }
    copy(source, recursive) { super.copy(source, recursive); this.subTag = source.subTag; return this; }
    toJSON(meta) { const d = super.toJSON(meta); d.object.subTag = this.subTag; return d; }
  }
  return { ...M, SubSprite };
};
const USpr = makeSpriteEnv(up), LSpr = makeSpriteEnv(lil);

const sprSnap = (s) => s.sprites.map((o) => [
  Object.keys(o), o.type, !!o.isSprite,
  o.center.toArray(), o.count, o.material?.type,
  o.position.toArray(), o.scale.toArray(),
  Array.from(o.modelViewMatrix.elements),
  o.children.length, o.subTag,
]);

const sprOps = [
  { name: 'new', run: (L, s, r) => {
    const C = r.pick([L.Sprite, L.Sprite, L.SubSprite]);
    const mode = r.int(4);
    let o;
    if (mode === 0) o = new C();
    else if (mode === 1) o = new C(new L.SpriteMaterial({ color: 0x123456, rotation: r.pick([0, -0, 0.5, -1.2]), sizeAttenuation: r.pick([true, false]) }));
    else if (mode === 2) o = new C(undefined);
    else o = new C(new L.SpriteMaterial({ sizeAttenuation: false, rotation: Math.PI / 3 }));
    o.name = 'sp' + s.sprites.length;
    s.sprites.push(o);
    return [o.type, !!o.isSprite, o instanceof L.Object3D, o.geometry === s.sprites[0].geometry, o.count, o.center.toArray()];
  } },
  { name: 'transform_center', run: (L, s, r) => {
    const o = r.pick(s.sprites);
    o.position.set((r.next() - 0.5) * 4, (r.next() - 0.5) * 4, (r.next() - 0.5) * 4);
    o.scale.set(0.5 + r.next() * 3, 0.5 + r.next() * 3, 1);
    o.center.set(r.pick([0, 0.25, 0.5, 0.75, 1, -0.2]), r.pick([0, 0.25, 0.5, 0.75, 1, 1.3]));
    o.material.rotation = r.pick([0, -0, 0.3, -0.7, Math.PI / 2, Math.PI]);
    o.material.sizeAttenuation = r.pick([true, false]);
    o.updateMatrixWorld(true);
  } },
  { name: 'raycast', run: (L, s, r) => {
    const o = r.pick(s.sprites);
    o.updateMatrixWorld(true);
    let cam;
    if (r.next() < 0.6) {
      cam = new L.PerspectiveCamera(60, 1.2, 0.1, 100);
    } else {
      cam = new L.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    }
    cam.position.set((r.next() - 0.5) * 4, (r.next() - 0.5) * 4, 6 + r.next() * 4);
    cam.lookAt(o.position);
    cam.updateMatrixWorld(true);
    const rc = new L.Raycaster();
    rc.near = r.pick([0, 2, 5]);
    rc.far = r.pick([Infinity, 8, 20]);
    rc.setFromCamera(new L.Vector2((r.next() - 0.5) * 0.8, (r.next() - 0.5) * 0.8), cam);
    const hits = [];
    o.raycast(rc, hits);
    return hitSnap(hits);
  } },
  { name: 'intersectsFrustum', run: (L, s, r) => {
    const o = r.pick(s.sprites);
    o.updateMatrixWorld(true);
    const cam = new L.PerspectiveCamera(50, 1, 0.5, 30);
    cam.position.set(0, 0, r.pick([5, 12, 80]));
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    const frustum = new L.Frustum().setFromProjectionMatrix(
      new L.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
    return o.intersectsFrustum(frustum);
  } },
  { name: 'copy_clone', run: (L, s, r) => {
    const a = r.pick(s.sprites), b = r.pick(s.sprites);
    if (a !== b) {
      b.count = r.pick([1, 4]);
      const child = new L.Object3D();
      child.name = 'ch';
      if (b.children.length === 0 && r.next() < 0.5) b.add(child);
      const rec = r.pick([undefined, true, false]);
      const ret = rec === undefined ? a.copy(b) : a.copy(b, rec);
      const cl = b.clone(rec);
      return [
        ret === a, a.center !== b.center, a.center.toArray(), a.material === b.material, a.count,
        cl.constructor.name, cl.center !== b.center, cl.center.toArray(), cl.children.length,
      ];
    }
    return 'same';
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const o = r.pick(s.sprites);
    if (r.next() < 0.5) return stripJson(o.toJSON());
    const g = new L.Group();
    g.add(o.clone());
    return stripJson(g.toJSON());
  } },
];

const nSprite = differential({
  title: 'Sprite', upstream: USpr, threelil: LSpr, ops: sprOps, sequences: 800, length: 12,
  setup: (L) => {
    const s = { sprites: [new L.Sprite(), new L.SubSprite()] };
    s.sprites[0].name = 'sp0';
    s.sprites[1].name = 'sp1';
    Object.defineProperty(s, 'objects', { get: () => sprSnap(s) });
    return s;
  },
});

// Deterministic Sprite shared geometry & both-triangle raycast + null camera error + copy without center
{
  const inspectSpriteGeom = (M) => {
    const s1 = new M.Sprite(), s2 = new M.Sprite();
    const g = s1.geometry;
    const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index;
    return [
      s1.geometry === s2.geometry,
      Array.from(idx.array), idx.itemSize,
      pos.isInterleavedBufferAttribute, pos.itemSize, pos.offset, pos.normalized, pos.count,
      uv.isInterleavedBufferAttribute, uv.itemSize, uv.offset, uv.normalized, uv.count,
      pos.data === uv.data, pos.data.stride, Array.from(pos.data.array),
    ];
  };
  assertSame(inspectSpriteGeom(up), inspectSpriteGeom(lil), 'Sprite shared InterleavedBuffer geometry');

  // Hit both triangle 1 (lower-right) and triangle 2 (upper-left) with & without rotation & sizeAttenuation
  const runSpriteHits = (M) => {
    const out = [];
    for (const rot of [0, Math.PI / 6, -Math.PI / 3]) {
      for (const atten of [true, false]) {
        for (const isPersp of [true, false]) {
          const sp = new M.Sprite(new M.SpriteMaterial({ rotation: rot, sizeAttenuation: atten }));
          sp.scale.set(2, 3, 1);
          sp.center.set(0.25, 0.75);
          sp.position.set(0.2, -0.3, -2);
          sp.updateMatrixWorld(true);
          const cam = isPersp ? new M.PerspectiveCamera(60, 1, 0.1, 100) : new M.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
          cam.position.set(0, 0, 5);
          cam.lookAt(0, 0, 0);
          cam.updateMatrixWorld(true);
          for (const [nx, ny] of [[0.08, -0.08], [-0.08, 0.08], [0, 0], [0.9, 0.9]]) {
            const rc = new M.Raycaster();
            rc.setFromCamera(new M.Vector2(nx, ny), cam);
            out.push(hitSnap(rc.intersectObject(sp)));
          }
        }
      }
    }
    // copy from source without .center (e.g., plain Object3D)
    const sp = new M.Sprite();
    sp.center.set(0.1, 0.9);
    const o3 = new M.Object3D();
    o3.name = 'plain';
    sp.copy(o3);
    out.push([sp.name, sp.center.toArray(), sp.material]);
    return out;
  };
  assertSame(runSpriteHits(up), runSpriteHits(lil), 'Sprite raycast triangles/rotation/sizeAttenuation/copy');

  // Sprite raycast with raycaster.camera === null -> error + throw
  const runNullCam = (M) => {
    const logs = [];
    let err = null;
    con.run(logs, () => {
      const sp = new M.Sprite();
      const rc = new M.Raycaster(new M.Vector3(0, 0, 5), new M.Vector3(0, 0, -1));
      try { sp.raycast(rc, []); } catch (e) { err = e.constructor.name; }
    });
    return [logs, err];
  };
  assertSame(runNullCam(up), runNullCam(lil), 'Sprite raycast with null camera');
}

// ============================================================================
// 4. setConsoleFunction integration for Line/LineSegments warnings & Sprite error
// ============================================================================
{
  const logsU = [], logsL = [];
  upSetConsole((...a) => logsU.push(a));
  lil.setConsoleFunction((...a) => logsL.push(a));

  const gU = new up.BufferGeometry().setIndex([0, 1]);
  const gL = new lil.BufferGeometry().setIndex([0, 1]);
  new up.Line(gU).computeLineDistances();
  new lil.Line(gL).computeLineDistances();
  new up.LineSegments(gU).computeLineDistances();
  new lil.LineSegments(gL).computeLineDistances();
  try { new up.Sprite().raycast(new up.Raycaster(), []); } catch {}
  try { new lil.Sprite().raycast(new lil.Raycaster(), []); } catch {}

  upSetConsole(null);
  lil.setConsoleFunction(null);
  assertSame(logsU, logsL, 'Line/LineSegments/Sprite setConsoleFunction messages');
}

// ============================================================================
// 5. Class shape, arity, descriptors, prototype chains
// ============================================================================
for (const name of ['Line', 'LineSegments', 'LineLoop', 'Points', 'Sprite']) {
  shape(name, up[name], lil[name]);
  assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own property descriptors`);
  assertSame(Object.getPrototypeOf(up[name]).name, Object.getPrototypeOf(lil[name]).name, `${name} static prototype`);
  assertSame(Object.getPrototypeOf(up[name].prototype).constructor.name, Object.getPrototypeOf(lil[name].prototype).constructor.name, `${name} prototype chain`);
}

assertSame(up.Line.prototype.copy.length, lil.Line.prototype.copy.length, 'Line.prototype.copy.length');
assertSame(up.Line.prototype.raycast.length, lil.Line.prototype.raycast.length, 'Line.prototype.raycast.length');
assertSame(up.Line.prototype.intersectsFrustum.length, lil.Line.prototype.intersectsFrustum.length, 'Line.prototype.intersectsFrustum.length');
assertSame(up.Line.prototype.computeLineDistances.length, lil.Line.prototype.computeLineDistances.length, 'Line.prototype.computeLineDistances.length');
assertSame(up.LineSegments.prototype.computeLineDistances.length, lil.LineSegments.prototype.computeLineDistances.length, 'LineSegments.prototype.computeLineDistances.length');
assertSame(up.Points.prototype.copy.length, lil.Points.prototype.copy.length, 'Points.prototype.copy.length');
assertSame(up.Points.prototype.raycast.length, lil.Points.prototype.raycast.length, 'Points.prototype.raycast.length');
assertSame(up.Points.prototype.intersectsFrustum.length, lil.Points.prototype.intersectsFrustum.length, 'Points.prototype.intersectsFrustum.length');
assertSame(up.Sprite.prototype.copy.length, lil.Sprite.prototype.copy.length, 'Sprite.prototype.copy.length');
assertSame(up.Sprite.prototype.raycast.length, lil.Sprite.prototype.raycast.length, 'Sprite.prototype.raycast.length');
assertSame(up.Sprite.prototype.intersectsFrustum.length, lil.Sprite.prototype.intersectsFrustum.length, 'Sprite.prototype.intersectsFrustum.length');
assertSame(up.Sprite.prototype.toJSON.length, lil.Sprite.prototype.toJSON.length, 'Sprite.prototype.toJSON.length');

con.restore();
console.log(`ObjectsLinePointsSprite: ${nLine + nPoints + nSprite} differential steps equal (Line/LineSegments/LineLoop ${nLine}, Points ${nPoints}, Sprite ${nSprite}), 5 class shapes equal`);
