// WebXRManager: upstream (vendor/three/src/renderers/webxr/WebXRManager.js, with its own controller, depth
// sensing, cameras and render targets) vs the native Manager.lil of the test/webgl internal build (`renderer.xr`
// = W.xrmNew(renderer, gl)). The renderer, gl, XR session, frames, layers and bindings are recording doubles
// built per side from the same plan; user cameras and parents are upstream objects on both sides.
//
// Random scripts over every public method: get{Controller,ControllerGrip,Hand} with holes, setFramebufferScale
// Factor / setReferenceSpaceType (before and while presenting: warnings), set/getReferenceSpace, setSession
// (XRWebGLLayer path, projection-layer path, xrCompatible or not, depth/stencil/antialias combinations, awaited or
// interleaved with a synchronous call, null, a second session), inputsourceschange (added/removed, more sources
// than controllers), select/squeeze events for known and unknown sources, animation frames (null pose, 1-3 views,
// view-count changes, depth sensing gpu-optimized or not with valid / invalid depth data, camera access,
// detected planes, controller poses), updateCamera with and without a parent, depth near/far changes,
// perspective and orthographic user cameras, foveation with and without fixedFoveation on the layer, session end,
// getDepthSensingMesh, getCameraTexture.
//
// Compared after every step: the recording log (renderer, session, layer and binding calls with arguments, xr
// and controller-group events with own keys, warnings, throws by constructor), the xr object's own keys and
// flags, cameraXR and its sub-cameras (uuid, matrices, viewport, near/far, layer masks), the user camera
// (matrices, decomposed transform, fov, zoom), every group handed out (visibility, matrix, velocities), the XR
// render target (size, options, depth texture, uuids) and every returned value.
import { WebXRManager } from '../../vendor/three/src/renderers/webxr/WebXRManager.js';
import { PerspectiveCamera } from '../../vendor/three/src/cameras/PerspectiveCamera.js';
import { OrthographicCamera } from '../../vendor/three/src/cameras/OrthographicCamera.js';
import { Group } from '../../vendor/three/src/objects/Group.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 300);

let seed = 11;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];
const n6 = (v) => Object.is(v, -0) ? '-0' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(15)) : String(v);
const realRandom = Math.random;
const seedRandom = (s) => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; };

function randMatrix() {
  let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1, w = rnd() * 2 - 1;
  const l = Math.hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
  const tx = rnd() * 4 - 2, ty = rnd() * 4 - 2, tz = rnd() * 4 - 2;
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, tx, ty, tz, 1];
}
function randProjection() {
  const f = 0.5 + rnd() * 2, a = 0.5 + rnd(), n = 0.05 + rnd() * 0.2, fa = 10 + rnd() * 100;
  return [f / a, 0, 0, 0, 0, f, 0, 0, rnd() * 0.1, rnd() * 0.1, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0];
}

