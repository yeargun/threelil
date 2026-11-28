// Cameras (Camera, PerspectiveCamera, OrthographicCamera, ArrayCamera, CubeCamera, StereoCamera):
// random operation sequences through upstream (src) and threelil (dist), covering projection matrices,
// view offsets, focal length / film gauge / film offset, view bounds / size, reversedDepth, WebGL/WebGPU
// coordinate systems, updateMatrixWorld/updateWorldMatrix with unit & non-unit scale, getWorldDirection,
// CubeCamera update with mock WebGL & WebGPU renderers, StereoCamera update & caching, copy, clone,
// toJSON, class shapes, descriptors, arities, and plain-JS subclasses.
import { differential, assertSame, rng } from './harness.mjs';
import { shape } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const counters = new Map();
const seq = (L) => { const k = L === UL ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };

const make = (M) => {
  class SubCamera extends M.Camera {
    constructor() { super(); this.tag = 'sc'; this.worldUpdates = 0; }
    updateMatrixWorld(force) { this.worldUpdates++; super.updateMatrixWorld(force); }
    copy(source, recursive) { const r = super.copy(source, recursive); this.tag = source.tag; return r; }
  }
  class SubPerspectiveCamera extends M.PerspectiveCamera {
    constructor(fov, aspect, near, far) { super(fov, aspect, near, far); this.projUpdates = (this.projUpdates ?? 0); }
    updateProjectionMatrix() { this.projUpdates = (this.projUpdates ?? 0) + 1; super.updateProjectionMatrix(); }
    toJSON(meta) { const d = super.toJSON(meta); d.object.projUpdates = this.projUpdates; return d; }
  }
  class SubOrthographicCamera extends M.OrthographicCamera {
    constructor(l, r, t, b, n, f) { super(l, r, t, b, n, f); this.projUpdates = (this.projUpdates ?? 0); }
    updateProjectionMatrix() { this.projUpdates = (this.projUpdates ?? 0) + 1; super.updateProjectionMatrix(); }
  }
  class SubArrayCamera extends M.ArrayCamera {
    constructor(arr) { super(arr); this.tag = 'sa'; }
  }
  class SubCubeCamera extends M.CubeCamera {
    constructor(near, far, rt) { super(near, far, rt); this.coordUpdates = 0; }
    updateCoordinateSystem() { this.coordUpdates++; super.updateCoordinateSystem(); }
  }
  class SubStereoCamera extends M.StereoCamera {
    constructor() { super(); this.updates = 0; }
    update(cam) { this.updates++; super.update(cam); }
  }
  return { ...M, SubCamera, SubPerspectiveCamera, SubOrthographicCamera, SubArrayCamera, SubCubeCamera, SubStereoCamera };
};
const UL = make(up), LL = make(lil);

const posFloat = (r, lo = 0.05, hi = 50) => lo + r.next() * (hi - lo);
const coordOf = (L, r) => r.pick([L.WebGLCoordinateSystem, L.WebGPUCoordinateSystem]);

const makeRT = (mipmapsAutoUpdate = true) => ({
  id: 'rt',
  texture: { mipmapsAutoUpdate, needsPMREMUpdate: false },
});

const makeMockRenderer = (L, r, log) => {
  const isWebGL = r.next() < 0.5;
  const revDepth = r.pick([false, true, 0, 1]);
  const autoClear = r.pick([true, false, undefined]);
  const coord = r.next() < 0.9 ? coordOf(L, r) : 9999;
  let curRT = { id: 'prevRT' };
  let curFace = r.int(6);
  let curMip = r.int(4);
  const renderer = {
    isWebGLRenderer: isWebGL,
    coordinateSystem: coord,
    autoClear,
    reversedDepthBuffer: revDepth,
    xr: { enabled: r.next() < 0.5 },
    state: { buffers: { depth: { getReversed: () => revDepth } } },
    getRenderTarget: () => curRT,
    getActiveCubeFace: () => curFace,
    getActiveMipmapLevel: () => curMip,
    setRenderTarget(rt, face, mip) {
      curRT = rt; curFace = face; curMip = mip;
      log.push(['setRT', rt ? rt.id : null, face, mip]);
    },
    clearDepth() { log.push(['clearDepth']); },
    render(scene, cam) {
      log.push(['render', scene.name, cam.type, cam.fov, cam.near, cam.far, cam.up.toArray(), cam.quaternion.toArray(), cam.matrixWorld.elements.slice(), renderer.xr.enabled, cam.parent ? cam.parent.renderTarget.texture.mipmapsAutoUpdate : null]);
    },
  };
  return renderer;
};

