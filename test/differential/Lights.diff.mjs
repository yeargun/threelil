// src/lights: all 12 light and shadow classes, upstream vs threelil.
// Covers constructor defaults & argument patterns, power getter/setter, copy/clone (including recursive
// semantics and subclass arities), toJSON (root & nested meta, SpotLight.map, shadow camera matrix deletion),
// dispose (events + shadow map/mapPass), updateMatrices / _updateMatrix (WebGL/WebGPU/reversedDepth/viewports),
// getViewport/getViewportCount/getCamera/getFrustum/getFrameExtents, Light.registerNode static, class shapes,
// descriptors, arities, and JS subclasses.
import { differential, assertSame, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as U from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const lightNames = [
  'Light', 'AmbientLight', 'DirectionalLight', 'HemisphereLight',
  'LightProbe', 'PointLight', 'RectAreaLight', 'SpotLight',
];
const shadowNames = ['LightShadow', 'DirectionalLightShadow', 'PointLightShadow', 'SpotLightShadow'];

const enrich = (M) => {
  const DirectionalLightShadow = new M.DirectionalLight().shadow.constructor;
  const PointLightShadow = new M.PointLight().shadow.constructor;
  const SpotLightShadow = new M.SpotLight().shadow.constructor;

  class SubLight extends M.Light {
    constructor(c, i) { super(c, i); this.type = 'SubLight'; this.tag = 7; }
    copy(source, recursive) { super.copy(source, recursive); this.tag = source.tag; return this; }
    toJSON(meta) { const d = super.toJSON(meta); d.object.tag = this.tag; return d; }
  }
  class SubSpotLight extends M.SpotLight {
    constructor(c, i, d, a, p, dc) { super(c, i, d, a, p, dc); this.extra = 42; }
    copy(source, recursive) { super.copy(source, recursive); this.extra = source.extra; return this; }
    dispose() { this.disposedSub = true; super.dispose(); }
  }
  class SubShadow extends SpotLightShadow {
    constructor() { super(); this.custom = 3; this.updated = 0; }
    updateMatrices(light) { this.updated++; super.updateMatrices(light); }
    _updateMatrix(cam, mat, fru, vp) { this.matrixCalls = (this.matrixCalls || 0) + 1; super._updateMatrix(cam, mat, fru, vp); }
    copy(source) { super.copy(source); this.custom = source.custom; return this; }
    toJSON() { const o = super.toJSON(); o.custom = this.custom; return o; }
  }

  return { ...M, DirectionalLightShadow, PointLightShadow, SpotLightShadow, SubLight, SubSpotLight, SubShadow };
};

const UL = enrich(U);
const LL = enrich(lil);

const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const counters = new Map();
const seq = (L) => { const k = L === UL ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };
const con = captureConsole();

const randColor = (L, r) => r.pick([
  () => undefined,
  () => r.int(0x1000000),
  () => r.pick(['#ff0088', '#abc', 'coral', 'rgb(12, 34, 56)']),
  () => new L.Color(r.next(), r.next(), r.next()),
])();

const randSH = (L, r) => {
  const sh = new L.SphericalHarmonics3();
  for (let i = 0; i < 9; i++) sh.coefficients[i].set(r.num(), r.num(), r.num());
  return sh;
};

const makeLight = (L, r, name = r.pick([...lightNames, 'SubLight', 'SubSpotLight'])) => {
  const C = L[name];
  const n = r.int(7);
  switch (name) {
    case 'Light': case 'AmbientLight': case 'DirectionalLight': case 'SubLight':
      return n === 0 ? new C() : n === 1 ? new C(randColor(L, r)) : new C(randColor(L, r), r.pick([undefined, 0, r.num()]));
    case 'HemisphereLight':
      return n === 0 ? new C() : n === 1 ? new C(randColor(L, r)) : n === 2 ? new C(randColor(L, r), randColor(L, r)) : new C(randColor(L, r), randColor(L, r), r.pick([undefined, r.num()]));
    case 'LightProbe':
      return n === 0 ? new C() : n === 1 ? new C(randSH(L, r)) : new C(r.next() < 0.3 ? undefined : randSH(L, r), r.pick([undefined, r.num()]));
    case 'PointLight':
      return n === 0 ? new C() : n === 1 ? new C(randColor(L, r)) : n === 2 ? new C(randColor(L, r), r.num()) : n === 3 ? new C(randColor(L, r), r.num(), r.num()) : new C(randColor(L, r), r.num(), r.pick([undefined, 0, r.num()]), r.pick([undefined, r.num()]));
    case 'RectAreaLight':
      return n === 0 ? new C() : n === 1 ? new C(randColor(L, r)) : n === 2 ? new C(randColor(L, r), r.num()) : n === 3 ? new C(randColor(L, r), r.num(), r.num()) : new C(randColor(L, r), r.num(), r.pick([undefined, r.num()]), r.pick([undefined, r.num()]));
    case 'SpotLight': case 'SubSpotLight':
      if (n === 0) return new C();
      if (n === 1) return new C(randColor(L, r));
      if (n === 2) return new C(randColor(L, r), r.num());
      if (n === 3) return new C(randColor(L, r), r.num(), r.num());
      if (n === 4) return new C(randColor(L, r), r.num(), r.num(), r.next() * 1.5);
      if (n === 5) return new C(randColor(L, r), r.num(), r.num(), r.next() * 1.5, r.next());
      return new C(randColor(L, r), r.num(), r.pick([undefined, 0, r.num()]), r.pick([undefined, r.next() * 1.5]), r.pick([undefined, r.next()]), r.pick([undefined, r.num()]));
  }
};

const makeShadow = (L, r, name = r.pick([...shadowNames, 'SubShadow'])) => {
  if (name === 'LightShadow') {
    const cam = r.next() < 0.5 ? new L.OrthographicCamera(-5, 5, 5, -5, 0.5, 500) : new L.PerspectiveCamera(60, 1.5, 0.2, 200);
    return new L.LightShadow(cam);
  }
  return new L[name]();
};

const makeDisposable = (s, tag) => ({ disposed: 0, dispose() { this.disposed++; s.events.push(['mapDispose', tag]); } });

const ops = [
  { name: 'newLight', run: (L, s, r) => { s.lights[r.int(s.lights.length)] = makeLight(L, r); } },
  { name: 'newShadow', run: (L, s, r) => { s.shadows[r.int(s.shadows.length)] = makeShadow(L, r); } },
  { name: 'power', run: (L, s, r) => {
    const l = s.lights[r.int(s.lights.length)];
    if (!('power' in l)) return 'none';
    const before = l.power;
    if (r.next() < 0.5) l.intensity = r.num();
    else l.power = r.num();
    return [before, l.power, l.intensity];
  } },
  { name: 'mutateLight', run: (L, s, r) => {
    const l = s.lights[r.int(s.lights.length)];
    l.color.setHex(r.int(0x1000000));
    l.intensity = r.num();
    l.position.set(r.num(), r.num(), r.num());
    if (l.target) { l.target.position.set(r.num(), r.num(), r.num()); l.target.updateMatrixWorld(true); }
    if (l.isHemisphereLight) l.groundColor.setHex(r.int(0x1000000));
    if (l.isLightProbe) l.sh.scale(r.num());
    if (l.isRectAreaLight) { l.width = r.next() * 20 + 0.1; l.height = r.next() * 20 + 0.1; }
    if (l.isSpotLight) { l.angle = r.next() * 1.4 + 0.05; l.penumbra = r.next(); l.distance = r.pick([0, r.next() * 100]); l.decay = r.num(); }
    if (l.isPointLight) { l.distance = r.pick([0, r.next() * 100]); l.decay = r.num(); }
    if (r.next() < 0.25) l.add(new L.Object3D());
    l.updateMatrixWorld(true);
  } },
  { name: 'spotMap', run: (L, s, r) => {
    const l = s.lights[r.int(s.lights.length)];
    if (!l.isSpotLight) return 'none';
    l.map = r.pick([null, new L.Texture(), { isTexture: false }]);
    return l.map ? !!l.map.isTexture : null;
  } },
  { name: 'copyLight', run: (L, s, r) => {
    const a = s.lights[r.int(s.lights.length)];
    const sameType = s.lights.filter((x) => x.constructor === a.constructor);
    const b = r.pick(sameType);
    if (a === b) return 'self';
    const rec = r.pick([undefined, true, false]);
    const ret = a.copy(b, rec);
    return [ret === a, a.children.length, a.color.getHex(), a.intensity];
  } },
  { name: 'cloneLight', run: (L, s, r) => {
    const a = s.lights[r.int(s.lights.length)];
    const c = a.clone(r.pick([undefined, true, false]));
    const targetDiff = a.target ? c.target !== a.target : true;
    const shadowDiff = a.shadow ? c.shadow !== a.shadow : true;
    s.lights[r.int(s.lights.length)] = c;
    return [c.constructor.name, c !== a, c.color !== a.color, targetDiff, shadowDiff, c.children.length];
  } },
  { name: 'toJSONLight', run: (L, s, r) => {
    const l = s.lights[r.int(s.lights.length)];
    const mode = r.int(3);
    if (mode === 0) return l.toJSON();
    if (mode === 1) return l.toJSON('x');
    const meta = { geometries: {}, materials: {}, textures: {}, images: {}, shapes: {}, skeletons: {}, animations: {}, nodes: {} };
    return [l.toJSON(meta), meta];
  } },
  { name: 'disposeLight', run: (L, s, r) => {
    const l = s.lights[r.int(s.lights.length)];
    l.addEventListener('dispose', () => s.events.push(['lightDispose', l.type]));
    if (l.shadow) {
      l.shadow.map = r.next() < 0.6 ? makeDisposable(s, 'map') : null;
      l.shadow.mapPass = r.next() < 0.6 ? makeDisposable(s, 'mapPass') : null;
    }
    l.dispose();
  } },
  { name: 'mutateShadow', run: (L, s, r) => {
    const sh = s.shadows[r.int(s.shadows.length)];
    sh.intensity = r.num();
    sh.bias = r.num();
    sh.normalBias = r.num();
    sh.radius = r.num();
    sh.blurSamples = r.int(16) + 1;
    sh.mapSize.set(r.pick([128, 256, 512, 1024]), r.pick([128, 256, 512, 1024]));
    sh.mapType = r.pick([L.UnsignedByteType, L.HalfFloatType, L.FloatType]);
    sh.autoUpdate = r.next() < 0.5;
    sh.needsUpdate = r.next() < 0.5;
    sh.biasNode = r.pick([null, { id: 1 }]);
    if (sh.isSpotLightShadow) { sh.focus = r.next() + 0.1; sh.aspect = r.next() * 2 + 0.2; }
    sh.camera.coordinateSystem = r.pick([L.WebGLCoordinateSystem, L.WebGPUCoordinateSystem]);
    sh.camera._reversedDepth = r.next() < 0.3;
    sh.camera.updateProjectionMatrix();
  } },
  { name: 'updateMatrices', run: (L, s, r) => {
    const sh = s.shadows[r.int(s.shadows.length)];
    const light = sh.isSpotLightShadow
      ? new L.SpotLight(0xffffff, 1, r.pick([0, 25, 100]), r.next() * 1.2 + 0.1)
      : new L.DirectionalLight();
    light.position.set(r.next() * 20 - 10, r.next() * 20 + 1, r.next() * 20 - 10);
    light.target.position.set(r.next() * 5 - 2.5, r.next() * 5 - 2.5, r.next() * 5 - 2.5);
    light.updateMatrixWorld(true);
    light.target.updateMatrixWorld(true);
    sh.updateMatrices(light);
    return [
      Array.from(sh.matrix.elements),
      sh.getFrustum().planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]),
      sh.getCamera() === sh.camera,
      sh.getViewportCount(),
      sh.getViewport(0).toArray(),
      sh.getFrameExtents().toArray(),
    ];
  } },
  { name: 'updateMatrixViewport', run: (L, s, r) => {
    const sh = s.shadows[r.int(s.shadows.length)];
    sh._frameExtents.set(r.pick([1, 2, 4]), r.pick([1, 2]));
    const vp = r.next() < 0.5 ? undefined : new L.Vector4(r.int(2), r.int(2), 1, 1);
    const outM = new L.Matrix4();
    const outF = new L.Frustum();
    sh._updateMatrix(sh.camera, outM, outF, vp);
    return [Array.from(outM.elements), outF.planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant])];
  } },
  { name: 'copyShadow', run: (L, s, r) => {
    const a = s.shadows[r.int(s.shadows.length)];
    const sameType = s.shadows.filter((x) => x.constructor === a.constructor);
    const b = r.pick(sameType);
    const ret = a.copy(b);
    return [ret === a, a.camera !== b.camera, a.mapSize !== b.mapSize, a.mapSize.toArray()];
  } },
  { name: 'cloneShadow', run: (L, s, r) => {
    const a = s.shadows[r.int(s.shadows.length)];
    const c = a.clone();
    s.shadows[r.int(s.shadows.length)] = c;
    return [c.constructor.name, c !== a, c.camera !== a.camera, c.mapSize !== a.mapSize];
  } },
  { name: 'toJSONShadow', run: (L, s, r) => {
    const sh = s.shadows[r.int(s.shadows.length)];
    const j = sh.toJSON();
    return [j, 'matrix' in j.camera];
  } },
  { name: 'disposeShadow', run: (L, s, r) => {
    const sh = s.shadows[r.int(s.shadows.length)];
    sh.map = r.next() < 0.5 ? makeDisposable(s, 'sMap') : null;
    sh.mapPass = r.next() < 0.5 ? makeDisposable(s, 'sPass') : null;
    sh.dispose();
  } },
];

