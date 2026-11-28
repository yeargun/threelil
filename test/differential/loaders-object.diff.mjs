// ObjectLoader: upstream (its own build, every class) vs threelil. Random scenes of every object type the loader
// knows (Scene with background/environment/fog, cameras with views, all lights with shadows and targets, Mesh,
// SkinnedMesh with skeletons, InstancedMesh, BatchedMesh, LOD levels, lines, points, sprites, groups, bones,
// pivots, fixed matrices, animations, multi-materials, data/cube/url textures, shapes) are built with upstream
// classes and serialized with upstream `toJSON`, then edited into legacy and malformed documents. Both loaders
// parse them (sync with and without onLoad, async) under the same seeded Math.random, and the public results
// compare: the parsed tree (classes, own keys, every serialized field via each side's own toJSON, light targets,
// skeleton bindings, LOD levels), warnings, thrown errors, onLoad timing, ImageLoader traffic through a mocked
// document, and `load`/`loadAsync` through a mocked fetch. Round trips both ways.
// Every Geometries.js class (all 21) is threelil's own (geometry lane); Edges/Wireframe have no fromJSON, so both
// sides throw the same TypeError.
import { shape } from './class-shape.mjs';
import { assertSame, rng } from './harness.mjs';
import * as U from '../../vendor/three/build/three.module.js';
import * as lil from '../../dist/three.module.js';

shape('ObjectLoader', U.ObjectLoader, lil.ObjectLoader);
// A registered class never shadows a built-in one (upstream checks Geometries first).
U.ObjectLoader.registerGeometry('BoxGeometry', U.ShapeGeometry); lil.ObjectLoader.registerGeometry('BoxGeometry', U.ShapeGeometry);
// Sprite builds its shared geometry on first construction (uuids drawn once): warm both sides up.
new U.Sprite(); new lil.Sprite();

let steps = 0;
const seen = new Set();
const errMsg = (m) => String(m).replace(/^.* is not (a constructor|a function|iterable)/, '<expr> is not $1')
  .replace(/^Cannot (read|set) properties of (undefined|null) \(.*\)$/, 'Cannot $1 properties of $2');
const errDesc = (e) => (e && typeof e === 'object' ? [e.constructor.name, errMsg(e.message)] : e);
const tick = () => new Promise((res) => setTimeout(res, 0));
const realRandom = Math.random;
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// --- mocked DOM image edge (both sides) ---
class HTMLImageElement {}
globalThis.HTMLImageElement = HTMLImageElement;
let imgLog = null, imgQueue = [], imgN = 0;
globalThis.document = {
  createElementNS: () => {
    const img = new HTMLImageElement();
    const id = imgN++;
    const ls = {};
    img.id = id; img.complete = false;
    img.addEventListener = (t, f) => { (ls[t] ??= []).push(f); };
    img.removeEventListener = (t, f) => { ls[t] = (ls[t] || []).filter((g) => g !== f); };
    Object.defineProperty(img, 'src', { set(v) {
      imgLog?.push(['src', id, v, img.crossOrigin]);
      imgQueue.push(() => { const ok = !v.includes('bad'); if (ok) img.complete = true; for (const f of [...(ls[ok ? 'load' : 'error'] || [])]) f.call(img, { type: ok ? 'load' : 'error' }); });
    }, get() { return 'x'; } });
    return img;
  },
};
async function drainImages(r) {
  while (imgQueue.length) { imgQueue.splice(r.int(imgQueue.length), 1)[0](); await tick(); }
  await tick();
}

