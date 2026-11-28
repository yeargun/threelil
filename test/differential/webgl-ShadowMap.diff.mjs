// Upstream's WebGLShadowMap vs threelil's native ShadowMap.lil (test/webgl internal build), on the recording fake
// context (test/webgl/fake-gl.mjs) with a recording renderer double.
//
// Each case builds the same random world twice from one seed (upstream classes on both sides: the renderer's
// inputs are user objects): a scene of meshes, lines, points, sprites, groups and an instanced mesh with random
// visibility, layers, cast/receive flags, frustum culling, custom depth/distance materials, onBeforeShadow /
// onAfterShadow recorders, single and multi-material (groups, holes, invisible slots) materials with maps,
// alpha maps, alpha tests, displacement, clipping planes, alphaToCoverage, side/shadowSide, wireframe; lights
// (directional, spot, point with and without distance, two-viewport atlas shadows, a light without shadow) with
// random map sizes (some above maxTextureSize), blur samples, radius, auto/needs update. Then a script of
// renders with edits: shadow map enabled/autoUpdate/needsUpdate/type (Basic, PCF, the removed PCFSoft, VSM,
// odd values), light subsets, moving lights and objects, material edits, material dispose (variant cache),
// reversed depth, local clipping, the renderer's current render target, frames.
//
// Compared after every step: the GL call stream (state changes, buffer uploads), console output, throws, the
// renderer double's log (setRenderTarget arguments, clears, every renderBufferDirect with its camera, geometry,
// object, group and a snapshot of the depth material: identity by first appearance, the copied fields, version,
// defines, uniforms, the properties record's light, normalised GLSL), the onBefore/AfterShadow arguments, and
// a snapshot of every shadow (map / mapPass / depth texture identity, sizes, formats, filters, compare
// function, names, mapSize, needsUpdate, camera matrices and far, shadow matrix, frustum planes), every object's
// modelViewMatrix, world material versions, the shadow map's public fields and dispose events.
import { createFakeGL, fakeExtensions } from '../webgl/fake-gl.mjs';
import { WebGLState } from '../../vendor/three/src/renderers/webgl/WebGLState.js';
import { WebGLProperties } from '../../vendor/three/src/renderers/webgl/WebGLProperties.js';
import { WebGLInfo } from '../../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { WebGLAttributes } from '../../vendor/three/src/renderers/webgl/WebGLAttributes.js';
import { WebGLBindingStates } from '../../vendor/three/src/renderers/webgl/WebGLBindingStates.js';
import { WebGLGeometries } from '../../vendor/three/src/renderers/webgl/WebGLGeometries.js';
import { WebGLObjects } from '../../vendor/three/src/renderers/webgl/WebGLObjects.js';
import { Scene } from '../../vendor/three/src/scenes/Scene.js';
import { Group } from '../../vendor/three/src/objects/Group.js';
import { Mesh } from '../../vendor/three/src/objects/Mesh.js';
import { InstancedMesh } from '../../vendor/three/src/objects/InstancedMesh.js';
import { Line } from '../../vendor/three/src/objects/Line.js';
import { Points } from '../../vendor/three/src/objects/Points.js';
import { Sprite } from '../../vendor/three/src/objects/Sprite.js';
import { BufferGeometry } from '../../vendor/three/src/core/BufferGeometry.js';
import { BufferAttribute } from '../../vendor/three/src/core/BufferAttribute.js';
import { MeshStandardMaterial } from '../../vendor/three/src/materials/MeshStandardMaterial.js';
import { MeshBasicMaterial } from '../../vendor/three/src/materials/MeshBasicMaterial.js';
import { MeshDepthMaterial } from '../../vendor/three/src/materials/MeshDepthMaterial.js';
import { MeshDistanceMaterial } from '../../vendor/three/src/materials/MeshDistanceMaterial.js';
import { LineBasicMaterial } from '../../vendor/three/src/materials/LineBasicMaterial.js';
import { PointsMaterial } from '../../vendor/three/src/materials/PointsMaterial.js';
import { Texture } from '../../vendor/three/src/textures/Texture.js';
import { Plane } from '../../vendor/three/src/math/Plane.js';
import { Vector3 } from '../../vendor/three/src/math/Vector3.js';
import { Vector4 } from '../../vendor/three/src/math/Vector4.js';
import { PerspectiveCamera } from '../../vendor/three/src/cameras/PerspectiveCamera.js';
import { DirectionalLight } from '../../vendor/three/src/lights/DirectionalLight.js';
import { SpotLight } from '../../vendor/three/src/lights/SpotLight.js';
import { PointLight } from '../../vendor/three/src/lights/PointLight.js';
import { AmbientLight } from '../../vendor/three/src/lights/AmbientLight.js';
import { WebGLRenderTarget } from '../../vendor/three/src/renderers/WebGLRenderTarget.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

