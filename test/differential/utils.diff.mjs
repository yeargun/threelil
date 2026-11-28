import { differential, assertSame } from './harness.mjs';
import { captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/utils.js';
import * as lil from '../../dist/three.module.js';

const names = ['arrayMin', 'arrayMax', 'arrayNeedsUint32', 'getTypedArray', 'createElementNS', 'createCanvasElement', 'setConsoleFunction', 'getConsoleFunction', 'log', 'warn', 'error', 'warnOnce', 'probeAsync', 'yieldToMain', 'toNormalizedProjectionMatrix', 'toReversedProjectionMatrix', 'isTypedArray', 'ReversedDepthFuncs'];
const UL = {}, LL = {};
for (const n of names) { UL[n] = up[n]; LL[n] = lil[n]; if (typeof up[n] === 'function' && up[n].length !== lil[n].length) throw new Error(`${n}.length`); }
assertSame(up.ReversedDepthFuncs, lil.ReversedDepthFuncs, 'ReversedDepthFuncs');
if (Object.keys(up.ReversedDepthFuncs).join() !== Object.keys(lil.ReversedDepthFuncs).join()) throw new Error('ReversedDepthFuncs keys');

const con = captureConsole();
const pool = ['a', 'Color: x', 'TSL: node', 'TSL:', 'tsl: no', '', 'Matrix3: .scale() is deprecated.'];
const stack = (r) => ({ isStackTrace: true, getLocation: () => 'at ' + r, getError: (m) => 'ERR ' + m });
const param = (r) => r.pick([() => r.num(), () => r.pick(pool), () => undefined, () => null, () => ({ k: 1 }), () => stack(r.int(9)), () => ({ isStackTrace: false })])();
const params = (r) => { const p = [r.pick(pool)]; if (r.next() < 0.2) p[0] = param(r); const n = r.int(4); for (let i = 0; i < n; i++) p.push(param(r)); return r.next() < 0.05 ? [] : p; };
const arr = (r) => { const n = r.int(6); const a = Array.from({ length: n }, () => (r.next() < 0.1 ? r.pick([65535, 65534, 70000, -0, 0, NaN, 'x', undefined]) : r.num())); return r.next() < 0.2 ? Uint32Array.from(a.map((x) => Math.abs(+x || 0) % 1e6)) : a; };
const show = (list) => (...a) => { list.push(a.map((x) => (typeof x === 'object' && x ? JSON.stringify(x) : String(x))).join(' ')); };
const ops = [
  { name: 'arrayMin', run: (L, s, r) => L.arrayMin(arr(r)) },
  { name: 'arrayMax', run: (L, s, r) => L.arrayMax(arr(r)) },
  { name: 'arrayNeedsUint32', run: (L, s, r) => L.arrayNeedsUint32(arr(r)) },
  { name: 'getTypedArray', run: (L, s, r) => { const t = r.pick(['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array', 'nope']); // V8's TypeError text quotes the call site's source, so only the error class is compared.
    try { const a = L.getTypedArray(t, new ArrayBuffer(8)); return [a.constructor.name, a.length]; } catch (e) { return e.constructor.name; } } },
  { name: 'isTypedArray', run: (L, s, r) => L.isTypedArray(r.pick([() => new Float32Array(2), () => new DataView(new ArrayBuffer(2)), () => [1], () => ({}), () => new ArrayBuffer(1), () => null])()) },
  { name: 'log', run: (L, s, r) => L.log(...params(r)) },
  { name: 'warn', run: (L, s, r) => L.warn(...params(r)) },
  { name: 'error', run: (L, s, r) => L.error(...params(r)) },
  { name: 'warnOnce', run: (L, s, r) => L.warnOnce(...params(r).map((x) => (typeof x === 'object' ? String(x) : x))) },
  { name: 'setConsoleFunction', run: (L, s, r) => { const f = r.next() < 0.5 ? show(s.custom) : null; L.setConsoleFunction(f); return L.getConsoleFunction() === f; } },
  { name: 'toNormalizedProjectionMatrix', run: (L, s, r) => { const m = { elements: Array.from({ length: 16 }, () => r.num()) }; return [L.toNormalizedProjectionMatrix(m), m.elements]; } },
  { name: 'toReversedProjectionMatrix', run: (L, s, r) => { const m = { elements: Array.from({ length: 16 }, () => r.num()) }; if (r.next() < 0.5) m.elements[11] = r.pick([-1, -0, 1]); return [L.toReversedProjectionMatrix(m), m.elements]; } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => con.run(s.console, () => run(L, s, r)); }
const n = differential({
  title: 'utils', upstream: UL, threelil: LL, ops,
  setup: (L) => { L.setConsoleFunction(null); const s = { console: [], custom: [] }; s.objects = [s.console, s.custom]; return s; },
});
up.setConsoleFunction(null); lil.setConsoleFunction(null);

// Throws without a DOM, with the same error.
for (const f of ['createElementNS', 'createCanvasElement']) {
  let ea, eb; try { up[f]('canvas'); } catch (e) { ea = e; } try { lil[f]('canvas'); } catch (e) { eb = e; }
  if (ea?.message !== eb?.message) throw new Error(f);
}
globalThis.document = { createElementNS: (ns, name) => ({ ns, name, style: {} }) };
assertSame(up.createCanvasElement(), lil.createCanvasElement(), 'createCanvasElement');
assertSame(up.createElementNS('div'), lil.createElementNS('div'), 'createElementNS');
delete globalThis.document;

// Async helpers: yieldToMain (no scheduler, then a scheduler on self), probeAsync with a fake gl.
const settle = (p) => Promise.race([p.then((v) => ['ok', v], (e) => ['err', e?.message]), new Promise((res) => setTimeout(() => res(['pending']), 30))]);
assertSame(await settle(up.yieldToMain()), await settle(lil.yieldToMain()), 'yieldToMain');
globalThis.self = { scheduler: { yield: () => Promise.resolve('yielded') } };
assertSame(await settle(up.yieldToMain()), await settle(lil.yieldToMain()), 'yieldToMain scheduler');
delete globalThis.self;
const fakeGl = (seq) => { const calls = []; return { calls, SYNC_FLUSH_COMMANDS_BIT: 1, WAIT_FAILED: 0x911D, TIMEOUT_EXPIRED: 0x911B, clientWaitSync(s, b, t) { calls.push([s, b, t]); return seq.shift(); } }; };
for (const seq of [[0x911A], [0x911B, 0x911B, 0x911C], [0x911B, 0x911D]]) {
  const ga = fakeGl(seq.slice()), gb = fakeGl(seq.slice());
  assertSame([await settle(up.probeAsync(ga, 's', 1)), ga.calls], [await settle(lil.probeAsync(gb, 's', 1)), gb.calls], 'probeAsync');
}
con.restore();
console.log(`utils: ${n} differential steps equal`);
