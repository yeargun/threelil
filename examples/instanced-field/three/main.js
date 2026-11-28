import { Color, ConeGeometry, HemisphereLight, InstancedMesh, MeshLambertMaterial, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

const COUNT = 10000, SIDE = 100;
const scene = new Scene();
scene.background = new Color(0x10141c);
const camera = new PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 60, 110);
camera.lookAt(0, 0, 0);
scene.add(new HemisphereLight(0xbcd4ff, 0x302820, 2.2));
const field = new InstancedMesh(new ConeGeometry(0.35, 1.6, 6), new MeshLambertMaterial(), COUNT);
scene.add(field);
const dummy = new Object3D();
const color = new Color();
for (let i = 0; i < COUNT; i++) color.setHSL(0.25 + 0.15 * ((i % SIDE) / SIDE), 0.6, 0.45), field.setColorAt(i, color);
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setAnimationLoop((time) => {
  const t = time / 1000;
  for (let i = 0; i < COUNT; i++) {
    const x = (i % SIDE) - SIDE / 2, z = Math.floor(i / SIDE) - SIDE / 2;
    dummy.position.set(x, Math.sin(t + x * 0.15) * Math.cos(t * 0.7 + z * 0.15) * 2, z);
    dummy.rotation.z = Math.sin(t + z * 0.1) * 0.4;
    dummy.updateMatrix();
    field.setMatrixAt(i, dummy.matrix);
  }
  field.instanceMatrix.needsUpdate = true;
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