// UPSTREAM_MODULE swaps in a mutated copy of upstream's module (mutation checks of this test).
const { WebGLShadowMap } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLShadowMap.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 400);

let seed = 1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];
const num = (s = 4) => { const u = rnd(); return u < 0.03 ? 0 : u < 0.05 ? -0 : (rnd() * 2 - 1) * s; };

const log = [];
const origWarn = console.warn, origError = console.error, origLog = console.log;
const fmtArg = (a) => a && typeof a === 'object' ? 'obj:' + (a.__name || a.type || a.constructor?.name) : String(a);
console.warn = (...a) => log.push('warn ' + a.map(fmtArg).join(' '));
console.error = (...a) => log.push('error ' + a.map(fmtArg).join(' '));
console.log = (...a) => log.push('log ' + a.map(fmtArg).join(' '));

const n6 = (v) => Object.is(v, -0) ? '-0' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(12)) : String(v);
const els = (m) => m ? Array.from(m.elements, n6).join(',') : String(m);

// ---- world ------------------------------------------------------------------------------------------------
function texture(name) { const t = new Texture(); t.__name = name; return t; }

function geometry(groups) {
  const g = new BufferGeometry();
  const count = 3 * (1 + int(4));
  const a = new Float32Array(count * 3); for (let i = 0; i < a.length; i++) a[i] = num();
  g.setAttribute('position', new BufferAttribute(a, 3));
  if (rnd() < 0.3) { const idx = new Uint16Array(count); for (let i = 0; i < count; i++) idx[i] = count - 1 - i; g.setIndex(new BufferAttribute(idx, 1)); }
  if (groups) { const ng = 1 + int(4); for (let i = 0; i < ng; i++) g.addGroup(int(count), 1 + int(count), int(5)); }
  return g;
}

function material(world, kind) {
  const m = kind === 'line' ? new LineBasicMaterial() : kind === 'points' ? new PointsMaterial() : rnd() < 0.7 ? new MeshStandardMaterial() : new MeshBasicMaterial();
  m.__name = 'M' + world.materials.length;
  world.materials.push(m);
  if (rnd() < 0.15) m.visible = false;
  if (rnd() < 0.3) m.side = pick([0, 1, 2, 2]);
  if (rnd() < 0.25) m.shadowSide = pick([0, 1, 2]);
  if (rnd() < 0.2) m.wireframe = true;
  if (rnd() < 0.3) m.map = pick(world.textures);
  if (rnd() < 0.2) m.alphaMap = pick(world.textures);
  if (rnd() < 0.4) m.alphaTest = pick([0, 0.5, 0.01, -1]);
  if (rnd() < 0.1) m.alphaToCoverage = true;
  if (m.isMeshStandardMaterial && rnd() < 0.25) { m.displacementMap = pick(world.textures); m.displacementScale = pick([0, 1, 2.5]); m.displacementBias = num(); }
  if (rnd() < 0.25) { m.clippingPlanes = rnd() < 0.2 ? [] : [new Plane(new Vector3(0, 1, 0), num())]; m.clipShadows = rnd() < 0.7; m.clipIntersection = rnd() < 0.5; }
  if (rnd() < 0.1) m.linewidth = 3;
  if (rnd() < 0.1) m.wireframeLinewidth = 2;
  return m;
}

function recordShadowCallbacks(world, o) {
  const fmt = (v) => v === null ? 'null' : v === undefined ? 'undef' : v.__name || label(world, v);
  o.onBeforeShadow = (r, obj, cam, scam, geo, mat, group) => world.out.push(`before ${fmt(obj)} ${fmt(cam)} ${fmt(scam)} ${fmt(geo)} ${fmt(mat)} ${group ? group.start + '/' + group.count : group} ${r === world.renderer}`);
  o.onAfterShadow = (r, obj, cam, scam, geo, mat, group) => world.out.push(`after ${fmt(obj)} ${fmt(mat)} ${group ? group.materialIndex : group}`);
}