// ---------- plans: data only, each side builds its doubles from them
function planCase() {
  const env = { binding: rnd() < 0.7, layers: rnd() < 0.5, xrLayer: true };
  const attrs = { xrCompatible: rnd() < 0.5, antialias: rnd() < 0.5, depth: rnd() < 0.7, stencil: rnd() < 0.5 };
  const sources = [];
  for (let i = 0; i < 1 + int(6); i++) sources.push({ tag: 'src' + i, handedness: pick(['left', 'right', 'none']), grip: rnd() < 0.6 });
  const ops = [];
  const nOps = 10 + int(30);
  if (rnd() < 0.8) ops.push({ op: 'getController', index: int(3) }, { op: 'setSession', session: 's0', await: true });
  for (let i = 0; i < nOps; i++) {
    const r = rnd();
    if (r < 0.12) ops.push({ op: pick(['getController', 'getControllerGrip', 'getHand']), index: int(4) });
    else if (r < 0.17) ops.push({ op: 'setSession', session: 's' + int(2), await: rnd() < 0.7 });
    else if (r < 0.19) ops.push({ op: 'setSessionNull' });
    else if (r < 0.32) ops.push({ op: 'frame', plan: planFrame(sources) });
    else if (r < 0.40) ops.push({ op: 'sources', added: sources.filter(() => rnd() < 0.4).map((s) => s.tag), removed: sources.filter(() => rnd() < 0.3).map((s) => s.tag) });
    else if (r < 0.46) ops.push({ op: 'event', type: pick(['select', 'selectstart', 'selectend', 'squeeze', 'squeezestart', 'squeezeend']), source: pick(sources).tag, pose: rnd() < 0.7 ? randMatrix() : null });
    else if (r < 0.55) ops.push({ op: 'updateCamera', zoom: pick([1, 2, 0.5]), fov: pick([50, 70]), persp: rnd() < 0.8, parent: rnd() < 0.5 ? randMatrix() : null, near: pick([0.1, 0.1, 0.5]), far: pick([1000, 1000, 50]), mask: int(16), pm: randProjection() });
    else if (r < 0.58) ops.push({ op: 'end' });
    else if (r < 0.62) ops.push({ op: pick(['setFramebufferScaleFactor', 'setFoveation']), value: pick([0, 0.5, 1, 2]) });
    else if (r < 0.64) ops.push({ op: 'setReferenceSpaceType', value: pick(['local', 'local-floor', 'viewer']) });
    else if (r < 0.66) ops.push({ op: 'setReferenceSpace', value: rnd() < 0.5 ? 'custom' : null });
    else if (r < 0.69) ops.push({ op: 'setAnimationLoop', on: rnd() < 0.7 });
    else if (r < 0.72) ops.push({ op: 'depthMesh' });
    else if (r < 0.74) ops.push({ op: 'enabled', value: rnd() < 0.5 });
    else if (r < 0.77) ops.push({ op: 'show', index: int(8) });
    else ops.push({ op: pick(['getReferenceSpace', 'getBaseLayer', 'getBinding', 'getFrame', 'getSession', 'getEnvironmentBlendMode', 'getDepthTexture', 'getCamera', 'getFoveation', 'hasDepthSensing', 'getCameraTexture', 'dispose']) });
  }
  const sessions = {};
  for (const s of ['s0', 's1']) sessions[s] = {
    features: rnd() < 0.2 ? null : ['local', ...(rnd() < 0.5 ? ['depth-sensing'] : []), ...(rnd() < 0.4 ? ['camera-access'] : [])],
    depthUsage: pick(['gpu-optimized', 'cpu-optimized']), blend: pick(['opaque', 'additive', 'alpha-blend']),
    fbw: 1000 + int(1000), fbh: 800 + int(600), ignoreDepth: rnd() < 0.5, fixedFov: rnd() < 0.5,
    near: pick([0.1, 0.2]), far: pick([1000, 500]),
  };
  return { env, attrs, sources, ops, sessions };
}

function planFrame(sources) {
  if (rnd() < 0.1) return { pose: null, planes: rnd() < 0.3, poses: {} };
  const views = [];
  const nv = pick([1, 2, 2, 2, 3]);
  for (let i = 0; i < nv; i++) views.push({ m: randMatrix(), p: randProjection(), vp: [int(500), int(100), 100 + int(800), 100 + int(800)], camera: rnd() < 0.5 ? 'cam' + int(2) : null });
  const poses = {};
  for (const s of sources) { poses[s.tag + 'ray'] = rnd() < 0.8 ? randMatrix() : null; poses[s.tag + 'grip'] = rnd() < 0.6 ? randMatrix() : null; }
  return { pose: { views }, planes: rnd() < 0.2, poses, depth: rnd() < 0.6 ? { valid: rnd() < 0.8, tex: rnd() < 0.9, near: pick([0.1, 0.3, 0]), far: pick([1000, 20, 0]) } : null, time: int(100000) };
}

