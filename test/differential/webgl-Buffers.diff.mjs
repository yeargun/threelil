// Upstream's WebGLAttributes, WebGLBindingStates, WebGLGeometries and WebGLObjects vs threelil's native
// Buffers.lil (test/webgl internal build), on the recording fake WebGL2 context. Random worlds (geometries with
// every attribute kind, instanced and skinned objects, fake programs with active/inactive attributes, wireframe
// materials) driven by random scripts of the calls the renderer makes. Results, console output and GL call
// streams must be equal; runs of deleteVertexArray calls are compared as sets (VAO deletion order on dispose
// and release is internal: upstream walks object keys, we walk creation order).
import { WebGLAttributes } from '../../vendor/three/src/renderers/webgl/WebGLAttributes.js';
import { WebGLBindingStates } from '../../vendor/three/src/renderers/webgl/WebGLBindingStates.js';
import { WebGLGeometries } from '../../vendor/three/src/renderers/webgl/WebGLGeometries.js';
import { WebGLObjects } from '../../vendor/three/src/renderers/webgl/WebGLObjects.js';
import { WebGLInfo } from '../../vendor/three/src/renderers/webgl/WebGLInfo.js';
import { BufferAttribute, Float16BufferAttribute } from '../../vendor/three/src/core/BufferAttribute.js';
import { InterleavedBuffer } from '../../vendor/three/src/core/InterleavedBuffer.js';
import { InstancedInterleavedBuffer } from '../../vendor/three/src/core/InstancedInterleavedBuffer.js';
import { InterleavedBufferAttribute } from '../../vendor/three/src/core/InterleavedBufferAttribute.js';
import { InstancedBufferAttribute } from '../../vendor/three/src/core/InstancedBufferAttribute.js';
import { GLBufferAttribute } from '../../vendor/three/src/core/GLBufferAttribute.js';
import { BufferGeometry } from '../../vendor/three/src/core/BufferGeometry.js';
import { InstancedBufferGeometry } from '../../vendor/three/src/core/InstancedBufferGeometry.js';
import { EventDispatcher } from '../../vendor/three/src/core/EventDispatcher.js';
import { IntType, FloatType, DynamicDrawUsage, StaticDrawUsage } from '../../vendor/three/src/constants.js';
import { createFakeGL, GL } from '../webgl/fake-gl.mjs';
import { loadWebGLInternal } from '../webgl/load.mjs';

const W = await loadWebGLInternal();

let seed = 0x2c1b3c6d;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (n) => Math.floor(rnd() * n);

const row = (r) => (r === undefined ? undefined : [r.buffer, r.type, r.bytesPerElement, r.version, r.size]);
const upstream = (gl) => {
  const info = new WebGLInfo(gl);
  const attributes = new WebGLAttributes(gl);
  const bindingStates = new WebGLBindingStates(gl, attributes);
  const geometries = new WebGLGeometries(gl, attributes, info, bindingStates);
  const objects = new WebGLObjects(gl, geometries, attributes, bindingStates, info);
  return { info, attributes: { get: (a) => row(attributes.get(a)), remove: attributes.remove, update: attributes.update }, bindingStates, geometries, objects };
};
const ours = (gl) => W.bufNew(gl);

// --- world specs: plain data, built once per implementation so both get identical fresh objects

const ARRAYS = ['f32', 'f16', 'f16attr', 'u16', 'i16', 'u32', 'i32', 'i8', 'u8', 'u8c'];
const NAMES = ['position', 'normal', 'uv', 'color', 'skinIndex', 'offset', 'instanceMatrix', 'instanceColor'];

function attrSpec(name, n) {
  const u = rnd();
  const itemSize = name === 'position' || name === 'normal' ? 3 : pick([1, 2, 3, 4]);
  if (u < 0.6) return { kind: 'plain', array: pick(ARRAYS), itemSize, n, normalized: rnd() < 0.2, gpuInt: rnd() < 0.1, usage: rnd() < 0.2 ? DynamicDrawUsage : StaticDrawUsage };
  if (u < 0.75) return { kind: 'interleaved', stride: itemSize + int(4), offset: int(3), itemSize, n, instanced: rnd() < 0.3, mpa: 1 + int(3) };
  if (u < 0.85) return { kind: 'instanced', array: pick(['f32', 'u16', 'i32']), itemSize, n, mpa: 1 + int(3) };
  if (u < 0.92) return { kind: 'view', itemSize: 4, n, mpa: 1 + int(2) }; // interleaved view of an InstancedBufferAttribute
  return { kind: 'gl', itemSize, n, type: pick([GL.FLOAT, GL.INT, GL.UNSIGNED_SHORT]), elementSize: pick([2, 4]) };
}

