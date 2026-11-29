// Upstream's WebGLBackground vs threelil's native Background.lil (test/webgl internal build), on the recording
// fake context (test/webgl/fake-gl.mjs) with a recording renderer double and environments double.
//
// Each case builds the same world twice from one seed (upstream classes on both sides: backgrounds and scenes
// are user objects): scenes and a non-scene group whose background is null, undefined, a Color, a texture, a
// cube texture, a cube render-target texture, with random blurriness, intensity, rotation, colour space,
// matrixAutoUpdate and uv transform. The environments double returns the texture, a PMREM stand-in or null.
// The script: render(scene), addToRenderList on a freshly pushed and sorted render list (random opaque,
// transparent and transmissive items), setClearColor (hex, CSS strings, Color, with and without alpha),
// setClearAlpha, getClearColor / getClearAlpha, scene and texture edits (needsUpdate, colour space, rotation),
// renderer edits (toneMapping, autoClear flags, output colour space, XR / plain render target, XR blend mode),
// alpha and premultipliedAlpha per case, dispose.
//
// Compared after every step: the GL call stream (clear colour, masks, depth test, background geometry upload),
// throws, the renderer's clear calls, the environments' get calls, the list's order (identity by first
// appearance) and, for each background mesh in it: geometry attributes, material name / type / side / depth /
// fog / allowOverride / toneMapped / version, every uniform value, the envMap / map property, layers mask,
// the matrixWorld after onBeforeRender with a moved camera, normalised GLSL; the clear colour and alpha;
// dispose events.
import { createFakeGL, fakeExtensions } from '../webgl/fake-gl.mjs';
import { WebGLState } from '../../vendor/three/src/renderers/webgl/WebGLState.js';
import { WebGLInfo } from '../../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { WebGLAttributes } from '../../vendor/three/src/renderers/webgl/WebGLAttributes.js';
import { WebGLBindingStates } from '../../vendor/three/src/renderers/webgl/WebGLBindingStates.js';
import { WebGLGeometries } from '../../vendor/three/src/renderers/webgl/WebGLGeometries.js';
import { WebGLObjects } from '../../vendor/three/src/renderers/webgl/WebGLObjects.js';
import { WebGLRenderLists } from '../../vendor/three/src/renderers/webgl/WebGLRenderLists.js';
import { WebGLCubeRenderTarget } from '../../vendor/three/src/renderers/WebGLCubeRenderTarget.js';
import { Scene } from '../../vendor/three/src/scenes/Scene.js';
import { Group } from '../../vendor/three/src/objects/Group.js';
import { Mesh } from '../../vendor/three/src/objects/Mesh.js';
import { BufferGeometry } from '../../vendor/three/src/core/BufferGeometry.js';
import { MeshBasicMaterial } from '../../vendor/three/src/materials/MeshBasicMaterial.js';
import { MeshPhysicalMaterial } from '../../vendor/three/src/materials/MeshPhysicalMaterial.js';
import { Texture } from '../../vendor/three/src/textures/Texture.js';
import { CubeTexture } from '../../vendor/three/src/textures/CubeTexture.js';
import { Color } from '../../vendor/three/src/math/Color.js';
import { PerspectiveCamera } from '../../vendor/three/src/cameras/PerspectiveCamera.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

const { WebGLBackground } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLBackground.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 500);

let seed = 1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];
const num = (s = 4) => (rnd() * 2 - 1) * s;

const n6 = (v) => Object.is(v, -0) ? '-0' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(12)) : String(v);
const glsl = (s) => String(s).split('\n').map((l) => l.replace(/\/\/.*$/, '').trim()).filter(Boolean).join('\n'); // ShaderLib ships the built package's GLSL (comments dropped)

