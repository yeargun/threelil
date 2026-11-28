// Upstream's WebGLUniforms vs threelil's native Uniforms.lil (test/webgl internal build), on the fake WebGL2
// context with random programs (active uniforms of every GL type: scalars, vectors, matrices, samplers, pure
// arrays, structs and arrays of structs, nested), random `material.uniforms`-shaped values and random upload
// scripts (upload of the full sequence and of seqWithValue lists, root setValue / setOptional, value edits,
// needsUpdate false, texture-unit resets).
//
// Compared: the public tree (`seq` order, ids with their JS type, `map` keys, leaf `type`/`size`), seqWithValue
// results, the *effective* GL uniform state after every step (last value per location, numbers via ToNumber),
// every texture binding the textures object receives (texture, unit, fallback texture class and its
// compareFunction/version), and thrown error types. The GL call stream itself is not compared (brief: internal):
// ours skips or repeats some redundant uniform calls where upstream's untyped cache differs from the typed one.
import { WebGLUniforms } from '../../vendor/three/src/renderers/webgl/WebGLUniforms.js';
import { createFakeGL, GL, FakeObject } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();

let seed = 0x51f0a3c7;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);

const T = GL;
const FLOATS = [T.FLOAT, T.FLOAT_VEC2, T.FLOAT_VEC3, T.FLOAT_VEC4];
const INTS = [T.INT, T.BOOL, T.INT_VEC2, T.BOOL_VEC2, T.INT_VEC3, T.BOOL_VEC3, T.INT_VEC4, T.BOOL_VEC4];
const UINTS = [T.UNSIGNED_INT, T.UNSIGNED_INT_VEC2, T.UNSIGNED_INT_VEC3, T.UNSIGNED_INT_VEC4];
const MATS = [T.FLOAT_MAT2, T.FLOAT_MAT3, T.FLOAT_MAT4];
const SAMPLERS = [T.SAMPLER_2D, 0x8d66, T.INT_SAMPLER_2D, T.UNSIGNED_INT_SAMPLER_2D, T.SAMPLER_2D_SHADOW, T.SAMPLER_3D, T.INT_SAMPLER_3D,
  T.UNSIGNED_INT_SAMPLER_3D, T.SAMPLER_CUBE, T.INT_SAMPLER_CUBE, T.UNSIGNED_INT_SAMPLER_CUBE, T.SAMPLER_CUBE_SHADOW, T.SAMPLER_2D_ARRAY,
  T.INT_SAMPLER_2D_ARRAY, T.UNSIGNED_INT_SAMPLER_2D_ARRAY, T.SAMPLER_2D_ARRAY_SHADOW];
const ALL = [...FLOATS, ...FLOATS, ...INTS, ...UINTS, ...MATS, ...MATS, ...SAMPLERS];
const COUNT = new Map([[T.FLOAT, 1], [T.FLOAT_VEC2, 2], [T.FLOAT_VEC3, 3], [T.FLOAT_VEC4, 4], [T.INT, 1], [T.BOOL, 1], [T.INT_VEC2, 2], [T.BOOL_VEC2, 2],
  [T.INT_VEC3, 3], [T.BOOL_VEC3, 3], [T.INT_VEC4, 4], [T.BOOL_VEC4, 4], [T.UNSIGNED_INT, 1], [T.UNSIGNED_INT_VEC2, 2], [T.UNSIGNED_INT_VEC3, 3],
  [T.UNSIGNED_INT_VEC4, 4], [T.FLOAT_MAT2, 4], [T.FLOAT_MAT3, 9], [T.FLOAT_MAT4, 16]]);
const isSampler = (t) => SAMPLERS.includes(t);
const isMat = (t) => MATS.includes(t);

// --- program specs: a tree of named nodes, flattened to GL's active-uniform names