// --- random source scenes (upstream classes) ---
const nums = (r, n, s = 1) => Array.from({ length: n }, () => Math.round((r.next() - 0.5) * 200 * s) / 100);
function heart() {
  const s = new U.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(1, 1, 2, 0, 0, -2); s.lineTo(-1, 0);
  const h = new U.Path(); h.absarc(0, -0.5, 0.2, 0, Math.PI * 2); s.holes.push(h);
  return s;
}
// Edges/Wireframe make parse throw; under `load` that throw escapes the FileLoader callback on both sides
// (uncaught), so loadRun builds without them.
let noThrowingGeometry = false;
function buildSource(r) {
  const geoms = [], mats = [], texs = [], objs = [];
  const geo = () => {
    if (geoms.length && r.next() < 0.3) return r.pick(geoms);
    let g; const k = r.next();
    if (k < 0.12) g = new U.BoxGeometry(1 + r.int(3), 1, 2, 1 + r.int(2));
    else if (k < 0.18) g = new U.ShapeGeometry(heart(), 1 + r.int(3));
    else if (k < 0.22) g = new U.SphereGeometry(1, 4 + r.int(4), 3 + r.int(3));
    else if (k < 0.26) g = new U.PlaneGeometry(1 + r.int(3), 2, 1 + r.int(3), 1);
    else if (k < 0.28) g = new U.CircleGeometry(1 + r.int(2), 3 + r.int(6), r.next(), 1 + 5 * r.next());
    else if (k < 0.30) g = new U.RingGeometry(0.5, 1 + r.int(2), 3 + r.int(5), 1 + r.int(3), r.next(), 1 + 5 * r.next());
    else if (k < 0.32) g = new U.CylinderGeometry(1, 0.5 + r.int(2), 2, 3 + r.int(5), 1 + r.int(3), r.next() < 0.3, r.next(), 1 + 5 * r.next());
    else if (k < 0.34) g = new U.ConeGeometry(1, 2, 3 + r.int(5), 1 + r.int(3), r.next() < 0.3, r.next(), 1 + 5 * r.next());
    else if (k < 0.36) g = new U.TorusGeometry(1, 0.3, 3 + r.int(4), 4 + r.int(6), 1 + 5 * r.next());
    else if (k < 0.38) g = new U.TorusKnotGeometry(1, 0.3, 8 + r.int(16), 3 + r.int(4), 2 + r.int(2), 3 + r.int(2));
    else if (k < 0.40) g = new U.LatheGeometry(Array.from({ length: 2 + r.int(4) }, (_, i) => new U.Vector2(r.next(), i)), 3 + r.int(6), r.next(), 1 + 5 * r.next());
    else if (k < 0.42) g = new U.CapsuleGeometry(0.5 + r.next(), r.next() * 2, 1 + r.int(4), 3 + r.int(6), 1 + r.int(3));
    else if (k < 0.44) g = new U.PolyhedronGeometry([1, 1, 1, -1, -1, 1, -1, 1, -1, 1, -1, -1], [2, 1, 0, 0, 3, 2, 1, 3, 0, 2, 3, 1], 0.5 + r.next(), r.int(3));
    else if (k < 0.46) g = new (r.pick([U.TetrahedronGeometry, U.OctahedronGeometry, U.IcosahedronGeometry, U.DodecahedronGeometry]))(0.5 + r.next(), r.int(3));
    else if (k < 0.48) {
      const pts = Array.from({ length: 2 + r.int(4) }, () => new U.Vector3(...nums(r, 3)));
      const path = r.next() < 0.5 ? new U.CatmullRomCurve3(pts, r.next() < 0.3, r.pick(['centripetal', 'chordal', 'catmullrom']), r.next())
        : r.next() < 0.5 ? new U.QuadraticBezierCurve3(pts[0], pts[1], pts[0].clone().add(pts[1])) : new U.LineCurve3(pts[0], pts[1]);
      g = new U.TubeGeometry(path, 2 + r.int(8), 0.1 + r.next(), 3 + r.int(4), r.next() < 0.3);
    } else if (k < 0.50) {
      const opts = { depth: 0.5 + r.next(), steps: 1 + r.int(3), bevelEnabled: r.next() < 0.5, bevelSegments: 1 + r.int(3), curveSegments: 2 + r.int(6) };
      if (r.next() < 0.3) opts.extrudePath = new U.CatmullRomCurve3([new U.Vector3(0, 0, 0), new U.Vector3(1, 1, 0), new U.Vector3(2, 0, 1)]);
      g = new U.ExtrudeGeometry(r.next() < 0.5 ? heart() : [heart(), heart()], opts);
    } else if (k < 0.505 && !noThrowingGeometry) g = new (r.pick([U.EdgesGeometry, U.WireframeGeometry]))(new U.BoxGeometry());
    else {
      g = r.next() < 0.15 ? new U.InstancedBufferGeometry() : new U.BufferGeometry();
      const n = 3 + r.int(6);
      g.setAttribute('position', new U.Float32BufferAttribute(nums(r, 3 * n), 3));
      if (r.next() < 0.4) g.setAttribute('uv', new U.Float32BufferAttribute(nums(r, 2 * n), 2));
      if (r.next() < 0.3) g.setIndex(Array.from({ length: 3 * (1 + r.int(3)) }, () => r.int(n)));
      if (r.next() < 0.2) { g.morphAttributes.position = [new U.Float32BufferAttribute(nums(r, 3 * n), 3)]; }
      if (r.next() < 0.3) g.addGroup(0, 3, r.int(2));
    }
    if (r.next() < 0.3) g.name = 'g' + r.int(9);
    if (r.next() < 0.2) g.userData = { k: r.int(5) };
    geoms.push(g);
    return g;
  };
  const tex = () => {
    if (texs.length && r.next() < 0.3) return r.pick(texs);
    const w = 1 + r.int(2), h = 1 + r.int(2);
    const t = new U.DataTexture(new Uint8Array(Array.from({ length: 4 * w * h }, () => r.int(256))), w, h);
    if (r.next() < 0.4) t.wrapS = r.pick([1000, 1001, 1002]);
    if (r.next() < 0.3) { t.magFilter = 1003; t.minFilter = 1004; }
    if (r.next() < 0.3) t.offset.set(r.next(), r.next());
    if (r.next() < 0.3) t.repeat.set(2, 3);
    if (r.next() < 0.2) t.rotation = r.next();
    if (r.next() < 0.2) t.name = 't' + r.int(9);
    if (r.next() < 0.2) t.flipY = true;
    if (r.next() < 0.2) t.colorSpace = 'srgb';
    if (r.next() < 0.2) t.userData = { a: 1 };
    if (r.next() < 0.2) t.anisotropy = 4;
    texs.push(t);
    return t;
  };
  const mat = (kind) => {
    if (mats.length && r.next() < 0.3 && !kind) return r.pick(mats);
    let m;
    if (kind === 'line') m = r.next() < 0.5 ? new U.LineBasicMaterial({ color: r.int(0xffffff) }) : new U.LineDashedMaterial({ dashSize: 2 });
    else if (kind === 'points') m = new U.PointsMaterial({ size: 1 + r.int(4) });
    else if (kind === 'sprite') m = new U.SpriteMaterial({ rotation: r.next() });
    else {
      const k = r.next();
      m = k < 0.4 ? new U.MeshStandardMaterial({ color: r.int(0xffffff), roughness: r.next() }) : k < 0.7 ? new U.MeshBasicMaterial({ wireframe: r.next() < 0.5 }) : new U.MeshPhongMaterial({ shininess: r.int(100) });
      if (r.next() < 0.3) m.map = tex();
    }
    if (r.next() < 0.2) m.name = 'm' + r.int(9);
    mats.push(m);
    return m;
  };
  const meshMat = () => (r.next() < 0.15 ? [mat(), mat()] : mat());
  const decorate = (o) => {
    if (r.next() < 0.6) o.position.fromArray(nums(r, 3));
    if (r.next() < 0.5) o.rotation.fromArray(nums(r, 3, 0.03));
    if (r.next() < 0.3) o.scale.fromArray(nums(r, 3));
    if (r.next() < 0.1) o.pivot = new U.Vector3(...nums(r, 3));
    if (r.next() < 0.1) { o.matrixAutoUpdate = false; }
    if (r.next() < 0.2) o.name = 'o' + r.int(20);
    if (r.next() < 0.1) o.up.set(0, 0, 1);
    if (r.next() < 0.1) o.visible = false;
    if (r.next() < 0.1) o.castShadow = true;
    if (r.next() < 0.1) o.receiveShadow = true;
    if (r.next() < 0.1) o.frustumCulled = false;
    if (r.next() < 0.1) o.renderOrder = r.int(5);
    if (r.next() < 0.1) o.static = true;
    if (r.next() < 0.1) o.layers.set(r.int(31));
    if (r.next() < 0.1) o.userData = { tag: r.int(9), nested: { x: [1] } };
    if (r.next() < 0.05) o.animations.push(new U.AnimationClip('c' + r.int(9), 1, [new U.NumberKeyframeTrack('.opacity', [0, 1], [0, 1])]));
    o.updateMatrix();
    objs.push(o);
    return o;
  };
  const shadowed = (l) => {
    if (r.next() < 0.5) {
      l.castShadow = true;
      if (r.next() < 0.5) l.shadow.bias = -r.next() / 100;
      if (r.next() < 0.5) l.shadow.normalBias = r.next();
      if (r.next() < 0.5) l.shadow.radius = 1 + r.int(4);
      if (r.next() < 0.3) l.shadow.blurSamples = 4 + r.int(8);
      if (r.next() < 0.5) l.shadow.mapSize.set(256, 512);
      if (r.next() < 0.3) l.shadow.intensity = r.next();
      if (r.next() < 0.3) l.shadow.camera.near = 0.5 + r.next();
      if (r.next() < 0.2) l.shadow.focus = r.next();
    }
    return l;
  };
  const make = (depth) => {
    const k = r.int(24);
    let o;
    switch (k) {
      case 0: o = new U.Mesh(geo(), meshMat()); if (r.next() < 0.3) { o.morphTargetInfluences = [r.next()]; o.morphTargetDictionary = { a: 0 }; } break;
      case 1: {
        const bones = [new U.Bone(), new U.Bone()]; bones[0].add(bones[1]); bones[1].position.y = 1;
        o = new U.SkinnedMesh(geo(), mat());
        o.add(bones[0]); o.bind(new U.Skeleton(bones));
        if (r.next() < 0.3) o.bindMode = 'detached';
        break;
      }
      case 2: {
        const n = 1 + r.int(4);
        o = new U.InstancedMesh(geo(), mat(), n);
        for (let i = 0; i < n; i++) o.setMatrixAt(i, new U.Matrix4().makeTranslation(i, 0, 0));
        if (r.next() < 0.5) o.setColorAt(0, new U.Color(r.int(0xffffff)));
        break;
      }
      case 3: {
        o = new U.BatchedMesh(4, 64, 128, mat());
        const g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(nums(r, 9), 3));
        const gid = o.addGeometry(g);
        o.addInstance(gid);
        if (r.next() < 0.5) o.addInstance(gid);
        if (r.next() < 0.3) o.perObjectFrustumCulled = false;
        if (r.next() < 0.3) o.computeBoundingSphere();
        if (r.next() < 0.3) o.computeBoundingBox();
        if (r.next() < 0.3) o.setColorAt(0, new U.Color(0xff0000));
        break;
      }
      case 4: {
        o = new U.LOD();
        for (let i = 0, n = 1 + r.int(3); i < n; i++) o.addLevel(new U.Mesh(geo(), mat()), i * 10, r.next() / 2);
        if (r.next() < 0.3) o.autoUpdate = false;
        break;
      }
      case 5: o = new U.Line(geo(), mat('line')); break;
      case 6: o = new U.LineLoop(geo(), mat('line')); break;
      case 7: o = new U.LineSegments(geo(), mat('line')); break;
      case 8: o = new U.Points(geo(), mat('points')); break;
      case 9: o = new U.Sprite(mat('sprite')); if (r.next() < 0.5) o.center.set(r.next(), r.next()); break;
      case 10: o = new U.Group(); break;
      case 11: o = new U.Bone(); break;
      case 12: o = new U.Object3D(); break;
      case 13: {
        o = new U.PerspectiveCamera(30 + r.int(60), 1 + r.next(), 0.1, 100 + r.int(900));
        if (r.next() < 0.3) o.setViewOffset(100, 100, 10, 10, 50, 50);
        if (r.next() < 0.3) o.zoom = 2;
        if (r.next() < 0.2) { o.focus = 5; o.filmGauge = 30; o.filmOffset = 1; }
        break;
      }
      case 14: o = new U.OrthographicCamera(-r.int(5), r.int(5), r.int(5), -r.int(5), 0.1, 50); if (r.next() < 0.3) o.setViewOffset(10, 10, 0, 0, 5, 5); break;
      case 15: o = new U.AmbientLight(r.int(0xffffff), r.next() * 2); break;
      case 16: o = shadowed(new U.DirectionalLight(r.int(0xffffff), r.next())); if (r.next() < 0.5 && objs.length) o.target = r.pick(objs); break;
      case 17: o = shadowed(new U.PointLight(r.int(0xffffff), 1, r.int(50), r.next() * 2)); break;
      case 18: o = shadowed(new U.SpotLight(r.int(0xffffff), 1, 10, r.next(), r.next(), 2)); if (r.next() < 0.5 && objs.length) o.target = r.pick(objs); if (r.next() < 0.2) o.map = tex(); break;
      case 19: o = new U.HemisphereLight(r.int(0xffffff), r.int(0xffffff), r.next()); break;
      case 20: o = new U.RectAreaLight(r.int(0xffffff), 1, 1 + r.int(5), 1 + r.int(5)); break;
      case 21: { const sh = new U.SphericalHarmonics3(); sh.fromArray(nums(r, 27)); o = new U.LightProbe(sh, r.next()); break; }
      default: o = new U.Mesh(geo(), meshMat());
    }
    decorate(o);
    if (depth < 3) for (let i = 0, n = r.int(depth === 0 ? 5 : 3); i < n; i++) o.add(make(depth + 1));
    return o;
  };
  let root;
  if (r.next() < 0.5) {
    root = new U.Scene();
    if (r.next() < 0.4) root.background = r.next() < 0.6 ? new U.Color(r.int(0xffffff)) : tex();
    if (r.next() < 0.2) root.environment = tex();
    if (r.next() < 0.4) { root.fog = r.next() < 0.5 ? new U.Fog(r.int(0xffffff), 1, 100) : new U.FogExp2(r.int(0xffffff), r.next() / 10); if (r.next() < 0.3) root.fog.name = 'f'; }
    if (r.next() < 0.2) { root.backgroundBlurriness = r.next(); root.backgroundIntensity = r.next(); root.backgroundRotation.set(1, 2, 3); }
    if (r.next() < 0.2) { root.environmentIntensity = r.next(); root.environmentRotation.set(0, 1, 0); }
    decorate(root);
    for (let i = 0, n = 1 + r.int(5); i < n; i++) root.add(make(1));
  } else {
    root = make(0);
  }
  const json = JSON.parse(JSON.stringify(root.toJSON()));
  return json;
}