const camSnap = (c) => ({
  ctor: c.constructor.name,
  keys: Object.keys(c),
  type: c.type,
  name: c.name,
  isCamera: c.isCamera,
  isPerspectiveCamera: c.isPerspectiveCamera,
  isOrthographicCamera: c.isOrthographicCamera,
  isArrayCamera: c.isArrayCamera,
  isMultiViewCamera: c.isMultiViewCamera,
  perCameraFrustumCulled: c.perCameraFrustumCulled,
  position: c.position.toArray(),
  quaternion: c.quaternion.toArray(),
  scale: c.scale.toArray(),
  matrix: Array.from(c.matrix.elements),
  matrixWorld: Array.from(c.matrixWorld.elements),
  matrixWorldInverse: c.matrixWorldInverse ? Array.from(c.matrixWorldInverse.elements) : null,
  projectionMatrix: c.projectionMatrix ? Array.from(c.projectionMatrix.elements) : null,
  projectionMatrixInverse: c.projectionMatrixInverse ? Array.from(c.projectionMatrixInverse.elements) : null,
  coordinateSystem: c.coordinateSystem,
  reversedDepth: c.reversedDepth,
  _reversedDepth: c._reversedDepth,
  fov: c.fov,
  zoom: c.zoom,
  near: c.near,
  far: c.far,
  focus: c.focus,
  aspect: c.aspect,
  left: c.left,
  right: c.right,
  top: c.top,
  bottom: c.bottom,
  view: c.view ? Object.assign({}, c.view) : c.view,
  filmGauge: c.filmGauge,
  filmOffset: c.filmOffset,
  camerasLen: c.cameras ? c.cameras.length : null,
  activeMipmapLevel: c.activeMipmapLevel,
  layers: c.layers ? c.layers.mask : null,
  children: c.children ? c.children.map((ch) => [ch.type, ch.name, ch.layers.mask, ch.up.toArray(), ch.quaternion.toArray(), Array.from(ch.matrixWorld.elements)]) : null,
  worldUpdates: c.worldUpdates,
  projUpdates: c.projUpdates,
  coordUpdates: c.coordUpdates,
  tag: c.tag,
});

const stereoSnap = (st) => ({
  ctor: st.constructor.name,
  keys: Object.keys(st),
  type: st.type,
  aspect: st.aspect,
  eyeSep: st.eyeSep,
  _cache: Object.assign({}, st._cache),
  cameraL: [
    st.cameraL.layers.mask,
    st.cameraL.matrixAutoUpdate,
    st.cameraL.matrixWorldNeedsUpdate,
    Array.from(st.cameraL.matrix.elements),
    Array.from(st.cameraL.projectionMatrix.elements),
  ],
  cameraR: [
    st.cameraR.layers.mask,
    st.cameraR.matrixAutoUpdate,
    st.cameraR.matrixWorldNeedsUpdate,
    Array.from(st.cameraR.matrix.elements),
    Array.from(st.cameraR.projectionMatrix.elements),
  ],
  updates: st.updates,
});

const randTransform = (o, r) => {
  o.position.set(r.num(), r.num(), r.num());
  o.rotation.set(r.num(), r.num(), r.num(), r.pick(['XYZ', 'YXZ', 'ZYX']));
  if (r.next() < 0.5) {
    o.scale.set(1, 1, 1);
  } else {
    o.scale.set(r.pick([1, 2, -1, 0.5, posFloat(r, 0.2, 4)]), r.pick([1, 3, 0.25, posFloat(r, 0.2, 4)]), r.pick([1, -2, 0.5, posFloat(r, 0.2, 4)]));
  }
};