function object(world, parent, depth) {
  const u = rnd();
  let o;
  if (u < 0.45) {
    const multi = rnd() < 0.3;
    const g = geometry(multi);
    let mat;
    if (multi) { mat = []; const n = 1 + int(4); const holes = rnd() < 0.08; for (let i = 0; i < n; i++) mat.push(holes && rnd() < 0.5 ? undefined : material(world, 'mesh')); }
    else mat = material(world, 'mesh');
    o = new Mesh(g, mat);
  } else if (u < 0.55) o = new Line(geometry(false), material(world, 'line'));
  else if (u < 0.63) o = new Points(geometry(false), material(world, 'points'));
  else if (u < 0.68) o = new Sprite();
  else if (u < 0.73) { o = new InstancedMesh(geometry(false), material(world, 'mesh'), 2 + int(3)); if (rnd() < 0.5) o.boundingSphere = null; }
  else o = new Group();
  o.__name = 'O' + world.objects.length;
  world.objects.push(o);
  o.position.set(num(10), num(10), num(10));
  o.rotation.set(num(), num(), num());
  if (rnd() < 0.1) o.visible = false;
  if (rnd() < 0.15) o.layers.set(int(4));
  else if (rnd() < 0.1) o.layers.enable(int(4));
  o.castShadow = rnd() < 0.7;
  o.receiveShadow = rnd() < 0.5;
  if (rnd() < 0.3) o.frustumCulled = false;
  if (rnd() < 0.12) { const d = new MeshDepthMaterial(); d.__name = 'customDepth' + o.__name; o.customDepthMaterial = d; }
  if (rnd() < 0.12) { const d = new MeshDistanceMaterial(); d.__name = 'customDist' + o.__name; o.customDistanceMaterial = d; }
  if (rnd() < 0.3) recordShadowCallbacks(world, o);
  parent.add(o);
  if (depth < 3) { const n = int(4); for (let i = 0; i < n; i++) object(world, o, depth + 1); }
}

function light(world) {
  const u = rnd();
  let l;
  if (u < 0.35) l = new DirectionalLight();
  else if (u < 0.6) l = new SpotLight();
  else if (u < 0.9) { l = new PointLight(); if (rnd() < 0.5) l.distance = 1 + rnd() * 50; }
  else l = new AmbientLight();
  l.__name = 'L' + world.lights.length;
  l.name = rnd() < 0.8 ? 'light' + world.lights.length : '';
  l.position.set(num(20), num(20), num(20));
  l.castShadow = true;
  const s = l.shadow;
  if (s) {
    s.mapSize.set(pick([1, 64, 256, 512, 700]), pick([1, 64, 256, 512, 300]));
    if (rnd() < 0.3) s.blurSamples = pick([1, 4, 8, 16]);
    if (rnd() < 0.3) s.radius = pick([0, 1, 3.5]);
    if (rnd() < 0.15) s.autoUpdate = false;
    if (rnd() < 0.2) s.camera.layers.set(int(3));
    if (l.isDirectionalLight && rnd() < 0.3) {
      // an atlas shadow with two viewports (the cascade path upstream's sun lights use)
      s._frameExtents.set(2, 1);
      s._viewportCount = 2;
      s._viewports = [new Vector4(0, 0, 1, 1), new Vector4(1, 0, 1, 1)];
    }
  }
  world.scene.add(l);
  world.lights.push(l);
}

function buildWorld(caseSeed) {
  seed = caseSeed;
  const world = { materials: [], objects: [], lights: [], textures: [texture('T0'), texture('T1'), texture('T2')], out: [], labels: new Map(), disposed: [] };
  world.scene = new Scene();
  world.scene.__name = 'Scene';
  const n = 2 + int(6);
  for (let i = 0; i < n; i++) object(world, world.scene, 0);
  const nl = 1 + int(4);
  for (let i = 0; i < nl; i++) light(world);
  world.camera = new PerspectiveCamera(50, 1, 0.1, 100);
  world.camera.__name = 'Camera';
  world.camera.position.set(0, 0, 30);
  if (rnd() < 0.2) world.camera.layers.enableAll();
  world.scene.updateMatrixWorld(true);
  world.camera.updateMatrixWorld(true);
  world.otherTarget = new WebGLRenderTarget(4, 4);
  world.otherTarget.__name = 'userTarget';
  return world;
}

