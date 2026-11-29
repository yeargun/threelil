// PMREMGenerator (public: upstream src vs threelil dist) and WebGLEnvironments (upstream vs the native
// Environments.lil of the test/webgl internal build), both driven through a recording renderer double.
//
// PMREM part: each case builds the same world on each side from that side's own classes (equirect textures of
// several widths and mappings, cube textures with sized / nested / empty images, cube render-target textures,
// scenes with and without a background) and replays one script: new generator, fromScene (sigma, near, far,
// size / position options), fromEquirectangular / fromCubemap (with no, null or a previous target), the two
// compile calls, dispose, lodToRoughness, renderer flag edits, null inputs (throws).
// Environments part: upstream textures on both sides (they are user objects): get(texture, usePMREM) over null,
// non-textures, UV / equirect / cube / incomplete cube / cube and equirect render-target textures / PMREM
// textures, texture dispose, needsPMREMUpdate, image edits, environments dispose.
//
// Compared after every step: return values (identity by first appearance, render-target size, viewport, texture
// name / flags / mipmaps / type / colour space / filters / mapping / pmremVersion), throws, and the renderer
// calls: setRenderTarget (target, face, mip), render (mesh material name / type / side / blending / depth flags /
// uniform values / token-normalised GLSL / uuid, geometry parameters, camera projection and world matrix, the
// target's viewport and texture flags, clear and XR flags), compile, getClearColor, clearDepth, dispose events.
// The GLSL is compared token-normalised: threelil ships the private materials' GLSL without comments and
// token-separating whitespace.
import * as core from '../../vendor/three/src/Three.Core.js';
import { PMREMGenerator } from '../../vendor/three/src/extras/PMREMGenerator.js';
import { WebGLCubeRenderTarget } from '../../vendor/three/src/renderers/WebGLCubeRenderTarget.js';
import { WebGLRenderTarget } from '../../vendor/three/src/renderers/WebGLRenderTarget.js';
import * as lil from '../../dist/three.module.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

const UPSTREAM = process.env.UPSTREAM_MODULE ? await import(process.env.UPSTREAM_MODULE) : {};
const { WebGLEnvironments } = await import(process.env.UPSTREAM_ENV_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLEnvironments.js');
const up = { ...core, PMREMGenerator, WebGLCubeRenderTarget, WebGLRenderTarget, ...UPSTREAM };
const PART = process.env.PART ?? 'all'; // 'pmrem' skips the environments part (and the internal build)
const W = PART === 'pmrem' ? null : await loadWebGLInternal();
const N = Number(process.env.CASES || 300);

let seed = 1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];
const n6 = (v) => Object.is(v, -0) ? '-0' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(12)) : String(v);
const glsl = (s) => String(s).replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').replace(/ ?([^\w. ]) ?/g, '$1').trim();

// Math.random drives uuids: both sides start each case from the same seed.
const realRandom = Math.random;
const seedRandom = (s) => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; };