let nameId = 0;
function node(depth) {
  const u = rnd();
  if (depth < 2 && u < 0.18) { // struct
    const members = [];
    for (let i = 0, n = 1 + int(3); i < n; i++) members.push(node(depth + 1));
    return { kind: 'struct', name: 's' + (nameId++), members };
  }
  if (depth < 2 && u < 0.26) { // array of structs
    const members = [];
    for (let i = 0, n = 1 + int(3); i < n; i++) members.push(node(depth + 1));
    return { kind: 'structArray', name: 'sa' + (nameId++), length: 1 + int(3), members };
  }
  const type = pick(ALL);
  if (u < 0.45) return { kind: 'array', name: 'a' + (nameId++), type, size: 1 + int(5) };
  return { kind: 'single', name: 'u' + (nameId++), type };
}
function flattenNames(n, prefix, out) {
  if (n.kind === 'single') out.push({ name: prefix + n.name, type: n.type, size: 1 });
  else if (n.kind === 'array') out.push({ name: prefix + n.name + '[0]', type: n.type, size: n.size });
  else if (n.kind === 'struct') for (const m of n.members) flattenNames(m, prefix + n.name + '.', out);
  else for (let i = 0; i < n.length; i++) for (const m of n.members) flattenNames(m, prefix + n.name + '[' + i + '].', out);
}
function programSpec() {
  nameId = 0;
  const nodes = [];
  for (let i = 0, n = int(10); i < n; i++) nodes.push(node(0));
  const infos = [];
  for (const n of nodes) flattenNames(n, '', infos);
  // GL may list members in any order
  for (let i = infos.length - 1; i > 0; i--) if (rnd() < 0.3) { const j = int(i + 1); [infos[i], infos[j]] = [infos[j], infos[i]]; }
  return { nodes, infos };
}

// --- values

const TEXTURES = ['texA', 'texB', 'texC', 'texD'].map((t) => ({ __tag: t }));
const num = () => pick([0, 1, -1, 0.5, 2, 3.25, -0, NaN, true, false, 7]);
function leafValue(type, size, array) {
  const r = rnd();
  if (isSampler(type)) {
    if (array) { const a = []; for (let i = 0, n = rnd() < 0.8 ? size : int(size + 2); i < n; i++) a.push(rnd() < 0.25 ? pick([null, undefined, 0]) : pick(TEXTURES)); return a; }
    return rnd() < 0.3 ? pick([null, undefined, 0, false]) : pick(TEXTURES);
  }
  const c = COUNT.get(type);
  if (array) {
    if (c === 1) return pick([() => Array.from({ length: size }, num), () => new Float32Array(size).map(() => int(5)), () => new Int32Array(size).map(() => int(5))])();
    if (r < 0.5 && !(INTS.includes(type) || UINTS.includes(type))) { // array of objects with toArray
      const a = [];
      for (let i = 0; i < size; i++) { const vals = Array.from({ length: c }, () => int(9)); a.push({ toArray(arr, off) { for (let k = 0; k < c; k++) arr[off + k] = vals[k]; } }); }
      return a;
    }
    return new Float32Array(size * c).map(() => int(9) - 4);
  }
  if (c === 1) return rnd() < 0.08 ? undefined : num();
  if (isMat(type)) return rnd() < 0.5 ? { elements: Array.from({ length: c }, () => int(5)) } : (rnd() < 0.5 ? new Float32Array(c).map(() => int(5)) : Array.from({ length: c }, () => int(5)));
  // Booleans in a float vector are not generated: the typed cache holds them as 1/0, so `false` then `-0`
  // leaves +0 in GL where upstream re-sends -0 (docs/design/webgl.md §6). Int/bool vectors get them.
  const comp = FLOATS.includes(type) ? () => pick([0, 1, -1, 0.5, 2, 3.25, -0, NaN, 7]) : num;
  if (r < 0.45) { const o = {}; ['x', 'y', 'z', 'w'].slice(0, c).forEach((k) => (o[k] = comp())); return o; }
  if (r < 0.6 && c === 3) return { r: comp(), g: comp(), b: comp() };
  return rnd() < 0.5 ? new Float32Array(c).map(() => int(4)) : Array.from({ length: c + (rnd() < 0.1 ? 1 : 0) }, () => int(4));
}
function nodeValue(n) {
  if (n.kind === 'single') return leafValue(n.type, 1, false);
  if (n.kind === 'array') return leafValue(n.type, n.size, true);
  if (n.kind === 'struct') { const o = {}; for (const m of n.members) o[m.name] = nodeValue(m); return o; }
  const a = []; for (let i = 0; i < n.length; i++) { const o = {}; for (const m of n.members) o[m.name] = nodeValue(m); a.push(o); } return a;
}

// --- one run: fake context + uniform tracker + textures mock

