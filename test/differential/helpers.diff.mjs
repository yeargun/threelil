// The src/helpers classes through upstream and threelil, each side on its own classes (and its own objects as
// arguments). Constructor parameters: defaults, integers, fractional, negative, NaN, numeric strings, colors as
// hex / string / Color. Then random method sequences (setColors, update, setFromObject, updateMatrixWorld after
// moving the tracked box / plane / object / bones, setDirection near and away from ±y, setLength with and
// without defaults, setColor, copy, clone, toJSON, dispose events). Compared: own keys in order, transforms and
// matrices, every geometry attribute (Object.is per element), index, bounding sphere, material state, children,
// uuids (Math.random seeded alike on both sides), return values, thrown errors. Plus class shapes and JS
// subclasses.
import { assertSame, rng } from './harness.mjs';
import { shape as classShape, captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/Three.js';
import * as lil from '../../dist/three.module.js';

const realRandom = Math.random;
const seeded = (seed) => rng(seed).next;
const names = ['AxesHelper', 'GridHelper', 'PolarGridHelper', 'BoxHelper', 'Box3Helper', 'PlaneHelper', 'SkeletonHelper', 'ArrowHelper',
  'PointLightHelper', 'HemisphereLightHelper', 'DirectionalLightHelper', 'SpotLightHelper', 'CameraHelper'];
const makeShape = {
  BoxHelper: (C) => new C(undefined), SkeletonHelper: (C) => new C(new C.__lib.Object3D()),
  PointLightHelper: (C) => new C(new C.__lib.PointLight()), HemisphereLightHelper: (C) => new C(new C.__lib.HemisphereLight()),
  DirectionalLightHelper: (C) => new C(new C.__lib.DirectionalLight()), SpotLightHelper: (C) => new C(new C.__lib.SpotLight()),
  CameraHelper: (C) => new C(new C.__lib.PerspectiveCamera()),
};
for (const n of names) {
  up[n].__lib = up; lil[n].__lib = lil;
  // each side from the same seed (ArrowHelper's shared line/cone geometries are created here, uuids included)
  const make = makeShape[n] || ((C) => new C());
  try { classShape(n, up[n], lil[n], (C) => { Math.random = seeded(1); return make(C); }); } finally { Math.random = realRandom; }
  delete up[n].__lib; delete lil[n].__lib;
}

const arr = (a) => a && Array.from(a);
function attr(a) {
  if (a === null || a === undefined) return a;
  return {
    ctor: a.constructor.name, array: a.array.constructor.name, values: arr(a.array), itemSize: a.itemSize,
    count: a.count, normalized: a.normalized, version: a.version, keys: Object.keys(a).join(),
  };
}
function geo(g) {
  const attributes = {};
  for (const k of Object.keys(g.attributes)) attributes[k] = attr(g.attributes[k]);
  const s = g.boundingSphere;
  return {
    keys: Object.keys(g).join(), ctor: g.constructor.name, type: g.type, uuid: g.uuid, index: attr(g.index), attributes,
    sphere: s && [...s.center.toArray(), s.radius], parameters: g.parameters,
  };
}
function mat(m) {
  const out = { keys: Object.keys(m).join(), ctor: m.constructor.name, uuid: m.uuid };
  for (const k of ['vertexColors', 'toneMapped', 'opacity', 'transparent', 'depthWrite', 'depthTest', 'version']) out[k] = m[k];
  out.color = [m.color.r, m.color.g, m.color.b];
  return out;
}
function obj(o) {
  return {
    keys: Object.keys(o).join(), ctor: o.constructor.name, type: o.type, uuid: o.uuid, name: o.name,
    position: o.position.toArray(), quaternion: o.quaternion.toArray(), scale: o.scale.toArray(),
    rotation: [o.rotation.x, o.rotation.y, o.rotation.z, o.rotation.order],
    matrix: arr(o.matrix.elements), matrixWorld: arr(o.matrixWorld.elements), matrixAutoUpdate: o.matrixAutoUpdate,
    geometry: o.geometry && geo(o.geometry), material: o.material && mat(o.material),
    children: o.children.map(obj), size: o.size, isSkeletonHelper: o.isSkeletonHelper,
    bones: o.bones && o.bones.length, sameMatrix: o.root ? o.matrix === o.root.matrixWorld : undefined,
    line: o.line && o.line.uuid, cone: o.cone && o.cone.uuid, color: o.color && (o.color.isColor ? o.color.toArray() : o.color),
    light: o.light && o.light.uuid, camera: o.camera && o.camera.uuid, pointMap: o.pointMap && JSON.stringify(o.pointMap),
    lightPlane: o.lightPlane && o.lightPlane.uuid, targetLine: o.targetLine && o.targetLine.uuid,
    helperMaterial: o.material && o.material === o.children[0]?.material,
  };
}

const r = rng(20261129);
const num = () => {
  const u = r.next();
  if (u < 0.08) return r.pick([undefined, NaN, 0, -0, -3, '4', '2.5', 1e-9, 1e6]);
  if (u < 0.5) return r.int(12) + 1;
  return (r.next() - 0.25) * 12;
};
const smallCount = () => r.pick([undefined, 0, 1, 2, 3, 4, 5, 7, 8, 10, 16, 2.5, 0.5, -1, NaN, '6', 3.0000001]);
const vec = (L) => new L.Vector3(num() ?? 0, num() ?? 0, num() ?? 0);
const unit = (L) => {
  const u = r.next();
  if (u < 0.15) return new L.Vector3(0, 1, 0);
  if (u < 0.3) return new L.Vector3(1e-6, -1, 0);
  if (u < 0.35) return new L.Vector3(0, 0.999995, 0.003);
  return new L.Vector3(r.next() - 0.5, r.next() - 0.5, r.next() - 0.5).normalize();
};

// Plans are generated once (with the shared random stream) and replayed on each side with that side's library.
function treePlan() {
  const nodes = [];
  const n = 1 + r.int(8);
  for (let i = 0; i < n; i++) nodes.push({ bone: r.next() < 0.75, parent: i === 0 ? -1 : r.int(i), p: [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), q: [r.next() - 0.5, r.next() - 0.5, r.next() - 0.5, r.next()], s: r.next() < 0.3 ? [2, 0.5, 1] : [1, 1, 1] });
  return nodes;
}
function buildTree(L, plan) {
  const nodes = plan.map((p) => {
    const o = p.bone ? new L.Bone() : new L.Object3D();
    o.position.fromArray(p.p); o.quaternion.fromArray(p.q).normalize(); o.scale.fromArray(p.s);
    return o;
  });
  plan.forEach((p, i) => { if (p.parent >= 0) nodes[p.parent].add(nodes[i]); });
  return nodes;
}

function argsFor(name) {
  // returns (L, ctx) => [args]
  switch (name) {
    case 'AxesHelper': { const s = num(); return () => (s === undefined && r.next() < 0.5 ? [] : [s]); }
    case 'GridHelper': { const a = [num(), smallCount(), r.int(3), r.int(3)]; return (L) => [a[0], a[1], [undefined, 0x00ff00, 'blue'][a[2]], [undefined, 0x111111, new L.Color(0.2, 0.3, 0.4)][a[3]]]; }
    case 'PolarGridHelper': { const a = [num(), smallCount(), smallCount(), r.pick([undefined, 0, 1, 3, 8, 2.5, -2, NaN])]; return () => a; }
    case 'BoxHelper': {
      const kind = r.int(4), g = r.int(3), p = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), c = r.pick([undefined, 0x00ffff]);
      return (L, ctx) => {
        if (kind === 0) return [undefined, c];
        const geom = [() => new L.BoxGeometry(1, 2, 3), () => new L.SphereGeometry(1, 6, 4), () => new L.BufferGeometry()][g]();
        const m = new L.Mesh(geom); m.position.fromArray(p);
        if (kind === 3) { const grp = new L.Group(); grp.add(m); grp.add(new L.Mesh(new L.BoxGeometry(0.5, 0.5, 0.5))); ctx.target = grp; return [grp, c]; }
        ctx.target = m; return [m, c];
      };
    }
    case 'Box3Helper': {
      const empty = r.next() < 0.2, a = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), b = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), c = r.pick([undefined, 0x00ffff, 'white']);
      return (L, ctx) => { ctx.box = empty ? new L.Box3() : new L.Box3().setFromPoints([new L.Vector3(...a), new L.Vector3(...b)]); return [ctx.box, c]; };
    }
    case 'PlaneHelper': {
      const n = [r.next() - 0.5, r.next() - 0.5, r.next() - 0.5], k = num() ?? 0, s = num(), c = r.pick([undefined, 0xff00ff]);
      return (L, ctx) => { ctx.plane = new L.Plane(new L.Vector3(...n).normalize(), Number(k)); return [ctx.plane, s, c]; };
    }
    case 'SkeletonHelper': { const plan = treePlan(); return (L, ctx) => { ctx.nodes = buildTree(L, plan); ctx.nodes[0].updateMatrixWorld(true); return [ctx.nodes[0]]; }; }
    case 'ArrowHelper': {
      const k = r.int(5), seedDir = r.next(), o = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), len = num(), c = r.pick([undefined, 0xff0000, 'green']), hl = r.pick([undefined, 0.3, 2, NaN]), hw = r.pick([undefined, 0.1, '0.5']);
      return (L) => {
        const rr = rng(Math.floor(seedDir * 1e9));
        const d = rr.next() < 0.3 ? new L.Vector3(0, rr.next() < 0.5 ? 1 : -1, 0) : new L.Vector3(rr.next() - 0.5, rr.next() - 0.5, rr.next() - 0.5).normalize();
        return [[], [d], [d, new L.Vector3(...o)], [d, new L.Vector3(...o), len, c], [d, new L.Vector3(...o), len, c, hl, hw]][k];
      };
    }
    case 'PointLightHelper': case 'HemisphereLightHelper': case 'DirectionalLightHelper': case 'SpotLightHelper': {
      const p = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), t = [r.next() * 4 - 2, r.next() * 4 - 2, r.next() * 4 - 2], c = r.pick([undefined, undefined, 0xff8800, 'cyan']);
      const size = r.pick([undefined, 0.5, 2, '3', NaN]), lc = r.pick([0xffffff, 0x336699]), dist = r.pick([undefined, 0, 5, 12.5]), ang = r.pick([undefined, 0.3, 1.2]), parented = r.next() < 0.3;
      return (L, ctx) => {
        const light = name === 'PointLightHelper' ? new L.PointLight(lc, 1, dist) : name === 'HemisphereLightHelper' ? new L.HemisphereLight(lc, 0x112233)
          : name === 'DirectionalLightHelper' ? new L.DirectionalLight(lc) : new L.SpotLight(lc, 1, dist, ang);
        light.position.fromArray(p);
        if (light.target) light.target.position.fromArray(t);
        ctx.light = light;
        if (parented) { ctx.group = new L.Group(); ctx.group.position.set(1, 2, 3); ctx.group.rotation.y = 0.5; }
        return name === 'SpotLightHelper' ? [light, c] : [light, size, c];
      };
    }
    case 'CameraHelper': {
      const kind = r.int(2), fov = 20 + r.next() * 100, near = r.pick([0.1, 1, 0.01]), far = r.pick([10, 100, 1000]), cs = r.pick([2000, 2000, 2001, 1999]), rev = r.next() < 0.2;
      return (L, ctx) => {
        const cam = kind ? new L.PerspectiveCamera(fov, 1.5, near, far) : new L.OrthographicCamera(-2, 3, 1, -1.5, near, far);
        cam.coordinateSystem = cs; cam._reversedDepth = rev; ctx.camera = cam;
        return [cam];
      };
    }
  }
}