// objects the shadow map makes get labels by first appearance; dispose events are recorded
function label(world, v) {
  if (v === null || v === undefined) return String(v);
  if (v.__name) return v.__name;
  let l = world.labels.get(v);
  if (l === undefined) {
    l = (v.isTexture ? 'tex' : v.isRenderTarget || v.isWebGLRenderTarget ? 'rt' : v.isMaterial ? 'mat' : v.isBufferGeometry ? 'geo' : v.isCamera ? 'cam' : v.isObject3D ? 'obj' : 'x') + world.labels.size;
    world.labels.set(v, l);
    if (typeof v.addEventListener === 'function') v.addEventListener('dispose', () => world.disposed.push(l));
  }
  return l;
}

const glsl = (s) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : String(s);
function materialSnapshot(world, m, props) {
  const f = (v) => v && typeof v === 'object' ? label(world, v) : n6(v);
  let s = `${label(world, m)}:${m.type} v${m.version} vis${m.visible} wf${m.wireframe} side${f(m.side)} am${f(m.alphaMap)} at${f(m.alphaTest)} map${f(m.map)} cs${m.clipShadows} cp${m.clippingPlanes ? (m.clippingPlanes.length + ':' + m.clippingPlanes.map((p) => n6(p.constant)).join('/')) : m.clippingPlanes} ci${m.clipIntersection} dm${f(m.displacementMap)} ds${f(m.displacementScale)} db${f(m.displacementBias)} wl${f(m.wireframeLinewidth)} lw${f(m.linewidth)}`;
  if (m.isShaderMaterial) {
    const u = m.uniforms;
    s += ` defines${JSON.stringify(m.defines)} pass${label(world, u.shadow_pass.value)} res${n6(u.resolution.value.x)}x${n6(u.resolution.value.y)} radius${n6(u.radius.value)} vs[${glsl(m.vertexShader)}] fs[${glsl(m.fragmentShader)}]`;
  }
  if (m.isMeshDistanceMaterial) s += ` light${f(props.get(m).light)}`;
  return s;
}

function makeRenderer(world) {
  let rt = null, face = 0, mip = 0;
  const out = world.out;
  const r = {
    localClippingEnabled: false,
    getRenderTarget: () => rt,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => mip,
    setRenderTarget(...a) { rt = a[0] ?? null; face = a[1] ?? 0; mip = a[2] ?? 0; out.push(`setRT ${a.length} ${label(world, a[0])} ${a[1]} ${a[2]}`); },
    clear(...a) { out.push('clear ' + a.length); },
    renderBufferDirect(camera, scene, geometry, material, object, group) {
      out.push(`draw ${label(world, camera)} ${scene} ${label(world, geometry)} ${label(world, object)} ${group ? group.start + '/' + group.count + '/' + group.materialIndex : group} ${materialSnapshot(world, material, r.properties)}`);
    },
  };
  world.renderer = r;
  return r;
}

function snapshot(world, sm) {
  const s = [`sm ${sm.enabled} ${sm.autoUpdate} ${sm.needsUpdate} ${n6(sm.type)} ${Object.keys(sm).join(',')}`];
  for (const l of world.lights) {
    const sh = l.shadow;
    if (!sh) continue;
    const tex = (t) => t ? `${label(world, t)}:${t.name}|${t.format}|${t.type}|${t.minFilter}|${t.magFilter}|${t.generateMipmaps}|${t.compareFunction}|${t.image ? t.image.width + 'x' + t.image.height : '-'}|${t.isCubeDepthTexture === true}` : String(t);
    const rt = (m) => m ? `${label(world, m)} ${m.width}x${m.height} cube${m.isWebGLCubeRenderTarget === true} tex[${tex(m.texture)}] depth[${tex(m.depthTexture)}]` : String(m);
    s.push(`${l.__name} map[${rt(sh.map)}] pass[${rt(sh.mapPass)}] size${n6(sh.mapSize.x)}x${n6(sh.mapSize.y)} nu${sh.needsUpdate} far${n6(sh.camera.far)} rd${sh.camera._reversedDepth} cw[${els(sh.camera.matrixWorld)}] cp[${els(sh.camera.projectionMatrix)}] up${n6(sh.camera.up.x)},${n6(sh.camera.up.y)},${n6(sh.camera.up.z)} m[${els(sh.matrix)}] fr[${sh._frustum.planes.map((p) => n6(p.normal.x) + ',' + n6(p.normal.y) + ',' + n6(p.normal.z) + ',' + n6(p.constant)).join(';')}]`);
  }
  s.push('mv ' + world.objects.map((o) => els(o.modelViewMatrix)).join(' '));
  s.push('versions ' + world.materials.map((m) => m.version).join(','));
  s.push('disposed ' + world.disposed.splice(0).join(','));
  return s.join(' || ');
}

