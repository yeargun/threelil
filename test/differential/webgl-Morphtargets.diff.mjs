// Upstream's WebGLMorphtargets vs threelil's native Morphtargets.lil (test/webgl internal build).
//
// Each case builds random geometries with morph attributes (position / normal / color in every combination,
// float and normalized integer arrays, itemSize 3 and 4 colours, interleaved targets, different counts per kind)
// and random objects (influences, InstancedMesh with and without morphTexture), then runs a script of
// update(object, geometry, program) calls with edits in between: influences, morphTargetsRelative, adding and
// removing targets (count changes rebuild the texture), geometry.dispose(), small maxTextureSize (texture rows).
//
// Compared after every step: every program.getUniforms().setValue call (name, value: numbers with -0/NaN told
// apart, influences arrays by identity and content, textures by creation label with their image data, type,
// version and dimensions, sizes by x/y), the textures' dispose events, throws.
import { BufferGeometry } from '../../vendor/three/src/core/BufferGeometry.js';
import { BufferAttribute } from '../../vendor/three/src/core/BufferAttribute.js';
import { InterleavedBuffer } from '../../vendor/three/src/core/InterleavedBuffer.js';
import { InterleavedBufferAttribute } from '../../vendor/three/src/core/InterleavedBufferAttribute.js';
import { loadWebGLInternal } from '../webgl/load.mjs';

// UPSTREAM_MODULE swaps in a mutated copy of upstream's module (mutation checks of this test).
const { WebGLMorphtargets } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLMorphtargets.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 600);

let seed = 0x5a17c3e9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const num = () => { const u = rnd(); return u < 0.04 ? 0 : u < 0.06 ? -0 : u < 0.07 ? NaN : rnd() * 4 - 2; };

function attribute(count, itemSize) {
  const u = rnd();
  if (u < 0.15) {
    const a = new Uint8Array(count * itemSize); for (let i = 0; i < a.length; i++) a[i] = int(256);
    return new BufferAttribute(a, itemSize, true);
  }
  if (u < 0.25) {
    const stride = itemSize + int(3);
    const d = new Float32Array(count * stride); for (let i = 0; i < d.length; i++) d[i] = num();
    return new InterleavedBufferAttribute(new InterleavedBuffer(d, stride), itemSize, stride - itemSize);
  }
  const a = new Float32Array(count * itemSize); for (let i = 0; i < a.length; i++) a[i] = num();
  return new BufferAttribute(a, itemSize);
}

function targets(n, count, itemSize) { const a = []; for (let i = 0; i < n; i++) a.push(attribute(count, itemSize)); return a; }

function geometry() {
  const g = new BufferGeometry();
  const count = 1 + int(12);
  if (rnd() < 0.97) g.setAttribute('position', attribute(count, 3));
  const n = int(5);
  const kinds = int(8);
  if (kinds & 1 || rnd() < 0.85) g.morphAttributes.position = targets(n, count, 3);
  // a few cases where the normal or colour list is shorter than the position list (upstream reads undefined)
  if (kinds & 2) g.morphAttributes.normal = targets(rnd() < 0.9 ? n : int(n + 1), count, 3);
  if (kinds & 4) g.morphAttributes.color = targets(rnd() < 0.9 ? n : int(n + 1), count, rnd() < 0.5 ? 3 : 4);
  g.morphTargetsRelative = rnd() < 0.3;
  return g;
}

function influences(n) { const a = []; for (let i = 0; i < n; i++) a.push(num()); return a; }

function build() {
  const geometries = [geometry(), geometry(), geometry()];
  const objects = [];
  for (let i = 0; i < 3; i++) {
    const o = { morphTargetInfluences: influences(int(6)) };
    if (rnd() < 0.25) { o.isInstancedMesh = true; o.morphTexture = rnd() < 0.5 ? null : { isTexture: true, __name: 'morphTex' + i }; }
    objects.push(o);
  }
  return { geometries, objects, extra: targets(3, 16, 3) };
}

