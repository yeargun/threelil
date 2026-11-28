// InterleavedBuffer, InstancedInterleavedBuffer, InterleavedBufferAttribute: upstream vs threelil.
import { differential } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { InterleavedBuffer as UIB } from '../../vendor/three/src/core/InterleavedBuffer.js';
import { InstancedInterleavedBuffer as UIIB } from '../../vendor/three/src/core/InstancedInterleavedBuffer.js';
import { InterleavedBufferAttribute as UIBA } from '../../vendor/three/src/core/InterleavedBufferAttribute.js';
import { BufferAttribute as UBA } from '../../vendor/three/src/core/BufferAttribute.js';
import { Matrix3 as UM3 } from '../../vendor/three/src/math/Matrix3.js';
import { Matrix4 as UM4 } from '../../vendor/three/src/math/Matrix4.js';
import * as lil from '../../dist/three.module.js';

// generateUUID uses Math.random: each side gets its own identical stream, so uuids and `_uuid` keys compare.
const streams = new Map();
const realRandom = Math.random;
let current = null;
Math.random = () => (current ? current() : realRandom());
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// JS subclasses: clone() goes through `new this.constructor` and the instance's setUsage.
const sub = (L) => {
  class MyIB extends L.IB { setUsage(v) { this.calls = (this.calls ?? 0) + 1; return super.setUsage(v); } }
  class MyIBA extends L.IBA { getX(i) { this.n = (this.n ?? 0) + 1; return super.getX(i); } setXYZ(...a) { this.m = (this.m ?? 0) + 1; return super.setXYZ(...a); } }
  return { MyIB, MyIBA };
};
const mk = (IB, IIB, IBA, BA, M3, M4) => { const L = { IB, IIB, IBA, BA, M3, M4 }; Object.assign(L, sub(L)); return L; };
const UL = mk(UIB, UIIB, UIBA, UBA, UM3, UM4);
const LL = mk(lil.InterleavedBuffer, lil.InstancedInterleavedBuffer, lil.InterleavedBufferAttribute, lil.BufferAttribute, lil.Matrix3, lil.Matrix4);
const con = captureConsole();

const n = (r) => (r.next() < 0.2 ? r.num() : r.next() < 0.3 ? r.int(5) - 2 : r.next() * 4 - 2);
const types = [Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array];
const typed = (r, len) => {
  const T = r.pick(types);
  const k = r.int(4);
  const fill = (a) => { for (let i = 0; i < a.length; i++) a[i] = T === Float32Array || T === Float64Array ? n(r) : r.int(600) - 200; return a; };
  if (k === 0) { // a view at an offset into a larger buffer (glTF buffer views)
    const big = fill(new T(len + 8));
    return big.subarray(4, 4 + len);
  }
  if (k === 1 && r.next() < 0.3) return Array.from({ length: len }, () => n(r)); // plain array
  return fill(new T(len));
};
const stride = (r) => (r.next() < 0.05 ? r.pick([2.5, 0, 7]) : r.pick([3, 4, 6, 8]));
const ib = (L, r, arr) => {
  const s = stride(r);
  const a = arr ?? typed(r, Math.max(0, Math.floor(s) * (1 + r.int(5))));
  return r.next() < 0.3 ? new L.IIB(a, s, r.next() < 0.5 ? undefined : r.int(4)) : r.next() < 0.15 ? new L.MyIB(a, s) : new L.IB(a, s);
};
const iba = (L, r, buf) => {
  const C = r.next() < 0.1 ? L.MyIBA : L.IBA;
  const off = r.int(Math.max(1, Math.min(4, Math.floor(buf.stride) - 1)));
  return new C(buf, 1 + r.int(4), off, r.pick([undefined, true, false, 1, 0]));
};
const m4 = (L, r) => { const m = new L.M4(); m.elements = Array.from({ length: 16 }, () => n(r)); return m; };
const m3 = (L, r) => { const m = new L.M3(); m.elements = Array.from({ length: 9 }, () => n(r)); return m; };
const idx = (r, s) => (r.next() < 0.08 ? r.pick([-1, 1.5, 100, '1', undefined]) : r.int(Math.max(1, s.a.count)));
const val = (r) => n(r);
const side = (L) => (L === UL ? 'u' : 'l');
// Engine TypeErrors (e.g. `set` on a plain array) name minified locals in their message: compared by kind only.
const run = (f) => (L, s, r) => {
  current = streams.get(side(L));
  try { return con.run(s.log, () => f(L, s, r)); } catch (e) { if (e instanceof TypeError) return 'TypeError'; throw e; }
};

const ops = [];
const add = (name, f) => ops.push({ name, run: run(f) });
for (const m of ['getX', 'getY', 'getZ', 'getW']) add(m, (L, s, r) => s.a[m](idx(r, s)));
for (const [m, k] of [['setX', 1], ['setY', 1], ['setZ', 1], ['setW', 1], ['setXY', 2], ['setXYZ', 3], ['setXYZW', 4]])
  add(m, (L, s, r) => s.a[m](idx(r, s), ...Array.from({ length: k }, () => val(r))) === s.a);