function worldSpec() {
  const geometries = [];
  for (let g = 0, ng = 1 + int(4); g < ng; g++) {
    const n = rnd() < 0.03 ? 65535 + int(3) : 3 + int(40);
    const attrs = {};
    for (const name of NAMES.slice(0, 6)) if (name === 'position' ? rnd() < 0.9 : rnd() < 0.4) attrs[name] = attrSpec(name, n);
    const index = rnd() < 0.5 ? { big: rnd() < 0.3, count: 3 * (1 + int(20)) + int(3) * (rnd() < 0.2 ? 1 : 0), n } : null;
    geometries.push({ instanced: rnd() < 0.3, attrs, index, n });
  }
  const programs = [];
  for (let p = 0, np = 1 + int(4); p < np; p++) {
    const attrs = {};
    let loc = 0;
    const names = NAMES.filter(() => rnd() < 0.6);
    if (rnd() < 0.3) names.push('missing');
    for (const name of names) {
      const locationSize = name === 'instanceMatrix' ? 4 : rnd() < 0.1 ? 2 : 1;
      const location = rnd() < 0.15 ? -1 : loc;
      if (location >= 0) loc += locationSize;
      if (loc > 16) break;
      attrs[name] = { type: GL.FLOAT_VEC3, location, locationSize };
    }
    programs.push({ id: p + 1 + int(2) * 10, attrs });
  }
  const materials = [];
  for (let m = 0, nm = 1 + int(3); m < nm; m++) {
    const defaults = rnd() < 0.5 ? { color: [1, 1, 1], uv: [0, 0], skinIndex: [1, 2, 3, 4], normal: [0.5], offset: [1, 2, 3, 4, 5] } : undefined;
    materials.push({ wireframe: rnd() < 0.4, defaults });
  }
  const skeletons = 1 + int(2);
  const objects = [];
  for (let o = 0, no = 1 + int(5); o < no; o++) {
    const k = rnd();
    objects.push({ geometry: int(geometries.length), instanced: k < 0.3, skinned: k > 0.8, skeleton: int(skeletons), count: 1 + int(4), color: rnd() < 0.5 });
  }
  return { geometries, programs, materials, objects, skeletons };
}

const TYPED = { f32: Float32Array, f16: typeof Float16Array !== 'undefined' ? Float16Array : Float32Array, f16attr: Uint16Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array, i32: Int32Array, i8: Int8Array, u8: Uint8Array, u8c: Uint8ClampedArray };
const fill = (A, len, k) => { const a = new A(len); for (let i = 0; i < len; i++) a[i] = (i * 7 + k) % 23; return a; };

class FakeObject3D extends EventDispatcher { }

function build(spec, log) {
  let k = 0;
  const geometries = spec.geometries.map((gs) => {
    const geometry = gs.instanced ? new InstancedBufferGeometry() : new BufferGeometry();
    for (const [name, a] of Object.entries(gs.attrs)) {
      let attr;
      if (a.kind === 'plain') {
        if (a.array === 'f16attr') attr = new Float16BufferAttribute(new Uint16Array(a.n * a.itemSize), a.itemSize);
        else attr = new BufferAttribute(fill(TYPED[a.array], a.n * a.itemSize, k++), a.itemSize, a.normalized);
        if (a.gpuInt) attr.gpuType = IntType;
        attr.usage = a.usage;
      } else if (a.kind === 'interleaved') {
        const B = a.instanced ? InstancedInterleavedBuffer : InterleavedBuffer;
        const buffer = a.instanced ? new B(fill(Float32Array, a.n * a.stride + a.offset + a.itemSize, k++), a.stride + a.offset + a.itemSize, a.mpa) : new B(fill(Float32Array, a.n * (a.stride + a.offset + a.itemSize), k++), a.stride + a.offset + a.itemSize);
        attr = new InterleavedBufferAttribute(buffer, a.itemSize, a.offset);
      } else if (a.kind === 'instanced') {
        attr = new InstancedBufferAttribute(fill(TYPED[a.array], a.n * a.itemSize, k++), a.itemSize, false, a.mpa);
      } else if (a.kind === 'view') {
        const base = new InstancedBufferAttribute(fill(Float32Array, a.n * 16, k++), 16, false, a.mpa);
        attr = new InterleavedBufferAttribute(base, a.itemSize, 4);
      } else {
        attr = new GLBufferAttribute({ __name: 'UserBuffer' + k++ }, a.type, a.itemSize, a.elementSize, a.n);
      }
      const up = attr.isInterleavedBufferAttribute ? attr.data : attr;
      if (up.onUpload) up.onUpload(() => log.push('upload ' + name));
      geometry.setAttribute(name, attr);
    }
    if (gs.index) {
      const A = gs.index.big ? Uint32Array : Uint16Array;
      const arr = new A(gs.index.count);
      for (let i = 0; i < arr.length; i++) arr[i] = (i * 5 + 1) % gs.n;
      geometry.setIndex(new BufferAttribute(arr, 1));
    }
    return geometry;
  });
  const programs = spec.programs.map((ps) => ({ id: ps.id, getAttributes: () => ps.attrs }));
  const materials = spec.materials.map((ms) => ({ wireframe: ms.wireframe, defaultAttributeValues: ms.defaults }));
  const skeletons = [];
  for (let s = 0; s < spec.skeletons; s++) skeletons.push({ update: () => log.push('skeleton.update ' + s) });
  let id = 1000;
  const objects = spec.objects.map((os) => {
    const o = new FakeObject3D();
    o.id = id++;
    o.geometry = geometries[os.geometry];
    if (os.instanced) {
      o.isInstancedMesh = true;
      o.instanceMatrix = new InstancedBufferAttribute(fill(Float32Array, os.count * 16, 3), 16);
      o.instanceColor = os.color ? new InstancedBufferAttribute(fill(Float32Array, os.count * 3, 4), 3) : null;
    }
    if (os.skinned) { o.isSkinnedMesh = true; o.skeleton = skeletons[os.skeleton]; }
    return o;
  });
  return { geometries, programs, materials, objects };
}