// Edits after toJSON: url and cube images, string constants, legacy spellings and broken references.
function edit(r, json, broken) {
  const add = (img, extra = {}) => {
    (json.images ??= []).push(img);
    const t = { uuid: 'tex-' + img.uuid, image: img.uuid, ...extra };
    (json.textures ??= []).push(t);
    return t;
  };
  if (r.next() < 0.25) add({ uuid: 'img-url', url: r.pick(['a.png', 'bad.png', 'http://h.test/b.png', '//cdn/c.png', 'dir/x:y.png', '9:z.png', 'data:image/png;base64,AA']) });
  if (r.next() < 0.15) add({ uuid: 'img-cube', url: Array.from({ length: r.pick([6, 6, 5]) }, (_, i) => r.next() < 0.5 ? 'f' + i + '.png' : { data: [i, 2, 3, 4], width: 1, height: 1, type: 'Uint8Array' }) });
  if (r.next() < 0.1) add({ uuid: 'img-empty', url: {} });
  if (r.next() < 0.1) add({ uuid: 'img-data', url: { data: [1, 2, 3, 4], width: 1, height: 1, type: 'Uint8Array' } }, { mapping: r.pick(['UVMapping', 'EquirectangularReflectionMapping', 301, 'Bogus']), wrap: [r.pick(['RepeatWrapping', 1001]), 'MirroredRepeatWrapping'], minFilter: r.pick(['LinearMipmapLinearFilter', 1006]), magFilter: 'NearestFilter', channel: 1, format: 1023, internalFormat: 'RGBA8', type: 1009, premultiplyAlpha: true, unpackAlignment: 1, compareFunction: 515, normalized: true, generateMipmaps: false, mipmapsAutoUpdate: false, center: [0.5, 0.5] });
  if (json.object.type === 'Points' && r.next() < 0.3) json.object.type = 'PointCloud';
  if (!broken) return json;
  const k = r.int(13);
  const any = (pred) => { const out = []; const walk = (o) => { if (pred(o)) out.push(o); (o.children || []).forEach(walk); }; walk(json.object); return out; };
  if (k === 0) (json.geometries ??= []).push({ uuid: 'g-nope', type: 'NopeGeometry' });
  else if (k === 1) { const m = any((o) => o.geometry); if (m.length) m[0].geometry = 'missing'; else json.object.children = [{ type: 'Mesh', uuid: 'x', geometry: 'missing' }]; }
  else if (k === 2) { const m = any((o) => o.material); if (m.length) m[0].material = r.next() < 0.5 ? 'missing' : ['missing', m[0].material]; else json.object.type = 'Mesh'; }
  else if (k === 3) (json.textures ??= []).push({ uuid: 'tex-noimg' });
  else if (k === 4) (json.textures ??= []).push({ uuid: 'tex-badimg', image: 'nope' });
  else if (k === 5) json.object = { type: 'Scene', uuid: 's', fog: { type: 'Mist', name: 'n' } };
  else if (k === 6) json.object = { type: 'LOD', uuid: 'l' };
  else if (k === 7) json.object = { type: 'Scene', uuid: 's', background: 'missing-tex', environment: 'missing-env' };
  else if (k === 8) json.object = { type: 'SkinnedMesh', uuid: 'sk', skeleton: 'no-skeleton', geometry: 'nope', material: 'nope' };
  else if (k === 9) json.object = { type: 'Unknown', uuid: 'u', matrix: [1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 3, 0, 4, 5, 6, 1], children: [{ type: 'DirectionalLight', uuid: 'd', target: 'u' }, { type: 'SpotLight', uuid: 'sp' }] };
  else if (k === 10) json.object = { type: 'InstancedMesh', uuid: 'im', count: 1, instanceMatrix: { array: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, instanceColor: { array: [1, 0, 0], itemSize: 3 } };
  else if (k === 11) json.object = { type: 'Mesh', uuid: 'pv', pivot: [1, 2, 3], matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 7, 8, 9, 1], matrixAutoUpdate: r.next() < 0.5 };
  else json.shapes = [{ uuid: 'sh', type: 'Shape', curves: 'bad' }];
  return json;
}

