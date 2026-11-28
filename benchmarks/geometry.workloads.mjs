// Geometry lane workloads: ShapeUtils/Earcut triangulation, DataUtils half floats, curves.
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
};