for (const op of ops) {
  const run = op.run;
  op.run = (L, s, r) => {
    seq(L);
    try { return con.run(s.log, () => run(L, s, r)); }
    finally { Math.random = realRandom; }
  };
}

const n = differential({
  title: 'Lights', upstream: UL, threelil: LL, ops, sequences: 800, length: 16,
  setup: (L, r) => {
    seq(L);
    const s = {
      lights: [...lightNames.map((name) => makeLight(L, r, name)), makeLight(L, r, 'SubLight'), makeLight(L, r, 'SubSpotLight')],
      shadows: [...shadowNames.map((name) => makeShadow(L, r, name)), makeShadow(L, r, 'SubShadow')],
      events: [],
      log: [],
    };
    Math.random = realRandom;
    s.objects = [s.lights, s.shadows, s.events, s.log];
    return s;
  },
});

// Shape, descriptors, arities, inheritance chain for all 12 classes.
for (const name of lightNames) {
  shape(name, UL[name], LL[name]);
  assertSame(Object.getPrototypeOf(LL[name]).name, Object.getPrototypeOf(UL[name]).name, `${name} base`);
}
for (const name of shadowNames) {
  const mk = name === 'LightShadow' ? (C) => new C(new (C === UL.LightShadow ? UL : LL).OrthographicCamera()) : (C) => new C();
  shape(name, UL[name], LL[name], mk);
  assertSame(Object.getPrototypeOf(LL[name]).name, Object.getPrototypeOf(UL[name]).name, `${name} base`);
}