function buildWorld() {
  const textures = [];
  const tex = () => {
    const t = new Texture();
    t.colorSpace = pick(['srgb', 'srgb-linear', '']);
    t.matrixAutoUpdate = rnd() < 0.7;
    t.offset.set(num(1), num(1)); t.repeat.set(1 + num(1), 1 + num(1)); t.rotation = num(3);
    textures.push(t); return t;
  };
  const cube = () => { const t = new CubeTexture(); t.colorSpace = pick(['srgb', 'srgb-linear']); textures.push(t); return t; };
  const rtCube = () => { const t = new WebGLCubeRenderTarget(16).texture; textures.push(t); return t; };
  const backgrounds = [null, undefined, new Color(num(1), num(1), num(1)), new Color(0x336699), tex(), tex(), cube(), cube(), rtCube()];
  const pmrem = new Texture(); pmrem.isRenderTargetTexture = true; textures.push(pmrem);
  const scenes = [new Scene(), new Scene(), new Group()];
  for (const s of scenes) {
    s.background = pick(backgrounds);
    s.backgroundBlurriness = pick([0, 0, 0.5]);
    s.backgroundIntensity = pick([1, 0.5, 2]);
    if (s.isScene) s.backgroundRotation.set(num(3), num(3), num(3));
  }
  const items = [];
  for (let i = 0; i < 12; i++) {
    const m = rnd() < 0.3 ? new MeshPhysicalMaterial({ transmission: pick([0, 0.5]) }) : new MeshBasicMaterial({ transparent: rnd() < 0.3 });
    const o = new Mesh(new BufferGeometry(), m);
    o.renderOrder = pick([0, 0, 1, -1]);
    items.push(o);
  }
  const camera = new PerspectiveCamera();
  const targets = [null, { isXRRenderTarget: true, texture: { colorSpace: 'srgb-linear' } }, { isXRRenderTarget: true, texture: { colorSpace: 'srgb' } }, { texture: { colorSpace: 'srgb' } }];
  return { backgrounds, textures, pmrem, scenes, items, camera, targets };
}

function makeSide(native, env) {
  const world = buildWorld();
  const { gl, calls } = createFakeGL();
  const extensions = fakeExtensions(gl);
  const out = [];
  const ids = new Map();
  const id = (o) => {
    if (o === null || o === undefined) return String(o);
    if (!ids.has(o)) {
      ids.set(o, ids.size);
      if (typeof o.addEventListener === 'function') o.addEventListener('dispose', () => out.push('dispose ' + ids.get(o)));
    }
    return '#' + ids.get(o);
  };
  let target = null;
  const renderer = {
    toneMapping: 0, outputColorSpace: 'srgb', autoClear: true, autoClearColor: true, autoClearDepth: true, autoClearStencil: true,
    blend: 'opaque',
    xr: { getEnvironmentBlendMode: () => renderer.blend },
    getRenderTarget: () => target,
    clear: (c, d, s) => out.push(`clear ${c} ${d} ${s}`)
  };
  const environments = {
    get(t, usePMREM) {
      out.push(`env ${id(t)} ${usePMREM}`);
      if (env.envMode === 1 && usePMREM) return world.pmrem;
      if (env.envMode === 2 && t.isCubeTexture && usePMREM) return null;
      return t;
    }
  };
  let bg, list, state;
  if (native) {
    const o = W.bgNew(gl, extensions, renderer, environments, env.alpha, env.premultiplied);
    bg = o.background; state = o.state;
    list = { l: W.rlNew(), init() { W.rlInit(this.l); }, push(...a) { W.rlPush(this.l, ...a, world.camera); }, finish() { W.rlFinish(this.l); }, sort() { W.rlSort(this.l, null, null); }, order() { return W.rlOrder(this.l); }, arg() { return this.l; } };
  } else {
    state = new WebGLState(gl, extensions);
    const info = new WebGLInfo(gl);
    const attributes = new WebGLAttributes(gl);
    const bindingStates = new WebGLBindingStates(gl, attributes);
    const geometries = new WebGLGeometries(gl, attributes, info, bindingStates);
    const objects = new WebGLObjects(gl, geometries, attributes, bindingStates, info);
    bg = new WebGLBackground(renderer, environments, state, objects, env.alpha, env.premultiplied);
    const l = new WebGLRenderLists().get(world.scenes[0], 0);
    list = { init() { l.init(); }, push(...a) { l.push(...a, world.camera); }, finish() { l.finish(); }, sort() { l.sort(null, null); }, order() { return [l.opaque, l.transmissive, l.transparent].map((k) => k.map((it) => [it.object, it.geometry, it.material, it.group, it.z])); }, arg() { return l; } };
  }
  calls.length = 0;
  return { world, bg, list, renderer, calls, out, id, setTarget: (t) => { target = t; }, state };
}

