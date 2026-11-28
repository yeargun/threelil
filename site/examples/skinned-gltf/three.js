import { AnimationMixer, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshPhongMaterial, PerspectiveCamera, PlaneGeometry, Scene, Timer, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Skinned character loaded with GLTFLoader (RobotExpressive), its "Dance" clip played by an AnimationMixer.
const scene = new Scene();
scene.background = new Color(0xe0e0e0);
scene.fog = new Fog(0xe0e0e0, 20, 100);
const camera = new PerspectiveCamera(45, innerWidth / innerHeight, 0.25, 100);
camera.position.set(-5, 3, 10);
camera.lookAt(0, 2, 0);
scene.add(new HemisphereLight(0xffffff, 0x8d8d8d, 3));
const sun = new DirectionalLight(0xffffff, 3);
sun.position.set(0, 20, 10);
scene.add(sun);
const ground = new Mesh(new PlaneGeometry(2000, 2000), new MeshPhongMaterial({ color: 0xcbcbcb, depthWrite: false }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
let mixer = null;
new GLTFLoader().load('../models/RobotExpressive.glb', (gltf) => {
  scene.add(gltf.scene);
  mixer = new AnimationMixer(gltf.scene);
  mixer.clipAction(gltf.animations.find((clip) => clip.name === 'Dance')).play();
});
const timer = new Timer();
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setAnimationLoop((time) => {
  timer.update(time);
  if (mixer) mixer.update(timer.getDelta());
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
