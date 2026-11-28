import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer } from 'three';

const COUNT = 50000;
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const scene = new Scene();
scene.background = new Color(0x05060a);
const camera = new PerspectiveCamera(60, innerWidth / innerHeight, 1, 3000);
camera.position.z = 900;
const positions = [], colors = [];
const color = new Color();
for (let i = 0; i < COUNT; i++) {
  const r = 600 * Math.pow(random(), 1 / 3), theta = random() * Math.PI * 2, phi = Math.acos(2 * random() - 1);
  positions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
  color.setHSL(0.55 + 0.2 * (r / 600), 0.8, 0.6);
  colors.push(color.r, color.g, color.b);
}
const geometry = new BufferGeometry();
geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
geometry.computeBoundingSphere();
const points = new Points(geometry, new PointsMaterial({ size: 4, vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false }));
scene.add(points);
const renderer = new WebGLRenderer();
renderer.setSize(innerWidth, innerHeight);
renderer.setAnimationLoop((time) => {
  points.rotation.y = time / 8000;
  points.rotation.x = time / 16000;
  renderer.render(scene, camera);
});
document.body.appendChild(renderer.domElement);