const ops = [
  { name: 'newCam', run: (L, s, r) => {
    const c = r.next() < 0.5 ? new L.Camera() : new L.SubCamera();
    c.name = 'c' + r.int(10);
    s.cams[r.int(s.cams.length)] = c;
  } },
  { name: 'newPersp', run: (L, s, r) => {
    const mode = r.int(3);
    const C = r.next() < 0.5 ? L.PerspectiveCamera : L.SubPerspectiveCamera;
    const c = mode === 0 ? new C() : mode === 1 ? new C(posFloat(r, 5, 160), posFloat(r, 0.2, 4), posFloat(r, 0.01, 2), posFloat(r, 10, 5000)) : new C(undefined, undefined, posFloat(r, 0.1, 1), undefined);
    s.persps[r.int(s.persps.length)] = c;
  } },
  { name: 'newOrtho', run: (L, s, r) => {
    const mode = r.int(3);
    const C = r.next() < 0.5 ? L.OrthographicCamera : L.SubOrthographicCamera;
    const c = mode === 0 ? new C() : mode === 1 ? new C(-posFloat(r, 1, 20), posFloat(r, 1, 20), posFloat(r, 1, 20), -posFloat(r, 1, 20), r.pick([0, 0.1, 1]), posFloat(r, 5, 1000)) : new C(undefined, posFloat(r, 1, 5), undefined, undefined, undefined, undefined);
    s.orthos[r.int(s.orthos.length)] = c;
  } },
  { name: 'newArray', run: (L, s, r) => {
    const C = r.next() < 0.5 ? L.ArrayCamera : L.SubArrayCamera;
    const c = r.next() < 0.5 ? new C() : new C([s.persps[0], s.persps[1]]);
    c.isMultiViewCamera = r.next() < 0.5;
    c.perCameraFrustumCulled = r.next() < 0.5;
    s.arrays[r.int(s.arrays.length)] = c;
  } },
  { name: 'newCube', run: (L, s, r) => {
    const C = r.next() < 0.5 ? L.CubeCamera : L.SubCubeCamera;
    const rt = makeRT(r.next() < 0.5);
    const c = r.next() < 0.3 ? new C() : new C(posFloat(r, 0.05, 2), posFloat(r, 10, 500), rt);
    if (!c.renderTarget) c.renderTarget = rt;
    c.activeMipmapLevel = r.int(4);
    s.cubes[r.int(s.cubes.length)] = c;
  } },
  { name: 'transformWorld', run: (L, s, r) => {
    const c = r.pick([...s.cams, ...s.persps, ...s.orthos, ...s.arrays]);
    randTransform(c, r);
    const parent = new L.Object3D();
    randTransform(parent, r);
    if (r.next() < 0.5) parent.add(c);
    if (r.next() < 0.5) {
      c.updateMatrixWorld(r.pick([undefined, true, false]));
    } else {
      c.updateWorldMatrix(r.pick([true, false]), r.pick([true, false]), r.pick([undefined, true, false]));
    }
    const dir = c.getWorldDirection(new L.Vector3());
    if (c.parent) c.removeFromParent();
    return dir.toArray();
  } },
  { name: 'lookAt', run: (L, s, r) => {
    const c = r.pick([...s.cams, ...s.persps, ...s.orthos]);
    c.position.set(r.num(), r.num(), r.num());
    c.lookAt(r.num(), r.num(), r.num());
    c.updateMatrixWorld();
    return [c.quaternion.toArray(), c.getWorldDirection(new L.Vector3()).toArray()];
  } },
  { name: 'perspProj', run: (L, s, r) => {
    const c = s.persps[r.int(s.persps.length)];
    c.fov = posFloat(r, 1, 175);
    c.aspect = posFloat(r, 0.2, 5);
    c.near = posFloat(r, 0.01, 5);
    c.far = c.near + posFloat(r, 1, 2000);
    c.zoom = posFloat(r, 0.1, 10);
    c.focus = posFloat(r, 0.5, 50);
    c.filmGauge = posFloat(r, 10, 70);
    c.filmOffset = r.next() < 0.4 ? 0 : (r.next() - 0.5) * 20;
    c.coordinateSystem = r.next() < 0.92 ? coordOf(L, r) : 9999;
    c._reversedDepth = r.pick([false, true, 0, 1]);
    c.updateProjectionMatrix();
    const minT = new L.Vector2(), maxT = new L.Vector2(), size = new L.Vector2();
    const dist = posFloat(r, 1, 50);
    c.getViewBounds(dist, minT, maxT);
    const sz = c.getViewSize(dist, size);
    return [c.getFilmWidth(), c.getFilmHeight(), c.getEffectiveFOV(), c.getFocalLength(), minT.toArray(), maxT.toArray(), sz.toArray()];
  } },
  { name: 'perspFocal', run: (L, s, r) => {
    const c = s.persps[r.int(s.persps.length)];
    c.aspect = posFloat(r, 0.2, 4);
    c.filmGauge = posFloat(r, 16, 70);
    c.coordinateSystem = coordOf(L, r);
    c.setFocalLength(posFloat(r, 5, 200));
    return [c.fov, c.getFocalLength()];
  } },
  { name: 'perspViewOffset', run: (L, s, r) => {
    const c = s.persps[r.int(s.persps.length)];
    c.coordinateSystem = coordOf(L, r);
    const prev = c.view;
    if (r.next() < 0.7) {
      c.setViewOffset(1920, 1080, r.int(1000), r.int(500), 100 + r.int(900), 100 + r.int(500));
      if (prev !== null && c.view !== prev) throw new Error('PerspectiveCamera.setViewOffset replaced view object');
    } else {
      c.clearViewOffset();
    }
    return c.view ? Object.assign({}, c.view) : null;
  } },
  { name: 'orthoProj', run: (L, s, r) => {
    const c = s.orthos[r.int(s.orthos.length)];
    const w = posFloat(r, 1, 50), h = posFloat(r, 1, 50);
    c.left = -w + (r.next() - 0.5) * 4;
    c.right = w + (r.next() - 0.5) * 4;
    c.bottom = -h + (r.next() - 0.5) * 4;
    c.top = h + (r.next() - 0.5) * 4;
    c.near = r.pick([0, 0.1, posFloat(r, 0.01, 10)]);
    c.far = c.near + posFloat(r, 1, 1000);
    c.zoom = posFloat(r, 0.1, 10);
    c.coordinateSystem = r.next() < 0.92 ? coordOf(L, r) : 9999;
    c._reversedDepth = r.pick([false, true, 0, 1]);
    c.updateProjectionMatrix();
  } },
  { name: 'orthoViewOffset', run: (L, s, r) => {
    const c = s.orthos[r.int(s.orthos.length)];
    c.coordinateSystem = coordOf(L, r);
    const prev = c.view;
    if (r.next() < 0.7) {
      c.setViewOffset(1920, 1080, r.int(1000), r.int(500), 100 + r.int(900), 100 + r.int(500));
      if (prev !== null && c.view !== prev) throw new Error('OrthographicCamera.setViewOffset replaced view object');
    } else {
      c.clearViewOffset();
    }
    return c.view ? Object.assign({}, c.view) : null;
  } },
  { name: 'copyClone', run: (L, s, r) => {
    const kind = r.int(3);
    const list = kind === 0 ? s.cams : kind === 1 ? s.persps : s.orthos;
    const a = list[0], b = list[1];
    if (r.next() < 0.4) {
      const child = new L.Object3D(); child.name = 'ch' + r.int(5); b.add(child);
    }
    const mode = r.int(4);
    const ret = mode === 0 ? a.copy(b) : a.copy(b, [undefined, true, false][mode - 1]);
    const cloned = a.clone();
    const viewIndep = a.view === null ? cloned.view === null : (cloned.view !== a.view);
    b.clear(); a.clear();
    return [ret === a, viewIndep, camSnap(cloned)];
  } },
  { name: 'toJSON', run: (L, s, r) => {
    const c = r.pick([...s.persps, ...s.orthos, ...s.arrays]);
    const meta = r.pick([undefined, '', false]);
    return c.toJSON(meta);
  } },
  { name: 'cubeCoord', run: (L, s, r) => {
    const c = s.cubes[r.int(s.cubes.length)];
    c.coordinateSystem = r.next() < 0.85 ? coordOf(L, r) : r.pick([null, 1234]);
    c.updateCoordinateSystem();
  } },
  { name: 'cubeUpdate', run: (L, s, r) => {
    const c = s.cubes[r.int(s.cubes.length)];
    if (c.children.length < 6) {
      // Restore after a prior invalid coordinateSystem test removed children.
      s.cubes[0] = new L.CubeCamera(0.5, 100, makeRT(true));
      return 'rebuilt';
    }
    randTransform(c, r);
    const log = [];
    const renderer = makeMockRenderer(L, r, log);
    const scene = new L.Object3D(); scene.name = 'sc' + r.int(5);
    c.activeMipmapLevel = r.int(4);
    c.update(renderer, scene);
    return [log, renderer.xr.enabled, c.renderTarget.texture.mipmapsAutoUpdate, c.renderTarget.texture.needsPMREMUpdate];
  } },
  { name: 'stereoUpdate', run: (L, s, r) => {
    const st = s.stereos[r.int(s.stereos.length)];
    const src = s.persps[r.int(s.persps.length)];
    src.coordinateSystem = coordOf(L, r);
    if (r.next() < 0.6) {
      src.fov = posFloat(r, 15, 120);
      src.aspect = posFloat(r, 0.5, 3);
      src.near = posFloat(r, 0.05, 2);
      src.far = src.near + posFloat(r, 5, 500);
      src.zoom = posFloat(r, 0.5, 4);
      src.focus = posFloat(r, 1, 30);
      src.updateProjectionMatrix();
    }
    if (r.next() < 0.4) {
      st.aspect = posFloat(r, 0.5, 2);
      st.eyeSep = posFloat(r, 0.01, 0.2);
    }
    randTransform(src, r);
    src.updateMatrixWorld();
    st.update(src);
    // Second call tests cache-hit path (same parameters, different transform).
    if (r.next() < 0.5) {
      src.position.x += 1;
      src.updateMatrixWorld();
      st.update(src);
    }
  } },
];

