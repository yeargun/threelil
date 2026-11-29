// WebXRController and WebXRDepthSensing: upstream (vendor/three/src/renderers/webxr) vs the native
// Controller.lil / DepthSensing.lil of the test/webgl internal build. Each side uses its own classes (the groups,
// meshes, materials and textures are built inside the module under test).
//
// Controller part: random scripts over get{Hand,TargetRay,Grip}Space (in random order, some never), connect /
// disconnect with no source, a controller source or a hand source (joint names from the XRHand list, some cases
// missing the pinch joints, which throws as upstream), update with visible / visible-blurred sessions, poses
// present / null / with and without velocities, joint poses null or with radius, pinch distances around both
// thresholds, grip.eventsEnabled toggles, dispatchEvent of custom events, listener reassignment of fields
// (pinching, eventsEnabled, linearVelocity).
// Depth part: init with equal / different near and far, repeated init, getMesh before / after init with random
// viewports, reset, getDepthTexture.
//
// Compared after every step: listener logs (type, target role, own keys in order, data identity, handedness),
// throws (constructor name), and a snapshot of every group (uuid, type, visible, matrixAutoUpdate, own expando
// keys in order, matrix / position / quaternion / scale, velocities, joints with radius and visibility, children),
// the mesh (uuids, geometry parameters, material uniforms and GLSL byte for byte), the texture and near / far.
import { WebXRController } from '../../vendor/three/src/renderers/webxr/WebXRController.js';
import { WebXRDepthSensing } from '../../vendor/three/src/renderers/webxr/WebXRDepthSensing.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 400);
let events = 0;
const kinds = {};

let seed = 7;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];
const n6 = (v) => Object.is(v, -0) ? '-0' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(15)) : String(v);
const realRandom = Math.random;
const seedRandom = (s) => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; };

const JOINTS = ['wrist', 'thumb-metacarpal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip'];

// Upstream controller, and ours behind the same method names.
const upCtl = () => new WebXRController();
const lilCtl = () => {
  const c = W.xrcNew();
  return {
    getHandSpace: () => W.xrcHand(c), getTargetRaySpace: () => W.xrcRay(c), getGripSpace: () => W.xrcGrip(c),
    dispatchEvent(e) { W.xrcEvent(c, e); return this; }, connect(s) { W.xrcOn(c, s); return this; },
    disconnect(s) { W.xrcOff(c, s); return this; }, update(s, f, r) { W.xrcStep(c, s, f, r); return this; },
  };
};
const upDepth = () => { const d = new WebXRDepthSensing(); return { init: (a, b) => d.init(a, b), getMesh: (c) => d.getMesh(c), reset: () => d.reset(), tex: () => d.getDepthTexture(), state: () => [d.texture, d.mesh, d.depthNear, d.depthFar] }; };
const lilDepth = () => { const d = W.xrdNew(); return { init: (a, b) => W.xrdStart(d, a, b), getMesh: (c) => W.xrdMesh(d, c), reset: () => W.xrdClear(d), tex: () => W.xrdState(d)[0], state: () => W.xrdState(d) }; };

