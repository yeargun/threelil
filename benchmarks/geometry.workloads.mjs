// Geometry lane workloads: ShapeUtils/Earcut triangulation, DataUtils half floats, curves, paths/shapes.
// Each workload returns a batch function whose result is a checksum both sides must agree on.
function star(T, n, cx, cy, rad, cw) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (cw ? -1 : 1) * (i / n) * Math.PI * 2, rr = rad * (i % 2 ? 0.55 : 1) * (1 + 0.1 * Math.sin(i * 7.3));
    pts.push(new T.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
  }
  return pts;
}
const tri = (T, contour, holes, reps) => () => {
  let s = 0;
  for (let k = 0; k < reps; k++) { const f = T.ShapeUtils.triangulateShape(contour, holes); s += f.length + f[f.length >> 1][1]; }
  return s;
};
export const workloads = {
  'triangulate 40-gon x100': (T) => tri(T, star(T, 40, 0, 0, 10, false), [], 100),
  'triangulate 2000-pt star (hashed)': (T) => tri(T, star(T, 2000, 0, 0, 100, false), [], 1),
  'triangulate 600 pts + 24 holes': (T) => {
    const holes = [];
    for (let i = 0; i < 24; i++) holes.push(star(T, 12, -60 + (i % 6) * 24, -45 + Math.floor(i / 6) * 30, 6, true));
    return tri(T, star(T, 600, 0, 0, 100, false), holes, 1);
  },
  'ShapeUtils.area/isClockWise 1000 pts x50': (T) => {
    const c = star(T, 1000, 0, 0, 10, false);
    return () => { let s = 0; for (let k = 0; k < 50; k++) s += T.ShapeUtils.area(c) + (T.ShapeUtils.isClockWise(c) ? 1 : 0); return s; };
  },
  'DataUtils.toHalfFloat x10k': (T) => {
    const v = new Float64Array(10000); for (let i = 0; i < v.length; i++) v[i] = Math.sin(i) * 1000 * (i % 7);
    return () => { let s = 0; for (let i = 0; i < v.length; i++) s += T.DataUtils.toHalfFloat(v[i]); return s; };
  },
  'DataUtils.fromHalfFloat x10k': (T) => () => { let s = 0; for (let i = 0; i < 10000; i++) s += T.DataUtils.fromHalfFloat((i * 7) & 0x7bff); return s; },
  'CatmullRomCurve3 getSpacedPoints(500) centripetal': (T) => {
    const pts = []; for (let i = 0; i < 20; i++) pts.push(new T.Vector3(Math.cos(i) * 10, Math.sin(i * 1.3) * 5, i));
    const c = new T.CatmullRomCurve3(pts);
    return () => { c.updateArcLengths(); const p = c.getSpacedPoints(500); return p[250].x + p[499].z; };
  },
  'CatmullRomCurve3 computeFrenetFrames(200, closed)': (T) => {
    const pts = []; for (let i = 0; i < 12; i++) pts.push(new T.Vector3(Math.cos(i / 2) * 10, Math.sin(i / 2) * 10, Math.sin(i) * 3));
    const c = new T.CatmullRomCurve3(pts, true, 'catmullrom');
    return () => { c.updateArcLengths(); const f = c.computeFrenetFrames(200, true); return f.normals[100].x + f.binormals[200].z; };
  },
  'CubicBezierCurve3 getPoints(2000) + getLength': (T) => {
    const c = new T.CubicBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(3, 9, 1), new T.Vector3(7, -4, 2), new T.Vector3(10, 0, 5));
    return () => { c.updateArcLengths(); const p = c.getPoints(2000); return p[1000].y + c.getLength(); };
  },
  'EllipseCurve getPoints(1000)': (T) => {
    const e = new T.EllipseCurve(0, 0, 5, 3, 0.3, 5.9, true, 0.7);
    return () => { const a = e.getPoints(1000); return a[500].x + a[999].y; };
  },
  'LineCurve getPoints(1000)': (T) => {
    const l = new T.LineCurve(new T.Vector2(1, 2), new T.Vector2(5, -3));
    return () => { const b = l.getPoints(1000); return b[333].y + b[1000].x; };
  },
  'SplineCurve getSpacedPoints(500)': (T) => {
    const pts = []; for (let i = 0; i < 30; i++) pts.push(new T.Vector2(i, Math.sin(i * 0.7) * 4));
    const c = new T.SplineCurve(pts);
    return () => { c.updateArcLengths(); const p = c.getSpacedPoints(500); return p[123].y; };
  },
  'Shape glyph build + extractPoints(12)': (T) => () => {
    let s = 0;
    for (let g = 0; g < 20; g++) {
      const sh = new T.Shape();
      sh.moveTo(0, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, b = ((i + 0.5) / 12) * Math.PI * 2;
        if (i % 3 === 0) sh.lineTo(Math.cos(a) * 10, Math.sin(a) * 10 + g);
        else if (i % 3 === 1) sh.quadraticCurveTo(Math.cos(b) * 12, Math.sin(b) * 12, Math.cos(a) * 10, Math.sin(a) * 10);
        else sh.bezierCurveTo(Math.cos(b) * 13, Math.sin(b) * 11, Math.cos(a) * 9, Math.sin(b) * 9, Math.cos(a) * 10, Math.sin(a) * 10);
      }
      const hole = new T.Path();
      hole.absarc(0, 0, 3, 0, Math.PI * 2, true);
      sh.holes.push(hole);
      const e = sh.extractPoints(12);
      s += e.shape.length + e.holes[0].length + e.shape[7].x;
    }
    return s;
  },
  'Path getSpacedPoints(400) mixed curves': (T) => {
    const p = new T.Path();
    p.moveTo(0, 0); p.lineTo(5, 0); p.quadraticCurveTo(8, 2, 6, 6); p.bezierCurveTo(4, 9, 0, 8, -2, 5);
    p.splineThru([new T.Vector2(-4, 3), new T.Vector2(-3, 0), new T.Vector2(-5, -2)]); p.absarc(0, -3, 2, Math.PI, 0, false);
    return () => { p.updateArcLengths(); for (const c of p.curves) c.updateArcLengths(); const a = p.getSpacedPoints(400); return a[200].x + a[399].y + p.getLength(); };
  },
  'ShapePath.toShapes 120 sub-paths (nested)': (T) => {
    const sp = new T.ShapePath();
    for (let i = 0; i < 40; i++) {
      const x = (i % 8) * 30, y = Math.floor(i / 8) * 30;
      sp.moveTo(x, y); sp.lineTo(x + 24, y); sp.lineTo(x + 24, y + 24); sp.lineTo(x, y + 24);
      sp.moveTo(x + 4, y + 4); sp.lineTo(x + 4, y + 20); sp.lineTo(x + 20, y + 20); sp.lineTo(x + 20, y + 4);
      sp.moveTo(x + 12, y + 8); sp.quadraticCurveTo(x + 16, y + 8, x + 16, y + 12); sp.quadraticCurveTo(x + 16, y + 16, x + 12, y + 16);
      sp.quadraticCurveTo(x + 8, y + 16, x + 8, y + 12); sp.quadraticCurveTo(x + 8, y + 8, x + 12, y + 8);
    }
    return () => { const sh = sp.toShapes(); return sh.length * 100 + sh[3].holes.length; };
  },
  'PlaneGeometry(1, 1, 200, 200)': (T) => () => { const g = new T.PlaneGeometry(1, 1, 200, 200); return g.attributes.position.array[1234] + g.index.array[999]; },
  'BoxGeometry(1, 1, 1, 10, 10, 10) x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) { const g = new T.BoxGeometry(1, 1, 1, 10, 10, 10); s += g.attributes.uv.array[77] + g.groups.length; } return s; },
  'SphereGeometry(1, 128, 64)': (T) => () => { const g = new T.SphereGeometry(1, 128, 64); return g.attributes.normal.array[4321] + g.index.count; },
  'SphereGeometry() default x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) s += new T.SphereGeometry().attributes.position.array[100]; return s; },
  'CircleGeometry(1, 64) x50': (T) => () => { let s = 0; for (let k = 0; k < 50; k++) s += new T.CircleGeometry(1, 64).attributes.uv.array[33]; return s; },
  'RingGeometry(0.5, 1, 128, 32)': (T) => () => { const g = new T.RingGeometry(0.5, 1, 128, 32); return g.attributes.position.array[555] + g.index.count; },
  'CylinderGeometry(1, 0.5, 2, 128, 64)': (T) => () => { const g = new T.CylinderGeometry(1, 0.5, 2, 128, 64); return g.attributes.normal.array[999] + g.groups.length; },
  'ConeGeometry() default x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) s += new T.ConeGeometry().attributes.position.array[50]; return s; },
  'TorusGeometry(1, 0.4, 64, 256)': (T) => () => { const g = new T.TorusGeometry(1, 0.4, 64, 256); return g.attributes.normal.array[4321] + g.index.count; },
  'TorusKnotGeometry(1, 0.4, 512, 32)': (T) => () => { const g = new T.TorusKnotGeometry(1, 0.4, 512, 32); return g.attributes.position.array[4321] + g.index.count; },
  'LatheGeometry(32-point profile, 256)': (T) => { const pts = []; for (let k = 0; k < 32; k++) pts.push(new T.Vector2(Math.sin(k * 0.2) * 3 + 4, k * 0.25 - 4)); return () => { const g = new T.LatheGeometry(pts, 256); return g.attributes.normal.array[4321] + g.index.count; }; },
  'CapsuleGeometry(1, 2, 32, 128, 8)': (T) => () => { const g = new T.CapsuleGeometry(1, 2, 32, 128, 8); return g.attributes.normal.array[4321] + g.index.count; },
  'CapsuleGeometry() default x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) s += new T.CapsuleGeometry().attributes.position.array[50]; return s; },
  'IcosahedronGeometry(1, 0) x50': (T) => () => { let s = 0; for (let k = 0; k < 50; k++) s += new T.IcosahedronGeometry(1, 0).attributes.normal.array[50]; return s; },
  'IcosahedronGeometry(1, 16)': (T) => () => { const g = new T.IcosahedronGeometry(1, 16); return g.attributes.uv.array[4321] + g.attributes.normal.array[999]; },
  'DodecahedronGeometry(2, 3)': (T) => () => { const g = new T.DodecahedronGeometry(2, 3); return g.attributes.uv.array[1234] + g.attributes.normal.array[999]; },
  'EdgesGeometry(TorusKnot(1, 0.4, 256, 32))': (T) => { const src = new T.TorusKnotGeometry(1, 0.4, 256, 32); return () => { const g = new T.EdgesGeometry(src, 10); return g.attributes.position.count; }; },
  'EdgesGeometry(BoxGeometry) x50': (T) => { const src = new T.BoxGeometry(1, 1, 1, 2, 2, 2); return () => { let s = 0; for (let k = 0; k < 50; k++) s += new T.EdgesGeometry(src).attributes.position.count; return s; }; },
  'WireframeGeometry(Sphere(1, 128, 64))': (T) => { const src = new T.SphereGeometry(1, 128, 64); return () => new T.WireframeGeometry(src).attributes.position.count; },
  'WireframeGeometry(non-indexed Icosahedron(1, 8))': (T) => { const src = new T.IcosahedronGeometry(1, 8); return () => new T.WireframeGeometry(src).attributes.position.count; },
  'TubeGeometry(CatmullRom 12 pts, 256, 0.3, 16)': (T) => { const pts = []; for (let k = 0; k < 12; k++) pts.push(new T.Vector3(Math.sin(k) * 4, k * 0.5, Math.cos(k * 1.3) * 3)); const c = new T.CatmullRomCurve3(pts); return () => { const g = new T.TubeGeometry(c, 256, 0.3, 16); return g.attributes.normal.array[999] + g.index.count; }; },
  'TubeGeometry() default x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) s += new T.TubeGeometry().attributes.position.array[50]; return s; },
  'ShapeGeometry(star 200 + 6 holes, 12)': (T) => { const sh = new T.Shape(star(T, 200, 0, 0, 10, false)); for (let k = 0; k < 6; k++) sh.holes.push(new T.Path().absarc(-5 + k * 2, 0, 0.6, 0, Math.PI * 2, true)); return () => { const g = new T.ShapeGeometry(sh, 12); return g.attributes.position.count + g.index.count; }; },
  'ShapeGeometry() default x200': (T) => () => { let s = 0; for (let k = 0; k < 200; k++) s += new T.ShapeGeometry().attributes.position.count; return s; },
  'ExtrudeGeometry(heart, bevel 8, steps 4)': (T) => { const sh = new T.Shape().moveTo(25, 25).bezierCurveTo(25, 25, 20, 0, 0, 0).bezierCurveTo(-30, 0, -30, 35, -30, 35).bezierCurveTo(-30, 55, -10, 77, 25, 95).bezierCurveTo(60, 77, 80, 55, 80, 35).bezierCurveTo(80, 35, 80, 0, 50, 0).bezierCurveTo(35, 0, 25, 25, 25, 25); sh.holes.push(new T.Path().absarc(25, 40, 8, 0, Math.PI * 2, true)); const o = { depth: 8, bevelEnabled: true, bevelSegments: 8, steps: 4, bevelSize: 1, bevelThickness: 1, curveSegments: 24 }; return () => { const g = new T.ExtrudeGeometry(sh, o); return g.attributes.normal.array[999] + g.attributes.uv.array[777] + g.groups.length; }; },
  'ExtrudeGeometry() default x20': (T) => () => { let s = 0; for (let k = 0; k < 20; k++) s += new T.ExtrudeGeometry().attributes.position.array[50]; return s; },
  'ExtrudeGeometry(star 40 along CatmullRom, 100 steps)': (T) => { const pts = []; for (let k = 0; k < 10; k++) pts.push(new T.Vector3(Math.sin(k) * 40, k * 10, Math.cos(k * 1.3) * 30)); const o = { steps: 100, extrudePath: new T.CatmullRomCurve3(pts) }; const sh = new T.Shape(star(T, 40, 0, 0, 3, false)); return () => { const g = new T.ExtrudeGeometry(sh, o); return g.attributes.position.array[4321] + g.attributes.position.count; }; },
  'TextureUtils.getByteLength all formats x1k': (T) => {
    const fmts = [1021, 1022, 1023, 1028, 1030, 1033, 33776, 33779, 35840, 35841, 36196, 37496, 37808, 37815, 37821, 36492, 36283, 36286];
    const types = [1009, 1015, 1016, 1017, 35902];
    return () => { let s = 0; for (let k = 0; k < 1000; k++) for (const f of fmts) s += T.TextureUtils.getByteLength(k + 1, 64, f, types[k % 5]); return s; };
  },
  'TextureUtils contain/cover/fill x10k': (T) => {
    const t = new T.Texture({ width: 640, height: 480 });
    return () => { let s = 0; for (let k = 0; k < 10000; k++) { T.TextureUtils.contain(t, 0.5 + (k & 7) * 0.25); s += t.repeat.x; T.TextureUtils.cover(t, 1.5); s += t.offset.y; T.TextureUtils.fill(t); } return s; };
  },
  'ImageUtils.sRGBToLinear(256x256 RGBA bytes + float)': (T) => {
    const b = new Uint8Array(256 * 256 * 4), f = new Float32Array(256 * 256 * 4);
    for (let i = 0; i < b.length; i++) { b[i] = (i * 37) & 255; f[i] = (i % 1000) / 999; }
    return () => T.ImageUtils.sRGBToLinear({ data: b, width: 256, height: 256 }).data[777] + T.ImageUtils.sRGBToLinear({ data: f, width: 256, height: 256 }).data[999];
  },
  'Controls new + connect x10k': (T) => () => { let s = 0; for (let k = 0; k < 10000; k++) { const c = new T.Controls(null, null); c.connect(k); s += c.domElement + c.state; } return s; },
  'GridHelper(100, 100) x50': (T) => () => { let s = 0; for (let k = 0; k < 50; k++) s += new T.GridHelper(100, 100).geometry.attributes.position.array[k * 7]; return s; },
  'PolarGridHelper(10, 16, 8, 64) x50': (T) => () => { let s = 0; for (let k = 0; k < 50; k++) s += new T.PolarGridHelper(10, 16, 8, 64).geometry.attributes.position.array[k * 11]; return s; },
  'AxesHelper + Box3Helper + ArrowHelper x2000': (T) => () => {
    let s = 0; const b = new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 2, 3));
    for (let k = 0; k < 2000; k++) { s += new T.AxesHelper(k).geometry.attributes.position.array[3]; s += new T.Box3Helper(b).geometry.boundingSphere.radius; s += new T.ArrowHelper(new T.Vector3(0, 0, 1), undefined, k).cone.position.y; }
    return s;
  },
  'SkeletonHelper 64 bones updateMatrixWorld x2000': (T) => {
    let root = new T.Bone(), b = root;
    for (let i = 0; i < 63; i++) { const c = new T.Bone(); c.position.set(0, 1, 0.1 * i); c.rotation.z = 0.05 * i; b.add(c); b = c; }
    root.updateMatrixWorld(true);
    const h = new T.SkeletonHelper(root);
    return () => { let s = 0; for (let k = 0; k < 2000; k++) { root.rotation.y = k * 0.001; root.updateMatrixWorld(true); h.updateMatrixWorld(true); s += h.geometry.attributes.position.array[(k * 3) % 378]; } return s; };
  },
  'CameraHelper update x5000': (T) => {
    const cam = new T.PerspectiveCamera(50, 1.5, 0.1, 100); const h = new T.CameraHelper(cam);
    return () => { let s = 0; for (let k = 0; k < 5000; k++) { cam.fov = 30 + (k % 60); cam.updateProjectionMatrix(); h.update(); s += h.geometry.attributes.position.array[k % 150]; } return s; };
  },
  'BoxHelper update (mesh) x5000': (T) => {
    const m = new T.Mesh(new T.BoxGeometry(1, 2, 3)); const h = new T.BoxHelper(m);
    return () => { let s = 0; for (let k = 0; k < 5000; k++) { m.position.x = k * 0.01; m.updateMatrixWorld(true); h.update(); s += h.geometry.attributes.position.array[k % 24]; } return s; };
  },
  'Light helpers new + update x1000': (T) => () => {
    let s = 0;
    for (let k = 0; k < 1000; k++) {
      const sl = new T.SpotLight(0xffffff, 1, 10, 0.5); const sh = new T.SpotLightHelper(sl); sl.position.x = k; sh.update(); s += sh.cone.scale.x;
      const dl = new T.DirectionalLight(); const dh = new T.DirectionalLightHelper(dl, 2); s += dh.targetLine.scale.z;
      const hl = new T.HemisphereLight(0xff0000, 0x00ff00); const hh = new T.HemisphereLightHelper(hl, 1); s += hh.children[0].geometry.attributes.color.array[k % 72];
      s += new T.PointLightHelper(new T.PointLight(), 1).geometry.attributes.position.count;
    }
    return s;
  },
};