// ---------- serialisation
const seen = new Map();
function role(o) { if (!seen.has(o)) seen.set(o, '#' + seen.size); return seen.get(o); }
function ser(v, d = 0) {
  if (v === null || v === undefined || typeof v !== 'object' && typeof v !== 'function') return typeof v === 'number' ? n6(v) : typeof v === 'string' ? JSON.stringify(v) : String(v);
  if (typeof v === 'function') return 'fn';
  if (v.__tag) return v.__tag;
  if (d > 3) return '…';
  if (Array.isArray(v)) return '[' + v.map((x) => ser(x, d + 1)).join(',') + ']';
  if (v.isMatrix4 || v.isVector2 || v.isVector3 || v.isVector4 || v.isQuaternion) return (v.elements ?? v.toArray()).map(n6).join(' ');
  if (v.isCamera) return camSer(v, d);
  if (v.isObject3D) return `${v.type}:${v.uuid} vis=${v.visible} m=${ser(v.matrix)} lv=${v.hasLinearVelocity}/${ser(v.linearVelocity)} av=${v.hasAngularVelocity}/${ser(v.angularVelocity)} keys=${Object.keys(v).filter((k) => !/^(uuid|id|parent|children|up|position|rotation|quaternion|scale|matrix|matrixWorld|layers|userData|animations)$/.test(k) && k[0] !== '_').join('|')} ch=${v.children.length}`;
  if (v.isWebGLRenderTarget) return `RT ${v.width}x${v.height} s=${v.samples} xr=${v.isXRRenderTarget} sb=${v.stencilBuffer} db=${v.depthBuffer} rd=${v.resolveDepthBuffer} rs=${v.resolveStencilBuffer} tex=${ser(v.texture, d + 1)} dt=${ser(v.depthTexture, d + 1)}`;
  if (v.isTexture) return `T:${v.uuid} f=${v.format} t=${v.type} cs=${v.colorSpace} ext=${v.isExternalTexture} src=${ser(v.sourceTexture, d + 1)} img=${v.image ? ser(v.image.width) + 'x' + ser(v.image.height) : '-'} mag=${v.magFilter} min=${v.minFilter} flip=${v.flipY}`;
  return '{' + Object.keys(v).map((k) => k + ':' + ser(v[k], d + 1)).join(',') + '}';
}
function camSer(c, d) {
  const base = `${c.type}:${c.uuid} m=${ser(c.matrix)} mw=${ser(c.matrixWorld)} mwi=${ser(c.matrixWorldInverse)} p=${ser(c.projectionMatrix)} pi=${ser(c.projectionMatrixInverse)} pos=${ser(c.position)} q=${ser(c.quaternion)} s=${ser(c.scale)} n=${n6(c.near)} f=${n6(c.far)} fov=${n6(c.fov)} zoom=${n6(c.zoom)} mask=${c.layers.mask} vp=${c.viewport ? ser(c.viewport) : '-'}`;
  return c.isArrayCamera && d < 2 ? base + ' cams=[' + c.cameras.map((x) => camSer(x, d + 1)).join(';') + ']' : base;
}