function allAttributes(w, gi) {
  const g = w.geometries[gi];
  const list = Object.values(g.attributes);
  if (g.index) list.push(g.index);
  return list;
}

function script(spec, n) {
  const ops = [];
  const G = spec.geometries.length, P = spec.programs.length, M = spec.materials.length, O = spec.objects.length;
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.22) {
      const o = int(O);
      ops.push((x, w) => { const r = x.objects.update(w.objects[o]); return [r === w.objects[o].geometry, x.info.memory.geometries]; });
    } else if (u < 0.5) {
      const o = int(O), m = int(M), p = int(P), pre = rnd() < 0.8;
      ops.push((x, w) => {
        const object = w.objects[o], material = w.materials[m], geometry = object.geometry;
        if (pre) x.objects.update(object);
        let index = geometry.index;
        if (material.wireframe === true) {
          index = x.geometries.getWireframeAttribute(geometry);
          if (index === undefined) return 'no wireframe';
        }
        x.bindingStates.setup(object, material, w.programs[p], geometry, index);
        const r = [geometry._maxInstanceCount, '_maxInstanceCount' in geometry];
        if (material.wireframe === true) r.push(index.array.constructor.name, Array.from(index.array).slice(0, 60).join(','), index.array.length, index.version, index.itemSize);
        return r;
      });
    } else if (u < 0.62) {
      const g = int(G), a = int(8), ranges = int(4), k = int(3);
      ops.push((x, w) => {
        const list = allAttributes(w, g); if (list.length === 0) return 'none';
        let attr = list[a % list.length];
        if (attr.isGLBufferAttribute) { attr.version++; return 'gl bump'; }
        const target = attr.isInterleavedBufferAttribute ? attr.data : attr;
        for (let r = 0; r < ranges; r++) { const s = (r * 7 + k * 3) % Math.max(1, target.array.length - 4); target.addUpdateRange(s, 1 + ((r + k) % 5)); }
        target.needsUpdate = true;
        return [target.version, target.updateRanges.length];
      });
    } else if (u < 0.64) {
      const g = int(G), a = int(8);
      ops.push((x, w) => {
        const list = allAttributes(w, g).filter((t) => !t.isGLBufferAttribute && !t.isInterleavedBufferAttribute); if (list.length === 0) return 'none';
        const attr = list[a % list.length]; attr.array = new attr.array.constructor(attr.array.length + 3); attr.needsUpdate = true; return 'resized';
      });
    } else if (u < 0.66) {
      const g = int(G), a = int(8);
      ops.push((x, w) => {
        const list = allAttributes(w, g).filter((t) => t.isInterleavedBufferAttribute); if (list.length === 0) return 'none';
        const attr = list[a % list.length]; const d = attr.data;
        attr.data = d.isInterleavedBuffer ? new d.constructor(d.array.slice(), d.stride, d.meshPerAttribute) : new d.constructor(d.array.slice(), d.itemSize, false, d.meshPerAttribute);
        return 'swapped';
      });
    } else if (u < 0.7) {
      ops.push((x) => { x.info.render.frame++; return x.info.render.frame; });
    } else if (u < 0.73) {
      const g = int(G);
      ops.push((x, w) => { w.geometries[g].dispose(); return [x.info.memory.geometries, '_maxInstanceCount' in w.geometries[g]]; });
    } else if (u < 0.76) {
      const o = int(O);
      ops.push((x, w) => { w.objects[o].dispatchEvent({ type: 'dispose' }); return 'disposed'; });
    } else if (u < 0.8) {
      const p = int(P);
      ops.push((x, w) => { x.bindingStates.releaseStatesOfProgram(w.programs[p]); return 'released'; });
    } else if (u < 0.83) {
      const o = int(O);
      ops.push((x, w) => { x.bindingStates.releaseStatesOfObject(w.objects[o]); return 'released'; });
    } else if (u < 0.85) {
      const g = int(G);
      ops.push((x, w) => { x.bindingStates.releaseStatesOfGeometry(w.geometries[g]); return 'released'; });
    } else if (u < 0.88) {
      ops.push((x) => { x.bindingStates.reset(); return 'reset'; });
    } else if (u < 0.95) {
      const g = int(G), a = int(8), rm = rnd() < 0.3;
      ops.push((x, w) => {
        const list = allAttributes(w, g); if (list.length === 0) return 'none';
        const attr = list[a % list.length];
        if (rm) { x.attributes.remove(attr); return 'removed'; }
        const r = x.attributes.get(attr);
        return r && attr.isGLBufferAttribute ? r.slice(0, 4) : r;
      });
    } else if (u < 0.97) {
      ops.push((x) => { x.objects.dispose(); return 'objects.dispose'; });
    } else {
      ops.push((x) => { x.objects.dispose(); x.geometries.dispose(); x.bindingStates.dispose(); return ['dispose', x.info.memory.geometries]; });
    }
  }
  return ops;
}

