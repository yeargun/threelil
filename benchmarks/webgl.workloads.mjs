// webgl lane: internal renderer pieces, upstream modules (vendor/three/src/renderers/webgl) vs threelil's
// internal test build. Run: node benchmarks/run.mjs webgl (the suite names its artifact below).
// The threelil side is the internal test build (its adapters: xrcNew, stateNew, ...). Against dist/three.module.js
// every workload would fall back to upstream's modules on both sides and measure noise.
export const artifact = 'test/webgl/dist/webgl-internal.js';
export const prepare = async () => { await (await import('../test/webgl/load.mjs')).loadWebGLInternal(); };
import { WebGLRenderLists } from '../vendor/three/src/renderers/webgl/WebGLRenderLists.js';
import { WebXRController } from '../vendor/three/src/renderers/webxr/WebXRController.js';
import { WebXRManager } from '../vendor/three/src/renderers/webxr/WebXRManager.js';
import { WebGLEnvironments } from '../vendor/three/src/renderers/webgl/WebGLEnvironments.js';
import { WebGLCubeRenderTarget as UCubeRT } from '../vendor/three/src/renderers/WebGLCubeRenderTarget.js';
import { WebGLState } from '../vendor/three/src/renderers/webgl/WebGLState.js';
import { Color } from '../vendor/three/src/math/Color.js';
import { Vector4 } from '../vendor/three/src/math/Vector4.js';
import { WebGLExtensions } from '../vendor/three/src/renderers/webgl/WebGLExtensions.js';
import { WebGLInfo } from '../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { WebGLBufferRenderer } from '../vendor/three/src/renderers/webgl/WebGLBufferRenderer.js';
import { WebGLIndexedBufferRenderer } from '../vendor/three/src/renderers/webgl/WebGLIndexedBufferRenderer.js';
import { WebGLAttributes } from '../vendor/three/src/renderers/webgl/WebGLAttributes.js';
import { WebGLBindingStates } from '../vendor/three/src/renderers/webgl/WebGLBindingStates.js';
import { WebGLGeometries } from '../vendor/three/src/renderers/webgl/WebGLGeometries.js';
import { WebGLObjects } from '../vendor/three/src/renderers/webgl/WebGLObjects.js';
import { BufferAttribute } from '../vendor/three/src/core/BufferAttribute.js';
import { InstancedBufferAttribute } from '../vendor/three/src/core/InstancedBufferAttribute.js';
import { BufferGeometry } from '../vendor/three/src/core/BufferGeometry.js';
import { EventDispatcher } from '../vendor/three/src/core/EventDispatcher.js';
import { WebGLUniforms } from '../vendor/three/src/renderers/webgl/WebGLUniforms.js';
import { Matrix4 } from '../vendor/three/src/math/Matrix4.js';
import { Matrix3 } from '../vendor/three/src/math/Matrix3.js';
import { Vector3 } from '../vendor/three/src/math/Vector3.js';
import { GL, createFakeGL } from '../test/webgl/fake-gl.mjs';
import { WebGLUtils } from '../vendor/three/src/renderers/webgl/WebGLUtils.js';
import { WebGLCapabilities } from '../vendor/three/src/renderers/webgl/WebGLCapabilities.js';
import { WebGLTextures } from '../vendor/three/src/renderers/webgl/WebGLTextures.js';
import { DataTexture } from '../vendor/three/src/textures/DataTexture.js';
import { getByteLength } from '../vendor/three/src/extras/TextureUtils.js';
import { WebGLProgram } from '../vendor/three/src/renderers/webgl/WebGLProgram.js';
import { WebGLPrograms } from '../vendor/three/src/renderers/webgl/WebGLPrograms.js';
import { WebGLRenderStates } from '../vendor/three/src/renderers/webgl/WebGLRenderStates.js';
import { DirectionalLight } from '../vendor/three/src/lights/DirectionalLight.js';
import { PointLight } from '../vendor/three/src/lights/PointLight.js';
import { SpotLight } from '../vendor/three/src/lights/SpotLight.js';
import { AmbientLight } from '../vendor/three/src/lights/AmbientLight.js';
import { HemisphereLight } from '../vendor/three/src/lights/HemisphereLight.js';
import { Group } from '../vendor/three/src/objects/Group.js';
import { PerspectiveCamera } from '../vendor/three/src/cameras/PerspectiveCamera.js';
import { ShaderChunk as srcChunk } from '../vendor/three/src/renderers/shaders/ShaderChunk.js';
import { WebGLMaterials } from '../vendor/three/src/renderers/webgl/WebGLMaterials.js';
import { WebGLProperties } from '../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { WebGLClipping } from '../vendor/three/src/renderers/webgl/WebGLClipping.js';
import { cloneUniforms } from '../vendor/three/src/renderers/shaders/UniformsUtils.js';
import { ShaderLib as srcLib } from '../vendor/three/src/renderers/shaders/ShaderLib.js';
import { MeshStandardMaterial, MeshPhysicalMaterial, MeshPhongMaterial, MeshBasicMaterial } from '../vendor/three/src/materials/Materials.js';
import { Texture } from '../vendor/three/src/textures/Texture.js';
import { Fog } from '../vendor/three/src/scenes/Fog.js';
import { Plane } from '../vendor/three/src/math/Plane.js';
import { WebGLMorphtargets } from '../vendor/three/src/renderers/webgl/WebGLMorphtargets.js';
import { WebGLUniformsGroups } from '../vendor/three/src/renderers/webgl/WebGLUniformsGroups.js';
import { UniformsGroup } from '../vendor/three/src/core/UniformsGroup.js';
import { Uniform } from '../vendor/three/src/core/Uniform.js';
import { WebGLShadowMap } from '../vendor/three/src/renderers/webgl/WebGLShadowMap.js';
import { Scene } from '../vendor/three/src/scenes/Scene.js';
import { Mesh } from '../vendor/three/src/objects/Mesh.js';
import { WebGLBackground } from '../vendor/three/src/renderers/webgl/WebGLBackground.js';
import { CubeTexture } from '../vendor/three/src/textures/CubeTexture.js';
import * as threelilPublic from '../dist/three.module.js';
import { ShaderChunk as builtChunk, ShaderLib as builtLib } from '../vendor/three/build/three.module.js';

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
// Per-draw geometry work of renderBufferDirect: objects.update + bindingStates.setup, as the renderer calls them,
// draws grouped by program as a sorted render list leaves them. 200 geometries (position/normal/uv, 70% indexed),
// 8 programs, 10% instanced meshes, 1% of the attributes re-uploaded per frame; no-op GL.
const bindFrame = (T, draws) => {
  const gl = noopGL();
  for (const m of ['createBuffer', 'createVertexArray']) gl[m] = () => ({});
  for (const m of ['bindBuffer', 'bufferData', 'bufferSubData', 'bindVertexArray', 'deleteVertexArray', 'deleteBuffer', 'enableVertexAttribArray', 'disableVertexAttribArray', 'vertexAttribDivisor', 'vertexAttribPointer', 'vertexAttribIPointer', 'vertexAttrib1fv', 'vertexAttrib2fv', 'vertexAttrib3fv', 'vertexAttrib4fv']) gl[m] = () => {};
  const getParameter = gl.getParameter; gl.getParameter = (n) => (n === GL.MAX_VERTEX_ATTRIBS ? 16 : getParameter(n));
  let x;
  if (T.bufNew) x = T.bufNew(gl);
  else { const info = new WebGLInfo(gl), attributes = new WebGLAttributes(gl), bindingStates = new WebGLBindingStates(gl, attributes), geometries = new WebGLGeometries(gl, attributes, info, bindingStates); x = { info, bindingStates, objects: new WebGLObjects(gl, geometries, attributes, bindingStates, info) }; }
  let seed = 4242; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const geometries = [], attrs = [];
  for (let i = 0; i < 200; i++) {
    const g = new BufferGeometry(), n = 24 + Math.floor(rnd() * 500);
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new BufferAttribute(new Float32Array(n * size), size); g.setAttribute(name, a); attrs.push(a); }
    if (rnd() < 0.7) g.setIndex(new BufferAttribute(new Uint16Array(n * 3), 1));
    geometries.push(g);
  }
  const programs = []; for (let i = 0; i < 8; i++) { const a = { position: { location: 0, locationSize: 1 }, normal: { location: i % 3 === 0 ? -1 : 1, locationSize: 1 }, uv: { location: 2, locationSize: 1 } }; if (i % 2) a.instanceMatrix = { location: 3, locationSize: 4 }; programs.push({ id: i + 1, getAttributes: () => a }); }
  const materials = []; for (let i = 0; i < 20; i++) materials.push({ wireframe: false, defaultAttributeValues: undefined });
  const list = [];
  for (let i = 0; i < draws; i++) {
    const o = new EventDispatcher(); o.id = i + 1; o.geometry = geometries[Math.floor(rnd() * 200)];
    if (rnd() < 0.1) { o.isInstancedMesh = true; o.instanceMatrix = new InstancedBufferAttribute(new Float32Array(16 * 4), 16); o.instanceColor = null; }
    const m = Math.floor(rnd() * 20);
    list.push([o, materials[m], programs[m % 8]]);
  }
  list.sort((a, b) => a[2].id - b[2].id);
  return () => {
    x.info.render.frame++;
    for (let i = 0; i < attrs.length; i += 97) attrs[(i + x.info.render.frame) % attrs.length].needsUpdate = true;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const geometry = x.objects.update(d[0]);
      x.bindingStates.setup(d[0], d[1], d[2], geometry, geometry.index);
    }
    return list.length;
  };
};
// Uniform upload as WebGLRenderer.setProgram does it per draw: object matrices through p_uniforms.setValue,
// receiveShadow, and the material's uniform list through WebGLUniforms.upload when the material changes.
// A MeshStandardMaterial-like program (35 active uniforms incl. light struct arrays and samplers); no-op GL.
const uniFrame = (T, draws) => {
  const gl = noopGL();
  const infos = [
    ['modelMatrix', GL.FLOAT_MAT4], ['modelViewMatrix', GL.FLOAT_MAT4], ['projectionMatrix', GL.FLOAT_MAT4], ['viewMatrix', GL.FLOAT_MAT4],
    ['normalMatrix', GL.FLOAT_MAT3], ['cameraPosition', GL.FLOAT_VEC3], ['isOrthographic', GL.BOOL], ['receiveShadow', GL.BOOL],
    ['toneMappingExposure', GL.FLOAT], ['diffuse', GL.FLOAT_VEC3], ['emissive', GL.FLOAT_VEC3], ['opacity', GL.FLOAT], ['roughness', GL.FLOAT],
    ['metalness', GL.FLOAT], ['envMapIntensity', GL.FLOAT], ['mapTransform', GL.FLOAT_MAT3], ['map', GL.SAMPLER_2D], ['envMap', GL.SAMPLER_CUBE],
    ['ambientLightColor', GL.FLOAT_VEC3], ['lightProbe[0]', GL.FLOAT_VEC3, 9],
  ];
  for (let i = 0; i < 2; i++) infos.push([`directionalLights[${i}].direction`, GL.FLOAT_VEC3], [`directionalLights[${i}].color`, GL.FLOAT_VEC3]);
  for (let i = 0; i < 4; i++) infos.push([`pointLights[${i}].position`, GL.FLOAT_VEC3], [`pointLights[${i}].color`, GL.FLOAT_VEC3], [`pointLights[${i}].distance`, GL.FLOAT], [`pointLights[${i}].decay`, GL.FLOAT]);
  gl.getProgramParameter = () => infos.length;
  gl.getActiveUniform = (p, i) => ({ name: infos[i][0], type: infos[i][1], size: infos[i][2] || 1 });
  gl.getUniformLocation = (p, name) => ({ name });
  for (const m of ['uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv', 'uniform1iv', 'uniformMatrix3fv', 'uniformMatrix4fv']) gl[m] = () => {};
  const root = T.uniNew ? T.uniNew(gl, {}) : new WebGLUniforms(gl, {});
  const upload = T.uniUpload || WebGLUniforms.upload, withValue = T.uniWithValue || WebGLUniforms.seqWithValue;
  let unit = 0;
  const textures = { allocateTextureUnit: () => unit++, setTexture2D() {}, setTextureCube() {} };
  const tex = { isTexture: true }, cube = { isCubeTexture: true };
  const v3 = () => new Vector3(Math.random(), Math.random(), Math.random());
  const lights = { ambientLightColor: { value: [0.1, 0.1, 0.1] }, lightProbe: { value: Array.from({ length: 9 }, v3) },
    directionalLights: { value: [0, 1].map(() => ({ direction: v3(), color: new Color(1, 1, 1) })) },
    pointLights: { value: [0, 1, 2, 3].map(() => ({ position: v3(), color: new Color(1, 0.5, 0.2), distance: 10, decay: 2 })) } };
  const materials = [];
  for (let i = 0; i < 20; i++) {
    const u = Object.assign({ diffuse: { value: new Color(i / 20, 0.5, 0.5) }, emissive: { value: new Color(0, 0, 0) }, opacity: { value: 1 }, roughness: { value: 0.5 }, metalness: { value: i % 2 },
      envMapIntensity: { value: 1 }, mapTransform: { value: new Matrix3() }, map: { value: i % 3 ? tex : null }, envMap: { value: cube } }, lights);
    materials.push({ uniforms: u, list: withValue(root.seq, u) });
  }
  const objects = [];
  for (let i = 0; i < draws; i++) objects.push({ matrixWorld: new Matrix4().makeTranslation(i, i % 7, 0), modelViewMatrix: new Matrix4().makeTranslation(i, 0, -i), normalMatrix: new Matrix3(), receiveShadow: i % 3 === 0, material: materials[Math.floor(i / Math.max(1, draws / 20)) % 20] });
  const proj = new Matrix4().makePerspective(-1, 1, 1, -1, 0.1, 100), view = new Matrix4(), cam = new Vector3(0, 0, 5);
  return () => {
    let current = null;
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      unit = 0;
      if (o.material !== current) {
        current = o.material;
        root.setValue(gl, 'projectionMatrix', proj);
        root.setValue(gl, 'viewMatrix', view);
        root.setValue(gl, 'cameraPosition', cam);
        root.setValue(gl, 'isOrthographic', false);
        root.setValue(gl, 'toneMappingExposure', 1);
        upload(gl, current.list, current.uniforms, textures);
      }
      root.setValue(gl, 'receiveShadow', o.receiveShadow);
      root.setValue(gl, 'modelViewMatrix', o.modelViewMatrix);
      root.setValue(gl, 'normalMatrix', o.normalMatrix);
      root.setValue(gl, 'modelMatrix', o.matrixWorld);
    }
    return objects.length;
  };
};
// Program builds as WebGLPrograms.acquireProgram does them on a cache miss: prefix assembly, #include
// resolution, light/clipping token replacement, loop unrolling, createShader/shaderSource/compile/link on a
// no-op GL. Both sides read `three`'s shipped (minified) chunks: upstream's source ShaderChunk is filled with them.
Object.assign(srcChunk, builtChunk);
const programBuilds = (T, n) => {
  const gl = noopGL();
  for (const m of ['createProgram', 'createShader', 'shaderSource', 'compileShader', 'attachShader', 'bindAttribLocation', 'linkProgram']) gl[m] = () => ({});
  const renderer = { getContext: () => gl, debug: { checkShaderErrors: true } };
  const libs = ['standard', 'physical', 'phong', 'basic', 'lambert', 'toon'];
  const params = [];
  for (let i = 0; i < n; i++) {
    const lib = builtLib[libs[i % libs.length]];
    params.push({ shaderType: 'MeshStandardMaterial', shaderName: 'MeshStandardMaterial', vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader,
      defines: { STANDARD: '' }, precision: 'highp', isRawShaderMaterial: false, glslVersion: null, map: i % 2 === 0, mapUv: i % 2 === 0 && 'uv', envMap: i % 3 === 0, envMapMode: 301, envMapPMREM: i % 3 === 0,
      envMapMaxLod: 8, envMapSize: 256, combine: 0, normalMap: i % 4 === 0, normalMapUv: i % 4 === 0 && 'uv', normalMapTangentSpace: i % 4 === 0, vertexNormals: true, hasPositionAttribute: true,
      numDirLights: 1 + (i % 3), numPointLights: i % 4, numSpotLights: i % 2, numSpotLightMaps: 0, numRectAreaLights: 0, numHemiLights: 0, numSunLights: 0, numDirLightShadows: i % 2,
      numPointLightShadows: 0, numSpotLightShadows: 0, numSpotLightShadowsWithMaps: 0, numSunLightShadows: 0, numLightProbes: 0, numLightProbeGrids: 0, numClippingPlanes: i % 3, numClipIntersection: 0,
      shadowMapEnabled: i % 2 === 1, shadowMapType: 1, toneMapping: i % 5, outputColorSpace: 'srgb', useFog: true, fog: i % 2 === 0, fogExp2: false, premultipliedAlpha: false,
      morphTargetsCount: 0, rendererExtensionParallelShaderCompile: false });
  }
  const bindings = T.progBindings ? T.progBindings(gl) : { releaseStatesOfProgram() {} };
  return () => {
    for (let i = 0; i < n; i++) {
      if (T.progNew) T.progNew(renderer, gl, 'k' + i, params[i], bindings);
      else new WebGLProgram(renderer, 'k' + i, params[i], bindings);
    }
    return n;
  };
};
// WebGLRenderer.getProgram's work on a material change: getParameters + getProgramCacheKey per material, for a
// mix of standard / physical / phong / basic / ShaderMaterial materials with maps, fog, lights and skinning.
const programKeys = (T, n) => {
  const gl = noopGL();
  gl.getExtension = (name) => (name === 'WEBGL_multi_draw' ? null : {});
  const renderer = { getContext: () => gl, getRenderTarget: () => null, state: { buffers: { depth: { getReversed: () => false } } }, toneMapping: 4, outputColorSpace: 'srgb', shadowMap: { enabled: true, type: 1 }, debug: { checkShaderErrors: true } };
  const environments = { get: (t) => t || null };
  const capabilities = { precision: 'highp', logarithmicDepthBuffer: false, getMaxPrecision: (p) => p };
  const clipping = { numPlanes: 0, numIntersection: 0 };
  const P = T.progsNew ? T.progsNew(renderer, gl, environments, capabilities, clipping) : (() => { const e = new WebGLExtensions(gl); e.init(); return WebGLPrograms(renderer, environments, e, capabilities, { releaseStatesOfProgram() {} }, clipping); })();
  const types = [['MeshStandardMaterial', 'isMeshStandardMaterial'], ['MeshPhysicalMaterial', 'isMeshStandardMaterial', 'isMeshPhysicalMaterial'], ['MeshPhongMaterial', 'isMeshPhongMaterial'], ['MeshBasicMaterial'], ['ShaderMaterial']];
  const tex = (c) => ({ channel: c, format: 1023, colorSpace: 'srgb' });
  const draws = [];
  const lights = { sun: [], directional: [{}], point: [{}, {}], spot: [], spotLightMap: [], rectArea: [], hemi: [{}], sunShadowMap: [], directionalShadowMap: [{}], pointShadowMap: [], spotShadowMap: [], numSpotLightShadowsWithMaps: 0, numLightProbes: 0 };
  const scene = { fog: { isFog: true }, environment: null };
  for (let i = 0; i < n; i++) {
    const t = types[i % types.length];
    const m = { type: t[0], name: '', precision: null, toneMapped: true, transparent: i % 7 === 0, blending: 1, alphaToCoverage: false, wireframe: false, flatShading: false, fog: true, vertexColors: false, side: 0, combine: 0, dithering: false, premultipliedAlpha: false, normalMapType: 0, anisotropy: 0, clearcoat: i % 3 === 0 ? 1 : 0, diffuseRoughness: 0, dispersion: 0, retroreflectivity: 0, iridescence: 0, sheen: 0, transmission: 0, alphaTest: 0, alphaHash: false, sizeAttenuation: true, depthPacking: undefined, defines: t[0] === 'ShaderMaterial' ? { A: 1 } : { STANDARD: '' }, extensions: undefined, vertexShader: 'void main() {}', fragmentShader: 'void main() { }', uniforms: {}, customProgramCacheKey: () => '' };
    for (const f of t.slice(1)) m[f] = true;
    m.map = i % 2 ? tex(0) : null; m.normalMap = i % 4 === 0 ? tex(0) : null; m.roughnessMap = i % 5 === 0 ? tex(1) : null; m.aoMap = i % 6 === 0 ? tex(1) : null;
    const object = { isSkinnedMesh: i % 9 === 0, geometry: { attributes: { position: {}, normal: {}, uv: {}, tangent: i % 4 === 0 ? {} : undefined }, morphAttributes: {} } };
    draws.push([m, object]);
  }
  const shadows = [{}];
  return () => {
    let len = 0;
    for (let i = 0; i < n; i++) { const d = draws[i]; const p = P.getParameters(d[0], lights, shadows, scene, d[1], []); len += P.getProgramCacheKey(p).length; }
    return len;
  };
};
// WebGLRenderer.render's light work per frame: renderState init, pushLight / pushShadow per light,
// setupLights, setupLightsView, over a mix of ambient / hemisphere / directional / point / spot lights
// (a quarter casting shadows).
const lightsFrame = (T, n) => {
  const gl = noopGL();
  gl.getExtension = () => ({});
  const lights = [];
  for (let i = 0; i < n; i++) {
    const k = i % 5;
    const l = k === 0 ? (i === 0 ? new AmbientLight(0x404040, 1) : new HemisphereLight(0xffffff, 0x444444, 1)) : k === 1 ? new DirectionalLight(0xffffff, 2) : k === 2 || k === 3 ? new PointLight(0xff8800, 3, 10, 2) : new SpotLight(0xffffff, 4, 20, 0.5, 0.3, 2);
    l.position.set(i, i % 7, -i % 5); l.castShadow = i % 4 === 1; l.updateMatrixWorld(true); if (l.target) l.target.updateMatrixWorld(true);
    lights.push(l);
  }
  const camera = new PerspectiveCamera(50, 1, 0.1, 100); camera.position.set(1, 2, 3); camera.updateMatrixWorld(true);
  const scene = {};
  if (T.rsNew) {
    const rs = T.rsNew(gl);
    return () => { const st = T.rsGet(rs, scene, 0); T.rsInit(st, camera); for (let i = 0; i < n; i++) { const l = lights[i]; T.rsPushLight(st, l); if (l.castShadow) T.rsPushShadow(st, l); } T.rsSetupLights(st); T.rsSetupLightsView(st, camera); return n; };
  }
  const e = new WebGLExtensions(gl); e.init();
  const rs = new WebGLRenderStates(e);
  return () => { const st = rs.get(scene, 0); st.init(camera); for (let i = 0; i < n; i++) { const l = lights[i]; st.pushLight(l); if (l.castShadow) st.pushShadow(l); } st.setupLights(); st.setupLightsView(camera); return n; };
};
// setProgram's refreshMaterial branch: fog + material uniforms for n materials of four kinds, half with maps.
const materialRefresh = (T, n) => {
  const kinds = [[MeshStandardMaterial, 'standard'], [MeshPhysicalMaterial, 'physical'], [MeshPhongMaterial, 'phong'], [MeshBasicMaterial, 'basic']];
  const items = [];
  const renderer = { getRenderTarget: () => null, outputColorSpace: 'srgb' };
  const fog = new Fog(0x888888, 1, 50);
  const side = T.matNew ? T.matNew(renderer) : null;
  const props = side ? side.properties : new WebGLProperties();
  const mats = side ?? WebGLMaterials(renderer, props);
  const rt = { texture: new Texture(), width: 512, height: 512 };
  for (let i = 0; i < n; i++) {
    const [K, lib] = kinds[i % 4];
    const m = new K({ color: i * 997 });
    if (i % 2) { m.map = new Texture(); if (!m.isMeshBasicMaterial) m.normalMap = new Texture(); m.roughnessMap = m.isMeshStandardMaterial ? new Texture() : null; }
    if (m.isMeshPhysicalMaterial) { m.clearcoat = 1; m.sheen = i % 3 ? 0 : 0.5; m.transmission = i % 5 ? 0 : 1; }
    m.alphaTest = i % 7 ? 0 : 0.5;
    items.push([m, cloneUniforms(srcLib[lib].uniforms)]);
  }
  return () => { for (const [m, u] of items) { mats.refreshFogUniforms(u, fog); mats.refreshMaterialUniforms(u, m, 1, 800, rt); } return n; };
};
// Clipping per frame: init + global state, then setState for n materials (a third with 2 local planes).
const clippingFrame = (T, n) => {
  const camera = new PerspectiveCamera(50, 1, 0.1, 100); camera.position.set(1, 2, 3); camera.updateMatrixWorld(true);
  const global = [new Plane(new Vector3(1, 0, 0), 1), new Plane(new Vector3(0, 1, 0), 2)];
  const mats = []; for (let i = 0; i < n; i++) mats.push({ clippingPlanes: i % 3 ? null : [new Plane(new Vector3(0, 0, 1), i), new Plane(new Vector3(0, 1, 1).normalize(), -i)], clipIntersection: i % 2 === 0, clipShadows: false });
  const c = T.clipNew ? T.clipNew() : new WebGLClipping(new WebGLProperties());
  return () => { let s = 0; if (c.init(global, true)) c.setGlobalState(global, camera); for (let i = 0; i < n; i++) { c.setState(mats[i], camera, i % 2 === 1); s += c.uniform.value.length; } return s; };
};
// Morph targets per frame: n morphed meshes over 20 geometries (500 vertices, 4 position + normal targets),
// steady state (textures built in the first batch), influences sum and the four setValue calls.
const morphFrame = (T, n) => {
  const geos = [];
  for (let g = 0; g < 20; g++) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(1500), 3));
    const t = (k) => { const a = new Float32Array(1500); for (let i = 0; i < a.length; i++) a[i] = Math.sin(i + k + g); return new BufferAttribute(a, 3); };
    geo.morphAttributes.position = [t(0), t(1), t(2), t(3)];
    geo.morphAttributes.normal = [t(4), t(5), t(6), t(7)];
    geos.push(geo);
  }
  const objs = []; for (let i = 0; i < n; i++) objs.push([{ morphTargetInfluences: [0.1, 0.2, 0.3, (i % 10) / 10] }, geos[i % 20]]);
  let sink = 0;
  const uniforms = { setValue: (gl, name, v) => { sink++; } };
  const program = { getUniforms: () => uniforms };
  const m = T.mtNew ? T.mtNew({}, { maxTextureSize: 4096 }, {}) : WebGLMorphtargets({}, { maxTextureSize: 4096 }, {});
  return () => { for (let i = 0; i < n; i++) m.update(objs[i][0], objs[i][1], program); return n; };
};
// Uniform buffer objects per frame: n groups (float, vec3, color, vec4, mat4, vec4[4]) updated for 2 programs and
// bound, a quarter of them with one changed value per frame.
const uboFrame = (T, n) => {
  const gl = noopGL(); gl.createBuffer = () => ({}); gl.bindBuffer = gl.bufferData = gl.bufferSubData = gl.bindBufferBase = gl.uniformBlockBinding = () => {}; gl.getUniformBlockIndex = (p, name) => name.length % 7;
  const ext = { get: () => null };
  let frame = 0;
  let u, info;
  if (T.ugNew) u = T.ugNew(gl, ext);
  else { info = { render: { frame: 0 } }; u = WebGLUniformsGroups(gl, info, {}, WebGLState(gl, ext)); }
  const groups = [];
  for (let i = 0; i < n; i++) {
    const g = new UniformsGroup(); g.setName('Block' + 'x'.repeat(i % 5));
    g.add(new Uniform(1)); g.add(new Uniform(new Vector3(1, 2, 3))); g.add(new Uniform(new Color(0xff0000))); g.add(new Uniform(new Vector4(1, 2, 3, 4)));
    g.add(new Uniform(new Matrix4())); g.add(new Uniform([new Vector4(), new Vector4(), new Vector4(), new Vector4()]));
    groups.push(g);
  }
  const programs = [{ program: {} }, { program: {} }];
  return () => {
    frame++;
    if (info) info.render.frame = frame; else u.setFrame(frame);
    for (let i = 0; i < n; i++) {
      const g = groups[i];
      if (i % 4 === frame % 4) { g.uniforms[0].value = frame; g.uniforms[3].value.x = frame; }
      for (const p of programs) { u.update(g, p); u.bind(g, p); }
    }
    return n;
  };
};
// Texture work per frame: units reset, n setTexture2D calls over 100 uploaded textures (half data, half image,
// mixed filters), 10 data textures re-uploaded (needsUpdate) per frame; GL methods do nothing after setup.
const textureFrame = (T, n) => {
  const { gl } = createFakeGL();
  const params = { logarithmicDepthBuffer: false, reversedDepthBuffer: false };
  let tx;
  if (T.texNew) tx = T.texNew(gl, params, getByteLength).textures;
  else {
    const ext = new WebGLExtensions(gl); ext.init();
    const utils = new WebGLUtils(gl, ext);
    tx = new WebGLTextures(gl, ext, new WebGLState(gl, ext), new WebGLProperties(), new WebGLCapabilities(gl, ext, params, utils), utils, new WebGLInfo(gl));
  }
  for (const k in gl) if (typeof gl[k] === 'function' && k !== 'getParameter' && k !== 'getExtension') gl[k] = k.startsWith('create') ? () => ({}) : () => {};
  const texs = [];
  for (let i = 0; i < 100; i++) {
    const t = i % 2 ? new DataTexture(new Uint8Array(64), 4, 4) : new Texture({ width: 16, height: 16 });
    if (i % 3 === 0) t.minFilter = 1003; if (i % 5 === 0) t.wrapS = 1001;
    t.needsUpdate = true; texs.push(t);
  }
  let frame = 0;
  return () => {
    frame++;
    for (let i = 0; i < 10; i++) texs[(frame * 10 + i * 2 + 1) % 100].needsUpdate = true;
    tx.resetTextureUnits();
    for (let i = 0; i < n; i++) { if (i % 8 === 0) tx.resetTextureUnits(); tx.setTexture2D(texs[(i * 7) % 100], tx.allocateTextureUnit()); }
    return n;
  };
};
// Shadow pass per frame: n meshes (half with an alpha-tested map, so they use a depth-material variant) under
// one directional and one point light (1 + 6 traversals), shadowMap.needsUpdate each frame. The renderer double's
// renderBufferDirect only counts; GL methods do nothing. Each side's world is made of its own classes (threelil:
// dist/three.module.js; upstream: vendor/three/src), as an app using the package would have.
const shadowFrame = (T, n) => {
  const { Scene, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, Texture, DirectionalLight, PointLight, PerspectiveCamera } = T.smNew ? threelilPublic
    : { Scene: UScene, Mesh: UMesh, BufferGeometry: UBufferGeometry, BufferAttribute: UBufferAttribute, MeshStandardMaterial: UMeshStandardMaterial, Texture: UTexture, DirectionalLight: UDirectionalLight, PointLight: UPointLight, PerspectiveCamera: UPerspectiveCamera };
  const gl = createFakeGL().gl;
  for (const k in gl) if (typeof gl[k] === 'function' && k !== 'getParameter' && k !== 'getExtension') gl[k] = k.startsWith('create') ? () => ({}) : () => {};
  const ext = { get: (name) => gl.getExtension(name), has: () => false };
  let draws = 0;
  let rt = null;
  const renderer = { localClippingEnabled: false, getRenderTarget: () => rt, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    setRenderTarget: (t) => { rt = t; }, clear: () => {}, renderBufferDirect: () => { draws++; } };
  let sm, frame;
  if (T.smNew) { const o = T.smNew(gl, ext, renderer, { maxTextureSize: 4096 }); sm = o.shadowMap; frame = o.frame; }
  else {
    const info = new WebGLInfo(gl); const attributes = new WebGLAttributes(gl); const bindingStates = new WebGLBindingStates(gl, attributes);
    const objects = new WebGLObjects(gl, new WebGLGeometries(gl, attributes, info, bindingStates), attributes, bindingStates, info);
    renderer.state = new WebGLState(gl, ext); renderer.properties = new WebGLProperties();
    sm = new WebGLShadowMap(renderer, objects, { maxTextureSize: 4096 }); frame = (f) => { info.render.frame = f; };
  }
  sm.enabled = true;
  const scene = new Scene();
  const geos = []; for (let g = 0; g < 10; g++) { const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); geos.push(geo); }
  const map = new Texture();
  for (let i = 0; i < n; i++) {
    const m = new MeshStandardMaterial(); if (i % 2) { m.map = map; m.alphaTest = 0.5; }
    const mesh = new Mesh(geos[i % 10], m); mesh.position.set((i % 30) - 15, ((i / 30) | 0) % 30 - 15, -(i % 7)); mesh.castShadow = true; mesh.frustumCulled = false;
    scene.add(mesh);
  }
  const d = new DirectionalLight(); d.castShadow = true; d.position.set(5, 10, 5); scene.add(d);
  const p = new PointLight(); p.castShadow = true; p.position.set(0, 3, 0); scene.add(p);
  const camera = new PerspectiveCamera(50, 1, 0.1, 100); camera.position.z = 30;
  scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const lights = [d, p];
  let f = 0;
  return () => { frame(++f); sm.needsUpdate = true; draws = 0; sm.render(lights, scene, camera); return draws; };
};
// Background per frame, as WebGLRenderer.render does it: render() (clear) and addToRenderList() for a colour, a
// texture and a cube-texture scene, n frames per batch. Upstream classes for the scenes on both sides; GL no-ops.
const backgroundFrame = (T, n) => {
  const gl = createFakeGL().gl;
  for (const k in gl) if (typeof gl[k] === 'function' && k !== 'getParameter' && k !== 'getExtension') gl[k] = k.startsWith('create') ? () => ({}) : () => {};
  const ext = { get: (name) => gl.getExtension(name), has: () => false };
  let clears = 0;
  const renderer = { toneMapping: 0, outputColorSpace: 'srgb', autoClear: true, autoClearColor: true, autoClearDepth: true, autoClearStencil: true,
    xr: { getEnvironmentBlendMode: () => 'opaque' }, getRenderTarget: () => null, clear: () => { clears++; } };
  const environments = { get: (t) => t };
  const scenes = [new Scene(), new Scene(), new Scene()];
  scenes[0].background = new Color(0x223344); scenes[1].background = new Texture(); scenes[2].background = new CubeTexture();
  const camera = { reversedDepth: false };
  let bg, list;
  if (T.bgNew) {
    bg = T.bgNew(gl, ext, renderer, environments, false, true).background;
    const l = T.rlNew();
    list = { init: () => T.rlInit(l), arg: l };
  } else {
    const info = new WebGLInfo(gl); const attributes = new WebGLAttributes(gl); const bindingStates = new WebGLBindingStates(gl, attributes);
    const objects = new WebGLObjects(gl, new WebGLGeometries(gl, attributes, info, bindingStates), attributes, bindingStates, info);
    bg = new WebGLBackground(renderer, environments, new WebGLState(gl, ext), objects, false, true);
    const l = new WebGLRenderLists().get(scenes[0], 0);
    list = { init: () => l.init(), arg: l };
  }
  return () => {
    clears = 0;
    for (let i = 0; i < n; i++) {
      const s = scenes[i % 3];
      list.init();
      bg.render(s);
      bg.addToRenderList(list.arg, s);
    }
    return clears;
  };
};
// environments.get per material per frame: cached cube / PMREM conversions, render-target textures, plain and
// null maps (the conversions themselves run once, in setup, on a no-op renderer).
const envFrame = (T, n) => {
  const renderer = { isWebGLRenderer: true, coordinateSystem: 2000, autoClear: true, xr: { enabled: false }, state: { buffers: { depth: { getReversed: () => false } } },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {}, render() {}, compile() {}, getClearColor: (c) => c };
  const env = T.envNew ? T.envNew(renderer) : WebGLEnvironments(renderer);
  const tex = [];
  for (let i = 0; i < 4; i++) { const t = new Texture(); t.image = { width: 512, height: 256 }; t.mapping = 303 + (i & 1); tex.push(t); }
  const img = { width: 64, height: 64 };
  tex.push(new CubeTexture([img, img, img, img, img, img]), new UCubeRT(64).texture, new Texture(), null);
  for (const t of tex) { env.get(t, false); env.get(t, true); }
  return () => {
    let k = 0;
    for (let i = 0; i < n; i++) { const r = env.get(tex[i & 7], (i & 8) !== 0); if (r !== null) k += r.mapping; }
    return k;
  };
};
// XR input: two tracked controllers (ray + grip poses with velocities) and two hands (25 joints, pinch check),
// one update per source per iteration, as WebXRManager's per-frame loop.
const xrFrame = (T, n) => {
  const mk = () => {
    if (!T.xrcNew) { const c = new WebXRController(); c.getTargetRaySpace(); c.getGripSpace(); c.getHandSpace(); return (s, f, r) => c.update(s, f, r); }
    const c = T.xrcNew(); T.xrcRay(c); T.xrcGrip(c); T.xrcHand(c); return (s, f, r) => T.xrcStep(c, s, f, r);
  };
  const m = (i) => { const a = new Array(16).fill(0); a[0] = a[5] = a[10] = a[15] = 1; a[12] = i * 0.001; a[13] = 1; a[14] = -0.5; return a; };
  const pose = { transform: { matrix: m(1) }, linearVelocity: { x: 0.1, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0.2, z: 0 } };
  const names = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
  for (const f of ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) for (const j of ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip']) names.push(f + '-' + j);
  const jointPoses = new Map(names.map((j, i) => [j, { transform: { matrix: m(i) }, radius: 0.01 }]));
  const hand = new Map(names.map((j) => [j, { jointName: j }]));
  const frame = { session: { visibilityState: 'visible' }, getPose: () => pose, getJointPose: (j) => jointPoses.get(j.jointName) };
  const srcs = [{ handedness: 'left', targetRaySpace: {}, gripSpace: {} }, { handedness: 'right', targetRaySpace: {}, gripSpace: {} }, { handedness: 'left', hand, targetRaySpace: {} }, { handedness: 'right', hand, targetRaySpace: {} }];
  const ctls = srcs.map(() => mk());
  return () => {
    for (let i = 0; i < n; i++) ctls[i & 3](srcs[i & 3], frame, null);
    return n;
  };
};
// WebXRManager per frame without the async session loop (setSession runs synchronously up to its first await,
// which is enough for updateCamera and the session listeners): updateCamera on a parented camera with a
// 2-view cameraXR, plus one select event per iteration routed to a connected controller (update + dispatch).
const xrManagerFrame = (T, n) => {
  const gl = { getContextAttributes: () => ({ xrCompatible: true, antialias: true, depth: true, stencil: false }) };
  const renderer = { getRenderTarget: () => null };
  const xr = T.xrmNew ? T.xrmNew(renderer, gl) : new WebXRManager(renderer, gl);
  const listeners = {};
  const session = { addEventListener: (t, f) => { listeners[t] = f; }, updateRenderState: () => {}, requestReferenceSpace: () => new Promise(() => {}) };
  for (let i = 0; i < 4; i++) { const g = xr.getController(i); g.addEventListener('select', () => {}); xr.getControllerGrip(i); }
  xr.setSession(session);
  const m = (i) => { const a = new Array(16).fill(0); a[0] = a[5] = a[10] = a[15] = 1; a[12] = i * 0.001; a[13] = 1; a[14] = -0.5; return a; };
  const pose = { transform: { matrix: m(1) }, linearVelocity: null, angularVelocity: null };
  const frame = { session: { visibilityState: 'visible' }, getPose: () => pose };
  const srcs = [0, 1, 2, 3].map((i) => ({ handedness: i & 1 ? 'left' : 'right', targetRaySpace: {}, gripSpace: {} }));
  listeners.inputsourceschange({ added: srcs, removed: [] });
  // each side's own classes (as in an app, where the user camera and the eye cameras come from one library)
  const cxr = xr.getCamera();
  const PC = Object.getPrototypeOf(cxr.constructor.prototype).constructor, G = xr.getController(0).constructor;
  const cams = [new PC(), new PC()];
  cams.forEach((c, i) => { c.position.x = i * 0.06; c.updateMatrix(); cxr.cameras.push(c); });
  const parent = new G(); parent.position.set(1, 2, 3); parent.updateMatrixWorld(true);
  const camera = new PC(70, 1.5, 0.1, 100); parent.add(camera);
  const events = srcs.map((s) => ({ type: 'select', inputSource: s, frame }));
  return () => {
    let acc = 0;
    for (let i = 0; i < n; i++) {
      xr.updateCamera(camera);
      listeners.select(events[i & 3]);
      acc += camera.matrixWorld.elements[12];
    }
    return Math.round(acc * 1000);
  };
};
const UScene = Scene, UMesh = Mesh, UBufferGeometry = BufferGeometry, UBufferAttribute = BufferAttribute, UMeshStandardMaterial = MeshStandardMaterial, UTexture = Texture, UDirectionalLight = DirectionalLight, UPointLight = PointLight, UPerspectiveCamera = PerspectiveCamera;
export const workloads = {
  'xr manager frame 1k': (T) => xrManagerFrame(T, 1000),
  'xr controllers update 1k': (T) => xrFrame(T, 1000),
  'environments get 10k': (T) => envFrame(T, 10000),
  'background frame 1k': (T) => backgroundFrame(T, 1000),
  'shadow frame 1k': (T) => shadowFrame(T, 1000),
  'texture frame 1k': (T) => textureFrame(T, 1000),
  'morph frame 1k': (T) => morphFrame(T, 1000),
  'ubo frame 200': (T) => uboFrame(T, 200),
  'material refresh 1k': (T) => materialRefresh(T, 1000),
  'clipping frame 1k': (T) => clippingFrame(T, 1000),
  'lights frame 8': (T) => lightsFrame(T, 8),
  'lights frame 64': (T) => lightsFrame(T, 64),
  'program params+key 200': (T) => programKeys(T, 200),
  'program 12 builds': (T) => programBuilds(T, 12),
  'uniforms 1k draws': (T) => uniFrame(T, 1000),
  'uniforms 10k draws': (T) => uniFrame(T, 10000),
  'bind 1k draws': (T) => bindFrame(T, 1000),
  'bind 10k draws': (T) => bindFrame(T, 10000),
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
