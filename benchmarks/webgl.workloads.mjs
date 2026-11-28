// webgl lane: internal renderer pieces, upstream modules (vendor/three/src/renderers/webgl) vs threelil's
// internal test build. Run: THREELIL_ARTIFACT=test/webgl/dist/webgl-internal.js node benchmarks/run.mjs webgl
import { WebGLRenderLists } from '../vendor/three/src/renderers/webgl/WebGLRenderLists.js';
import { WebGLState } from '../vendor/three/src/renderers/webgl/WebGLState.js';
import { Color } from '../vendor/three/src/math/Color.js';
import { Vector4 } from '../vendor/three/src/math/Vector4.js';
import { WebGLExtensions } from '../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { WebGLInfo } from '../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { WebGLBufferRenderer } from '../vendor/three/src/renderers/webgl/WebGLBufferRenderer.js';
import { WebGLIndexedBufferRenderer } from '../vendor/three/src/renderers/webgl/WebGLIndexedBufferRenderer.js';
import { GL } from '../test/webgl/fake-gl.mjs';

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
// Per-draw state work of WebGLRenderer.renderBufferDirect: setMaterial, useProgram, texture binds on 3 units,
// viewport, on a GL whose methods do nothing (the state cache's own cost). 20 materials, 8 programs, 30 textures.
const noopGL = () => {
  const gl = Object.assign({}, GL);
  const p = { [GL.VERSION]: 'WebGL 2.0', [GL.MAX_COMBINED_TEXTURE_IMAGE_UNITS]: 32, [GL.SCISSOR_BOX]: new Int32Array([0, 0, 300, 150]), [GL.VIEWPORT]: new Int32Array([0, 0, 300, 150]) };
  for (const m of ['enable', 'disable', 'blendEquation', 'blendFunc', 'blendFuncSeparate', 'blendEquationSeparate', 'blendColor', 'colorMask', 'clearColor', 'depthMask', 'depthFunc', 'clearDepth', 'stencilMask', 'stencilFunc', 'stencilOp', 'clearStencil', 'cullFace', 'frontFace', 'polygonOffset', 'activeTexture', 'bindTexture', 'texParameteri', 'texImage2D', 'texImage3D', 'useProgram', 'viewport', 'scissor', 'lineWidth', 'bindFramebuffer', 'pixelStorei']) gl[m] = () => {};
  gl.createTexture = () => ({}); gl.getParameter = (n) => p[n]; gl.canvas = { width: 300, height: 150 };
  return gl;
};
const stateFrame = (T, draws) => {
  const gl = noopGL(), ext = { get: () => null };
  const s = T.stateNew ? T.stateNew(gl, ext) : WebGLState(gl, ext);
  let seed = 777; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const mats = []; for (let i = 0; i < 20; i++) mats.push({ side: i % 7 === 0 ? 2 : 0, blending: i < 14 ? 1 : 2, transparent: i >= 14, blendEquation: 100, blendSrc: 204, blendDst: 205, blendEquationAlpha: null, blendSrcAlpha: null, blendDstAlpha: null, blendColor: new Color(0, 0, 0), blendAlpha: 0, premultipliedAlpha: false, depthFunc: 3, depthTest: true, depthWrite: i < 14, colorWrite: true, stencilWrite: false, stencilWriteMask: 0xff, stencilFunc: 519, stencilRef: 0, stencilFuncMask: 0xff, stencilFail: 7680, stencilZFail: 7680, stencilZPass: 7680, polygonOffset: false, polygonOffsetFactor: 0, polygonOffsetUnits: 0, alphaToCoverage: false });
  const programs = []; for (let i = 0; i < 8; i++) programs.push({ p: i });
  const textures = []; for (let i = 0; i < 30; i++) textures.push({ t: i });
  const list = []; for (let i = 0; i < draws; i++) { const m = Math.floor(rnd() * 20); list.push([mats[m], programs[m % 8], textures[Math.floor(rnd() * 30)], textures[m], rnd() < 0.1]); }
  const vp = new Vector4(0, 0, 300, 150);
  return () => {
    s.viewport(vp);
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      s.setMaterial(d[0], d[4]);
      s.useProgram(d[1]);
      s.bindTexture(GL.TEXTURE_2D, d[2], GL.TEXTURE0);
      s.bindTexture(GL.TEXTURE_2D, d[3], GL.TEXTURE0 + 1);
      s.bindTexture(GL.TEXTURE_CUBE_MAP, null, GL.TEXTURE0 + 2);
    }
    return list.length;
  };
};
// Draw dispatch as renderBufferDirect does it: pick the (indexed) buffer renderer, setMode, setIndex, render or
// renderInstances, info counters; no-op GL. 70% indexed, 10% instanced, modes mostly TRIANGLES.
const drawFrame = (T, draws) => {
  const gl = noopGL(); for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[m] = () => {}; gl.getShaderPrecisionFormat = () => ({ precision: 23 }); gl.getExtension = () => null;
  let x;
  if (T.ctxNew) x = T.ctxNew(gl, {});
  else { const extensions = new WebGLExtensions(gl), info = new WebGLInfo(gl); x = { info, bufferRenderer: new WebGLBufferRenderer(gl, extensions, info), indexedBufferRenderer: new WebGLIndexedBufferRenderer(gl, extensions, info) }; }
  let seed = 99; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const index = { type: GL.UNSIGNED_SHORT, bytesPerElement: 2 };
  const list = []; for (let i = 0; i < draws; i++) list.push([rnd() < 0.7, rnd() < 0.9 ? GL.TRIANGLES : GL.LINES, Math.floor(rnd() * 100) * 3, 3 + Math.floor(rnd() * 1000) * 3, rnd() < 0.1 ? 16 : 0]);
  return () => {
    x.info.reset();
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const r = d[0] ? x.indexedBufferRenderer : x.bufferRenderer;
      if (d[0]) r.setIndex(index);
      r.setMode(d[1]);
      if (d[4] > 0) r.renderInstances(d[2], d[3], d[4]); else r.render(d[2], d[3]);
    }
    return x.info.render.calls;
  };
};
export const workloads = {
  'draw 10k': (T) => drawFrame(T, 10000),
  'state 1k draws': (T) => stateFrame(T, 1000),
  'state 10k draws': (T) => stateFrame(T, 10000),
  'renderList frame 1k opaque': (T) => frame(T, scene(1000, 0)),
  'renderList frame 10k opaque': (T) => frame(T, scene(10000, 0)),
  'renderList frame 50k opaque': (T) => frame(T, scene(50000, 0)),
  'renderList frame 10k 30% transparent': (T) => frame(T, scene(10000, 0.3)),
  'renderList frame 10k 4 renderOrders': (T) => frame(T, scene(10000, 0.3, 4)),
  'renderList frame 50k 4 renderOrders': (T) => frame(T, scene(50000, 0.3, 4)),
};
