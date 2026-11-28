import { AnimationClip, AnimationMixer, BoxGeometry, Color, ColorKeyframeTrack, DirectionalLight, HemisphereLight, InterpolateSmooth, Mesh, MeshStandardMaterial, PerspectiveCamera, Quaternion, QuaternionKeyframeTrack, Scene, Timer, Vector3, VectorKeyframeTrack, WebGLRenderer } from 'three';

// 25 boxes driven by one keyframe clip (position, rotation, colour), each action offset in time.
const scene = new Scene();
scene.background = new Color(0x15181e);
const camera = new PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 9, 14);
camera.lookAt(0, 0, 0);
scene.add(new HemisphereLight(0xffffff, 0x404040, 1.2));
const sun = new DirectionalLight(0xffffff, 2);
sun.position.set(2, 5, 3);
scene.add(sun);
const xAxis = new Vector3(1, 0, 0), yAxis = new Vector3(0, 1, 0);
const q0 = new Quaternion(), q1 = new Quaternion().setFromAxisAngle(yAxis, Math.PI), q2 = new Quaternion().setFromAxisAngle(xAxis, Math.PI);
const clip = new AnimationClip('dance', 3, [
  new VectorKeyframeTrack('.position', [0, 1, 2, 3], [0, 0, 0, 0, 2, 0, 0, 0.5, 0, 0, 0, 0], InterpolateSmooth),
  new QuaternionKeyframeTrack('.quaternion', [0, 1.5, 3], [...q0.toArray(), ...q1.toArray(), ...q2.multiply(q1).toArray()]),
  new ColorKeyframeTrack('.material.color', [0, 1.5, 3], [0.9, 0.3, 0.2, 0.2, 0.6, 0.9, 0.9, 0.3, 0.2]),
]);
const geometry = new BoxGeometry(0.8, 0.8, 0.8);
const mixers = [];
for (let i = 0; i < 25; i++) {
  const box = new Mesh(geometry, new MeshStandardMaterial());
  const holder = new Mesh();
  holder.position.set((i % 5) * 2 - 4, 0, Math.floor(i / 5) * 2 - 4);
  holder.add(box);
  scene.add(holder);
  const mixer = new AnimationMixer(box);
  mixer.clipAction(clip).startAt(-i * 0.12).play();
  mixers.push(mixer);
}
const timer = new Timer();
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const delta = timer.getDelta();
  for (const mixer of mixers) mixer.update(delta);
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