function makeSide(ctx) {
  const seen = [], log = [];
  const reg = (x) => {
    if (x === null || x === undefined || typeof x !== 'object') return String(x);
    let i = seen.indexOf(x);
    if (i < 0) {
      i = seen.push(x) - 1;
      if (typeof x.addEventListener === 'function' && (x.isMaterial || x.isRenderTarget || x.isTexture || x.isBufferGeometry)) {
        x.addEventListener('dispose', () => log.push(`dispose #${i}`));
      }
    }
    return '#' + i;
  };
  const texSnap = (t) => t === null || t === undefined || typeof t !== 'object' ? String(t) : [reg(t), t.uuid, t.name, t.isPMREMTexture, t.isRenderTargetTexture, t.isCubeTexture,
    JSON.stringify(t.mipmaps), t.type, t.colorSpace, t.minFilter, t.magFilter, t.generateMipmaps, t.mipmapsAutoUpdate, t.mapping, t.pmremVersion, t.version].join(',');
  const rtSnap = (t) => t === null || t === undefined ? String(t) : [reg(t), t.width, t.height, t.depthBuffer, t.viewport?.toArray().join('/'), t.isWebGLCubeRenderTarget, texSnap(t.texture)].join(',');
  const camSnap = (c) => [c.type, n6(c.fov), n6(c.aspect), n6(c.near), n6(c.far), c.up.toArray().map(n6).join('/'), c.matrixWorld.elements.map(n6).join('/'), c.layers.mask].join(',');
  const val = (v) => v === null || v === undefined ? String(v) : v.isTexture ? 'tex ' + reg(v) : typeof v === 'object' ? JSON.stringify(v) : n6(v);
  const meshSnap = (m) => {
    const mat = m.material;
    const g = m.geometry;
    const u = mat ? Object.keys(mat.uniforms ?? {}).map((k) => k + '=' + val(mat.uniforms[k].value)).join(';') : '';
    return `mesh ${reg(m)} ${m.uuid} geo ${reg(g)} ${g.type} ${JSON.stringify(g.parameters)} mat ${reg(mat)} ${mat && [mat.uuid, mat.name, mat.type, mat.side, mat.blending, mat.depthTest, mat.depthWrite, mat.version, u, glsl(mat.vertexShader), glsl(mat.fragmentShader)].join(',')}`;
  };
  let rt = null, face = 0, mip = 0;
  const renderer = {
    isWebGLRenderer: true, coordinateSystem: 2000,
    autoClear: ctx.ac, autoClearColor: ctx.acc, autoClearDepth: true, autoClearStencil: ctx.acs,
    xr: { enabled: ctx.xr },
    state: { buffers: { depth: { getReversed: () => ctx.rev } } },
    getRenderTarget: () => rt, getActiveCubeFace: () => face, getActiveMipmapLevel: () => mip,
    setRenderTarget(t, f = 0, m = 0) { rt = t; face = f; mip = m; log.push(`set ${reg(t)} ${f} ${m}`); },
    clearDepth() { log.push('clearDepth'); },
    getClearColor(c) { log.push('getClearColor'); return c.setRGB(0.25, 0.5, 0.75); },
    render(scene, camera) {
      const s = scene.isMesh ? meshSnap(scene) : `scene ${reg(scene)} bg ${scene.background?.isColor ? 'color ' + [scene.background.r, scene.background.g, scene.background.b].map(n6) : reg(scene.background)}`;
      log.push(`render ${s} cam ${camSnap(camera)} rt ${rtSnap(rt)} clear ${renderer.autoClear}${renderer.autoClearColor}${renderer.autoClearDepth}${renderer.autoClearStencil} xr ${renderer.xr.enabled}`);
    },
    compile(object, camera) { log.push(`compile ${meshSnap(object)} cam ${camSnap(camera)}`); },
  };
  return { seen, log, reg, renderer, texSnap, rtSnap };
}

// ---------- PMREMGenerator ----------

function pmremWorld(L) {
  const equi = [64, 300, 1024, 4096, 2050].map((w, i) => {
    const t = new L.Texture();
    t.image = { width: w, height: w / 2 };
    t.mapping = [L.EquirectangularReflectionMapping, L.EquirectangularRefractionMapping, L.UVMapping][i % 3];
    return t;
  });
  const img = (w) => ({ width: w, height: w });
  const cubes = [
    new L.CubeTexture([img(128), img(128), img(128), img(128), img(128), img(128)]),
    new L.CubeTexture([img(512)]),
    new L.CubeTexture([]),
    new L.CubeTexture([{ width: 0, image: { width: 1024 } }]),
  ];
  cubes[1].mapping = L.CubeRefractionMapping;
  const rts = [new L.WebGLCubeRenderTarget(256), new L.WebGLCubeRenderTarget(700)];
  const scenes = [new L.Scene(), new L.Scene()];
  scenes[1].background = new L.Color(0.1, 0.2, 0.3);
  return { textures: [...equi, ...cubes, rts[0].texture, rts[1].texture], scenes, positions: [new L.Vector3(1, 2, 3), new L.Vector3(-4, 0, 0.5)] };
}

function pmremScript(n) {
  const steps = [];
  for (let i = 0; i < n; i++) {
    const k = rnd();
    if (k < 0.08) steps.push({ op: 'new' });
    else if (k < 0.3) steps.push({ op: 'fromScene', s: int(2), sigma: pick([undefined, 0, 0.02, 0.5, 4, -1]), near: pick([undefined, 0.5]), far: pick([undefined, 50]),
      o: int(7), p: int(2) });
    else if (k < 0.55) steps.push({ op: 'fromEquirectangular', t: int(11), r: int(3) });
    else if (k < 0.75) steps.push({ op: 'fromCubemap', t: int(11), r: int(3) });
    else if (k < 0.8) steps.push({ op: 'compileCubemapShader' });
    else if (k < 0.85) steps.push({ op: 'compileEquirectangularShader' });
    else if (k < 0.89) steps.push({ op: 'dispose' });
    else if (k < 0.93) steps.push({ op: 'lod', a: pick([0, 1, 2, 5, 3.5]), b: pick([0, 5, 6, -1]) });
    else if (k < 0.97) steps.push({ op: 'flags', v: rnd() });
    else steps.push({ op: 'null', k: int(2) });
  }
  return steps;
}