// ---------- one side
async function runSide(lib, plan, caseSeed) {
  const log = [];
  const L = (...a) => log.push(a.map((x) => typeof x === 'string' ? x : ser(x)).join(' '));
  seen.clear();
  const tag = (o, t) => Object.defineProperty(o, '__tag', { value: t, enumerable: false });
  // globals
  const env = plan.env;
  delete globalThis.XRWebGLBinding; delete globalThis.XRWebGLLayer;
  if (env.binding) {
    class XRWebGLBinding {
      constructor(session, gl) { L('new XRWebGLBinding', session, gl); tag(this, 'binding'); }
      getViewSubImage(layer, view) { L('getViewSubImage', layer, view); return { viewport: view.__vp, colorTexture: tag({}, 'color' + view.__i), depthStencilTexture: tag({}, 'ds' + view.__i) }; }
      getDepthInformation(view) { L('getDepthInformation', view); const p = curFrame?.__plan.depth; return p ? { isValid: p.valid, texture: p.tex ? tag({}, 'depthTex') : null, depthNear: p.near, depthFar: p.far } : null; }
      getCameraImage(camera) { L('getCameraImage', camera); return tag({}, 'img:' + camera.__tag); }
    }
    if (env.layers) XRWebGLBinding.prototype.createProjectionLayer = function (init) {
      L('createProjectionLayer', init);
      const s = curSession.__plan;
      const layer = tag({ textureWidth: s.fbw, textureHeight: s.fbh, ignoreDepthValues: s.ignoreDepth }, 'projLayer');
      if (s.fixedFov) layer.fixedFoveation = 0;
      return layer;
    };
    globalThis.XRWebGLBinding = XRWebGLBinding;
  }
  if (env.xrLayer) globalThis.XRWebGLLayer = class XRWebGLLayer {
    constructor(session, gl, init) {
      L('new XRWebGLLayer', session, gl, init); tag(this, 'baseLayer');
      const s = session.__plan; this.framebufferWidth = s.fbw; this.framebufferHeight = s.fbh; this.ignoreDepthValues = s.ignoreDepth; this.framebuffer = tag({}, 'fb');
      if (s.fixedFov) this.fixedFoveation = 0;
    }
    getViewport(view) { L('getViewport', view); return view.__vp; }
  };
  let curSession = null, curFrame = null;
  // renderer and gl doubles
  const gl = tag({ DEPTH24_STENCIL8: 35056, DEPTH_COMPONENT24: 33190, RGBA8: 32856,
    getContextAttributes: () => ({ ...plan.attrs }), makeXRCompatible: () => { L('makeXRCompatible'); return Promise.resolve(); } }, 'gl');
  let rt = tag({}, 'initialRT');
  const renderer = tag({
    outputColorSpace: 'srgb', state: { unbindTexture: () => L('unbindTexture') },
    getRenderTarget: () => { L('getRenderTarget'); return rt; }, setRenderTarget: (t) => { rt = t; L('setRenderTarget', t); },
    getPixelRatio: () => 2, setPixelRatio: (r) => L('setPixelRatio', r), getSize: (v) => { L('getSize'); return v.set(640, 480); },
    setSize: (w, h, s) => L('setSize', w, h, s), setRenderTargetFramebuffer: (t, fb) => L('setRTFramebuffer', t, fb),
    setRenderTargetTextures: (t, c, ds) => L('setRTTextures', t, c, ds),
  }, 'renderer');
  seedRandom(caseSeed);
  const xr = lib === 'up' ? new WebXRManager(renderer, gl) : W.xrmNew(renderer, gl);
  for (const t of ['sessionstart', 'sessionend', 'planesdetected']) xr.addEventListener(t, (e) => L('xr event', t, Object.keys(e).join('|'), e.data));
  // sessions
  const sessions = {};
  const makeSession = (name) => {
    const p = plan.sessions[name];
    const listeners = {};
    let raf = 0;
    const s = tag({
      __plan: p, enabledFeatures: p.features, depthUsage: p.depthUsage, environmentBlendMode: p.blend, renderState: { depthNear: p.near, depthFar: p.far },
      addEventListener: (t, f) => { L('session add', t); (listeners[t] ??= []).push(f); },
      removeEventListener: (t, f) => { L('session remove', t); const a = listeners[t] ?? []; const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); },
      updateRenderState: (st) => L('updateRenderState', st),
      requestReferenceSpace: (type) => { L('requestReferenceSpace', type); return Promise.resolve(tag({}, 'space:' + type)); },
      requestAnimationFrame: (cb) => { s.__raf = cb; L('rAF'); return ++raf; },
      cancelAnimationFrame: (id) => { s.__raf = null; L('cancelAF', id); },
      visibilityState: 'visible',
    }, name);
    s.__fire = (t, e) => { for (const f of [...(listeners[t] ?? [])]) f(e); };
    return s;
  };
  for (const n of ['s0', 's1']) sessions[n] = makeSession(n);
  const sources = {};
  for (const sp of plan.sources) {
    sources[sp.tag] = tag({ handedness: sp.handedness, targetRaySpace: tag({}, sp.tag + 'ray'), gripSpace: sp.grip ? tag({}, sp.tag + 'grip') : undefined, hand: null }, sp.tag);
  }
  const groups = [];
  const userCams = [];
  const watch = (g) => { if (!groups.includes(g)) { groups.push(g); for (const t of ['connected', 'disconnected', 'select', 'selectstart', 'selectend', 'squeeze', 'squeezestart', 'squeezeend', 'move']) g.addEventListener(t, (e) => L('group event', groups.indexOf(g), t, Object.keys(e).join('|'), e.data)); } };
  const makeFrame = (fp, session) => {
    const f = tag({ __plan: fp, session, detectedPlanes: fp.planes ? [1] : undefined }, 'frame');
    f.getViewerPose = (space) => { L('getViewerPose', space); if (!fp.pose) return null; return { views: fp.pose.views.map((v, i) => tag({ __i: i, __vp: { x: v.vp[0], y: v.vp[1], width: v.vp[2], height: v.vp[3] }, transform: { matrix: v.m }, projectionMatrix: v.p, camera: v.camera ? camObj(v.camera) : undefined }, 'view' + i)) }; };
    f.getPose = (space, ref) => { const m = fp.poses[space.__tag]; return m ? { transform: { matrix: m }, linearVelocity: null, angularVelocity: null } : null; };
    f.getJointPose = () => null;
    return f;
  };
  const xrCams = {};
  const camObj = (n) => xrCams[n] ??= tag({}, n);
  const step = async (o) => {
    switch (o.op) {
      case 'getController': case 'getControllerGrip': case 'getHand': { const g = xr[o.op](o.index); watch(g); L(o.op, o.index, '->', groups.indexOf(g)); break; }
      case 'setSession': {
        const s = sessions[o.session]; curSession = s;
        const p = xr.setSession(s);
        L('setSession returned', typeof p, p instanceof Promise);
        if (!o.await) L('sync getSession', xr.getSession(), xr.isPresenting);
        try { L('setSession resolved', await p); } catch (e) { L('setSession rejected', e.constructor.name, process.env.MSG ? e.message : ''); }
        break;
      }
      case 'setSessionNull': L('setSession(null)', await xr.setSession(null)); break;
      case 'frame': { const s = xr.getSession(); if (s && s.__raf) { const f = makeFrame(o.plan, s); curFrame = f; s.__raf(o.plan.time, f); curFrame = null; } else L('no frame'); break; }
      case 'sources': { const s = xr.getSession(); if (s) s.__fire('inputsourceschange', { added: o.added.map((t) => sources[t]), removed: o.removed.map((t) => sources[t]) }); break; }
      case 'event': { const s = xr.getSession(); if (s) { const f = makeFrame({ poses: { [o.source + 'ray']: o.pose, [o.source + 'grip']: o.pose } }, s); s.__fire(o.type, { type: o.type, inputSource: sources[o.source], frame: f }); } break; }
      case 'updateCamera': {
        const c = o.persp ? new PerspectiveCamera(50, 1.5, o.near, o.far) : new OrthographicCamera(-1, 1, 1, -1, o.near, o.far);
        c.layers.mask = o.mask; c.zoom = o.zoom; if (o.persp) c.fov = o.fov;
        if (o.parent) { const g = new Group(); g.matrix.fromArray(o.parent); g.matrixWorld.fromArray(o.parent); g.add(c); }
        userCams.push(c);
        xr.updateCamera(c);
        L('user camera', c);
        break;
      }
      case 'end': { const s = xr.getSession(); if (s) s.__fire('end', {}); break; }
      case 'setFramebufferScaleFactor': case 'setFoveation': case 'setReferenceSpaceType': L(o.op, xr[o.op](o.value)); break;
      case 'setReferenceSpace': L(o.op, xr.setReferenceSpace(o.value ? tag({}, 'customSpace') : null)); break;
      case 'setAnimationLoop': xr.setAnimationLoop(o.on ? (t, f) => L('loop', t, f, xr.getFrame() === f) : null); break;
      case 'depthMesh': { const m = xr.getDepthSensingMesh(); L('depth mesh', m, m ? m.geometry.uuid + ' ' + m.material.uuid + ' ' + JSON.stringify(m.material.uniforms.depthWidth) + m.material.uniforms.depthHeight.value + (m.material.uniforms.depthColor.value === xr.getDepthTexture()) : ''); break; }
      case 'enabled': xr.enabled = o.value; break;
      case 'show': if (groups.length) groups[o.index % groups.length].visible = true; break;
      case 'getCameraTexture': L(o.op, xr.getCameraTexture(camObj('cam0')), xr.getCameraTexture(camObj('cam1'))); break;
      default: L(o.op, xr[o.op]());
    }
  };
  const origWarn = console.warn;
  console.warn = (...a) => L('warn', a.join(' '));
  try {
    for (const o of plan.ops) {
      try { await step(o); } catch (e) { L('throw', o.op, e.constructor.name, process.env.MSG ? e.message : ''); }
      L('keys', Object.keys(xr).join('|'), xr.enabled, xr.isPresenting, xr.cameraAutoUpdate);
      L('camXR', xr.getCamera());
      L('groups', groups.map((g) => ser(g)).join(' ; '));
      L('base', xr.getBaseLayer(), 'fov', xr.getFoveation(), 'ref', xr.getReferenceSpace(), 'rt', rt, 'camtex', xr.getCameraTexture(camObj('cam0')), xr.getCameraTexture(camObj('cam1')), 'depth', xr.getDepthTexture(), 'ffov', xr.getBaseLayer()?.fixedFoveation, 'users', userCams.slice(-3).map((c) => `${n6(c.fov)} ${n6(c.zoom)} ${ser(c.matrix)}`).join(' ; '));
    }
  } finally { console.warn = origWarn; }
  return log;
}