// --- describe a parsed tree (each side's own classes and toJSON) ---
function describe(root) {
  const nodes = [];
  root.traverse((o) => {
    const d = [o.constructor.name, Object.keys(o), o.uuid, o.matrix.toArray(), o.position.toArray(), o.quaternion.toArray(), o.scale.toArray(), o.pivot && o.pivot.toArray()];
    if (o.target !== undefined) d.push(typeof o.target === 'object' ? ['target', o.target.uuid, o.target.parent === null] : ['target', o.target]);
    if (o.isSkinnedMesh) d.push(o.skeleton && [o.skeleton.uuid, o.skeleton.bones.map((b) => b && b.uuid), o.bindMatrix.toArray(), o.bindMode]);
    if (o.isLOD) d.push(o.levels.map((l) => [l.object.uuid, l.distance, l.hysteresis]), o.autoUpdate);
    if (o.isInstancedMesh) d.push([o.count, Array.from(o.instanceMatrix.array), o.instanceColor && Array.from(o.instanceColor.array)]);
    // (a Sprite's geometry is one shared per process: its uuid is not the loader's)
    if (o.geometry) d.push([o.geometry.constructor.name, Object.keys(o.geometry), o.isSprite || o.geometry.uuid]);
    if (o.material) d.push([].concat(o.material).map((m) => m && [m.constructor.name, Object.keys(m), m.uuid, m.map && [m.map.constructor.name, Object.keys(m.map), m.map.uuid]]));
    if (o.shadow) d.push([Object.keys(o.shadow), o.shadow.camera.constructor.name, o.shadow.camera.uuid, o.shadow.mapSize.toArray()]);
    if (o.isScene) d.push([o.background && o.background.constructor.name, o.environment && o.environment.uuid, o.fog && [o.fog.constructor.name, o.fog.name]]);
    d.push(o.animations.map((c) => c && c.uuid));
    nodes.push(d);
  });
  return [nodes, JSON.parse(JSON.stringify(root.toJSON()))];
}
const texDesc = (t) => t && [t.constructor.name, t.uuid, t.mapping, t.wrapS, t.wrapT, t.minFilter, t.magFilter, t.needsUpdate === undefined, t.version, t.source.uuid, Array.isArray(t.source.data) ? t.source.data.map((x) => x && x.constructor.name) : t.source.data && t.source.data.constructor.name];

