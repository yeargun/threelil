// InterleavedBufferAttribute micro-benchmarks (stride 8: position xyz + normal xyz + uv).
const make = (T, n, Arr = Float32Array, normalized = false) => {
  const a = new Arr(n * 8); for (let i = 0; i < a.length; i++) a[i] = Arr === Float32Array ? (i % 17) * 0.25 - 2 : (i * 37) % 200 - 100;
  const ib = new T.InterleavedBuffer(a, 8);
  return { pos: new T.InterleavedBufferAttribute(ib, 3, 0, normalized), nrm: new T.InterleavedBufferAttribute(ib, 3, 3, normalized) };
};
export const workloads = {
  'IBA getX/getY/getZ': (T) => {
    const { pos } = make(T, 4096);
    return () => { let s = 0; for (let k = 0; k < 10; k++) for (let i = 0; i < 4096; i++) s += pos.getX(i) + pos.getY(i) - pos.getZ(i); return s; };
  },
  'IBA setXYZ': (T) => {
    const { pos } = make(T, 4096);
    return () => { for (let k = 0; k < 10; k++) for (let i = 0; i < 4096; i++) pos.setXYZ(i, i * 0.5, k, -i); return pos.getX(4095) + pos.getY(17); };
  },
  'IBA getX/setXYZ normalized Int16': (T) => {
    const { pos } = make(T, 4096, Int16Array, true);
    return () => { let s = 0; for (let k = 0; k < 5; k++) for (let i = 0; i < 4096; i++) { const x = pos.getX(i); s += x; pos.setXYZ(i, -x, pos.getY(i), pos.getZ(i)); } return s; };
  },
  'IBA applyMatrix4': (T) => {
    const { pos } = make(T, 4096);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1)).setPosition(1, 2, 3);
    const mi = m.clone().invert();
    return () => { pos.applyMatrix4(m); pos.applyMatrix4(mi); return pos.getX(100) + pos.getZ(4000); };
  },
  'IBA transformDirection/normal': (T) => {
    const { nrm } = make(T, 4096);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0.2, 0.1));
    const n3 = new T.Matrix3().getNormalMatrix(m);
    return () => { nrm.transformDirection(m); nrm.applyNormalMatrix(n3); return nrm.getX(100) + nrm.getZ(4000); };
  },
};
