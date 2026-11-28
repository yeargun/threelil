import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as upBA from '../../vendor/three/src/core/BufferAttribute.js';
import * as upIBA from '../../vendor/three/src/core/InstancedBufferAttribute.js';
import * as upGL from '../../vendor/three/src/core/GLBufferAttribute.js';
import * as upM3 from '../../vendor/three/src/math/Matrix3.js';
import * as upM4 from '../../vendor/three/src/math/Matrix4.js';
import * as lil from '../../dist/three.module.js';

const names = ['BufferAttribute', 'Int8BufferAttribute', 'Uint8BufferAttribute', 'Uint8ClampedBufferAttribute', 'Int16BufferAttribute',
  'Uint16BufferAttribute', 'Int32BufferAttribute', 'Uint32BufferAttribute', 'Float16BufferAttribute', 'Float32BufferAttribute'];
const sub = names.slice(1);
const lib = (m, i, g, m3, m4) => {
  const L = { ...m, InstancedBufferAttribute: i.InstancedBufferAttribute, GLBufferAttribute: g.GLBufferAttribute, M3: m3.Matrix3, M4: m4.Matrix4 };
  // JS subclass overriding the component accessors: the bulk transforms must reach the overrides.
  L.My = class My extends L.BufferAttribute {
    getX(i) { this.log.push('getX' + i); return super.getX(i) * 2; }
    setXYZ(i, x, y, z) { this.log.push('setXYZ' + i); return super.setXYZ(i, x, y + 1, z); }
  };
  L.My.prototype.log = null;
  return L;
};
const UL = lib(upBA, upIBA, upGL, upM3, upM4);
const LL = lib(lil, lil, lil, lil, lil);

const typed = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'];
const n = (r) => (r.next() < 0.2 ? r.num() : r.next() < 0.3 ? r.int(7) - 3 : r.next() * 4 - 2);
const idx = (r, a) => (r.next() < 0.9 ? r.int(Math.max(1, a.count | 0)) : r.pick([-1, 0.5, 100, NaN, '1', undefined]));
const values = (r, k) => Array.from({ length: k }, () => (r.next() < 0.5 ? r.int(400) - 200 : n(r)));
const arrayOf = (r, k) => new globalThis[r.pick(typed)](values(r, k));
const m3 = (L, r) => { const m = new L.M3(); m.elements = values(r, 9).map((v) => v / 50); return r.next() < 0.1 ? { elements: m.elements } : m; };
const m4 = (L, r) => { const m = new L.M4(); m.elements = values(r, 16).map((v) => v / 50); return r.next() < 0.1 ? { elements: m.elements } : m; };

function make(L, r) {
  const k = r.int(8);
  const itemSize = r.pick([1, 2, 3, 3, 4]);
  const len = itemSize * (1 + r.int(4));
  const normalized = r.pick([false, true, true, undefined, 1, 0]);
  if (k === 0) return new L.BufferAttribute(arrayOf(r, len), itemSize, normalized);
  if (k === 1) return new L[r.pick(sub)](values(r, len), itemSize, normalized);
  if (k === 2) return new L.Float16BufferAttribute(values(r, len).map((v) => v / 64), itemSize, normalized);
  if (k === 3) return new L.InstancedBufferAttribute(arrayOf(r, len), itemSize, normalized, r.pick([undefined, 1, 2, 3]));
  if (k === 4) { const a = new L.My(new Float32Array(values(r, len)), itemSize, normalized); a.log = []; return a; }
  if (k === 5) return new L.Float32BufferAttribute(values(r, len), itemSize, normalized);
  if (k === 6) return new L.Uint16BufferAttribute(values(r, len), itemSize, normalized);
  return new L.Int8BufferAttribute(values(r, len), itemSize, normalized);
}