// Plans are data: each side builds its own XR doubles from the same plan.
function randMatrix() {
  // a rigid transform with a random rotation (unit quaternion) and translation, column-major
  let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1, w = rnd() * 2 - 1;
  const l = Math.hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
  const tx = rnd() * 4 - 2, ty = rnd() * 4 - 2, tz = rnd() * 4 - 2;
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, tx, ty, tz, 1];
}
const vel = () => rnd() < 0.5 ? null : { x: rnd() - 0.5, y: rnd() - 0.5, z: rnd() - 0.5, w: 0 };
const randPose = () => rnd() < 0.2 ? null : { matrix: randMatrix(), linearVelocity: vel(), angularVelocity: vel() };
function pinchMatrices() {
  // index tip and thumb tip around the thresholds (0.015 / 0.025)
  const d = pick([0.0, 0.01, 0.015, 0.0150001, 0.02, 0.025, 0.0250001, 0.03, 0.1]);
  const base = randMatrix();
  if (rnd() < 0.5) base[12] = base[13] = base[14] = 0; // exact distances at the thresholds
  const other = base.slice(); other[12] += d;
  return [base, other];
}
function randSourcePlan(kinds) {
  const kind = pick(kinds);
  if (kind === 'none') return null;
  const p = { handedness: pick(['left', 'right', 'none']), targetRay: randPose(), grip: rnd() < 0.3 ? 'nospace' : randPose() };
  if (kind === 'hand') {
    p.joints = JOINTS.filter((j) => !j.includes('tip') || rnd() < 0.7);
    if (rnd() < 0.9) for (const j of ['index-finger-tip', 'thumb-tip']) if (!p.joints.includes(j)) p.joints.push(j);
    const [a, b] = pinchMatrices();
    p.jointPoses = p.joints.map((j) => j === 'index-finger-tip' ? { matrix: a, radius: rnd() } : j === 'thumb-tip' ? { matrix: b, radius: rnd() } : rnd() < 0.2 ? null : { matrix: randMatrix(), radius: rnd() });
  }
  return p;
}

function buildSide(make) {
  const sources = new Map(); // plan -> source
  const source = (p) => {
    if (p === null) return null;
    if (sources.has(p)) return sources.get(p);
    const s = { handedness: p.handedness, targetRaySpace: { space: 'ray' }, gripSpace: p.grip === 'nospace' ? null : { space: 'grip' } };
    if (p.joints) s.hand = new Map(p.joints.map((j) => [j, { jointName: j }]));
    sources.set(p, s);
    return s;
  };
  const frame = (p, visibility) => ({
    session: { visibilityState: visibility },
    getPose(space) { const pose = space.space === 'ray' ? p.targetRay : p.grip; return pose === null || pose === 'nospace' ? null : { transform: { matrix: pose.matrix.slice() }, linearVelocity: pose.linearVelocity && { ...pose.linearVelocity }, angularVelocity: pose.angularVelocity && { ...pose.angularVelocity } }; },
    getJointPose(joint) { const i = p.joints.indexOf(joint.jointName); const jp = p.jointPoses[i]; return jp === null ? null : { transform: { matrix: jp.matrix.slice() }, radius: jp.radius }; },
  });
  return { ctl: make(), source, frame };
}

function snapGroup(g, role, reg) {
  if (g === null || g === undefined) return role + ' ' + String(g);
  const own = Object.keys(g).filter((k) => !['parent', 'children', 'matrix', 'matrixWorld', 'up', 'layers', 'userData', 'animations', '_listeners'].includes(k));
  const v = (x) => x && typeof x === 'object' ? (x.isVector3 ? 'v3(' + [x.x, x.y, x.z].map(n6) + ')' : JSON.stringify(x)) : n6(x);
  const parts = [role, reg(g), g.uuid, g.type, g.constructor.name, own.join('|'), g.visible, g.matrixAutoUpdate, g.matrixWorldNeedsUpdate,
    g.matrix.elements.map(n6).join('/'), g.position.toArray().map(n6).join('/'), g.quaternion.toArray().map(n6).join('/'), g.scale.toArray().map(n6).join('/'),
    v(g.hasLinearVelocity), v(g.linearVelocity), v(g.hasAngularVelocity), v(g.angularVelocity), v(g.eventsEnabled), v(g.jointRadius), JSON.stringify(g.inputState),
    'children ' + g.children.map((c) => reg(c)).join(','), 'parent ' + (g.parent ? reg(g.parent) : 'null')];
  if (g.joints) parts.push('joints ' + Object.keys(g.joints).map((k) => k + '=' + snapGroup(g.joints[k], 'j', reg)).join(';'));
  return parts.join(' ');
}