function consoleSink(out) {
  const w = console.warn, e = console.error;
  console.warn = (...x) => out.push(['warn', ...x.map((v) => (typeof v === 'object' && v ? JSON.stringify(v) : String(v)))]);
  console.error = (...x) => out.push(['error', ...x.map((v) => errDesc(v))]);
  return () => { console.warn = w; console.error = e; };
}

async function parseRun(L, json, seed, mode) {
  Math.random = seeded(seed);
  imgLog = []; imgQueue = []; imgN = 0;
  const out = [];
  const restore = consoleSink(out);
  const r = rng(seed);
  try {
    const loader = new L.ObjectLoader();
    if (r.next() < 0.3) loader.setResourcePath('res/');
    if (r.next() < 0.2) loader.setCrossOrigin('use-credentials');
    let result;
    if (mode === 'async') {
      const p = loader.parseAsync(json);
      out.push(['promise', p instanceof Promise]);
      // Images load one after another: keep firing until the parse settles (a hang fails the run).
      let done = false;
      p.then(() => { done = true; }, () => { done = true; });
      for (let i = 0; !done; i++) { if (i > 200) throw new Error('parseAsync never settled'); await drainImages(r); }
      result = await p;
      seen.add('parseAsync');
    } else if (mode === 'onLoad') {
      const calls = [];
      result = loader.parse(json, (o) => calls.push(['onLoad', o === result, imgQueue.length]));
      out.push(['sync onLoad calls', calls.length]);
      await drainImages(r);
      out.push(['onLoad calls', calls]);
      if (calls.length) seen.add('onLoad');
    } else {
      result = loader.parse(json);
      await drainImages(r);
    }
    seen.add('parse:' + mode);
    const textures = [];
    result.traverse((o) => { for (const m of [].concat(o.material || [])) if (m && m.map) textures.push(texDesc(m.map)); if (o.isScene && o.background && o.background.isTexture) textures.push(texDesc(o.background)); });
    return ['ok', describe(result), textures, imgLog, out];
  } catch (e) {
    seen.add('throw:' + (e && e.constructor.name));
    return ['throw', errDesc(e), imgLog, out];
  } finally {
    restore(); Math.random = realRandom;
  }
}

