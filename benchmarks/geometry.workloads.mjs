// Geometry lane workloads: ShapeUtils/Earcut triangulation and DataUtils half floats.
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
};