function runControllerCase(c) {
  const plans = [];
  for (let i = 0; i < 4; i++) plans.push(randSourcePlan(c === 0 ? ['none'] : ['none', 'ctl', 'ctl', 'hand', 'hand']));
  const script = [];
  const steps = 6 + int(24);
  for (let i = 0; i < steps; i++) {
    const op = pick(['hand', 'ray', 'grip', 'connect', 'disconnect', 'update', 'update', 'update', 'update', 'listen', 'listen', 'listen', 'event', 'edit', 'replan']);
    script.push({ op, plan: int(plans.length), vis: rnd() < 0.15 ? 'visible-blurred' : 'visible', which: int(3), kind: pick(['move', 'move', 'pinchstart', 'pinchstart', 'pinchend', 'pinchend', 'pinchend', 'connected', 'disconnected', 'gripUpdated', 'custom']), edit: int(4), val: rnd() < 0.5, re: randSourcePlan(['ctl', 'hand']) });
  }
  const sideRun = (make, randomSeed) => {
    seedRandom(randomSeed);
    const side = buildSide(make);
    const seen = [];
    const reg = (x) => { let i = seen.indexOf(x); if (i < 0) i = seen.push(x) - 1; return '#' + i; };
    const out = [];
    const log = [];
    const roleOf = (t) => t === side.rayG ? 'ray' : t === side.gripG ? 'grip' : t === side.handG ? 'hand' : t === null ? 'null' : reg(t);
    const localPlans = plans.slice();
    for (const s of script) {
      let r;
      try {
        const src = side.source(localPlans[s.plan]);
        switch (s.op) {
          case 'hand': side.handG = side.ctl.getHandSpace(); r = reg(side.handG); break;
          case 'ray': side.rayG = side.ctl.getTargetRaySpace(); r = reg(side.rayG); break;
          case 'grip': side.gripG = side.ctl.getGripSpace(); r = reg(side.gripG); break;
          case 'connect': r = side.ctl.connect(src) === side.ctl; break;
          case 'disconnect': r = side.ctl.disconnect(src) === side.ctl; break;
          case 'update': r = src === null ? side.ctl.update(src, { session: { visibilityState: s.vis } }, {}) === side.ctl : side.ctl.update(src, side.frame(localPlans[s.plan], s.vis), {}) === side.ctl; break;
          case 'listen': {
            const g = [side.handG, side.rayG, side.gripG][s.which];
            if (g) g.addEventListener(s.kind, (e) => (make === upCtl && (events++, kinds[e.type] = (kinds[e.type] ?? 0) + 1), log.push([e.type, roleOf(e.target), Object.keys(e).join('|'), e.data === undefined ? 'nodata' : e.data === null ? 'null' : 'src', e.handedness, e.target === g].join(' '))));
            break;
          }
          case 'event': { const e = { type: s.kind, data: s.val }; r = side.ctl.dispatchEvent(e) === side.ctl; r += ' ' + Object.keys(e).join('|') + ' ' + e.target; break; }
          case 'edit': {
            if (s.edit === 0 && side.handG) side.handG.inputState.pinching = s.val;
            if (s.edit === 1 && side.gripG) side.gripG.eventsEnabled = s.val;
            if (s.edit === 2 && side.rayG) side.rayG.linearVelocity = side.rayG.linearVelocity.clone().set(9, 9, 9);
            if (s.edit === 3 && side.handG) side.handG.inputState = { pinching: s.val ? 1 : 0 };
            break;
          }
          case 'replan': localPlans[s.plan] = s.re; break;
        }
      } catch (e) { r = 'throw ' + e.constructor.name; }
      out.push(s.op + ' ' + r + ' | ' + log.splice(0).join(' ; ') + ' | ' + [['hand', side.handG], ['ray', side.rayG], ['grip', side.gripG]].map(([n, g]) => snapGroup(g, n, reg)).join(' || '));
    }
    return out;
  };
  const rs = (realRandom() * 2 ** 31) | 0;
  return [sideRun(upCtl, rs), sideRun(lilCtl, rs)];
}

