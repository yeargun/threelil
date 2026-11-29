// Scene meso benchmarks (infra lane): the brief's Node list beyond the math and scene-graph micro suites.
// Frustum culling, raycasting a 1M-triangle mesh, computeVertexNormals, an AnimationMixer driving 1k skinned
// characters' clips, ObjectLoader.parse of a 1k-object scene, Box3.setFromObject. It ran in mixed mode (see
// run.mjs) while Mesh, ObjectLoader and AnimationMixer were not converted; they are now, so it compares the shipped
// builds like every other suite (29 Nov: mixed mode served per-module output and never measured dist/).

// Deterministic placement (no Math.random: both sides must build the same scene).
const lcg = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

const field = (T, n) => {
  const rnd = lcg(7); const scene = new T.Scene();
  const geos = [new T.BoxGeometry(1, 1, 1), new T.SphereGeometry(0.5, 12, 8), new T.CylinderGeometry(0.3, 0.5, 1, 10)];
  for (const g of geos) g.computeBoundingSphere();
  const mats = Array.from({ length: 8 }, (_, i) => new T.MeshStandardMaterial({ color: i * 0x203040 }));
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(geos[i % 3], mats[i & 7]);
    m.position.set((rnd() - 0.5) * 200, (rnd() - 0.5) * 200, (rnd() - 0.5) * 200);
    m.rotation.set(rnd() * 6, rnd() * 6, 0); m.scale.setScalar(0.5 + rnd());
    scene.add(m);
  }
  scene.updateMatrixWorld();
  return scene;
};

export const workloads = {
  'Frustum cull 10k meshes': (T) => {
    const scene = field(T, 10000); const cam = new T.PerspectiveCamera(60, 1.6, 0.1, 500);
    const f = new T.Frustum(), pv = new T.Matrix4(); let k = 0;
    return () => {
      cam.position.set(Math.sin(k) * 50, 10, Math.cos(k) * 50); cam.lookAt(0, 0, 0); k += 0.1;
      cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.setFromProjectionMatrix(pv);
      let c = 0; for (const o of scene.children) if (f.intersectsObject(o)) c++;
      return c;
    };
  },
  'Raycast 1M-triangle mesh': (T) => {
    const g = new T.PlaneGeometry(10, 10, 708, 708); // 1,002,528 triangles
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3) * Math.cos(p.getY(i) * 2) * 0.2);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })); mesh.updateMatrixWorld();
    const rc = new T.Raycaster(); const hits = []; let k = 0;
    return () => {
      rc.ray.origin.set(Math.sin(k) * 3, Math.cos(k) * 3, 5); rc.ray.direction.set(0, 0, -1); k += 0.37;
      hits.length = 0; rc.intersectObject(mesh, false, hits);
      return hits.length ? hits[0].distance + hits[0].faceIndex : -1;
    };
  },
  'Raycast 10k-mesh scene': (T) => {
    const scene = field(T, 10000); const rc = new T.Raycaster(); const hits = []; let k = 0;
    return () => {
      rc.ray.origin.set(0, 0, 0); rc.ray.direction.set(Math.sin(k), Math.cos(k * 0.7) * 0.3, Math.cos(k)).normalize(); k += 0.21;
      hits.length = 0; rc.intersectObjects(scene.children, false, hits);
      return hits.length;
    };
  },
  'computeVertexNormals TorusKnot 33k': (T) => {
    const g = new T.TorusKnotGeometry(1, 0.3, 512, 64);
    return () => { g.computeVertexNormals(); return g.attributes.normal.array[1234]; };
  },
  'AnimationMixer 1k skinned characters': (T) => {
    // Each character: a 12-bone skeleton (Bone objects) with one 2 s clip (position + quaternion per bone).
    const bones = 12, times = [0, 0.5, 1, 1.5, 2];
    const tracks = [];
    for (let b = 0; b < bones; b++) {
      const q = []; const p = [];
      for (let t = 0; t < times.length; t++) {
        const a = Math.sin(t + b) * 0.5; const s = Math.sin(a / 2);
        q.push(s, 0, 0, Math.cos(a / 2)); p.push(0, b * 0.1 + t * 0.01, 0);
      }
      tracks.push(new T.QuaternionKeyframeTrack(`bone${b}.quaternion`, times, q), new T.VectorKeyframeTrack(`bone${b}.position`, times, p));
    }
    const clip = new T.AnimationClip('walk', 2, tracks);
    const mixers = [];
    for (let c = 0; c < 1000; c++) {
      const root = new T.Object3D(); let parent = root;
      for (let b = 0; b < bones; b++) { const bone = new T.Bone(); bone.name = `bone${b}`; parent.add(bone); parent = bone; }
      const mixer = new T.AnimationMixer(root); const action = mixer.clipAction(clip); action.time = (c % 20) * 0.1; action.play();
      mixers.push({ mixer, root });
    }
    return () => { for (const { mixer } of mixers) mixer.update(1 / 60); const r = mixers[999].root; return r.children[0].quaternion.x + mixers[0].mixer.time; };
  },
  'ObjectLoader.parse 1k-object scene': (T) => {
    const json = field(T, 1000).toJSON(); const loader = new T.ObjectLoader();
    return () => { const s = loader.parse(json); return s.children.length + s.children[500].position.x; };
  },
  'Box3.setFromObject 10k meshes': (T) => {
    const scene = field(T, 10000); const box = new T.Box3();
    return () => { box.setFromObject(scene); return box.min.x + box.max.z; };
  },
  'Scene.toJSON 1k objects': (T) => {
    const scene = field(T, 1000);
    return () => { const j = scene.toJSON(); return j.object.children.length + j.geometries.length; };
  },
};
