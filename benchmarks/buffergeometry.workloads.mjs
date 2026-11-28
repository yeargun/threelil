// BufferGeometry benchmarks (same contract as math.workloads.mjs): ~100k-triangle meshes.
const GRID = 224; // (GRID - 1)^2 * 2 = 98,568 triangles on a GRID x GRID vertex grid
const grid = () => {
  const p = new Float32Array(GRID * GRID * 3);
  for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k += 3) {
    p[k] = i * 0.1; p[k + 1] = Math.sin(i * 0.3) * Math.cos(j * 0.2); p[k + 2] = j * 0.1;
  }
  const idx = new Uint32Array((GRID - 1) * (GRID - 1) * 6);
  for (let j = 0, k = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) {
    const a = j * GRID + i, b = a + 1, c = a + GRID, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  return { p, idx };
};
const indexed = (T) => {
  const { p, idx } = grid();
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  return g;
};
export const workloads = {
  'computeVertexNormals indexed': (T) => {
    const g = indexed(T);
    return () => { g.computeVertexNormals(); const n = g.attributes.normal.array; return n[7] + n[n.length >> 1]; };
  },
  'computeVertexNormals non-indexed': (T) => {
    const g = indexed(T).toNonIndexed();
    return () => { g.computeVertexNormals(); const n = g.attributes.normal.array; return n[7] + n[n.length >> 1]; };
  },
  'computeBoundingSphere': (T) => {
    const g = indexed(T).toNonIndexed();
    return () => { g.computeBoundingSphere(); return g.boundingSphere.radius + g.boundingSphere.center.y; };
  },
  'computeBoundingBox': (T) => {
    const g = indexed(T).toNonIndexed();
    return () => { g.computeBoundingBox(); return g.boundingBox.min.y + g.boundingBox.max.x; };
  },
};