// Own property descriptors on instances (including non-enumerable Object3D props).
const desc = (o) => Reflect.ownKeys(o).map((k) => {
  const p = Object.getOwnPropertyDescriptor(o, k);
  return `${String(k)}:${+!!p.writable}${+!!p.enumerable}${+!!p.configurable}`;
}).join();
for (const name of lightNames) {
  assertSame(desc(new UL[name]()), desc(new LL[name]()), `${name} instance descriptors`);
}
for (const name of shadowNames) {
  const ua = name === 'LightShadow' ? new UL.LightShadow(new UL.OrthographicCamera()) : new UL[name]();
  const la = name === 'LightShadow' ? new LL.LightShadow(new LL.OrthographicCamera()) : new LL[name]();
  assertSame(desc(ua), desc(la), `${name} instance descriptors`);
}

// Light.registerNode static: descriptor, name, length, subclass isolation.
assertSame(UL.Light.registerNode.name, LL.Light.registerNode.name, 'registerNode.name');
assertSame(UL.Light.registerNode.length, LL.Light.registerNode.length, 'registerNode.length');
{
  class FakeNodeA {}
  class FakeNodeB {}
  class CustomU extends UL.Light {}
  class CustomL extends LL.Light {}
  UL.Light.registerNode(FakeNodeA);
  LL.Light.registerNode(FakeNodeA);
  CustomU.registerNode(FakeNodeB);
  CustomL.registerNode(FakeNodeB);
  assertSame(UL.Light.prototype._lightNode, LL.Light.prototype._lightNode, 'Light._lightNode');
  assertSame(CustomU.prototype._lightNode, CustomL.prototype._lightNode, 'CustomLight._lightNode');
  assertSame(new CustomU()._lightNode === FakeNodeB, new CustomL()._lightNode === FakeNodeB, 'CustomLight instance _lightNode');
  assertSame(new UL.AmbientLight()._lightNode === FakeNodeA, new LL.AmbientLight()._lightNode === FakeNodeA, 'inherited _lightNode');
  delete UL.Light.prototype._lightNode;
  delete LL.Light.prototype._lightNode;
}