function value(v, id) {
  if (v === null || v === undefined || typeof v !== 'object') return n6(v);
  if (v.isTexture) return id(v);
  if (v.elements) return Array.from(v.elements, n6).join(',');
  if (v.isColor) return [v.r, v.g, v.b].map(n6).join(',');
  return JSON.stringify(v);
}

function meshSnapshot(side, mesh) {
  const { id, world, renderer } = side;
  const g = mesh.geometry, m = mesh.material;
  const attrs = Object.keys(g.attributes).map((k) => `${k}:${g.attributes[k].count}:${Array.from(g.attributes[k].array, n6).join(',')}`).join(' ');
  const u = Object.keys(m.uniforms).map((k) => `${k}=${value(m.uniforms[k].value, id)}`).join(' ');
  world.camera.position.set(num(5), num(5), num(5)); world.camera.updateMatrixWorld();
  mesh.onBeforeRender(renderer, world.scenes[0], world.camera);
  return `mesh ${id(mesh)} ${mesh.type} ${id(g)} ${g.type} idx${g.index?.count} ${attrs} ${id(m)} ${m.type} ${m.name} side${m.side} dt${m.depthTest} dw${m.depthWrite} fog${m.fog} ao${m.allowOverride} tm${m.toneMapped} v${m.version} ${u} envMap=${id(m.envMap)} map=${id(m.map)} layers${mesh.layers.mask} mw=${Array.from(mesh.matrixWorld.elements, n6).join(',')} vs=${glsl(m.vertexShader)} fs=${glsl(m.fragmentShader)}`;
}

function script(n) {
  const steps = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.22) steps.push({ op: 'render', s: int(3) });
    else if (u < 0.45) steps.push({ op: 'add', s: int(3), k: int(8), p: Array.from({ length: 8 }, () => [int(12), num(10)]) });
    else if (u < 0.52) steps.push({ op: 'setClearColor', c: pick([0xff8800, '#123456', 'red', 'color', 0]), a: pick([undefined, 0, 0.5, 1]) });
    else if (u < 0.56) steps.push({ op: 'setClearAlpha', a: pick([0, 0.25, 1]) });
    else if (u < 0.6) steps.push({ op: 'get' });
    else if (u < 0.7) steps.push({ op: 'scene', s: int(3), k: int(5), b: int(9), v: num(3) });
    else if (u < 0.76) steps.push({ op: 'texture', t: int(6), k: int(3) });
    else if (u < 0.9) steps.push({ op: 'renderer', k: int(6), v: rnd() });
    else if (u < 0.95) steps.push({ op: 'frame' });
    else steps.push({ op: 'dispose' });
  }
  return steps;
}

