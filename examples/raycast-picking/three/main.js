import { BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer } from 'three';

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const scene = new Scene();
scene.background = new Color(0xf0f0f0);
const camera = new PerspectiveCamera(70, innerWidth / innerHeight, 1, 1000);
camera.position.set(0, 0, 60);
scene.add(new HemisphereLight(0xffffff, 0x888888, 1.5));
const sun = new DirectionalLight(0xffffff, 2);
sun.position.set(1, 1, 1);
scene.add(sun);
const geometry = new BoxGeometry(2, 2, 2);
for (let i = 0; i < 500; i++) {
  const cube = new Mesh(geometry, new MeshLambertMaterial({ color: random() * 0xffffff }));
  cube.position.set(random() * 80 - 40, random() * 50 - 25, random() * 50 - 25);
  cube.rotation.set(random() * 2 * Math.PI, random() * 2 * Math.PI, 0);
  scene.add(cube);
}
const raycaster = new Raycaster();
const pointer = new Vector2(2, 2);
let picked = null, pickedHex = 0;
addEventListener('pointermove', (event) => {
  pointer.x = (event.clientX / innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;
});
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setAnimationLoop((time) => {
  camera.position.x = Math.sin(time / 4000) * 10;
  camera.lookAt(scene.position);
  camera.updateMatrixWorld();
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, false);
  const hit = hits.length > 0 ? hits[0].object : null;
  if (hit !== picked) {
    if (picked) picked.material.emissive.setHex(pickedHex);
    picked = hit;
    if (picked) pickedHex = picked.material.emissive.getHex(), picked.material.emissive.setHex(0xff2200);
  }
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