// LightProbe default sh creates a distinct SphericalHarmonics3 per instance.
{
  const p1 = new LL.LightProbe(), p2 = new LL.LightProbe();
  if (p1.sh === p2.sh) throw new Error('LightProbe shared default SphericalHarmonics3');
}

// Object3D.DEFAULT_UP read dynamically by DirectionalLight, HemisphereLight, SpotLight constructors.
for (const M of [UL, LL]) M.Object3D.DEFAULT_UP.set(0, 0, 1);
for (const name of ['DirectionalLight', 'HemisphereLight', 'SpotLight']) {
  const u = new UL[name](), l = new LL[name]();
  assertSame(u.position.toArray(), l.position.toArray(), `${name} DEFAULT_UP position`);
  assertSame(Array.from(u.matrix.elements), Array.from(l.matrix.elements), `${name} DEFAULT_UP matrix`);
}
for (const M of [UL, LL]) M.Object3D.DEFAULT_UP.set(0, 1, 0);

// Copy recursive=false behavior: DirectionalLight/LightProbe/RectAreaLight ignore 2nd arg (arity 1) vs
// Light/HemisphereLight/PointLight/SpotLight honor it (arity 2).
for (const name of lightNames) {
  const runCopy = (M) => {
    const a = new M[name](), b = new M[name]();
    b.add(new M.Object3D());
    a.copy(b, false);
    return a.children.length;
  };
  assertSame(runCopy(UL), runCopy(LL), `${name}.copy(src, false) children`);
}

