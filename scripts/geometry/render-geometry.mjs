// Rendering evidence for the geometry slice: every public class of src/geometries, src/helpers and the drawable parts
// of src/extras (curves, CurvePath/Path/Shape/ShapePath, ShapeUtils+Earcut through ShapeGeometry/ExtrudeGeometry,
// DataUtils through Float16BufferAttribute, TextureUtils.cover/contain/fill and ImageUtils.sRGBToLinear on textures).
// Each view (/upstream = r187, /threelil = mixed mode as the rendering suite serves it) builds the same seeded cases
// with ITS OWN three (so the generators under test are the view's), renders them with its own WebGLRenderer, and the
// pixels are compared. Upstream renders twice; a render counts only when both upstream runs agree.
//   node scripts/geometry/render-geometry.mjs [--artifact dist/three.module.js] [--png dir] [--self-check] [--only substr]
import puppeteer from 'puppeteer-core';
import { join, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const PNG = opt('--png', null);
const SELF = args.includes('--self-check');
const ONLY = opt('--only', null);

// Runs in the page; T = the view's three.
async function run(viewUrl, png, only) {
  const T = await import(viewUrl);
  const W = 160, H = 100, out = {};
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const gl = renderer.getContext();
  const pngs = {};
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const col = () => new T.Color(rnd(), rnd(), rnd());
  const v3 = (s) => new T.Vector3((rnd() - 0.5) * s, (rnd() - 0.5) * s, (rnd() - 0.5) * s);
  const checker = (() => {
    const d = new Uint8Array(8 * 8 * 4);
    for (let i = 0; i < 64; i++) { const c = ((i & 7) ^ (i >> 3)) & 1; d.set([c ? 240 : 30, (i * 37) & 255, c ? 60 : 200, 255], i * 4); }
    const t = new T.DataTexture(d, 8, 8); t.magFilter = T.NearestFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t;
  })();
  const shot = (k, scene, cam) => {
    if (only && !k.includes(only)) return;
    renderer.render(scene, cam);
    if (png) pngs[k] = canvas.toDataURL('image/png');
    const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); out[k] = Array.from(p);
  };
  const frame = (obj, dir = [1.1, 0.8, 1.6]) => {
    const box = new T.Box3().setFromObject(obj, true), s = box.getBoundingSphere(new T.Sphere());
    const r = s.radius > 0 && isFinite(s.radius) ? s.radius : 1;
    const cam = new T.PerspectiveCamera(45, W / H, r * 0.05, r * 20);
    const d = new T.Vector3(...dir).normalize().multiplyScalar(r * 2.6);
    cam.position.copy(s.center).add(d); cam.lookAt(s.center); return cam;
  };
  const lit = (scene) => { scene.add(new T.AmbientLight(0xffffff, 0.4)); const d = new T.DirectionalLight(0xffffff, 2); d.position.set(3, 5, 4); scene.add(d); return scene; };
  // A mesh geometry: normals, uvs (checker), groups (one colour per group) and lit flat/smooth, plus its edges.
  const meshCase = (name, g) => {
    const ns = new T.Scene(); ns.add(new T.Mesh(g, new T.MeshNormalMaterial({ side: T.DoubleSide })));
    const cam = frame(ns);
    shot(name + ' normal', ns, cam);
    const us = new T.Scene();
    const mats = g.groups.length ? g.groups.map((_, i) => new T.MeshBasicMaterial({ map: checker, color: new T.Color().setHSL(i / g.groups.length, 0.7, 0.6), side: T.DoubleSide }))
      : new T.MeshBasicMaterial({ map: checker, side: T.DoubleSide });
    us.add(new T.Mesh(g, mats)); shot(name + ' uv+groups', us, cam);
    const ls = lit(new T.Scene()); ls.background = new T.Color(0x203040);
    ls.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xc08040, roughness: 0.5, flatShading: rnd() < 0.5, side: T.DoubleSide })));
    shot(name + ' lit', ls, frame(ls, [-1.3, 0.6, 1.2]));
    const es = new T.Scene(); es.add(new T.LineSegments(new T.WireframeGeometry(g), new T.LineBasicMaterial({ color: 0x00ff80 })));
    es.add(new T.LineSegments(new T.EdgesGeometry(g, ri(1, 60)), new T.LineBasicMaterial({ color: 0xff4040 })));
    shot(name + ' wire+edges', es, cam);
  };
  const lineCase = (name, pts, closed) => {
    const s = new T.Scene(); const g = new T.BufferGeometry().setFromPoints(pts);
    s.add(closed ? new T.LineLoop(g, new T.LineBasicMaterial({ color: 0xffff00 })) : new T.Line(g, new T.LineBasicMaterial({ color: 0xffff00 })));
    s.add(new T.Points(g, new T.PointsMaterial({ color: 0xff00ff, size: 3, sizeAttenuation: false })));
    shot(name, s, frame(s, [0.2, 0.3, 1]));
  };
  const randomShape = (S = T.Shape) => {
    const s = new S(); const n = ri(3, 7); const R = 1 + rnd();
    s.moveTo(R, 0);
    for (let k = 1; k <= n; k++) {
      const a = (k / n) * Math.PI * 2, r = R * (0.5 + rnd() * 0.7), x = Math.cos(a) * r, y = Math.sin(a) * r;
      const m = rnd();
      if (k === n) s.lineTo(R, 0);
      else if (m < 0.35) s.lineTo(x, y);
      else if (m < 0.55) s.quadraticCurveTo(x * 1.3 + rnd() * 0.2, y * 1.3, x, y);
      else if (m < 0.75) s.bezierCurveTo(x + 0.3, y - 0.2, x - 0.2, y + 0.3, x, y);
      else s.splineThru([new T.Vector2(x * 0.9 + 0.1, y * 0.95), new T.Vector2(x, y)]);
    }
    const nh = ri(0, 2);
    for (let h = 0; h < nh; h++) {
      const p = new T.Path(); const cx = (h - 0.5) * 0.6, cy = (rnd() - 0.5) * 0.3, r = 0.12 + rnd() * 0.1;
      if (rnd() < 0.5) p.absarc(cx, cy, r, 0, Math.PI * 2, rnd() < 0.5);
      else p.absellipse(cx, cy, r, r * 0.6, 0, Math.PI * 2, rnd() < 0.5, rnd());
      s.holes.push(p);
    }
    return s;
  };

  // --- geometries (all 21 classes of Geometries.js) ---
  const geoms = [
    ['Box', () => new T.BoxGeometry(0.5 + rnd(), 0.5 + rnd(), 0.5 + rnd(), ri(1, 4), ri(1, 4), ri(1, 4))],
    ['Plane', () => new T.PlaneGeometry(1 + rnd(), 1 + rnd(), ri(1, 6), ri(1, 6))],
    ['Sphere', () => new T.SphereGeometry(0.5 + rnd(), ri(3, 24), ri(2, 16), rnd() * 2, 1 + rnd() * 5.3, rnd(), 1 + rnd() * 2.2)],
    ['Circle', () => new T.CircleGeometry(0.5 + rnd(), ri(3, 40), rnd() * 2, 1 + rnd() * 5.3)],
    ['Ring', () => new T.RingGeometry(0.2 + rnd() * 0.3, 0.7 + rnd(), ri(3, 40), ri(1, 5), rnd() * 2, 1 + rnd() * 5.3)],
    ['Cylinder', () => new T.CylinderGeometry(rnd(), 0.2 + rnd(), 0.5 + rnd(), ri(3, 32), ri(1, 5), rnd() < 0.4, rnd() * 2, 1 + rnd() * 5.3)],
    ['Cone', () => new T.ConeGeometry(0.3 + rnd(), 0.5 + rnd(), ri(3, 32), ri(1, 4), rnd() < 0.4, rnd(), 1 + rnd() * 5.3)],
    ['Torus', () => new T.TorusGeometry(0.6 + rnd() * 0.4, 0.1 + rnd() * 0.3, ri(3, 16), ri(3, 48), 1 + rnd() * 5.3)],
    ['TorusKnot', () => new T.TorusKnotGeometry(0.6, 0.1 + rnd() * 0.2, ri(16, 128), ri(3, 16), ri(1, 5), ri(1, 7))],
    ['Lathe', () => { const n = ri(3, 10), pts = []; for (let i = 0; i < n; i++) pts.push(new T.Vector2(0.1 + rnd() * 0.8, i / n * 1.5 - 0.7)); return new T.LatheGeometry(pts, ri(3, 32), rnd(), 1 + rnd() * 5.3); }],
    ['Capsule', () => new T.CapsuleGeometry(0.2 + rnd() * 0.4, rnd(), ri(1, 8), ri(3, 24), ri(1, 4))],
    ['Polyhedron', () => new T.PolyhedronGeometry([1, 1, 1, -1, -1, 1, -1, 1, -1, 1, -1, -1], [2, 1, 0, 0, 3, 2, 1, 3, 0, 2, 3, 1], 0.5 + rnd(), ri(0, 3))],
    ['Tetrahedron', () => new T.TetrahedronGeometry(0.5 + rnd(), ri(0, 4))],
    ['Octahedron', () => new T.OctahedronGeometry(0.5 + rnd(), ri(0, 4))],
    ['Icosahedron', () => new T.IcosahedronGeometry(0.5 + rnd(), ri(0, 4))],
    ['Dodecahedron', () => new T.DodecahedronGeometry(0.5 + rnd(), ri(0, 3))],
    ['Tube', () => {
      const c = pick([
        () => new T.CatmullRomCurve3([v3(2), v3(2), v3(2), v3(2), v3(2)], rnd() < 0.5, pick(['centripetal', 'chordal', 'catmullrom']), rnd()),
        () => new T.CubicBezierCurve3(v3(2), v3(2), v3(2), v3(2)), () => new T.QuadraticBezierCurve3(v3(2), v3(2), v3(2)), () => new T.LineCurve3(v3(2), v3(2)),
        () => { const p = new T.CurvePath(); const a = v3(2), b = v3(2), c2 = v3(2); p.add(new T.LineCurve3(a, b)); p.add(new T.QuadraticBezierCurve3(b, v3(2), c2)); p.add(new T.LineCurve3(c2, v3(2))); return p; },
      ])();
      return new T.TubeGeometry(c, ri(2, 64), 0.05 + rnd() * 0.2, ri(2, 12), rnd() < 0.3);
    }],
    ['Shape', () => new T.ShapeGeometry(rnd() < 0.3 ? [randomShape(), randomShape()] : randomShape(), ri(1, 12))],
    ['Extrude', () => new T.ExtrudeGeometry(randomShape(), { steps: ri(1, 4), depth: 0.1 + rnd(), bevelEnabled: rnd() < 0.7, bevelThickness: rnd() * 0.3, bevelSize: rnd() * 0.2,
      bevelOffset: (rnd() - 0.5) * 0.1, bevelSegments: ri(1, 5), curveSegments: ri(1, 12) })],
    ['ExtrudePath', () => new T.ExtrudeGeometry(randomShape(), { steps: ri(4, 40), curveSegments: ri(2, 8), bevelEnabled: false,
      extrudePath: new T.CatmullRomCurve3([v3(6), v3(6), v3(6), v3(6)]) }).scale(0.3, 0.3, 0.3)],
    ['ShapePath', () => {
      const sp = new T.ShapePath(); const n = ri(1, 3);
      for (let i = 0; i < n; i++) { const R = 1.5 - i * 0.45, cw = rnd() < 0.5; sp.moveTo(R, 0);
        for (let k = 1; k < 8; k++) { const a = (cw ? -1 : 1) * k / 8 * Math.PI * 2; if (k % 3) sp.lineTo(Math.cos(a) * R, Math.sin(a) * R); else sp.quadraticCurveTo(Math.cos(a - 0.3) * R * 1.2, Math.sin(a - 0.3) * R * 1.2, Math.cos(a) * R, Math.sin(a) * R); }
        sp.lineTo(R, 0); }
      return new T.ShapeGeometry(sp.toShapes(rnd() < 0.5), ri(2, 8));
    }],
    ['Float16', () => {
      const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, h = new Uint16Array(p.count * 3);
      for (let i = 0; i < h.length; i++) h[i] = T.DataUtils.toHalfFloat(p.array[i] * (0.8 + 0.4 * T.DataUtils.fromHalfFloat(T.DataUtils.toHalfFloat(rnd()))));
      g.setAttribute('position', new T.Float16BufferAttribute(h, 3)); g.computeVertexNormals(); return g;
    }],
  ];
  for (const [name, make] of geoms) for (let v = 0; v < 4; v++) { seed = 7 + v * 104729 + name.length * 31 + name.charCodeAt(0); meshCase(`${name}#${v}`, make()); }

  // --- 2D/3D curves through getPoints/getSpacedPoints ---
  const curves = [
    ['Ellipse', () => new T.EllipseCurve(rnd(), rnd(), 0.5 + rnd(), 0.3 + rnd(), rnd() * 3, rnd() * 6, rnd() < 0.5, rnd())],
    ['Arc', () => new T.ArcCurve(0, 0, 0.5 + rnd(), rnd() * 3, rnd() * 6, rnd() < 0.5)],
    ['Spline', () => new T.SplineCurve([0, 1, 2, 3, 4].map(() => new T.Vector2(rnd() * 2, rnd() * 2)))],
    ['CubicBezier', () => new T.CubicBezierCurve(...[0, 1, 2, 3].map(() => new T.Vector2(rnd() * 2, rnd() * 2)))],
    ['QuadraticBezier', () => new T.QuadraticBezierCurve(...[0, 1, 2].map(() => new T.Vector2(rnd() * 2, rnd() * 2)))],
    ['Line', () => new T.LineCurve(new T.Vector2(rnd(), rnd()), new T.Vector2(1 + rnd(), 1 + rnd()))],
    ['CatmullRom3', () => new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(() => v3(2)), rnd() < 0.5, pick(['centripetal', 'chordal', 'catmullrom']))],
    ['Path', () => { const p = new T.Path(); p.moveTo(0, 0); p.lineTo(1, rnd()); p.arc(0.2, 0.2, 0.3, 0, 3, false); p.bezierCurveTo(1, 2, 0, 2, -0.5, 1); p.splineThru([new T.Vector2(-1, 0.5), new T.Vector2(-0.2, -0.3)]); p.ellipse(0, -0.4, 0.4, 0.2, 0, 4, true, 0.3); return p; }],
  ];
  for (const [name, make] of curves) for (let v = 0; v < 3; v++) {
    seed = 11 + v * 7907 + name.length; const c = make(), n = ri(3, 60);
    lineCase(`curve ${name}#${v} points`, c.getPoints(n), false);
    lineCase(`curve ${name}#${v} spaced`, c.getSpacedPoints(n), rnd() < 0.5);
  }

  // --- helpers (all 13) ---
  const helperScene = (name, build, views = [[1.1, 0.8, 1.6], [-1, 1.5, -0.6]]) => {
    for (let v = 0; v < 3; v++) {
      seed = 13 + v * 6151 + name.length * 17; const s = lit(new T.Scene()); s.background = new T.Color(0x101820);
      const ground = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshStandardMaterial({ color: 0x404850 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1; s.add(ground);
      const target = build(s, v); s.updateMatrixWorld(true);
      views.forEach((d, i) => shot(`helper ${name}#${v} view${i}`, s, frame(target ?? s, d)));
    }
  };
  helperScene('Axes', (s) => { const a = new T.AxesHelper(0.5 + rnd() * 2); a.position.copy(v3(1)); if (rnd() < 0.5) a.setColors(col(), col(), col()); s.add(a); return a; });
  helperScene('Grid', (s) => { const g = new T.GridHelper(1 + rnd() * 4, ri(1, 20), col(), col()); g.rotation.x = rnd(); s.add(g); return g; });
  helperScene('PolarGrid', (s) => { const g = new T.PolarGridHelper(1 + rnd() * 2, ri(0, 16), ri(1, 8), ri(3, 64), col(), col()); g.rotation.z = rnd(); s.add(g); return g; });
  helperScene('Box', (s) => {
    const m = new T.Mesh(new T.TorusKnotGeometry(0.5, 0.15, 32, 6), new T.MeshNormalMaterial()); m.position.copy(v3(1)); m.rotation.set(rnd(), rnd(), rnd()); s.add(m);
    const h = new T.BoxHelper(m, col()); s.add(h); m.position.x += 0.4; m.scale.set(1, 1.5, 0.7); m.updateMatrixWorld(true); h.update();
    if (rnd() < 0.5) { const m2 = new T.Mesh(new T.SphereGeometry(0.3), new T.MeshNormalMaterial()); m2.position.set(-1, 0.5, 0); s.add(m2); m2.updateMatrixWorld(); h.setFromObject(m2); }
    return h;
  });
  helperScene('Box3', (s) => { const b = new T.Box3(v3(1).subScalar(0.8), v3(1).addScalar(0.8)); const h = new T.Box3Helper(b, col()); s.add(h); return h; });
  helperScene('Plane', (s) => { const p = new T.Plane(v3(2).normalize(), (rnd() - 0.5) * 1); const h = new T.PlaneHelper(p, 1 + rnd() * 2, col().getHex()); s.add(h); return h; });
  helperScene('Arrow', (s) => {
    const g = new T.Group(); s.add(g);
    for (const d of [[0, 1, 0], [0, -1, 0], [1e-6, 1, 0], [rnd(), rnd() - 0.5, rnd()]]) {
      const a = new T.ArrowHelper(new T.Vector3(...d).normalize(), v3(2), 0.5 + rnd(), col().getHex(), rnd() < 0.5 ? undefined : 0.1 + rnd() * 0.2, rnd() < 0.5 ? undefined : 0.05 + rnd() * 0.1);
      if (rnd() < 0.5) a.setDirection(v3(1).normalize()); if (rnd() < 0.5) a.setLength(0.5 + rnd(), 0.2, 0.1); if (rnd() < 0.5) a.setColor(col()); g.add(a);
    }
    return g;
  });
  helperScene('Skeleton', (s) => {
    const root = new T.Bone(); let b = root; const bones = [root];
    for (let i = 0; i < 8; i++) { const c = new T.Bone(); c.position.set((rnd() - 0.5) * 0.4, 0.3, (rnd() - 0.5) * 0.4); c.rotation.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); (rnd() < 0.3 ? bones[ri(0, bones.length - 1)] : b).add(c); bones.push(c); b = c; }
    const g = new T.Group(); g.add(root); g.position.y = -0.8; s.add(g); const h = new T.SkeletonHelper(g); if (rnd() < 0.5) h.setColors(col(), col()); s.add(h); return g;
  });
  helperScene('Camera', (s, v) => {
    const c = v === 1 ? new T.OrthographicCamera(-1, 1, 0.7, -0.7, 0.2, 2 + rnd() * 2) : new T.PerspectiveCamera(30 + rnd() * 50, 1 + rnd(), 0.2, 1.5 + rnd() * 2);
    c.position.copy(v3(1)); c.lookAt(v3(1).addScalar(2)); c.updateMatrixWorld(); s.add(c);
    const h = new T.CameraHelper(c); if (v === 2) { h.setColors(col(), col(), col(), col(), col()); c.fov = 70; c.zoom = 1.4; c.updateProjectionMatrix(); h.update(); } s.add(h); return h;
  });
  helperScene('DirectionalLight', (s) => {
    const l = new T.DirectionalLight(col(), 1); l.position.copy(v3(3)); s.add(l); s.add(l.target); l.target.position.copy(v3(1)); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    const h = new T.DirectionalLightHelper(l, 0.3 + rnd(), rnd() < 0.5 ? col() : undefined); s.add(h); h.update(); return h;
  });
  helperScene('HemisphereLight', (s) => { const l = new T.HemisphereLight(col(), col(), 1); l.position.copy(v3(2)); s.add(l); l.updateMatrixWorld(); const h = new T.HemisphereLightHelper(l, 0.3 + rnd(), rnd() < 0.5 ? col() : undefined); s.add(h); return h; });
  helperScene('PointLight', (s) => { const l = new T.PointLight(col(), 5); l.position.copy(v3(2)); s.add(l); l.updateMatrixWorld(); const h = new T.PointLightHelper(l, 0.1 + rnd() * 0.5, rnd() < 0.5 ? col() : undefined); s.add(h); return h; });
  helperScene('SpotLight', (s) => {
    const l = new T.SpotLight(col(), 10, rnd() < 0.3 ? 0 : 1 + rnd() * 3, 0.2 + rnd() * 0.8); l.position.copy(v3(2)).setY(1.5); s.add(l); s.add(l.target); l.target.position.copy(v3(1)); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    const h = new T.SpotLightHelper(l, rnd() < 0.5 ? col() : undefined); s.add(h); h.update(); return h;
  });

  // --- TextureUtils / ImageUtils on a textured plane ---
  for (const [name, fn] of [['cover', T.TextureUtils.cover], ['contain', T.TextureUtils.contain], ['fill', T.TextureUtils.fill]]) for (const aspect of [0.4, 1, 2.7]) {
    const t = checker.clone(); fn(t, aspect); t.needsUpdate = true;
    const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: t })));
    const cam = new T.OrthographicCamera(-1, 1, 0.625, -0.625, 0.1, 10); cam.position.z = 2; shot(`TextureUtils.${name}@${aspect}`, s, cam);
  }
  {
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = `rgb(${i * 16},${j * 16},${((i ^ j) * 16) & 255})`; x.fillRect(i, j, 1, 1); }
    const lin = T.ImageUtils.sRGBToLinear(c), t = new T.CanvasTexture(lin); t.magFilter = T.NearestFilter;
    const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: t })));
    const cam = new T.OrthographicCamera(-1, 1, 0.625, -0.625, 0.1, 10); cam.position.z = 2; shot('ImageUtils.sRGBToLinear', s, cam);
  }

  out.glError = gl.getError();
  renderer.dispose();
  return { out, pngs };
}