function pmremRun(L, steps, ctx, rseed) {
  seedRandom(rseed);
  const side = makeSide(ctx);
  const world = pmremWorld(L);
  const results = [];
  const out = [];
  let gen = new L.PMREMGenerator(side.renderer);
  for (const s of steps) {
    let r = '';
    try {
      switch (s.op) {
        case 'new': gen = new L.PMREMGenerator(side.renderer); break;
        case 'fromScene': {
          const opt = [undefined, {}, { size: 64 }, { size: 300 }, { size: 512 }, { position: world.positions[s.p] }, { size: 1000, position: world.positions[s.p] }][s.o];
          const res = s.sigma === undefined ? gen.fromScene(world.scenes[s.s]) : gen.fromScene(world.scenes[s.s], s.sigma, s.near, s.far, opt);
          results.push(res); r = side.rtSnap(res); break;
        }
        case 'fromEquirectangular': case 'fromCubemap': {
          const target = s.r === 0 || results.length === 0 ? undefined : s.r === 1 ? null : results[results.length - 1];
          const res = gen[s.op](world.textures[s.t], target);
          results.push(res); r = side.rtSnap(res); break;
        }
        case 'compileCubemapShader': case 'compileEquirectangularShader': case 'dispose': r = String(gen[s.op]()); break;
        case 'lod': r = n6(L.PMREMGenerator.lodToRoughness(s.a, s.b)); break;
        case 'flags': side.renderer.autoClear = s.v < 0.5; side.renderer.autoClearColor = s.v < 0.3; side.renderer.autoClearStencil = s.v > 0.6; side.renderer.xr.enabled = s.v > 0.8; break;
        case 'null': r = side.rtSnap(s.k === 0 ? gen.fromEquirectangular(null) : gen.fromCubemap(undefined)); break;
      }
    } catch (e) { r = 'throw ' + e.constructor.name + ': ' + e.message; }
    out.push(`${s.op} -> ${r} | ${side.log.splice(0).join(' ; ')}`);
  }
  Math.random = realRandom;
  return out;
}

// ---------- WebGLEnvironments ----------

function envWorld() {
  const L = up;
  const img = (w) => ({ width: w, height: w });
  const t = [];
  t.push(null, undefined, { mapping: L.EquirectangularReflectionMapping });
  const uv = new L.Texture(); uv.image = { width: 8, height: 8 }; t.push(uv);
  for (const [m, h] of [[L.EquirectangularReflectionMapping, 128], [L.EquirectangularRefractionMapping, 64], [L.EquirectangularReflectionMapping, 0], [L.EquirectangularReflectionMapping, null]]) {
    const e = new L.Texture(); e.image = h === null ? null : { width: h * 2, height: h }; e.mapping = m; t.push(e);
  }
  const full = new L.CubeTexture([img(64), img(64), img(64), img(64), img(64), img(64)]); t.push(full);
  const part = new L.CubeTexture([img(64), img(64), undefined, img(64)]); t.push(part);
  const five = new L.CubeTexture([img(64), img(64), img(64), undefined, img(64), img(64)]); t.push(five);
  const refr = new L.CubeTexture([img(32), img(32), img(32), img(32), img(32), img(32)], L.CubeRefractionMapping); t.push(refr);
  const crt = new WebGLCubeRenderTarget(128); t.push(crt.texture);
  const ert = new WebGLRenderTarget(256, 128); ert.texture.mapping = L.EquirectangularReflectionMapping; t.push(ert.texture);
  const pm = new L.Texture(); pm.isPMREMTexture = true; pm.mapping = L.CubeReflectionMapping; t.push(pm);
  return t;
}

const PICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 13, 14, 14, 9, 10];
function envScript(n) {
  const steps = [];
  for (let i = 0; i < n; i++) {
    const k = rnd();
    if (k < 0.6) steps.push({ op: "get", t: pick(PICKS), p: pick([true, false, undefined, 1]) });
    else if (k < 0.72) steps.push({ op: 'textureDispose', t: pick(PICKS.slice(3)) });
    else if (k < 0.84) steps.push({ op: 'pmremUpdate', t: pick(PICKS.slice(3)) });
    else if (k < 0.92) steps.push({ op: 'image', t: pick(PICKS.slice(3)), h: pick([0, 32, 256]) });
    else steps.push({ op: 'dispose' });
  }
  return steps;
}