for (const op of ops) {
  const run = op.run;
  op.run = (L, s, r) => {
    seq(L);
    try { return run(L, s, r); } finally { Math.random = realRandom; }
  };
}

const n = differential({
  title: 'Cameras', upstream: UL, threelil: LL, ops, sequences: 1000, length: 16,
  setup: (L) => {
    seq(L);
    const s = {
      cams: [new L.Camera(), new L.SubCamera()],
      persps: [new L.PerspectiveCamera(60, 16 / 9, 0.1, 1000), new L.SubPerspectiveCamera(45, 1, 0.5, 500)],
      orthos: [new L.OrthographicCamera(-5, 5, 5, -5, 0.1, 500), new L.SubOrthographicCamera(-2, 2, 2, -2, 0, 100)],
      arrays: [new L.ArrayCamera(), new L.SubArrayCamera([])],
      cubes: [new L.CubeCamera(0.1, 100, makeRT(true)), new L.SubCubeCamera(1, 50, makeRT(false))],
      stereos: [new L.StereoCamera(), new L.SubStereoCamera()],
    };
    Math.random = realRandom;
    Object.defineProperty(s, 'objects', {
      get: () => [
        s.cams.map(camSnap),
        s.persps.map(camSnap),
        s.orthos.map(camSnap),
        s.arrays.map(camSnap),
        s.cubes.map(camSnap),
        s.stereos.map(stereoSnap),
      ],
    });
    return s;
  },
});