const { server, port } = await startServer({ artifact });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', protocolTimeout: 0, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--force-color-profile=srgb'] });
const results = {};
for (const [side, view] of [['upstream', 'upstream'], ['upstream2', 'upstream'], ['threelil', SELF ? 'upstream' : 'threelil']]) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const logs = []; page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  await page.goto(`http://127.0.0.1:${port}/${view}/build/three.core.js`);
  const r = await page.evaluate(`(${run})(${JSON.stringify(`/${view}/build/three.module.js`)}, ${!!PNG}, ${JSON.stringify(ONLY)})`).catch((e) => ({ out: { error: e.message }, pngs: {} }));
  results[side] = r.out;
  if (PNG) { mkdirSync(PNG, { recursive: true }); for (const [k, d] of Object.entries(r.pngs)) writeFileSync(join(PNG, `${side}-${k.replace(/[^\w.#@-]+/g, '_')}.png`), Buffer.from(d.split(',')[1], 'base64')); }
  results[side].logs = logs.filter((l) => !/GPU stall|swiftshader|SwiftShader/i.test(l));
  await ctx.close();
}
await browser.close(); server.close();
const [u, u2, t] = [results.upstream, results.upstream2, results.threelil];
if (u.error || u2.error || t.error) { console.log('error', u.error, '|', u2.error, '|', t.error); process.exit(1); }
const J = JSON.stringify;
let fail = 0, equalPx = 0, unstable = 0, trivial = 0;
for (const k of Object.keys(u)) {
  const a = u[k], b = t[k], same = J(a) === J(b), stable = J(a) === J(u2[k]);
  let note = '';
  if (Array.isArray(a) && a.length > 64) {
    const distinct = new Set(); for (let i = 0; i < a.length; i += 4) distinct.add(a.slice(i, i + 4).join());
    let diff = 0; for (let i = 0; i < a.length; i += 4) if (a.slice(i, i + 4).join() !== (b || []).slice(i, i + 4).join()) diff++;
    note = `${a.length / 4} px, ${distinct.size} colours, ${diff} px differ`;
    if (distinct.size < 2) { note += ' (TRIVIAL)'; trivial++; fail++; }
  } else note = J(a) + (same ? '' : ' vs ' + J(b));
  const tag = !stable ? 'unstable' : same ? 'equal' : 'DIFF';
  if (!stable) unstable++; else if (!same) fail++; else if (Array.isArray(a) && a.length > 64) equalPx++;
  if (tag !== 'equal' || process.env.VERBOSE) console.log(tag.padEnd(9) + k.padEnd(40), note);
}
console.log(`${Object.keys(u).length - 2} renders: ${equalPx} equal, ${unstable} unstable upstream, ${trivial} trivial, ${fail} failures`);
process.exit(fail ? 1 : 0);