const ops = [];
for (const g of ['getX', 'getY', 'getZ', 'getW']) ops.push({ name: g, run: (L, s, r) => s.a[g](idx(r, s.a)) });
for (const g of ['setX', 'setY', 'setZ', 'setW']) ops.push({ name: g, run: (L, s, r) => s.a[g](idx(r, s.a), n(r)) });
ops.push(
  { name: 'getComponent', run: (L, s, r) => s.a.getComponent(idx(r, s.a), r.int(4)) },
  { name: 'setComponent', run: (L, s, r) => s.a.setComponent(idx(r, s.a), r.int(4), n(r)) },
  { name: 'setXY', run: (L, s, r) => s.a.setXY(idx(r, s.a), n(r), n(r)) },
  { name: 'setXYZ', run: (L, s, r) => s.a.setXYZ(idx(r, s.a), n(r), n(r), n(r)) },
  { name: 'setXYZW', run: (L, s, r) => s.a.setXYZW(idx(r, s.a), n(r), n(r), n(r), n(r)) },
  { name: 'readAll', run: (L, s) => { const o = []; for (let i = 0; i < s.a.count; i++) o.push(s.a.getX(i), s.a.getY(i), s.a.getZ(i), s.a.getW(i)); return o; } },
  { name: 'applyMatrix3', run: (L, s, r) => s.a.applyMatrix3(m3(L, r)) },
  { name: 'applyMatrix4', run: (L, s, r) => s.a.applyMatrix4(m4(L, r)) },
  { name: 'applyNormalMatrix', run: (L, s, r) => s.a.applyNormalMatrix(m3(L, r)) },
  { name: 'transformDirection', run: (L, s, r) => s.a.transformDirection(m4(L, r)) },
  { name: 'copy', run: (L, s) => s.a.copy(s.b) },
  { name: 'copyPlain', run: (L, s, r) => s.a.copy({ name: 'p', array: arrayOf(r, 6), itemSize: 3, count: 2, normalized: r.next() < 0.5, usage: 35048, gpuType: 1013, _normalizationScale: r.pick([undefined, 255]) }) },
  { name: 'copyAt', run: (L, s, r) => s.a.copyAt(idx(r, s.a), s.b, idx(r, s.b)) },
  { name: 'copyAtPlain', run: (L, s, r) => s.a.copyAt(idx(r, s.a), { itemSize: 2, array: [1, 2, 3, 4] }, r.int(2)) },
  { name: 'copyArray', run: (L, s, r) => s.a.copyArray(values(r, r.int(s.a.array.length + 1))) },
  { name: 'set', run: (L, s, r) => s.a.set(values(r, r.int(3)), r.pick([undefined, 0, 1])) },
  { name: 'clone', run: (L, s) => { const c = s.a.clone(); return [c, c.constructor.name, c.array.constructor.name, c instanceof L.BufferAttribute, Object.keys(c)]; } },
  { name: 'toJSON', run: (L, s) => s.a.toJSON() },
  { name: 'setUsage', run: (L, s, r) => s.a.setUsage(r.pick([35044, 35048, 'x'])) },
  { name: 'updateRanges', run: (L, s, r) => { s.a.addUpdateRange(r.int(5), r.int(5)); if (r.next() < 0.3) s.a.clearUpdateRanges(); return s.a.updateRanges; } },
  { name: 'needsUpdate', run: (L, s, r) => { s.a.needsUpdate = r.pick([true, false, 1, undefined]); return [s.a.version, s.a.needsUpdate]; } },
  { name: 'onUpload', run: (L, s) => { const f = function () {}; const y = s.a.onUpload(f); return [y === s.a, s.a.onUploadCallback === f, Object.keys(s.a)]; } },
  { name: 'onUploadCallback', run: (L, s) => s.a.onUploadCallback() },
  { name: 'dispose', run: (L, s) => { const seen = []; s.a.addEventListener('dispose', function (e) { seen.push(e.type, this === s.a, e.target === s.a); }); s.a.dispose(); return seen; } },
  { name: 'replaceArray', run: (L, s, r) => { s.a.array = arrayOf(r, s.a.array.length); return s.a.getX(0); } },
  { name: 'toggleNormalized', run: (L, s) => { s.a.normalized = !s.a.normalized; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b] = [s.b, s.a]; s.objects = [s.a, s.b]; } },
  { name: 'fresh', run: (L, s, r) => { s.b = make(L, r); s.objects = [s.a, s.b]; } },
  { name: 'ctorEdge', run: (L, s, r) => { const k = r.int(4); const a = k === 0 ? new L.BufferAttribute() : k === 1 ? new L.BufferAttribute([1, 2], 1) : k === 2 ? new L.Float16BufferAttribute() : new L.BufferAttribute(new Float32Array(3), 0); return [a, Object.keys(a)]; } },
  { name: 'meshPerAttribute', run: (L, s) => { const i = new L.InstancedBufferAttribute(new Float32Array(4), 2, false, 3); i.copy(s.a); return [i, i.toJSON(), i.clone()]; } },
  { name: 'subclassLog', run: (L, s) => s.a.log },
);