// SpotLightShadow.updateMatrices: skips updateProjectionMatrix when unchanged, updates when changed.
{
  const check = (M) => {
    const s = new M.SpotLight(0xffffff, 1, 0, Math.PI / 4);
    s.position.set(1, 2, 3); s.target.position.set(0, 0, 0);
    s.updateMatrixWorld(true); s.target.updateMatrixWorld(true);
    let calls = 0;
    const orig = s.shadow.camera.updateProjectionMatrix.bind(s.shadow.camera);
    s.shadow.camera.updateProjectionMatrix = () => { calls++; orig(); };
    s.shadow.updateMatrices(s);
    const c1 = calls;
    s.shadow.updateMatrices(s);
    const c2 = calls;
    s.distance = 50;
    s.shadow.updateMatrices(s);
    const c3 = calls;
    return [c1, c2, c3, s.shadow.camera.fov, s.shadow.camera.aspect, s.shadow.camera.far];
  };
  assertSame(check(UL), check(LL), 'SpotLightShadow updateProjectionMatrix caching');
}

// Verify public exports match upstream for all 9 Three.Core.js light exports.
for (const name of [...lightNames, 'LightShadow']) {
  if (typeof lil[name] !== 'function') throw new Error(`missing export ${name}`);
}

con.restore();
console.log(`Lights: ${n} differential steps equal, ${lightNames.length + shadowNames.length} class shapes equal`);