function makeSide(caseSeed, env, native) {
  const world = buildWorld(caseSeed);
  const { gl, calls } = createFakeGL();
  const extensions = fakeExtensions(gl);
  const renderer = makeRenderer(world);
  const capabilities = { maxTextureSize: env.maxTex };
  let sm, frame;
  if (native) {
    const o = W.smNew(gl, extensions, renderer, capabilities);
    sm = o.shadowMap;
    frame = o.frame;
  } else {
    const state = new WebGLState(gl, extensions);
    const properties = new WebGLProperties();
    const info = new WebGLInfo(gl);
    const attributes = new WebGLAttributes(gl);
    const bindingStates = new WebGLBindingStates(gl, attributes);
    const geometries = new WebGLGeometries(gl, attributes, info, bindingStates);
    const objects = new WebGLObjects(gl, geometries, attributes, bindingStates, info);
    renderer.state = state;
    renderer.properties = properties;
    sm = new WebGLShadowMap(renderer, objects, capabilities);
    frame = (f) => { info.render.frame = f; };
  }
  calls.length = 0;
  return { world, sm, renderer, frame, calls };
}

function script(n) {
  const steps = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.45) steps.push({ op: 'render', subset: rnd() < 0.2 });
    else if (u < 0.53) steps.push({ op: 'type', v: pick([0, 1, 1, 2, 3, 3, 3, 7, undefined]) });
    else if (u < 0.57) steps.push({ op: 'flags', enabled: rnd() < 0.85, autoUpdate: rnd() < 0.7, needsUpdate: rnd() < 0.5 });
    else if (u < 0.63) steps.push({ op: 'moveLight', l: int(8), p: [num(20), num(20), num(20)] });
    else if (u < 0.68) steps.push({ op: 'moveObject', o: int(40), p: [num(10), num(10), num(10)] });
    else if (u < 0.74) steps.push({ op: 'editMaterial', m: int(40), k: int(7), v: rnd() });
    else if (u < 0.78) steps.push({ op: 'disposeMaterial', m: int(40) });
    else if (u < 0.81) steps.push({ op: 'reversed', v: rnd() < 0.5 });
    else if (u < 0.84) steps.push({ op: 'localClipping', v: rnd() < 0.6 });
    else if (u < 0.87) steps.push({ op: 'target' });
    else if (u < 0.9) steps.push({ op: 'shadowFlags', l: int(8), autoUpdate: rnd() < 0.7, needsUpdate: rnd() < 0.5, size: rnd() < 0.5 ? pick([32, 128, 333, 2048]) : 0 });
    else if (u < 0.93) steps.push({ op: 'lightDistance', l: int(8), v: pick([0, 5, 40]) });
    else if (u < 0.96) steps.push({ op: 'resizeAll', v: pick([16, 100, 333, 600]) });
    else steps.push({ op: 'frame' });
  }
  return steps;
}