function canonical(calls) {
  const out = [];
  for (let i = 0; i < calls.length;) {
    if (calls[i].startsWith('deleteVertexArray(')) {
      const run = [];
      while (i < calls.length && calls[i].startsWith('deleteVertexArray(')) run.push(calls[i++]);
      out.push(run.sort().join(' '));
    } else out.push(calls[i++]);
  }
  return out;
}

function run(create, spec, ops) {
  const { gl, calls } = createFakeGL();
  const log = [];
  const w = build(spec, log);
  const out = [];
  const orig = { warn: console.warn, error: console.error };
  console.warn = (...a) => out.push('warn ' + a.map(String).join(' '));
  console.error = (...a) => out.push('error ' + a.map(String).join(' '));
  const results = [];
  try {
    const x = create(gl);
    calls.push('-- init');
    for (const op of ops) {
      let r;
      try { r = op(x, w); } catch (e) { r = 'threw ' + e.constructor.name + ': ' + e.message; }
      results.push(JSON.stringify(r === undefined ? null : r, (k, v) => (v && v.kind && v.id !== undefined && typeof v.toString === 'function' && v.constructor.name === 'FakeObject' ? String(v) : v)) + ' | ' + log.join(';'));
      log.length = 0;
      calls.push('--');
    }
  } finally { console.warn = orig.warn; console.error = orig.error; }
  return { calls: canonical(calls), out, results };
}

let cases = 0, totalCalls = 0, totalOps = 0;
const fail = (msg) => { console.error('FAIL', msg); process.exit(1); };
const N = Number(process.env.CASES || 400);
for (let c = 0; c < N; c++) {
  const spec = worldSpec();
  const ops = script(spec, 10 + int(90));
  const a = run(upstream, spec, ops);
  const b = run(ours, spec, ops);
  for (const k of ['calls', 'out', 'results']) {
    const x = a[k], y = b[k];
    const n = Math.max(x.length, y.length);
    for (let i = 0; i < n; i++) if (x[i] !== y[i]) fail(`case ${c} ${k}[${i}]:\n  upstream ${String(x[i]).slice(0, 400)}\n  threelil ${String(y[i]).slice(0, 400)}\n  before: ${x.slice(Math.max(0, i - 5), i).map((s) => String(s).slice(0, 120)).join(' | ')}`);
  }
  cases++; totalCalls += a.calls.length; totalOps += ops.length;
}
console.log(`webgl-Buffers: ${cases} cases, ${totalOps} ops, ${totalCalls} GL calls identical`);
if (process.env.STATS) {
  seed = 0x2c1b3c6d; const counts = {}; const res = {};
  for (let c = 0; c < N; c++) { const spec = worldSpec(); const ops = script(spec, 10 + int(90)); const a = run(upstream, spec, ops);
    for (const call of a.calls) { const m = call.split('(')[0]; counts[m] = (counts[m] || 0) + 1; }
    for (const r of a.results) { const k = r.startsWith('"threw') ? r.slice(0, 80) : r.startsWith('[') ? 'array' : r.split(' |')[0].slice(0, 20); res[k] = (res[k] || 0) + 1; } }
  console.log(counts, res);
}
