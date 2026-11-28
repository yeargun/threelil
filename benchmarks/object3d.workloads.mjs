// Object3D scene-graph benchmarks: updateMatrixWorld over 10k / 100k nodes (all dirty, animated each frame),
// traverse, add/remove churn, lookAt.
const tree = (T, n, fanout) => {
  const root = new T.Object3D(); const nodes = [root];
  for (let i = 1; i < n; i++) { const o = new T.Object3D(); o.position.set(i % 7, i % 5, i % 3); o.rotation.set(i * 0.001, i * 0.002, 0); nodes[(i - 1) / fanout | 0].add(o); nodes.push(o); }
  return { root, nodes };
};
const animate = (nodes, k) => { for (let i = 0; i < nodes.length; i += 3) nodes[i].rotation.y = k * 0.01 + i; };
export const workloads = {
  'updateMatrixWorld 10k': (T) => { const { root, nodes } = tree(T, 10000, 8); let k = 0; return () => { animate(nodes, k++); root.updateMatrixWorld(); return root.children[0].matrixWorld.elements[12]; }; },
  'updateMatrixWorld 100k': (T) => { const { root, nodes } = tree(T, 100000, 16); let k = 0; return () => { animate(nodes, k++); root.updateMatrixWorld(); return nodes[99999].matrixWorld.elements[13]; }; },
  'updateWorldMatrix(false,true) 10k': (T) => { const { root, nodes } = tree(T, 10000, 4); let k = 0; return () => { animate(nodes, k++); root.updateWorldMatrix(false, true); return nodes[9999].matrixWorld.elements[14]; }; },
  'traverse 100k': (T) => { const { root } = tree(T, 100000, 16); return () => { let c = 0; root.traverse((o) => { c += o.visible ? 1 : 0; }); return c; }; },
  'add/remove churn': (T) => { const p = new T.Object3D(); const kids = Array.from({ length: 1000 }, () => new T.Object3D()); return () => { for (const o of kids) p.add(o); for (let i = kids.length - 1; i >= 0; i--) p.remove(kids[i]); return p.children.length; }; },
  'lookAt + getWorldPosition': (T) => { const { nodes } = tree(T, 2000, 4); const t = new T.Vector3(1, 2, 3), v = new T.Vector3(); return () => { let s = 0; for (const o of nodes) { o.lookAt(t); s += o.getWorldPosition(v).x; } return s; }; },
  'construct 10k': (T) => () => { let s = 0; for (let i = 0; i < 10000; i++) s += new T.Object3D().scale.x; return s; },
};
