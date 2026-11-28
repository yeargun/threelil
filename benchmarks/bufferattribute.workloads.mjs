// BufferAttribute micro-benchmarks (same contract as math.workloads.mjs).
const N = 4096;
const pos = () => { const a = new Float32Array(N * 3); for (let i = 0; i < a.length; i++) a[i] = (i % 97) * 0.01 - 0.4; return a; };
export const workloads = {
  'BA getX/getY/getZ': (T) => {
    const a = new T.BufferAttribute(pos(), 3);
    return () => { let s = 0; for (let k = 0; k < 10; k++) for (let i = 0; i < N; i++) s += a.getX(i) + a.getY(i) - a.getZ(i); return s; };
  },
  'BA setXYZ': (T) => {
    const a = new T.BufferAttribute(pos(), 3);
    return () => { for (let k = 0; k < 10; k++) for (let i = 0; i < N; i++) a.setXYZ(i, i * 0.5, k, -i); return a.array[7]; };
  },
  'BA applyMatrix4': (T) => {
    const a = new T.BufferAttribute(pos(), 3);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).setPosition(0.001, 0.002, 0.003);
    return () => { a.applyMatrix4(m); return a.array[0] + a.array[N]; };
  },
  'BA applyNormalMatrix': (T) => {
    const a = new T.BufferAttribute(pos(), 3);
    const m = new T.Matrix3().getNormalMatrix(new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)));
    return () => { a.applyNormalMatrix(m); return a.array[0] + a.array[N]; };
  },
  'BA normalized Int16 get/set': (T) => {
    const a = new T.BufferAttribute(new Int16Array(N * 3), 3, true);
    return () => { let s = 0; for (let k = 0; k < 10; k++) for (let i = 0; i < N; i++) { a.setXYZ(i, 0.5, -0.25, (i % 100) / 100); s += a.getX(i) + a.getZ(i); } return s; };
  },
  'Float16 get/set': (T) => {
    const a = new T.Float16BufferAttribute(new Array(N * 3).fill(0), 3);
    return () => { let s = 0; for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { a.setXYZ(i, i * 0.01, -k, 0.3); s += a.getX(i) + a.getY(i) + a.getZ(i); } return s; };
  },
  'Float16 applyMatrix4': (T) => {
    const a = new T.Float16BufferAttribute(Array.from(pos()), 3);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1));
    return () => { a.applyMatrix4(m); return a.array[0] + a.array[N]; };
  },
  'Vector3 fromBufferAttribute': (T) => {
    const a = new T.BufferAttribute(pos(), 3); const v = new T.Vector3();
    return () => { let s = 0; for (let k = 0; k < 10; k++) for (let i = 0; i < N; i++) s += v.fromBufferAttribute(a, i).y; return s; };
  },
  'DataUtils toHalf/fromHalf': (T) => {
    return () => { let s = 0; for (let i = 0; i < 20000; i++) s += T.DataUtils.fromHalfFloat(T.DataUtils.toHalfFloat(i * 0.37 - 3000)); return s; };
  },
  'BA construct+clone': (T) => {
    const src = pos().subarray(0, 300);
    return () => { let s = 0; for (let i = 0; i < 500; i++) s += new T.BufferAttribute(src, 3).clone().count; return s; };
  },
};