// Method steps: each returns (L, h, ctx) => result digest
function stepFor(name) {
  const u = r.int(10);
  if (u === 0) return { n: 'updateMatrixWorld', f: (L, h) => { h.updateMatrixWorld(true); return obj(h); } };
  if (u === 1) return { n: 'clone', f: (L, h) => { const c = h.clone(); return obj(c); } };
  if (u === 2) return { n: 'toJSON', f: (L, h) => h.toJSON() };
  if (u === 3) return {
    n: 'dispose', f: (L, h) => {
      const log = [];
      const watch = (x, w) => x && x.addEventListener && x.addEventListener('dispose', () => log.push(w));
      watch(h, 'self'); watch(h.geometry, 'g'); watch(h.material, 'm');
      for (const c of h.children) { watch(c.geometry, 'cg'); watch(c.material, 'cm'); }
      h.dispose(); return log;
    },
  };
  switch (name) {
    case 'AxesHelper': { const c = [r.int(4), r.int(4), r.int(4)]; return { n: 'setColors', f: (L, h) => { const pick = (i) => [0x123456, 'red', new L.Color(0.1, 0.2, 0.3), undefined][i]; return h.setColors(pick(c[0]), pick(c[1]), pick(c[2])) === h; } }; }
    case 'BoxHelper': {
      const p = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), v = r.int(3);
      if (v === 0) return { n: 'move+update', f: (L, h, ctx) => { if (ctx.target) { ctx.target.position.fromArray(p); ctx.target.updateMatrixWorld(true); } h.update(); return obj(h); } };
      if (v === 1) return { n: 'setFromObject', f: (L, h, ctx) => { const m = new L.Mesh(new L.TorusGeometry(1, 0.3, 4, 6)); m.position.fromArray(p); ctx.target = m; return h.setFromObject(m) === h; } };
      return { n: 'copy', f: (L, h) => { const c = new L.BoxHelper(undefined); c.copy(h); return [obj(c), c.object === h.object]; } };
    }
    case 'Box3Helper': { const a = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number); return { n: 'expand', f: (L, h, ctx) => { ctx.box.expandByPoint(new L.Vector3(...a)); h.updateMatrixWorld(false); return obj(h); } }; }
    case 'PlaneHelper': { const k = num() ?? 0, s = num(); return { n: 'plane', f: (L, h, ctx) => { ctx.plane.constant = Number(k); h.size = s; h.updateMatrixWorld(true); return obj(h); } }; }
    case 'SkeletonHelper': {
      const i = r.int(8), q = [r.next() - 0.5, r.next(), r.next() - 0.5, r.next()], p = [num() ?? 0, 1, 2].map(Number), v = r.int(2);
      if (v === 0) return { n: 'pose', f: (L, h, ctx) => { const b = ctx.nodes[i % ctx.nodes.length]; b.quaternion.fromArray(q).normalize(); b.position.fromArray(p); ctx.nodes[0].updateMatrixWorld(true); h.updateMatrixWorld(true); return obj(h); } };
      return { n: 'setColors', f: (L, h) => h.setColors(new L.Color(q[0], q[1], q[2]), { r: p[0], g: 'x', b: undefined }) === h };
    }
    case 'ArrowHelper': {
      const v = r.int(4), d = r.next(), len = num(), hl = r.pick([undefined, 0.2, 5, '1']), hw = r.pick([undefined, 0.05]), c = r.pick([0x00ff00, 'purple', undefined]);
      if (v === 0) return { n: 'setDirection', f: (L, h) => { const rr = rng(Math.floor(d * 1e9)); const x = rr.next() < 0.3 ? new L.Vector3(0, rr.next() < 0.5 ? 0.999995 : -1, 0) : new L.Vector3(rr.next() - 0.5, rr.next() - 0.5, rr.next() - 0.5).normalize(); h.setDirection(x); return obj(h); } };
      if (v === 1) { const a = [[len], [len, hl], [len, hl, hw]][r.int(3)]; return { n: 'setLength', f: (L, h) => { h.setLength(...a); return obj(h); } }; }
      if (v === 2) return { n: 'setColor', f: (L, h) => { h.setColor(c); return obj(h); } };
      return { n: 'copy', f: (L, h) => { const c2 = new L.ArrowHelper(); c2.copy(h); return obj(c2); } };
    }
    case 'PointLightHelper': case 'HemisphereLightHelper': case 'DirectionalLightHelper': case 'SpotLightHelper': {
      const p = [num() ?? 0, num() ?? 0, num() ?? 0].map(Number), v = r.int(4), c = r.pick([0x00ff00, 'pink']);
      if (v === 0) return { n: 'move+update', f: (L, h, ctx) => { ctx.light.position.fromArray(p); h.update(); return obj(h); } };
      if (v === 1) return { n: 'target+update', f: (L, h, ctx) => { if (ctx.light.target) ctx.light.target.position.fromArray(p); if (ctx.light.angle !== undefined) ctx.light.angle = 0.7; h.update(); return obj(h); } };
      if (v === 2) return { n: 'color+update', f: (L, h, ctx) => { ctx.light.color.set(c); if (ctx.light.groundColor) ctx.light.groundColor.set(0x00ffff); if (r && p[0] > 0) h.color = undefined; h.update(); return obj(h); } };
      return { n: 'parent+update', f: (L, h, ctx) => { if (ctx.group) ctx.group.add(h); h.update(); return obj(h); } };
    }
    case 'CameraHelper': {
      const v = r.int(3), fov = 10 + r.next() * 120, cs = r.pick([2000, 2001, 7]);
      if (v === 0) return { n: 'fov+update', f: (L, h, ctx) => { if (ctx.camera.isPerspectiveCamera) ctx.camera.fov = fov; else ctx.camera.zoom = fov / 50; ctx.camera.updateProjectionMatrix(); h.update(); return obj(h); } };
      if (v === 1) return { n: 'cs+update', f: (L, h, ctx) => { ctx.camera.coordinateSystem = cs; if (cs !== 7) ctx.camera.updateProjectionMatrix(); h.update(); return obj(h); } };
      return { n: 'setColors', f: (L, h) => h.setColors(new L.Color(0x111111), new L.Color(0x222222), { r: 0.5, g: fov, b: -1 }, new L.Color('red'), new L.Color(0.1, 0.2, 0.3)) === h };
    }
  }
  return { n: 'updateMatrixWorld', f: (L, h) => { h.updateMatrixWorld(false); return obj(h); } };
}

