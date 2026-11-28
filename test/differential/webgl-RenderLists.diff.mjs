// Render lists: upstream WebGLRenderLists vs threelil's native RenderLists (test/webgl internal build).
// Same pushes (random objects, materials, groups, render orders, z with ties and NaN, reversed-depth cameras),
// then the sorted order of every kind must be identical, and custom comparators must see the same calls.
import { WebGLRenderLists } from '../../vendor/three/src/renderers/webgl/WebGLRenderLists.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();

let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

function scenario(frames, sizeMax, uniform) {
  const materials = [];
  for (let i = 0; i < 1 + Math.floor(rnd() * 12); i++) {
    const u = rnd();
    materials.push({ id: Math.floor(rnd() * 40), transmission: u < 0.15 ? 0.5 : 0, transparent: u < 0.45 });
  }
  const objects = [];
  for (let i = 0; i < 1 + Math.floor(rnd() * sizeMax); i++) {
    const u = rnd();
    objects.push({ id: rnd() < 0.1 ? 7 : uniform && rnd() < 0.5 ? 1000 - i : i + 1, renderOrder: uniform ? 0 : u < 0.7 ? 0 : u < 0.8 ? pick([1, -1, 0.5, -0]) : u < 0.81 ? NaN : Math.floor(rnd() * 3),
      isInstancedMesh: rnd() < 0.2, isSkinnedMesh: rnd() < 0.2 ? true : undefined });
  }
  const zs = [0, -0, 0.5, 1, -1];
  const out = [];
  for (let f = 0; f < frames; f++) {
    const pushes = [];
    const n = Math.floor(rnd() * objects.length * 1.5);
    const nanFrame = rnd() < (uniform ? 0.03 : 0.1);
    for (let i = 0; i < n; i++) {
      const object = pick(objects);
      const u = rnd();
      const z = nanFrame && u < 0.05 ? NaN : u < 0.3 ? pick(zs) : uniform && u < 0.6 ? 0.25 + Math.floor(rnd() * 8) * 2 ** -40 : rnd() * 2 - 1;
      pushes.push([object, { g: i }, pick(materials), uniform || rnd() < 0.8 ? 0 : pick([1, 2, -1]), z, rnd() < 0.3 ? { start: i } : null, { reversedDepth: rnd() < 0.2 }]);
    }
    out.push({ pushes, depth: Math.floor(rnd() * 3), custom: rnd() < 0.2 });
  }
  return out;
}

const describe = (it) => JSON.stringify(Object.keys(it)) + [it.id, it.materialVariant, it.groupOrder, it.renderOrder, it.z].map(String).join();
const opaqueSort = (log) => (a, b) => { log.push(describe(a) + '|' + describe(b)); return (a.material.id - b.material.id) || (b.z - a.z); };
const transparentSort = (log) => (a, b) => { log.push(describe(a) + '/' + describe(b)); return a.renderOrder - b.renderOrder; };

function runUpstream(frames, scenes) {
  const lists = new WebGLRenderLists();
  const res = [], log = [];
  for (const fr of frames) {
    const list = lists.get(scenes[fr.depth % scenes.length], fr.depth);
    list.init();
    for (const p of fr.pushes) list.push(...p);
    list.finish();
    if (fr.custom) list.sort(opaqueSort(log), transparentSort(log)); else list.sort(null, null);
    res.push([list.opaque, list.transmissive, list.transparent].map((k) => k.map((it) => [it.object, it.geometry, it.material, it.group, it.z])));
  }
  return { res, log };
}

function runOurs(frames, scenes) {
  const lists = W.rlsNew();
  const res = [], log = [];
  for (const fr of frames) {
    const list = W.rlsGet(lists, scenes[fr.depth % scenes.length], fr.depth);
    W.rlInit(list);
    for (const p of fr.pushes) W.rlPush(list, ...p);
    W.rlFinish(list);
    if (fr.custom) W.rlSort(list, opaqueSort(log), transparentSort(log)); else W.rlSort(list, null, null);
    res.push(W.rlOrder(list));
  }
  return { res, log };
}

let steps = 0;
const CASES = 600;
for (let t = 0; t < CASES; t++) {
  const frames = scenario(1 + Math.floor(rnd() * 5), t < 250 ? 40 : t < 550 ? 600 : 3000, t >= 300);
  const scenes = [{}, {}];
  const a = runUpstream(frames, scenes), b = runOurs(frames, scenes);
  for (let f = 0; f < frames.length; f++) {
    for (let k = 0; k < 3; k++) {
      const x = a.res[f][k], y = b.res[f][k];
      if (x.length !== y.length) throw new Error(`case ${t} frame ${f} kind ${k}: length ${x.length} vs ${y.length}`);
      for (let i = 0; i < x.length; i++) {
        for (let c = 0; c < 4; c++) if (x[i][c] !== y[i][c]) throw new Error(`case ${t} frame ${f} kind ${k} item ${i} field ${c} differs`);
        if (!Object.is(x[i][4], y[i][4])) throw new Error(`case ${t} frame ${f} kind ${k} item ${i}: z ${x[i][4]} vs ${y[i][4]}`);
        steps++;
      }
    }
  }
  if (a.log.length !== b.log.length || a.log.some((s, i) => s !== b.log[i])) throw new Error(`case ${t}: custom comparator calls differ (${a.log.length} vs ${b.log.length})\n${a.log.find((s, i) => s !== b.log[i])}\n${b.log.find((s, i) => s !== a.log[i])}`);
}
console.log(`webgl RenderLists: ${steps} sorted items equal over ${CASES} cases`);
