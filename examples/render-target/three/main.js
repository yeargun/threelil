import { BoxGeometry, Color, Mesh, MeshBasicMaterial, MeshNormalMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderTarget, WebGLRenderer } from 'three';

// Pass 1 renders a spinning cube into a 512x512 target; pass 2 shows the target's texture on a tilted plane grid.
const target = new WebGLRenderTarget(512, 512);
const inner = new Scene();
inner.background = new Color(0x223344);
const innerCamera = new PerspectiveCamera(50, 1, 0.1, 10);
innerCamera.position.z = 3;
const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshNormalMaterial());
inner.add(cube);
const outer = new Scene();
outer.background = new Color(0x101010);
const camera = new OrthographicCamera(-2, 2, 1.25, -1.25, 0.1, 10);
camera.position.z = 5;
const screen = new MeshBasicMaterial({ map: target.texture });
const plane = new PlaneGeometry(1.1, 1.1);
for (let i = 0; i < 6; i++) {
  const tile = new Mesh(plane, screen);
  tile.position.set((i % 3) * 1.25 - 1.25, i < 3 ? 0.6 : -0.6, 0);
  tile.rotation.z = (i - 2.5) * 0.08;
  outer.add(tile);
}
const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
camera.left = -2 * innerWidth / innerHeight / 1.6; camera.right = -camera.left; camera.updateProjectionMatrix();
renderer.setAnimationLoop((time) => {
  cube.rotation.set(time / 1300, time / 900, 0);
  renderer.setRenderTarget(target);
  renderer.render(inner, innerCamera);
  renderer.setRenderTarget(null);
  renderer.render(outer, camera);
});
document.body.appendChild(renderer.domElement);