const kinds = {};
let steps = 0, frames = 0, sessionsStarted = 0, throws = 0;
const fails = [];
for (let c = 0; c < N; c++) {
  const plan = planCase();
  const caseSeed = 1 + c * 7919;
  const a = await runSide('up', plan, caseSeed);
  const b = await runSide('lil', plan, caseSeed);
  steps += plan.ops.length;
  frames += a.filter((l) => l.startsWith('getViewerPose')).length;
  sessionsStarted += a.filter((l) => l.startsWith('xr event sessionstart')).length;
  throws += a.filter((l) => l.startsWith('throw') || l.includes('rejected')).length; for (const l of a) if (l.startsWith('throw') || l.includes('rejected')) kinds[l] = (kinds[l] ?? 0) + 1;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { fails.push({ c, i, up: a[i], lil: b[i], prev: a[i - 1] }); break; }
  if (fails.length > 3) break;
}
Math.random = realRandom;
delete globalThis.XRWebGLBinding; delete globalThis.XRWebGLLayer;
if (fails.length) {
  for (const f of fails) console.log(`case ${f.c} line ${f.i}\n  prev ${f.prev?.slice(0, 400)}\n  up   ${f.up?.slice(0, 1500)}\n  lil  ${f.lil?.slice(0, 1500)}`);
  process.exit(1);
}
console.log(`webgl-WebXRManager: ${N} cases, ${steps} steps identical (${sessionsStarted} sessions started, ${frames} frames, ${throws} throws/rejections)`);
if (process.env.MSG) console.log(kinds);