function run(side, steps, env) {
  const { world, sm, renderer } = side;
  const out = [];
  let f = 0;
  side.frame(f);
  for (const s of steps) {
    let r = '';
    try {
      switch (s.op) {
        case 'render': {
          const lights = s.subset ? world.lights.filter((_, i) => i % 2 === 0) : world.lights;
          world.scene.updateMatrixWorld();
          sm.render(lights, world.scene, world.camera);
          break;
        }
        case 'type': sm.type = s.v; break;
        case 'flags': sm.enabled = s.enabled; sm.autoUpdate = s.autoUpdate; sm.needsUpdate = s.needsUpdate; break;
        case 'moveLight': { const l = world.lights[s.l % world.lights.length]; l.position.set(...s.p); l.updateMatrixWorld(); break; }
        case 'moveObject': { if (!world.objects.length) break; const o = world.objects[s.o % world.objects.length]; o.position.set(...s.p); break; }
        case 'editMaterial': {
          if (!world.materials.length) break;
          const m = world.materials[s.m % world.materials.length];
          [() => { m.alphaTest = s.v < 0.5 ? 0 : 0.3; }, () => { m.visible = s.v < 0.8; }, () => { m.map = s.v < 0.5 ? null : world.textures[0]; },
            () => { m.alphaToCoverage = s.v < 0.5; }, () => { m.side = Math.floor(s.v * 3); }, () => { m.shadowSide = s.v < 0.5 ? null : 1; },
            () => { m.clippingPlanes = s.v < 0.5 ? null : [new Plane(new Vector3(1, 0, 0), 2)]; m.clipShadows = true; }][s.k]();
          break;
        }
        case 'disposeMaterial': { if (!world.materials.length) break; world.materials[s.m % world.materials.length].dispose(); break; }
        case 'reversed': renderer.state.buffers.depth.setReversed(s.v); break;
        case 'localClipping': renderer.localClippingEnabled = s.v; break;
        case 'target': renderer.setRenderTarget(renderer.getRenderTarget() === null ? world.otherTarget : null, 0, 0); break;
        case 'shadowFlags': {
          const l = world.lights[s.l % world.lights.length];
          if (!l.shadow) break;
          l.shadow.autoUpdate = s.autoUpdate; l.shadow.needsUpdate = s.needsUpdate;
          if (s.size) l.shadow.mapSize.set(s.size, s.size);
          break;
        }
        case 'lightDistance': { const l = world.lights[s.l % world.lights.length]; if (l.isPointLight) l.distance = s.v; break; }
        case 'resizeAll': for (const l of world.lights) if (l.shadow) l.shadow.mapSize.set(s.v, s.v >> 1); break;
        case 'frame': side.frame(++f); break;
      }
    } catch (e) { r = ' throw ' + e.constructor.name + ': ' + e.message; }
    out.push(`${s.op}${r} | ${side.calls.splice(0).join(' ')} | ${world.out.splice(0).join(' ; ')} | ${log.splice(0).join(' ')} | ${snapshot(world, sm)}`);
  }
  return out;
}

const stats = {};
let lines = 0, draws = 0, glCalls = 0, warns = 0, throws = 0;
let master = 0x6d2b79f5;
for (let c = 0; c < N; c++) {
  seed = master; const caseSeed = (Math.floor(rnd() * 0xffffffff) | 1) >>> 0; master = seed;
  seed = caseSeed ^ 0x9e3779b9 || 7;
  const env = { maxTex: pick([256, 333, 512, 1024, 8192]) };
  const steps = script(4 + int(24));
  log.length = 0;
  const up = run(makeSide(caseSeed, env, false), steps, env);
  log.length = 0;
  const ours = run(makeSide(caseSeed, env, true), steps, env);
  for (let i = 0; i < up.length; i++) {
    if (up[i] !== ours[i]) {
      console.log = origLog;
      origLog(`case ${c} step ${i} (${steps[i].op}) differs`);
      const a = up[i].split(/ \| | ; | \|\| /), b = ours[i].split(/ \| | ; | \|\| /);
      for (let k = 0; k < Math.max(a.length, b.length); k++) if (a[k] !== b[k]) { origLog('upstream: ' + a[k]); origLog('threelil: ' + b[k]); break; }
      process.exit(1);
    }
    lines++;
    draws += (up[i].match(/draw /g) || []).length;
    glCalls += up[i].split(' | ')[1].split(') ').filter(Boolean).length;
    warns += (up[i].match(/warn /g) || []).length;
    if (up[i].includes(' throw ')) throws++;
    if (process.env.PEEK) { for (const k of ['throw ','HORIZONTAL','cube true','cubetrue','shadowMapDepth','customDist','customDepth','lightL','Map has been removed','no shadow','not supported','setRT 3','depth[tex']) if (up[i].includes(k)) stats[k]=(stats[k]||0)+1; const t = up[i].match(/ throw [^|]*/); if (t) stats.t = t[0]; }
  }
}
console.warn = origWarn; console.error = origError; console.log = origLog;
if (process.env.PEEK) origLog(JSON.stringify(stats));
origLog(`webgl ShadowMap: ${lines} steps identical over ${N} cases (${draws} shadow draws, ${glCalls} GL calls, ${warns} warnings, ${throws} throws)`);