// parseTextures directly (the parsed images and textures, including url and cube ones).
function texturesRun(L, json, seed) {
  Math.random = seeded(seed);
  imgLog = []; imgQueue = []; imgN = 0;
  const out = [];
  const restore = consoleSink(out);
  try {
    const loader = new L.ObjectLoader();
    const images = loader.parseImages(json.images, () => out.push(['images loaded']));
    const textures = loader.parseTextures(json.textures, images);
    return [Object.keys(images), Object.keys(textures), Object.values(textures).map(texDesc), imgLog, out];
  } catch (e) {
    return ['throw', errDesc(e), out];
  } finally {
    restore(); Math.random = realRandom;
  }
}

for (let s = 0; s < 500; s++) {
  const r = rng(s);
  Math.random = seeded(7e6 + s);
  let src;
  try { src = buildSource(r); } finally { Math.random = realRandom; }
  const broken = s % 5 === 4;
  const json = edit(r, src, broken);
  const mode = r.pick(['sync', 'onLoad', 'async']);
  const a = await parseRun(U, JSON.parse(JSON.stringify(json)), s, mode);
  const b = await parseRun(lil, JSON.parse(JSON.stringify(json)), s, mode);
  assertSame(a, b, `ObjectLoader.parse (${mode}) seq ${s}`);
  steps++;
  if (json.images) {
    assertSame(texturesRun(U, json, s), texturesRun(lil, json, s), `ObjectLoader.parseTextures seq ${s}`);
    seen.add('textures');
    steps++;
  }
  for (const t of json.textures || []) if (typeof t.mapping === 'string') seen.add('string-constant');
  for (const i of json.images || []) if (Array.isArray(i.url)) seen.add('cube-images');
  if (a[0] === 'ok' && !broken) {
    // Round trips: upstream JSON -> threelil parse -> toJSON equals upstream's own parse -> toJSON, and threelil's
    // JSON parsed by upstream gives the same JSON again.
    const trip = (L, j, seed) => { Math.random = seeded(seed); const out = []; const restore = consoleSink(out); try { return JSON.parse(JSON.stringify(new L.ObjectLoader().parse(JSON.parse(JSON.stringify(j))).toJSON())); } finally { restore(); Math.random = realRandom; } };
    const there = trip(lil, json, 1e6 + s);
    assertSame(there, trip(U, json, 1e6 + s), `round trip upstream->threelil seq ${s}`);
    assertSame(trip(U, there, 2e6 + s), trip(lil, there, 2e6 + s), `round trip threelil->upstream seq ${s}`);
    seen.add('roundtrip');
    steps++;
  }
  const types = new Set(); const walk = (o) => { types.add(o.type); (o.children || []).forEach(walk); }; walk(json.object);
  for (const t of types) seen.add('type:' + t);
  for (const g of json.geometries || []) seen.add('geo:' + g.type);
}
// A pre-existing loaded image: the sync onLoad waits for it (hasImages) vs fires at once.
await tick();