function run(side, steps) {
  const { world, bg, list, renderer, out, id } = side;
  const res = [];
  for (const s of steps) {
    let r = '';
    try {
      switch (s.op) {
        case 'render': bg.render(world.scenes[s.s]); break;
        case 'add': {
          list.init();
          for (let i = 0; i < s.k; i++) { const o = world.items[s.p[i][0]]; list.push(o, o.geometry, o.material, 0, s.p[i][1], null); }
          list.finish(); list.sort();
          bg.addToRenderList(list.arg(), world.scenes[s.s]);
          const rows = list.order();
          r = ' -> ' + rows.map((k) => k.map((row) => row.map((x) => typeof x === 'number' ? n6(x) : id(x)).join('/')).join(',')).join(' ; ');
          for (const k of rows) for (const row of k) if (row[0].material?.name?.startsWith('Background')) r += ' ; ' + meshSnapshot(side, row[0]);
          break;
        }
        case 'setClearColor': bg.setClearColor(s.c === 'color' ? new Color(0.2, 0.4, 0.6) : s.c, s.a); break;
        case 'setClearAlpha': bg.setClearAlpha(s.a); break;
        case 'get': { const c = bg.getClearColor(); r = ` -> ${id(c)} ${c.isColor} ${[c.r, c.g, c.b].map(n6)} ${bg.getClearAlpha()}`; break; }
        case 'scene': {
          const sc = world.scenes[s.s];
          [() => { sc.background = world.backgrounds[s.b]; }, () => { sc.backgroundBlurriness = s.v > 0 ? 0.3 : 0; }, () => { sc.backgroundIntensity = s.v; },
            () => { sc.backgroundRotation?.set(s.v, -s.v, s.v * 0.5); }, () => { sc.background = world.backgrounds[4 + (s.b % 5)]; }][s.k]();
          break;
        }
        case 'texture': {
          const t = world.textures[s.t];
          [() => { t.needsUpdate = true; }, () => { t.colorSpace = t.colorSpace === 'srgb' ? 'srgb-linear' : 'srgb'; }, () => { t.matrixAutoUpdate = !t.matrixAutoUpdate; t.offset.x += 0.25; }][s.k]();
          break;
        }
        case 'renderer': {
          [() => { renderer.toneMapping = Math.floor(s.v * 8); }, () => { renderer.autoClear = s.v < 0.7; renderer.autoClearColor = s.v < 0.5; renderer.autoClearStencil = s.v > 0.3; },
            () => { renderer.outputColorSpace = s.v < 0.5 ? 'srgb' : 'srgb-linear'; }, () => { side.setTarget(world.targets[Math.floor(s.v * 4)]); },
            () => { renderer.blend = pick(['opaque', 'additive', 'alpha-blend']); }, () => { side.state.buffers.depth.setMask(false); side.state.buffers.color.setMask(false); }][s.k]();
          break;
        }
        case 'frame': break;
        case 'dispose': bg.dispose(); break;
      }
    } catch (e) { r = ' throw ' + e.constructor.name + ': ' + e.message; }
    res.push(`${s.op}${r} | ${side.calls.splice(0).join(' ')} | ${out.splice(0).join(' ; ')}`);
  }
  return res;
}

let lines = 0, meshes = 0, glCalls = 0, throws = 0, clears = 0;
let master = 0x1b873593;
for (let c = 0; c < N; c++) {
  seed = master; const caseSeed = (Math.floor(rnd() * 0xffffffff) | 1) >>> 0; master = seed;
  seed = caseSeed;
  const env = { envMode: int(3), alpha: pick([true, false, 1]), premultiplied: rnd() < 0.5 };
  const stepSeed = seed;
  const steps = script(4 + int(30));
  seed = stepSeed;
  const up = run(makeSide(false, env), steps);
  seed = stepSeed;
  const ours = run(makeSide(true, env), steps);
  for (let i = 0; i < up.length; i++) {
    if (up[i] !== ours[i]) {
      console.log(`case ${c} step ${i} (${steps[i].op}) differs`);
      const a = up[i].split(/ \| | ; /), b = ours[i].split(/ \| | ; /);
      for (let k = 0; k < Math.max(a.length, b.length); k++) if (a[k] !== b[k]) { console.log('upstream: ' + a[k]); console.log('threelil: ' + b[k]); break; }
      process.exit(1);
    }
    lines++;
    meshes += (up[i].match(/ mesh #/g) || []).length;
    glCalls += up[i].split(' | ')[1].split(') ').filter(Boolean).length;
    clears += (up[i].match(/clear /g) || []).length;
    if (up[i].includes(' throw ')) throws++;
  }
}
console.log(`webgl Background: ${lines} steps identical over ${N} cases (${meshes} background meshes, ${clears} clears, ${glCalls} GL calls, ${throws} throws)`);