let count = 0, thrown = 0;
const con = captureConsole();
const N = Number(process.env.HELPERS_CASES || 3000);
for (let i = 0; i < N; i++) {
  const name = names[i % names.length];
  const args = argsFor(name);
  const steps = Array.from({ length: 1 + r.int(5) }, () => stepFor(name));
  const run = (L) => {
    const ctx = {}, out = [];
    let h;
    Math.random = seeded(i);
    try {
      try { h = new L[name](...args(L, ctx)); } catch (e) { return { thrown: e.constructor.name + ': ' + e.message }; }
      out.push(obj(h));
      for (const s of steps) {
        try { out.push([s.n, s.f(L, h, ctx)]); } catch (e) { out.push([s.n, 'throws ' + e.constructor.name + ': ' + e.message]); }
      }
      return out;
    } finally { Math.random = realRandom; }
  };
  const wa = [], wb = [];
  const a = [con.run(wa, () => run(up)), wa], b = [con.run(wb, () => run(lil)), wb];
  if (a[0].thrown) { thrown++; if (process.env.HELPERS_WHY) console.error(name, a[0].thrown); }
  assertSame(a, b, `${name} case ${i} (${steps.map((s) => s.n).join(' ')})`);
  count++;
}

con.restore();

// JS subclasses: overrides of methods the helpers call on `this` during construction and update.
for (const name of names) {
  const go = (L) => {
    const log = [];
    class Sub extends L[name] {
      add(...o) { log.push(['add', o.length]); return super.add(...o); }
      setLength(...a) { log.push(['setLength', ...a]); return super.setLength(...a); }
      setDirection(d) { log.push(['setDirection', d.x]); return super.setDirection(d); }
      update() { log.push(['update']); return super.update(); }
      setColors(...a) { log.push(['setColors', a.length]); return super.setColors(...a); }
      lookAt(v) { log.push(['lookAt', v.x]); return super.lookAt(v); }
    }
    Math.random = seeded(99);
    try {
      const a = { BoxHelper: [new L.Mesh(new L.BoxGeometry())], Box3Helper: [new L.Box3(new L.Vector3(-1, -2, -3), new L.Vector3(1, 1, 1))], PlaneHelper: [new L.Plane(new L.Vector3(0, 1, 0), 2)], PointLightHelper: [new L.PointLight()], HemisphereLightHelper: [new L.HemisphereLight()], DirectionalLightHelper: [new L.DirectionalLight()], SpotLightHelper: [new L.SpotLight()], CameraHelper: [new L.PerspectiveCamera()], SkeletonHelper: [buildTree(L, [{ bone: true, parent: -1, p: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] }, { bone: true, parent: 0, p: [0, 1, 0], q: [0, 0, 0, 1], s: [1, 1, 1] }])[0]] }[name] || [];
      const h = new Sub(...a);
      h.updateMatrixWorld(true);
      return { log, d: obj(h), isSub: h instanceof Sub, isBase: h instanceof L.Object3D };
    } finally { Math.random = realRandom; }
  };
  assertSame(go(up), go(lil), `${name} subclass`);
  count++;
}

console.log(`helpers: ${count} cases equal (${thrown} throwing; ${names.length} helpers; attributes bit for bit)`);