function makeGL(prog) {
  const { gl } = createFakeGL();
  const program = gl.createProgram();
  const locs = prog.infos.map((_, i) => new FakeObject('Location', i + 1));
  gl.getProgramParameter = (p, pname) => (pname === GL.ACTIVE_UNIFORMS ? prog.infos.length : true);
  gl.getActiveUniform = (p, i) => ({ name: prog.infos[i].name, type: prog.infos[i].type, size: prog.infos[i].size });
  gl.getUniformLocation = (p, name) => locs[prog.infos.findIndex((x) => x.name === name)];
  const state = new Map();
  for (const m of Object.keys(gl)) {
    if (!/^uniform/.test(m) || typeof gl[m] !== 'function' || m.startsWith('uniformBlock')) continue;
    gl[m] = (loc, ...args) => {
      // as real WebGL: a `*v` call needs a non-empty array or typed array (TypeError / INVALID_VALUE otherwise:
      // nothing changes)
      if (m.endsWith('v')) { const x = args[args.length - 1]; if (!(Array.isArray(x) || ArrayBuffer.isView(x)) || x.length === 0) return; }
      const vals = [];
      if (m.startsWith('uniformMatrix')) { if (args[0] !== false) vals.push('transpose!'); for (const x of Array.from(args[1])) vals.push(+x); }
      else if (m.endsWith('v')) for (const x of Array.from(args[0])) vals.push(+x);
      else for (const x of args) vals.push(+x);
      // GL stores ints: -0 and 0 are the same int uniform value
      if (/^uniform\d(u?i)v?$/.test(m)) for (let i = 0; i < vals.length; i++) if (Object.is(vals[i], -0)) vals[i] = 0;
      if (process.env.DEBUG_LOC === String(loc)) console.log('  ', globalThis.__which, m, JSON.stringify(args.map((x) => (ArrayBuffer.isView(x) ? Array.from(x) : x))));
      state.set(String(loc), m.replace(/v$/, '').replace(/^uniform(Matrix)?\d/, '') + ':' + vals.map((v) => (Object.is(v, -0) ? '-0' : String(v))).join(','));
    };
  }
  return { gl, program, state };
}
function texturesMock(log) {
  let unit = 0;
  const tag = (t) => (t && t.__tag) || (t ? 'empty:' + t.constructor.name + ':' + t.compareFunction + ':' + t.version : String(t));
  return {
    reset() { unit = 0; },
    allocateTextureUnit() { return unit++; },
    setTexture2D(t, u) { log.push('2d ' + tag(t) + ' ' + u); },
    setTexture3D(t, u) { log.push('3d ' + tag(t) + ' ' + u); },
    setTextureCube(t, u) { log.push('cube ' + tag(t) + ' ' + u); },
    setTexture2DArray(t, u) { log.push('2da ' + tag(t) + ' ' + u); },
  };
}
function shape(container) {
  const leaf = (u) => (u.seq ? '{' + shape(u) + '}' : ':' + u.type + (u.size !== undefined ? 'x' + u.size : ''));
  return container.seq.map((u) => typeof u.id + ' ' + u.id + leaf(u)).join(';') + ' | ' + Object.keys(container.map).join(',');
}

const impl = {
  upstream: { create: (gl, p) => new WebGLUniforms(gl, p), upload: (gl, seq, v, t) => WebGLUniforms.upload(gl, seq, v, t), withValue: (seq, v) => WebGLUniforms.seqWithValue(seq, v) },
  ours: { create: (gl, p) => W.uniNew(gl, p), upload: (gl, seq, v, t) => W.uniUpload(gl, seq, v, t), withValue: (seq, v) => W.uniWithValue(seq, v) },
};

function script(prog, nSteps) {
  // values: material.uniforms-shaped, deterministic from the seed (built per run from the same draws)
  const steps = [];
  const names = prog.nodes.map((n) => n.name);
  const init = prog.nodes.map((n) => [n.name, nodeValue(n), rnd() < 0.1 ? false : rnd() < 0.2 ? true : undefined]);
  steps.push({ op: 'init', init });
  for (let s = 0; s < nSteps; s++) {
    const u = rnd();
    if (u < 0.35) steps.push({ op: 'upload', filtered: rnd() < 0.4, reset: rnd() < 0.7 });
    else if (u < 0.65 && prog.nodes.length) { const n = pick(prog.nodes); steps.push({ op: 'edit', name: n.name, value: rnd() < 0.15 ? null : nodeValue(n), nu: rnd() < 0.15 ? false : rnd() < 0.3 ? true : undefined }); }
    else if (u < 0.8 && prog.nodes.length) { const n = pick(prog.nodes); steps.push({ op: 'setValue', name: rnd() < 0.1 ? 'nope' : n.name, value: nodeValue(n), reset: rnd() < 0.5 }); }
    else if (u < 0.88 && prog.nodes.length) { const n = pick(prog.nodes); steps.push({ op: 'setOptional', name: rnd() < 0.2 ? 'nope' : n.name, value: rnd() < 0.2 ? undefined : nodeValue(n) }); }
    else if (u < 0.94) steps.push({ op: 'tweak', pick: rnd(), key: int(4), value: pick([0, 1, -1, 0.5, 2, 3.25, 7]) });
    else steps.push({ op: 'withValue', drop: names.filter(() => rnd() < 0.3) });
  }
  return steps;
}

