// Math micro-benchmarks. Each workload gets the module under test (upstream `three` or threelil) and
// returns a function doing one fixed batch of work plus a checksum, so both sides must compute the same.
export const workloads = {
  'Vector3 add/scale/dot': (T) => {
    const a = Array.from({ length: 1024 }, (_, i) => new T.Vector3(i, i * 0.5, -i));
    const b = new T.Vector3(0.25, -0.5, 1.5);
    return () => { let s = 0; for (let k = 0; k < 20; k++) for (const v of a) { v.add(b).multiplyScalar(0.999); s += v.dot(b); } return s; };
  },
  'Vector3 applyMatrix4/normalize': (T) => {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).setPosition(1, 2, 3);
    const a = Array.from({ length: 1024 }, (_, i) => new T.Vector3(i, 1, -i));
    return () => { let s = 0; for (let k = 0; k < 20; k++) for (const v of a) { v.applyMatrix4(m).normalize(); s += v.x; } return s; };
  },
  'Vector3 applyQuaternion': (T) => {
    const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 0.01);
    const a = Array.from({ length: 1024 }, (_, i) => new T.Vector3(i, 1, -i));
    return () => { let s = 0; for (let k = 0; k < 20; k++) for (const v of a) { v.applyQuaternion(q); s += v.z; } return s; };
  },
  'Matrix4 multiply': (T) => {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1));
    const r = new T.Matrix4();
    return () => { r.identity(); for (let k = 0; k < 20000; k++) r.multiply(m); return r.elements[0] + r.elements[13]; };
  },
  'Matrix4 compose/decompose': (T) => {
    const p = new T.Vector3(1, 2, 3), q = new T.Quaternion().setFromEuler(new T.Euler(0.1, 0.2, 0.3)), s = new T.Vector3(1, 2, 0.5);
    const m = new T.Matrix4();
    return () => { let c = 0; for (let k = 0; k < 10000; k++) { m.compose(p, q, s); m.decompose(p, q, s); c += q.w; } return c; };
  },
  'Matrix4 invert/determinant': (T) => {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).setPosition(1, 2, 3);
    return () => { let c = 0; for (let k = 0; k < 20000; k++) { m.invert(); c += m.determinant(); } return c; };
  },
  'Matrix4 lookAt/makePerspective': (T) => {
    const m = new T.Matrix4(), e = new T.Vector3(1, 2, 3), t = new T.Vector3(0, 0, 0), u = new T.Vector3(0, 1, 0);
    return () => { let c = 0; for (let k = 0; k < 10000; k++) { e.x = k * 1e-3; m.lookAt(e, t, u); c += m.elements[2]; m.makePerspective(-1, 1, 1, -1, 0.1, 100); c += m.elements[10]; } return c; };
  },
  'Quaternion slerp/multiply': (T) => {
    const a = new T.Quaternion().setFromEuler(new T.Euler(0.1, 0.2, 0.3)), b = new T.Quaternion().setFromEuler(new T.Euler(1, -0.5, 2));
    const q = new T.Quaternion();
    return () => { let c = 0; for (let k = 0; k < 20000; k++) { q.copy(a).slerp(b, (k % 100) / 100).multiply(a); c += q.w; } return c; };
  },
  'Euler <-> Quaternion/Matrix4': (T) => {
    const e = new T.Euler(0.1, 0.2, 0.3, 'YXZ'), q = new T.Quaternion(), m = new T.Matrix4();
    return () => { let c = 0; for (let k = 0; k < 10000; k++) { q.setFromEuler(e); e.setFromQuaternion(q); m.makeRotationFromEuler(e); e.setFromRotationMatrix(m); c += e.y; } return c; };
  },
  'Matrix3 getNormalMatrix': (T) => {
    const m4 = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).scale(new T.Vector3(1, 2, 3));
    const n = new T.Matrix3();
    return () => { let c = 0; for (let k = 0; k < 20000; k++) { n.getNormalMatrix(m4); c += n.elements[4]; } return c; };
  },
  'Box3 expandByPoint/applyMatrix4': (T) => {
    const pts = Array.from({ length: 1024 }, (_, i) => new T.Vector3(Math.sin(i) * i, Math.cos(i), i * 0.1));
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).setPosition(1, 2, 3);
    const b = new T.Box3();
    return () => { let c = 0; for (let k = 0; k < 10; k++) { b.makeEmpty(); for (const p of pts) b.expandByPoint(p); b.applyMatrix4(m); c += b.max.x - b.min.y; } return c; };
  },
  'Frustum setFromProjection/intersects': (T) => {
    const m = new T.Matrix4().makePerspective(-1, 1, 1, -1, 0.1, 100);
    const f = new T.Frustum();
    const spheres = Array.from({ length: 1024 }, (_, i) => new T.Sphere(new T.Vector3(Math.sin(i) * 20, Math.cos(i) * 20, -i * 0.1), 1));
    const boxes = spheres.map((s) => new T.Box3().setFromCenterAndSize(s.center, new T.Vector3(1, 1, 1)));
    return () => { let c = 0; for (let k = 0; k < 4; k++) { f.setFromProjectionMatrix(m); for (let i = 0; i < 1024; i++) { if (f.intersectsSphere(spheres[i])) c++; if (f.intersectsBox(boxes[i])) c++; } } return c; };
  },
  'Ray intersectTriangle/Sphere/Box': (T) => {
    const r = new T.Ray(new T.Vector3(0, 0, 5), new T.Vector3(0.01, 0.02, -1).normalize());
    const a = new T.Vector3(-1, -1, 0), b = new T.Vector3(1, -1, 0), d = new T.Vector3(0, 1, 0), t = new T.Vector3();
    const s = new T.Sphere(new T.Vector3(0, 0, 0), 1), bx = new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 1, 1));
    return () => { let c = 0; for (let k = 0; k < 5000; k++) { if (r.intersectTriangle(a, b, d, false, t)) c += t.z; if (r.intersectSphere(s, t)) c += t.z; if (r.intersectBox(bx, t)) c += t.z; } return c; };
  },
  'Triangle getBarycoord/containsPoint': (T) => {
    const a = new T.Vector3(-1, -1, 0), b = new T.Vector3(1, -1, 0), d = new T.Vector3(0, 1, 0), t = new T.Vector3();
    const pts = Array.from({ length: 1024 }, (_, i) => new T.Vector3(Math.sin(i), Math.cos(i), 0));
    return () => { let c = 0; for (let k = 0; k < 5; k++) for (const p of pts) { T.Triangle.getBarycoord(p, a, b, d, t); c += t.x; if (T.Triangle.containsPoint(p, a, b, d)) c++; } return c; };
  },
  'LinearInterpolant evaluate': (T) => {
    const n = 64, times = new Float32Array(n), values = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { times[i] = i; values[i * 3] = Math.sin(i); values[i * 3 + 1] = i; values[i * 3 + 2] = -i; }
    const it = new T.LinearInterpolant(times, values, 3, new Float32Array(3));
    return () => { let c = 0; for (let k = 0; k < 20000; k++) c += it.evaluate((k * 0.37) % 63)[0]; return c; };
  },
  'Color setHex/getHSL/lerp': (T) => {
    const a = new T.Color(), b = new T.Color(0.2, 0.4, 0.6), h = { h: 0, s: 0, l: 0 };
    return () => { let c = 0; for (let k = 0; k < 10000; k++) { a.setHex(k * 2654435761 >>> 8); a.getHSL(h); a.lerp(b, 0.5); c += h.h + a.r; } return c; };
  },
};