// Class shapes, own property descriptors, prototype chains, arities, read-only reversedDepth, JS subclasses.
const names = ['Camera', 'PerspectiveCamera', 'OrthographicCamera', 'ArrayCamera', 'CubeCamera', 'StereoCamera'];
for (const name of names) shape(name, up[name], lil[name]);

const desc = (o) => Reflect.ownKeys(o).map((k) => {
  const p = Object.getOwnPropertyDescriptor(o, k);
  return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`;
}).join();
for (const name of names) assertSame(desc(new up[name]()), desc(new lil[name]()), `${name} own descriptors`);

// Prototype chains & instanceof.
if (Object.getPrototypeOf(lil.Camera) !== lil.Object3D) throw new Error('Camera base');
if (Object.getPrototypeOf(lil.PerspectiveCamera) !== lil.Camera) throw new Error('PerspectiveCamera base');
if (Object.getPrototypeOf(lil.OrthographicCamera) !== lil.Camera) throw new Error('OrthographicCamera base');
if (Object.getPrototypeOf(lil.ArrayCamera) !== lil.PerspectiveCamera) throw new Error('ArrayCamera base');
if (Object.getPrototypeOf(lil.CubeCamera) !== lil.Object3D) throw new Error('CubeCamera base');
if (Object.getPrototypeOf(lil.StereoCamera) !== Function.prototype) throw new Error('StereoCamera base');

// Explicit arities on constructors and methods.
assertSame([
  up.Camera.length, up.Camera.prototype.copy.length, up.Camera.prototype.clone.length,
  up.Camera.prototype.getWorldDirection.length, up.Camera.prototype.updateMatrixWorld.length, up.Camera.prototype.updateWorldMatrix.length,
  up.PerspectiveCamera.length, up.PerspectiveCamera.prototype.copy.length, up.PerspectiveCamera.prototype.setViewOffset.length,
  up.PerspectiveCamera.prototype.getViewBounds.length, up.PerspectiveCamera.prototype.getViewSize.length, up.PerspectiveCamera.prototype.toJSON.length,
  up.OrthographicCamera.length, up.OrthographicCamera.prototype.copy.length, up.OrthographicCamera.prototype.setViewOffset.length, up.OrthographicCamera.prototype.toJSON.length,
  up.ArrayCamera.length,
  up.CubeCamera.length, up.CubeCamera.prototype.updateCoordinateSystem.length, up.CubeCamera.prototype.update.length,
  up.StereoCamera.length, up.StereoCamera.prototype.update.length,
], [
  lil.Camera.length, lil.Camera.prototype.copy.length, lil.Camera.prototype.clone.length,
  lil.Camera.prototype.getWorldDirection.length, lil.Camera.prototype.updateMatrixWorld.length, lil.Camera.prototype.updateWorldMatrix.length,
  lil.PerspectiveCamera.length, lil.PerspectiveCamera.prototype.copy.length, lil.PerspectiveCamera.prototype.setViewOffset.length,
  lil.PerspectiveCamera.prototype.getViewBounds.length, lil.PerspectiveCamera.prototype.getViewSize.length, lil.PerspectiveCamera.prototype.toJSON.length,
  lil.OrthographicCamera.length, lil.OrthographicCamera.prototype.copy.length, lil.OrthographicCamera.prototype.setViewOffset.length, lil.OrthographicCamera.prototype.toJSON.length,
  lil.ArrayCamera.length,
  lil.CubeCamera.length, lil.CubeCamera.prototype.updateCoordinateSystem.length, lil.CubeCamera.prototype.update.length,
  lil.StereoCamera.length, lil.StereoCamera.prototype.update.length,
], 'camera arities');

// Read-only reversedDepth accessor behavior & subclass override.
for (const M of [up, lil]) {
  const cam = new M.Camera();
  let threw = false;
  try { cam.reversedDepth = true; } catch (e) { threw = e instanceof TypeError; }
  if (!threw) throw new Error('reversedDepth setter should throw TypeError in strict mode');
  cam._reversedDepth = true;
  if (cam.reversedDepth !== true) throw new Error('reversedDepth did not reflect _reversedDepth');
}

// CubeCamera with 0 args: children receive PerspectiveCamera default near/far and share layers reference.
for (const M of [up, lil]) {
  const cc = new M.CubeCamera();
  if (cc.children.length !== 6) throw new Error('CubeCamera children count');
  for (const ch of cc.children) {
    if (ch.fov !== -90 || ch.aspect !== 1 || ch.near !== 0.1 || ch.far !== 2000 || ch.layers !== cc.layers) {
      throw new Error('CubeCamera default child camera mismatch');
    }
  }
}

// JS subclass override reachability (getFilmWidth, getFilmHeight, getViewBounds, updateProjectionMatrix, reversedDepth).
const subTest = (M) => {
  const hits = [];
  class CustomPersp extends M.PerspectiveCamera {
    get reversedDepth() { hits.push('rev'); return true; }
    getFilmWidth() { hits.push('fw'); return super.getFilmWidth(); }
    getFilmHeight() { hits.push('fh'); return super.getFilmHeight(); }
    getViewBounds(d, a, b) { hits.push('vb'); return super.getViewBounds(d, a, b); }
    updateProjectionMatrix() { hits.push('upm'); return super.updateProjectionMatrix(); }
  }
  const c = new CustomPersp(60, 1.5, 0.2, 100);
  c.filmOffset = 3;
  c.updateProjectionMatrix();
  c.setFocalLength(35);
  c.getFocalLength();
  c.getViewSize(10, new M.Vector2());
  return [hits, Array.from(c.projectionMatrix.elements), Array.from(c.projectionMatrixInverse.elements)];
};
assertSame(subTest(up), subTest(lil), 'JS subclass override hooks');

// StereoCamera NaN cache miss & cross-instance _eyeLeft/_eyeRight state.
const stereoNan = (M) => {
  const p = new M.PerspectiveCamera(50, 1.5, 0.1, 100);
  p.focus = NaN;
  const s = new M.StereoCamera();
  s.update(p);
  s.update(p);
  return [stereoSnap(s)];
};
assertSame(stereoNan(up), stereoNan(lil), 'StereoCamera NaN');

console.log(`Cameras: ${n} differential steps equal, 6 class shapes equal`);