function envRun(native, steps, ctx, rseed) {
  seedRandom(rseed);
  const side = makeSide(ctx);
  const world = envWorld();
  for (const x of world) side.reg(x);
  const env = native ? W.envNew(side.renderer) : WebGLEnvironments(side.renderer);
  const out = [];
  for (const s of steps) {
    let r = '';
    try {
      const t = world[s.t];
      switch (s.op) {
        case 'get': { const res = s.p === undefined ? env.get(t) : env.get(t, s.p); r = side.texSnap(res); break; }
        case 'textureDispose': t.dispose(); break;
        case 'pmremUpdate': t.needsPMREMUpdate = true; break;
        case 'image': if (t.image && !Array.isArray(t.image)) t.image.height = s.h; break;
        case 'dispose': env.dispose(); break;
      }
    } catch (e) { r = 'throw ' + e.constructor.name + ': ' + e.message; }
    out.push(`${s.op} -> ${r} | ${side.log.splice(0).join(' ; ')}`);
  }
  Math.random = realRandom;
  return out;
}

// ---------- driver ----------

let lines = 0, renders = 0, targets = 0, throws = 0, envLines = 0, envRenders = 0;
const compare = (title, c, steps, a, b) => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      console.log(`${title} case ${c} step ${i} (${steps[i].op}) differs`);
      const x = a[i].split(' ; '), y = b[i].split(' ; ');
      for (let k = 0; k < Math.max(x.length, y.length); k++) if (x[k] !== y[k]) { console.log('upstream: ' + x[k]); console.log('threelil: ' + y[k]); break; }
      process.exit(1);
    }
  }
};
let master = 0x2545f491;
for (let c = 0; c < N; c++) {
  seed = master; const caseSeed = (Math.floor(rnd() * 0xffffffff) | 1) >>> 0; master = seed;
  seed = caseSeed;
  const ctx = { ac: rnd() < 0.5, acc: rnd() < 0.7, acs: rnd() < 0.5, xr: rnd() < 0.2, rev: rnd() < 0.3 };
  const rseed = (int(0xfffffff) | 1);
  const steps = pmremScript(3 + int(10));
  const a = pmremRun(up, steps, ctx, rseed), b = pmremRun(lil, steps, ctx, rseed);
  compare('PMREMGenerator', c, steps, a, b);
  for (const l of a) { lines++; renders += (l.match(/ ; render |\| render /g) || []).length; if (l.includes(' -> throw ')) throws++; if (/^from\w+ -> #/.test(l)) targets++; }
  if (PART === 'pmrem') continue;
  const esteps = envScript(4 + int(20));
  const ea = envRun(false, esteps, ctx, rseed), eb = envRun(true, esteps, ctx, rseed);
  compare('WebGLEnvironments', c, esteps, ea, eb);
  for (const l of ea) { envLines++; envRenders += (l.match(/render /g) || []).length; }
}
console.log(`webgl Environments: PMREMGenerator ${lines} steps identical (${targets} PMREMs, ${renders} renders, ${throws} throws); environments ${envLines} steps identical (${envRenders} renders) over ${N} cases`);

// Public shape of PMREMGenerator: constructor arity, public prototype methods (name, arity), the static.
const pub = (C) => Object.getOwnPropertyNames(C.prototype).filter((k) => !k.startsWith('_')).sort().map((k) => `${k}/${C.prototype[k].length}/${C.prototype[k].name}`).join(' ');
const stat = (C) => [C.name, C.length, typeof C.lodToRoughness, C.lodToRoughness.name, C.lodToRoughness.length, Object.keys(C).join(','),
  JSON.stringify(Object.getOwnPropertyDescriptor(C, 'lodToRoughness'), (k, v) => typeof v === 'function' ? 'fn' : v)].join(' ');
for (const [a, b, what] of [[pub(up.PMREMGenerator), pub(lil.PMREMGenerator), 'prototype'], [stat(up.PMREMGenerator), stat(lil.PMREMGenerator), 'statics']]) {
  if (a !== b) { console.log(`PMREMGenerator ${what} differs\nupstream: ${a}\nthreelil: ${b}`); process.exit(1); }
}
class Sub extends lil.PMREMGenerator { constructor(r) { super(r); this.tag = 1; } dispose() { this.disposed = true; super.dispose(); } }
const sub = new Sub(makeSide({ xr: false }).renderer);
sub.dispose();
if (!(sub instanceof lil.PMREMGenerator) || sub.tag !== 1 || sub.disposed !== true) { console.log('PMREMGenerator subclass broken'); process.exit(1); }
console.log('PMREMGenerator shape: prototype, statics and a plain-JS subclass equal');