// A NaN's payload after a Float32Array store depends on V8's JIT tier (upstream's own toHalfFloat gives 65501 or
// 65535 for the same NaN input depending on warm-up), so NaN halves are canonicalized after every op on both sides.
const canonNaN16 = (a) => {
  if (!a || !a.isFloat16BufferAttribute) return;
  const x = a.array;
  for (let i = 0; i < x.length; i++) if ((x[i] & 0x7c00) === 0x7c00 && (x[i] & 0x3ff)) x[i] = 0x7e00;
};
for (const op of ops) { const run = op.run; op.run = (L, s, r) => { try { return run(L, s, r); } finally { canonNaN16(s.a); canonNaN16(s.b); } }; }

const steps = differential({
  title: 'BufferAttribute', upstream: UL, threelil: LL, ops, length: 14,
  setup: (L, r) => { const s = { a: make(L, r), b: make(L, r) }; s.objects = [s.a, s.b]; return s; },
});

for (const nm of names) shape(nm, UL[nm], LL[nm], (C) => new C(nm === 'BufferAttribute' ? new Float32Array(6) : [1, 2, 3, 4, 5, 6], 3));
shape('InstancedBufferAttribute', UL.InstancedBufferAttribute, LL.InstancedBufferAttribute, (C) => new C(new Float32Array(6), 3));
shape('GLBufferAttribute', UL.GLBufferAttribute, LL.GLBufferAttribute, (C) => new C({}, 5126, 3, 4, 2));
for (const nm of names) {
  if (Object.getPrototypeOf(LL[nm]) !== (nm === 'BufferAttribute' ? lil.EventDispatcher : LL.BufferAttribute)) throw new Error(`${nm} extends`);
}
if (Object.getPrototypeOf(LL.InstancedBufferAttribute) !== LL.BufferAttribute) throw new Error('InstancedBufferAttribute extends');

// All own keys (non-enumerable `id` included; enumerable order checked by shape()) and `id`'s descriptor.
const own = (a) => Reflect.ownKeys(a).map(String).sort().join();
for (const [mk, label] of [[(L) => new L.BufferAttribute(new Uint8Array(3), 3, true), 'BA'], [(L) => new L.Float16BufferAttribute([1, 2], 2), 'F16'],
  [(L) => new L.InstancedBufferAttribute(new Float32Array(2), 2), 'IBA'], [(L) => new L.BufferAttribute(), 'empty']]) {
  const a = mk(UL), b = mk(LL);
  if (own(a) !== own(b)) throw new Error(`${label} own keys ${own(a)} vs ${own(b)}`);
  const da = Object.getOwnPropertyDescriptor(a, 'id'), db = Object.getOwnPropertyDescriptor(b, 'id');
  for (const f of ['writable', 'enumerable', 'configurable']) if (da[f] !== db[f]) throw new Error(`id ${f}`);
  if (typeof db.value !== 'number') throw new Error('id value');
  const g = new UL.GLBufferAttribute(1, 2, 3, 4, 5), h = new LL.GLBufferAttribute(1, 2, 3, 4, 5);
  if (own(g) !== own(h)) throw new Error('GLBufferAttribute own keys');
}
{ const a = new LL.BufferAttribute(), b = new LL.Float32BufferAttribute([1], 1); if (b.id !== a.id + 1) throw new Error('id counter'); }
{ let e; try { new LL.BufferAttribute([1], 1); } catch (x) { e = x; } if (!(e instanceof TypeError) || e.message !== 'THREE.BufferAttribute: array should be a Typed Array.') throw new Error('TypeError'); }

// GLBufferAttribute ops.
const glOps = [
  { name: 'setBuffer', run: (L, s, r) => s.a.setBuffer(r.pick([{}, null, 1])) },
  { name: 'setType', run: (L, s, r) => s.a.setType(r.int(9000), r.int(8)) },
  { name: 'setItemSize', run: (L, s, r) => s.a.setItemSize(r.int(5)) },
  { name: 'setCount', run: (L, s, r) => s.a.setCount(r.int(50)) },
  { name: 'needsUpdate', run: (L, s, r) => { s.a.needsUpdate = r.pick([true, false, 1]); return [s.a.version, s.a.needsUpdate]; } },
];
const glSteps = differential({
  title: 'GLBufferAttribute', upstream: UL, threelil: LL, ops: glOps, sequences: 200,
  setup: (L, r) => { const s = { a: new L.GLBufferAttribute({}, 5126, r.int(5), 4, r.int(9), r.pick([undefined, true])) }; s.objects = [s.a]; return s; },
});
console.log(`BufferAttribute family: ${steps} + GLBufferAttribute ${glSteps} differential steps equal`);