// registerGeometry: a custom class, and the instance/prototype override points.
{
  class Custom extends U.BufferGeometry { static fromJSON(d) { const g = new U.BufferGeometry(); g.userData = { from: d.k }; return g; } }
  U.ObjectLoader.registerGeometry('CustomGeometry', Custom);
  lil.ObjectLoader.registerGeometry('CustomGeometry', Custom);
  const doc = { metadata: { type: 'Object' }, geometries: [{ uuid: 'c', type: 'CustomGeometry', k: 7 }, { uuid: 'p', type: 'toString' }], object: { type: 'Mesh', uuid: 'm', geometry: 'c' } };
  assertSame(await parseRun(U, JSON.parse(JSON.stringify(doc)), 1, 'sync'), await parseRun(lil, JSON.parse(JSON.stringify(doc)), 1, 'sync'), 'registerGeometry + prototype key');
  doc.geometries.pop();
  assertSame(await parseRun(U, JSON.parse(JSON.stringify(doc)), 1, 'sync'), await parseRun(lil, JSON.parse(JSON.stringify(doc)), 1, 'sync'), 'registerGeometry');
  // A JS subclass overriding parseObject / parseMaterials is used by parse and parseAsync.
  const Sub = new Map();
  for (const L of [U, lil]) {
    Sub.set(L, class extends L.ObjectLoader {
      parseObject(data, ...rest) { const o = super.parseObject(data, ...rest); o.userData.sub = data.type; return o; }
      parseMaterials(json, textures) { const m = super.parseMaterials(json, textures); for (const k in m) m[k].name = 'sub'; return m; }
    });
  }
  const src = buildSource(rng(99));
  const run = async (L) => { Math.random = seeded(5); try { const a = new (Sub.get(L))().parse(JSON.parse(JSON.stringify(src))); const b = await new (Sub.get(L))().parseAsync(JSON.parse(JSON.stringify(src))); return [describe(a), describe(b)]; } finally { Math.random = realRandom; } };
  assertSame(await run(U), await run(lil), 'JS subclass overrides');
  steps += 3;
}

