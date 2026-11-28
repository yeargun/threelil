import { BoxGeometry, Mesh, MeshNormalMaterial, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

const width = innerWidth, height = innerHeight;
const scene = new Scene();
const camera = new PerspectiveCamera(70, width / height, 0.01, 10);
camera.position.z = 1;
const mesh = new Mesh(new BoxGeometry(0.2, 0.2, 0.2), new MeshNormalMaterial());
scene.add(mesh);
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(width, height);
renderer.setAnimationLoop((time) => {
  mesh.rotation.x = time / 2000;
  mesh.rotation.y = time / 1000;
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
