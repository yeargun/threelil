// webgl lane: internal renderer pieces, upstream modules (vendor/three/src/renderers/webgl) vs threelil's
// internal test build. Run: THREELIL_ARTIFACT=test/webgl/dist/webgl-internal.js node benchmarks/run.mjs webgl
import { WebGLRenderLists } from '../vendor/three/src/renderers/webgl/WebGLRenderLists.js';

// One frame of render-list work as WebGLRenderer.render does it: init, a push per visible mesh, finish, sort.
const scene = (n, transparentShare, orders = 1) => {
  let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const materials = []; for (let i = 0; i < 20; i++) materials.push({ id: i + 1, transmission: 0, transparent: i < 20 * transparentShare });
  const items = []; for (let i = 0; i < n; i++) items.push({ object: { id: i + 100, renderOrder: Math.floor(rnd() * orders), isMesh: true }, geometry: { id: i % 50 }, material: materials[Math.floor(rnd() * 20)], z: rnd() * 2 - 1 });
  return items;
};
const camera = { reversedDepth: false };
const frame = (T, items) => {
  if (T.rlsNew) {
    const lists = T.rlsNew(), s = {};
    return () => { const l = T.rlsGet(lists, s, 0); T.rlInit(l); for (let i = 0; i < items.length; i++) { const it = items[i]; T.rlPush(l, it.object, it.geometry, it.material, 0, it.z, null, camera); } T.rlFinish(l); T.rlSort(l, null, null); return items.length; };
  }
  const lists = new WebGLRenderLists(), s = {};
  return () => { const l = lists.get(s, 0); l.init(); for (let i = 0; i < items.length; i++) { const it = items[i]; l.push(it.object, it.geometry, it.material, 0, it.z, null, camera); } l.finish(); l.sort(null, null); return items.length; };
};
export const workloads = {
  'renderList frame 1k opaque': (T) => frame(T, scene(1000, 0)),
  'renderList frame 10k opaque': (T) => frame(T, scene(10000, 0)),
  'renderList frame 50k opaque': (T) => frame(T, scene(50000, 0)),
  'renderList frame 10k 30% transparent': (T) => frame(T, scene(10000, 0.3)),
  'renderList frame 10k 4 renderOrders': (T) => frame(T, scene(10000, 0.3, 4)),
  'renderList frame 50k 4 renderOrders': (T) => frame(T, scene(50000, 0.3, 4)),
};