add('getComponent', (L, s, r) => s.a.getComponent(idx(r, s), r.int(4)));
add('setComponent', (L, s, r) => s.a.setComponent(idx(r, s), r.int(4), val(r)) === s.a);
add('applyMatrix4', (L, s, r) => s.a.applyMatrix4(m4(L, r)) === s.a);
add('applyNormalMatrix', (L, s, r) => s.a.applyNormalMatrix(m3(L, r)) === s.a);
add('transformDirection', (L, s, r) => s.a.transformDirection(m4(L, r)) === s.a);
add('getters', (L, s) => [s.a.count, s.a.array === s.buf.array, s.a.data === s.buf]);
add('needsUpdate', (L, s, r) => { s.a.needsUpdate = r.pick([true, false, 1]); s.buf.needsUpdate = r.pick([true, 'x']); return s.buf.version; });
add('cloneNoData', (L, s) => { const c = s.a.clone(); s.objects.push(c); return [c instanceof L.BA, c.constructor.name]; });
add('cloneData', (L, s) => { const c = s.a.clone(s.data); s.objects.push(c); return [c instanceof L.IBA, c.data.constructor.name, c.data === s.buf]; });
add('toJSONNoData', (L, s) => s.a.toJSON());
add('toJSONData', (L, s) => s.a.toJSON(s.data));
add('newAttrSameBuf', (L, s, r) => { s.a = iba(L, r, s.buf); s.objects.push(s.a); });
add('bufSetUsage', (L, s, r) => s.buf.setUsage(r.pick([35044, 35048, 'x'])) === s.buf);
add('bufRanges', (L, s, r) => { s.buf.addUpdateRange(r.int(10), r.int(10)); if (r.next() < 0.3) s.buf.clearUpdateRanges(); return s.buf.updateRanges.length; });
add('bufCopy', (L, s, r) => s.buf.copy(ib(L, r)) === s.buf);
add('bufCopyAt', (L, s, r) => { const o = ib(L, r); return s.buf.copyAt(r.int(3), o, r.int(3)) === s.buf; });
add('bufSet', (L, s, r) => s.buf.set(Array.from({ length: r.int(3) }, () => r.int(9)), r.next() < 0.5 ? undefined : r.int(3)) === s.buf);
add('bufClone', (L, s) => { const c = s.buf.clone(s.data); s.objects.push(c); return [c.constructor.name, c.calls, c.array.buffer === s.buf.array.buffer]; });
add('bufToJSON', (L, s) => s.buf.toJSON(s.data));
add('bufOnUpload', (L, s) => { const f = function () {}; return [s.buf.onUpload(f) === s.buf, s.buf.onUploadCallback === f]; });
add('bufFresh', (L, s, r) => { s.buf = ib(L, r); s.a = iba(L, r, s.buf); s.objects.push(s.buf, s.a); });
add('newData', (L, s) => { s.data = {}; s.objects.push(s.data); });
add('sharedView', (L, s, r) => { const a2 = new s.buf.array.constructor(s.buf.array.buffer, s.buf.array.byteOffset, s.buf.array.length); const b2 = new L.IB(a2, s.buf.stride); s.objects.push(b2); return b2.toJSON(s.data); });

let seq = 0;
const steps = differential({
  title: 'InterleavedBuffer', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    if (L === UL) { seq++; streams.set('u', seeded(seq)); streams.set('l', seeded(seq)); }
    current = streams.get(side(L));
    const s = { log: [], data: {} };
    s.buf = ib(L, r);
    s.a = iba(L, r, s.buf);
    s.objects = [s.buf, s.a, s.data, s.log];
    return s;
  },
});
current = null;
con.restore();

const upIB = (C) => new C(new Float32Array(12), 4);
shape('InterleavedBuffer', UIB, lil.InterleavedBuffer, upIB);
shape('InstancedInterleavedBuffer', UIIB, lil.InstancedInterleavedBuffer, upIB);
shape('InterleavedBuffer (no args)', UIB, lil.InterleavedBuffer);
shape('InterleavedBufferAttribute', UIBA, lil.InterleavedBufferAttribute,
  (C) => new C(new (C === UIBA ? UIB : lil.InterleavedBuffer)(new Int16Array(12), 4), 3, 1));
shape('InterleavedBufferAttribute (no args)', UIBA, lil.InterleavedBufferAttribute);
if (Object.getPrototypeOf(lil.InstancedInterleavedBuffer) !== lil.InterleavedBuffer) throw new Error('IIB extends');
console.log(`InterleavedBuffer/InstancedInterleavedBuffer/InterleavedBufferAttribute: ${steps} differential steps equal`);
