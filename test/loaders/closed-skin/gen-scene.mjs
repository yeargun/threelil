import * as T from '../../../vendor/three/src/Three.js';
const g = new T.BoxGeometry(1,1,1);
const bone = new T.Bone(); bone.name='b0';
const mesh = new T.SkinnedMesh(g, new T.MeshBasicMaterial()); mesh.name='skin';
mesh.add(bone); mesh.bind(new T.Skeleton([bone]));
const bm = new T.BatchedMesh(2, 100, 200, new T.MeshBasicMaterial()); bm.name='batch';
const id = bm.addGeometry(new T.PlaneGeometry()); bm.addInstance(id); bm.computeBoundingBox(); bm.computeBoundingSphere();
const s = new T.Scene(); s.add(mesh); s.add(bm);
process.stdout.write(JSON.stringify(s.toJSON()));