// --- load / loadAsync through a mocked fetch ---
const realFetch = globalThis.fetch;
globalThis.ProgressEvent ??= class { constructor(type, init) { this.type = type; Object.assign(this, init); } };
async function loadRun(L, seed) {
  const r = rng(seed);
  const log = [];
  Math.random = seeded(3e6 + seed);
  let payload;
  noThrowingGeometry = true;
  try { payload = JSON.stringify(edit(r, buildSource(r), false)); } finally { Math.random = realRandom; noThrowingGeometry = false; }
  globalThis.fetch = (req) => {
    const name = req.url.replace(/^.*\//, '');
    log.push(['fetch', req.url, req.credentials]);
    if (name === 'bad.json') return Promise.resolve(new Response('{', { status: 200 }));
    if (name === 'nometa.json') return Promise.resolve(new Response('{"object":{}}', { status: 200 }));
    if (name === 'geo.json') return Promise.resolve(new Response('{"metadata":{"type":"Geometry"}}', { status: 200 }));
    if (name === 'gone.json') return Promise.resolve(new Response('x', { status: 404, statusText: 'Not Found' }));
    return Promise.resolve(new Response(payload, { status: 200 }));
  };
  imgLog = log; imgQueue = []; imgN = 0;
  Math.random = seeded(seed);
  const out = [];
  const restore = consoleSink(out);
  const m = new L.LoadingManager(() => log.push(['m.load']), undefined, (u) => log.push(['m.error', u]));
  const loader = new L.ObjectLoader(m);
  const withPath = r.next() < 0.5;
  if (withPath) loader.setPath('http://h.test/models/');
  if (r.next() < 0.3) loader.setResourcePath('http://res.test/');
  if (r.next() < 0.3) loader.setWithCredentials(true);
  for (let i = 0; i < 3; i++) {
    const id = i;
    const url = (withPath ? '' : 'http://abs.test/a/') + r.pick(['scene.json', 'bad.json', 'nometa.json', 'geo.json', 'gone.json', 'dir/sub/scene.json']);
    if (r.next() < 0.5) {
      loader.load(url, (o) => { seen.add('load:onLoad'); log.push(['onLoad', id, describe(o)]); }, undefined,
        r.next() < 0.7 ? (e) => { seen.add('load:onError:' + e.constructor.name); log.push(['onError', id, ...errDesc(e)]); } : undefined);
    } else {
      loader.loadAsync(url).then((o) => { seen.add('loadAsync:ok'); log.push(['resolved', id, describe(o)]); }, (e) => { seen.add('loadAsync:reject:' + e.constructor.name); log.push(['rejected', id, ...errDesc(e)]); });
    }
    log.push(['resourcePath', loader.resourcePath]);
  }
  for (let i = 0; i < 12; i++) { await tick(); if (imgQueue.length) imgQueue.shift()(); }
  await drainImages(r);
  restore(); Math.random = realRandom;
  if (out.length) seen.add('console');
  log.push(['console', out]);
  imgLog = null;
  return log;
}
for (let s = 0; s < 120; s++) {
  assertSame(await loadRun(U, s), await loadRun(lil, s), `ObjectLoader.load seq ${s}`);
  steps++;
}
globalThis.fetch = realFetch;

const need = ['parse:sync', 'parse:onLoad', 'parseAsync', 'onLoad', 'roundtrip', 'textures', 'string-constant', 'cube-images', 'throw:TypeError',
  'type:Scene', 'type:Mesh', 'type:SkinnedMesh', 'type:InstancedMesh', 'type:BatchedMesh', 'type:LOD', 'type:Line', 'type:LineLoop', 'type:LineSegments',
  'type:Points', 'type:PointCloud', 'type:Sprite', 'type:Group', 'type:Bone', 'type:Object3D', 'type:PerspectiveCamera', 'type:OrthographicCamera',
  'type:AmbientLight', 'type:DirectionalLight', 'type:PointLight', 'type:SpotLight', 'type:HemisphereLight', 'type:RectAreaLight', 'type:LightProbe',
  'geo:BufferGeometry', 'geo:InstancedBufferGeometry', 'geo:BoxGeometry', 'geo:ShapeGeometry', 'geo:SphereGeometry', 'geo:PlaneGeometry',
  'geo:CircleGeometry', 'geo:RingGeometry', 'geo:CylinderGeometry', 'geo:ConeGeometry', 'geo:TorusGeometry', 'geo:TorusKnotGeometry',
  'geo:LatheGeometry', 'geo:CapsuleGeometry', 'geo:PolyhedronGeometry', 'geo:TetrahedronGeometry', 'geo:OctahedronGeometry', 'geo:IcosahedronGeometry', 'geo:DodecahedronGeometry',
  'geo:TubeGeometry', 'geo:EdgesGeometry', 'geo:WireframeGeometry', 'geo:ExtrudeGeometry',
  'load:onLoad', 'load:onError:SyntaxError', 'load:onError:Error', 'load:onError:HttpError', 'loadAsync:ok', 'loadAsync:reject:Error', 'loadAsync:reject:HttpError', 'console'];
for (const k of need) if (!seen.has(k)) throw new Error(`path not covered: ${k} (${[...seen].sort()})`);
delete globalThis.document; delete globalThis.HTMLImageElement;
console.log(`loaders-object: ${steps} differential steps equal`);
