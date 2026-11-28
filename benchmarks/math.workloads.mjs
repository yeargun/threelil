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
};