// Values contain functions/objects shared between both runs: they are never mutated by the implementations.
// Each run works on its own copy of the step values (tweak mutates them in place); objects with `toArray`
// and textures are immutable and shared.
function clone(v) {
  if (v === null || typeof v !== 'object' || v.__tag || typeof v.toArray === 'function') return v;
  if (ArrayBuffer.isView(v)) return v.slice();
  if (Array.isArray(v)) return v.map(clone);
  const o = {}; for (const k of Object.keys(v)) o[k] = clone(v[k]); return o;
}
// The vector-shaped objects reachable from `values`, in key order.
function vectors(v, out) {
  if (v === null || typeof v !== 'object' || v.__tag || ArrayBuffer.isView(v) || typeof v.toArray === 'function') return out;
  if (!Array.isArray(v) && ('x' in v || 'r' in v)) { out.push(v); return out; }
  for (const k of Object.keys(v)) vectors(v[k], out);
  return out;
}
function run(which, prog, steps0) {
  const steps = clone(steps0);
  const I = impl[which];
  globalThis.__which = which;
  const { gl, program, state } = makeGL(prog);
  const log = [];
  const textures = texturesMock(log);
  const out = [];
  let root;
  try { root = I.create(gl, program); } catch (e) { return ['create threw ' + e.constructor.name]; }
  out.push('shape ' + shape(root));
  const values = {};
  const snap = () => [...state.entries()].sort().map((e) => e.join('=')).join(' ') + ' || ' + log.splice(0).join(';');
  for (const st of steps) {
    let r = '';
    try {
      if (st.op === 'init') for (const [n, v, nu] of st.init) values[n] = nu === undefined ? { value: v } : { value: v, needsUpdate: nu };
      else if (st.op === 'edit') { if (st.value === null) delete values[st.name]; else values[st.name] = st.nu === undefined ? { value: st.value } : { value: st.value, needsUpdate: st.nu }; }
      else if (st.op === 'upload') {
        if (st.reset) textures.reset();
        const seq = st.filtered ? I.withValue(root.seq, values) : root.seq;
        I.upload(gl, seq, values, textures);
      } else if (st.op === 'setValue') { if (st.reset) textures.reset(); root.setValue(gl, st.name, st.value, textures); }
      else if (st.op === 'setOptional') { const o = Object.create({ inherited: 1 }); if (st.value !== undefined) o[st.name] = st.value; root.setOptional(gl, o, st.name); }
      else if (st.op === 'tweak') { const vs = vectors(values, []); if (vs.length) { const o = vs[Math.floor(st.pick * vs.length)]; const keys = Object.keys(o); o[keys[st.key % keys.length]] = st.value; } }
      else if (st.op === 'withValue') { const v = Object.assign({}, values); for (const d of st.drop) delete v[d]; r = I.withValue(root.seq, v).map((u) => String(u.id)).join(','); }
    } catch (e) { r = 'threw ' + e.constructor.name; }
    out.push(st.op + ' ' + r + ' ' + snap());
  }
  return out;
}

const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };
const N = Number(process.env.CASES || 500);
let steps = 0, uniforms = 0, writes = 0;
for (let c = 0; c < N; c++) {
  const prog = programSpec();
  const s0 = seed;
  const st = script(prog, 5 + int(40));
  const a = run('upstream', prog, st);
  const b = run('ours', prog, st);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) fail(`case ${c} (seed ${s0}) step ${i} ${JSON.stringify(st[i - 1]?.op)}:\n  upstream ${String(a[i]).slice(0, 600)}\n  threelil ${String(b[i]).slice(0, 600)}\n  infos ${JSON.stringify(prog.infos).slice(0, 600)}`);
  steps += st.length; uniforms += prog.infos.length;
  for (const line of a) writes += (line.match(/=/g) || []).length;
}
console.log(`webgl-Uniforms: ${N} programs, ${uniforms} active uniforms, ${steps} steps, ${writes} location states compared, identical`);