function snapMesh(m, reg) {
  if (m === null || m === undefined) return String(m);
  const mat = m.material, g = m.geometry;
  const u = Object.keys(mat.uniforms).map((k) => k + '=' + (mat.uniforms[k].value?.isTexture ? 'tex ' + reg(mat.uniforms[k].value) : n6(mat.uniforms[k].value))).join(';');
  return ['mesh', reg(m), m.uuid, m.type, g.uuid, g.type, JSON.stringify(g.parameters), g.attributes.position.array.join(','), mat.uuid, mat.type, mat.constructor.name, u, JSON.stringify(mat.vertexShader), JSON.stringify(mat.fragmentShader), Object.keys(mat.uniforms).join('|')].join(' ');
}
function snapTex(t, reg) { return t === null || t === undefined ? String(t) : ['tex', reg(t), t.uuid, t.constructor.name, t.isExternalTexture, t.sourceTexture?.name].join(' '); }

function runDepthCase() {
  const script = [];
  for (let i = 0, n = 3 + int(10); i < n; i++) {
    const near = pick([0.1, 0.5, 1]), far = pick([10, 100, 1000]);
    script.push({ op: pick(['init', 'init', 'mesh', 'mesh', 'reset', 'tex']), dn: near, df: far, rn: rnd() < 0.5 ? near : pick([0.1, 0.5]), rf: rnd() < 0.5 ? far : pick([10, 100]), vz: pick([512, 1024, 1832.5]), vw: pick([512, 1920]) });
  }
  const sideRun = (make, randomSeed) => {
    seedRandom(randomSeed);
    const d = make();
    const seen = [];
    const reg = (x) => { let i = seen.indexOf(x); if (i < 0) i = seen.push(x) - 1; return '#' + i; };
    const out = [];
    for (const s of script) {
      let r;
      try {
        if (s.op === 'init') d.init({ texture: { name: 'gl-' + s.dn }, depthNear: s.dn, depthFar: s.df }, { depthNear: s.rn, depthFar: s.rf });
        if (s.op === 'mesh') r = snapMesh(d.getMesh({ cameras: [{ viewport: { x: 0, y: 0, z: s.vz, w: s.vw } }] }), reg);
        if (s.op === 'reset') d.reset();
        if (s.op === 'tex') r = snapTex(d.tex(), reg);
      } catch (e) { r = 'throw ' + e.constructor.name; }
      const [t, m, near, far] = d.state();
      out.push([s.op, r, snapTex(t, reg), m === null ? 'null' : reg(m), n6(near), n6(far)].join(' '));
    }
    return out;
  };
  const rs = (realRandom() * 2 ** 31) | 0;
  return [sideRun(upDepth, rs), sideRun(lilDepth, rs)];
}

let steps = 0, throws = 0, poses = 0, meshes = 0, fail = 0;
for (let c = 0; c < N && fail < 3; c++) {
  const pairs = [runControllerCase(c), runDepthCase()];
  for (const [a, b] of pairs) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      steps++;
      if (a[i]?.includes('throw ')) throws++;
      if (a[i]?.startsWith('mesh mesh')) meshes++;
      if (a[i]?.startsWith('update true')) poses++;
      if (a[i] !== b[i]) {
        fail++;
        console.error(`case ${c} step ${i} differs\n up: ${a[i]}\nlil: ${b[i]}`);
        break;
      }
    }
  }
}
Math.random = realRandom;
if (fail) { console.error(`webgl-WebXR: ${fail} differing cases`); process.exit(1); }
console.log(`webgl-WebXR: ${N} cases, ${steps} steps identical (${poses} updates, ${events} events ${JSON.stringify(kinds)}, ${meshes} depth meshes, ${throws} throws)`);
