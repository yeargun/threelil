import { differential, assertSame } from './harness.mjs';
import { captureConsole } from './class-shape.mjs';
import * as up from '../../vendor/three/src/utils.js';
import * as lil from '../../dist/three.module.js';

// Only `three`'s public utils names: the internal helpers (arrayMin, getTypedArray, ...) are not exported by the
// public build; their behaviour is covered through the public methods that use them.
const names = ['createCanvasElement', 'setConsoleFunction', 'getConsoleFunction', 'log', 'warn', 'error', 'warnOnce'];
const UL = {}, LL = {};
for (const n of names) { UL[n] = up[n]; LL[n] = lil[n]; if (typeof up[n] === 'function' && up[n].length !== lil[n].length) throw new Error(`${n}.length`); }

const con = captureConsole();
const pool = ['a', 'Color: x', 'TSL: node', 'TSL:', 'tsl: no', '', 'Matrix3: .scale() is deprecated.'];
const stack = (r) => ({ isStackTrace: true, getLocation: () => 'at ' + r, getError: (m) => 'ERR ' + m });
const param = (r) => r.pick([() => r.num(), () => r.pick(pool), () => undefined, () => null, () => ({ k: 1 }), () => stack(r.int(9)), () => ({ isStackTrace: false })])();
const params = (r) => { const p = [r.pick(pool)]; if (r.next() < 0.2) p[0] = param(r); const n = r.int(4); for (let i = 0; i < n; i++) p.push(param(r)); return r.next() < 0.05 ? [] : p; };
const arr = (r) => { const n = r.int(6); const a = Array.from({ length: n }, () => (r.next() < 0.1 ? r.pick([65535, 65534, 70000, -0, 0, NaN, 'x', undefined]) : r.num())); return r.next() < 0.2 ? Uint32Array.from(a.map((x) => Math.abs(+x || 0) % 1e6)) : a; };
const show = (list) => (...a) => { list.push(a.map((x) => (typeof x === 'object' && x ? JSON.stringify(x) : String(x))).join(' ')); };
const ops = [
  { name: 'log', run: (L, s, r) => L.log(...params(r)) },
  { name: 'warn', run: (L, s, r) => L.warn(...params(r)) },
  { name: 'error', run: (L, s, r) => L.error(...params(r)) },
  { name: 'warnOnce', run: (L, s, r) => L.warnOnce(...params(r).map((x) => (typeof x === 'object' ? String(x) : x))) },
  { name: 'setConsoleFunction', run: (L, s, r) => { const f = r.next() < 0.5 ? show(s.custom) : null; L.setConsoleFunction(f); return L.getConsoleFunction() === f; } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => con.run(s.console, () => run(L, s, r)); }
const n = differential({
  title: 'utils', upstream: UL, threelil: LL, ops,
  setup: (L) => { L.setConsoleFunction(null); const s = { console: [], custom: [] }; s.objects = [s.console, s.custom]; return s; },
});
up.setConsoleFunction(null); lil.setConsoleFunction(null);

// Throws without a DOM, with the same error.
for (const f of ['createCanvasElement']) {
  let ea, eb; try { up[f]('canvas'); } catch (e) { ea = e; } try { lil[f]('canvas'); } catch (e) { eb = e; }
  if (ea?.message !== eb?.message) throw new Error(f);
}
globalThis.document = { createElementNS: (ns, name) => ({ ns, name, style: {} }) };
assertSame(up.createCanvasElement(), lil.createCanvasElement(), 'createCanvasElement');
delete globalThis.document;

con.restore();
console.log(`utils: ${n} differential steps equal`);