function script() {
  const steps = [];
  const n = 3 + int(20);
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.6) steps.push({ op: 'update', o: int(3), g: int(3) });
    else if (u < 0.7) steps.push({ op: 'influences', o: int(3), v: influences(int(6)) });
    else if (u < 0.75) steps.push({ op: 'relative', g: int(3), v: rnd() < 0.5 });
    else if (u < 0.85) steps.push({ op: 'count', g: int(3), add: rnd() < 0.5, kind: ['position', 'normal', 'color'][int(3)] });
    else if (u < 0.92) steps.push({ op: 'dispose', g: int(3) });
    else steps.push({ op: 'instTex', o: int(3), v: rnd() < 0.5 });
  }
  return steps;
}

const n2s = (v) => Object.is(v, -0) ? '-0' : String(v);
function run(create, w, steps, maxTextureSize) {
  const out = [];
  const ids = new Map();
  const label = (x) => { if (!ids.has(x)) ids.set(x, ids.size); return '#' + ids.get(x); };
  const events = [];
  const fmt = (v) => {
    if (v === null || v === undefined) return String(v);
    if (typeof v === 'number') return n2s(v);
    if (Array.isArray(v)) return label(v) + '[' + v.map(n2s) + ']';
    if (v.isDataArrayTexture) {
      if (!ids.has(v)) v.addEventListener('dispose', () => events.push('dispose ' + label(v)));
      const im = v.image;
      return `${label(v)}tex(${im.width}x${im.height}x${im.depth} type=${v.type} v=${v.version} mag=${v.magFilter} min=${v.minFilter} [${Array.from(im.data, n2s)}])`;
    }
    if (v.isTexture) return v.__name;
    if ('x' in v && 'y' in v) return `vec2(${n2s(v.x)},${n2s(v.y)})`;
    return 'obj';
  };
  const textures = { __name: 'textures' };
  const gl = { __name: 'gl' };
  const calls = [];
  const uniforms = { setValue: (g, name, value, tex) => calls.push(`${g === gl}:${name}=${fmt(value)}:${tex === textures}`) };
  const program = { getUniforms: () => uniforms };
  const m = create(gl, { maxTextureSize }, textures);
  for (const s of steps) {
    let r = '';
    try {
      if (s.op === 'update') m.update(w.objects[s.o], w.geometries[s.g], program);
      else if (s.op === 'influences') w.objects[s.o].morphTargetInfluences = s.v.slice();
      else if (s.op === 'relative') w.geometries[s.g].morphTargetsRelative = s.v;
      else if (s.op === 'count') {
        const g = w.geometries[s.g]; const list = g.morphAttributes[s.kind];
        if (s.add) { if (list) list.push(w.extra[list.length % 3]); else g.morphAttributes[s.kind] = [w.extra[0]]; }
        else if (list) { list.pop(); if (list.length === 0 && rnd() < 0.5) delete g.morphAttributes[s.kind]; }
      } else if (s.op === 'dispose') w.geometries[s.g].dispose();
      else { const o = w.objects[s.o]; o.isInstancedMesh = true; o.morphTexture = s.v ? { isTexture: true, __name: 'inst' } : null; }
    } catch (err) {
      r = ' throw ' + err.constructor.name; if (process.env.WHY) console.error(err.message);
    }
    out.push(`${s.op}${r} ${calls.join(' ')} | ${events.join(' ')}`);
    calls.length = 0; events.length = 0;
  }
  return out;
}

let lines = 0, throws = 0, sets = 0;
for (let t = 0; t < N; t++) {
  const worldSeed = seed;
  const maxTextureSize = [8192, 4, 7, 16, 64][int(5)];
  const scriptSeed = seed;
  const steps = script();
  const afterScript = seed;
  seed = worldSeed; const wa = build(); seed = scriptSeed + 1;
  const a = run((gl, caps, tex) => WebGLMorphtargets(gl, caps, tex), wa, steps, maxTextureSize);
  seed = worldSeed; const wb = build(); seed = scriptSeed + 1;
  const b = run((gl, caps, tex) => W.mtNew(gl, caps, tex), wb, steps, maxTextureSize);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) throw new Error(`case ${t} step ${i} differs:\nupstream ${a[i]}\nthreelil ${b[i]}`);
  }
  seed = afterScript;
  lines += a.length; throws += a.filter((x) => x.includes(' throw ')).length;
  sets += a.reduce((n, x) => n + (x.match(/:morph\w+=/g) || []).length, 0);
}
console.log(`webgl Morphtargets: ${lines} steps identical over ${N} cases (${sets} setValue calls, ${throws} throws)`);
