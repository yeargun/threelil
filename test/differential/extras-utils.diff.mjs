// src/extras/{Controls,ImageUtils,TextureUtils}.js, upstream vs threelil. A fake DOM (canvas, 2d context,
// ImageData, image/bitmap classes) records every call per side; it is installed and removed between cases so
// both the browser path and the `typeof X === 'undefined'` (Node) path run.
import { rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import { Controls as UC } from '../../vendor/three/src/extras/Controls.js';
import { ImageUtils as UI } from '../../vendor/three/src/extras/ImageUtils.js';
import { TextureUtils as UT } from '../../vendor/three/src/extras/TextureUtils.js';
import { Texture as UTex } from '../../vendor/three/src/textures/Texture.js';
import { EventDispatcher as UED } from '../../vendor/three/src/core/EventDispatcher.js';
import * as lil from '../../dist/three.module.js';

const U = { Controls: UC, ImageUtils: UI, TextureUtils: UT, Texture: UTex, EventDispatcher: UED };
const L = lil;
const con = captureConsole();
let log = [];
const fmt = (v) => (typeof v === 'object' && v !== null ? (v.constructor?.name ?? 'Object') + (v.length !== undefined ? `[${v.length}]` : '') : typeof v === 'function' ? 'fn' : String(v));

class HTMLCanvasElement {
  constructor() { this.width = 300; this.height = 150; this.id = HTMLCanvasElement.n++; }
  getContext(kind) {
    log.push(`getContext(${kind}) #${this.id}`);
    const c = this;
    return {
      drawImage: (...a) => log.push(`drawImage(${a.map(fmt)}) on ${c.width}x${c.height}`),
      putImageData: (d, x, y) => log.push(`putImageData(${fmt(d)},${x},${y}) ${d.data ? Array.from(d.data.slice(0, 16)) : ''}`),
      getImageData: (x, y, w, h) => { log.push(`getImageData(${x},${y},${w},${h})`); const n = Math.max(0, (w | 0) * (h | 0) * 4); const data = new Uint8ClampedArray(n); for (let i = 0; i < n; i++) data[i] = (i * 37 + 11) & 255; return new ImageData(data, w, h); },
    };
  }
  toDataURL(type) { log.push(`toDataURL(${type}) #${this.id} ${this.width}x${this.height}`); return `data:${type};#${this.id}`; }
}
HTMLCanvasElement.n = 0;
class ImageData { constructor(data, width, height) { this.data = data; this.width = width; this.height = height; } }
class HTMLImageElement { constructor(w, h, src) { this.width = w; this.height = h; this.src = src; } }
class ImageBitmap { constructor(w, h) { this.width = w; this.height = h; } }
const dom = { HTMLCanvasElement, ImageData, HTMLImageElement, ImageBitmap,
  document: { createElementNS: (ns, name) => { log.push(`createElementNS(${ns},${name})`); return new HTMLCanvasElement(); } } };
const install = (on) => { for (const [k, v] of Object.entries(dom)) { if (on) globalThis[k] = v; else delete globalThis[k]; } };

let count = 0;
const canvasIds = new Map();
const run = (label, f) => {
  const out = [];
  for (const side of [U, L]) {
    log = [];
    HTMLCanvasElement.n = canvasIds.get(side) ?? 0; // per-side numbering (each side caches its own canvas)
    const msgs = [];
    let result;
    try { result = con.run(msgs, () => f(side)); } catch (e) { result = `throws ${e.constructor.name}: ${e.message}`; }
    canvasIds.set(side, HTMLCanvasElement.n);
    out.push(JSON.stringify([describe(result), log, msgs]));
  }
  if (out[0] !== out[1]) throw new Error(`${label}:\nupstream ${out[0]}\nthreelil ${out[1]}`);
  count++;
};
const describe = (v) => {
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (v instanceof HTMLCanvasElement) return `canvas ${v.width}x${v.height}`;
  if (v && typeof v === 'object') {
    if (ArrayBuffer.isView(v) || Array.isArray(v)) return `${v.constructor.name}[${Array.from(v).map((x) => Object.is(x, -0) ? '-0' : String(x))}]`;
    return Object.fromEntries(Object.keys(v).map((k) => [k, describe(v[k])]));
  }
  return typeof v === 'string' ? JSON.stringify(v) : String(v);
};

const r = rng(77);
const num = () => r.pick([() => r.int(9), () => r.int(5000), () => r.num(), () => r.next() * 40, () => undefined, () => '7', () => null])();

// --- TextureUtils ---
const formats = [1021, 1022, 1023, 1026, 1027, 1028, 1029, 1030, 1031, 1032, 1033, 33776, 33777, 33778, 33779, 35840, 35841, 35842, 35843,
  36196, 37492, 37496, 37488, 37489, 37490, 37491, ...Array.from({ length: 14 }, (_, i) => 37808 + i), 36492, 36494, 36495, 36283, 36284, 36285, 36286,
  0, 1, 1020, 1034, 37822, 36493, 36282, 36287, undefined, null, '1023', 1023.5, NaN, [1023], '37815', true];
const types = [1009, 1010, 1011, 1012, 1013, 1014, 1015, 1016, 1017, 1018, 35902, 35899, 1020, 1019, 0, undefined, '1009', 1009.5, NaN, [1009], true];
for (const f of formats) for (const t of types) for (let k = 0; k < 6; k++) {
  const w = num(), h = num();
  run(`getByteLength(${w},${h},${f},${t})`, (S) => S.TextureUtils.getByteLength(w, h, f, t));
}
const image = () => r.pick([() => undefined, () => null, () => ({ width: r.int(4) * 64, height: r.int(4) * 64 }), () => ({ width: num(), height: num() }), () => ({ height: 3 }), () => 0])();
for (let i = 0; i < 3000; i++) {
  const img = image(), aspect = r.pick([() => num(), () => r.next() * 3, () => 1])();
  const op = r.pick(['contain', 'cover', 'fill']);
  run(`${op}(${JSON.stringify(img)}, ${aspect})`, (S) => {
    const t = new S.Texture();
    if (r.next() < 0.1) t.repeat.set(5, 6);
    t.image = img;
    const back = op === 'fill' ? S.TextureUtils.fill(t) : S.TextureUtils[op](t, aspect);
    return { same: back === t, repeat: [t.repeat.x, t.repeat.y], offset: [t.offset.x, t.offset.y] };
  });
}
// Plain objects (duck-typed textures) as upstream allows.
for (const op of ['contain', 'cover', 'fill']) run(`${op}(plain)`, (S) => { const t = { image: { width: 2, height: 1 }, repeat: { x: 0, y: 0 }, offset: { x: 0, y: 0 } }; S.TextureUtils[op](t, 0.5); return t; });

// --- ImageUtils ---
const srcs = ['data:image/png;base64,AA', 'DATA:x', ' data:x', 'blob:x', 'http://x/a.png', '', 5, undefined, null, { toString: () => 'data:obj' }, ['data:', 'x']];
for (const on of [false, true]) {
  install(on);
  for (const src of srcs) for (const type of [undefined, 'image/jpeg', 'image/png']) {
    run(`getDataURL(img ${String(src)}, ${type}) dom=${on}`, (S) => S.ImageUtils.getDataURL(new HTMLImageElement(3, 2, src), type));
    run(`getDataURL(plain ${String(src)}) dom=${on}`, (S) => S.ImageUtils.getDataURL({ src, width: 7, height: 1 }, type));
    if (on) {
      run(`getDataURL(canvas ${String(src)})`, (S) => { const c = new HTMLCanvasElement(); c.src = src; return S.ImageUtils.getDataURL(c, type); });
      run(`getDataURL(ImageData ${String(src)})`, (S) => { const d = new ImageData(new Uint8ClampedArray(8), 2, 1); d.src = src; return S.ImageUtils.getDataURL(d, type); });
    }
  }
  run(`getDataURL(null) dom=${on}`, (S) => S.ImageUtils.getDataURL(null));
  const datas = [() => new Uint8Array([0, 1, 10, 127, 128, 200, 254, 255]), () => new Uint8ClampedArray([0, 3, 64, 255]), () => new Float32Array([0, 0.01, 0.04045, 0.5, 1, 2, -0.5, NaN]),
    () => new Float64Array([0.2, 0.9]), () => new Uint16Array([0, 1, 65535]), () => [0.1, '0.5', null, 1], () => new Uint8Array(0), () => 0, () => ''];
  for (const d of datas) for (let k = 0; k < 3; k++) {
    run(`sRGBToLinear(data ${fmt(d())}) dom=${on}`, (S) => S.ImageUtils.sRGBToLinear({ data: d(), width: k, height: 2 }));
  }
  for (let i = 0; i < 200; i++) {
    const n = r.int(300);
    const fl = Array.from({ length: n }, () => r.next() * 1.2 - 0.1), by = Array.from({ length: n }, () => r.int(256));
    run(`sRGBToLinear(random float ${n})`, (S) => S.ImageUtils.sRGBToLinear({ data: new Float32Array(fl), width: n }));
    run(`sRGBToLinear(random bytes ${n})`, (S) => S.ImageUtils.sRGBToLinear({ data: new Uint8Array(by), width: n }));
  }
  for (const make of [() => new HTMLImageElement(4, 3, 'x'), () => new HTMLCanvasElement(), () => new ImageBitmap(2, 5), () => new ImageBitmap(0, 0)]) {
    run(`sRGBToLinear(${make().constructor.name}) dom=${on}`, (S) => S.ImageUtils.sRGBToLinear(make()));
  }
  for (const bad of [{}, { width: 2 }, null, undefined, 5]) run(`sRGBToLinear(${String(bad)}) dom=${on}`, (S) => S.ImageUtils.sRGBToLinear(bad));
}
install(false);

// --- Controls ---
for (const args of [[], [{}], [{ a: 1 }, null], [{}, { el: 1 }], [undefined, undefined], [1, 2, 3]]) {
  run(`new Controls(${args.length})`, (S) => {
    const c = new S.Controls(...args);
    return { keys: Object.keys(c), own: JSON.stringify(c), obj: c.object === args[0], dom: c.domElement === (args.length > 1 ? (args[1] === undefined ? null : args[1]) : null), ed: c instanceof S.EventDispatcher };
  });
}
run('Controls subclass connect/disconnect', (S) => {
  const calls = [];
  class My extends S.Controls {
    constructor(o, d) { super(o, d); this.extra = 1; }
    connect(el) { calls.push('connect'); super.connect(el); }
    disconnect() { calls.push(`disconnect ${String(this.domElement && this.domElement.n)}`); }
    update(dt) { calls.push(`update ${dt}`); return 3; }
  }
  const c = new My({}, null);
  c.connect({ n: 1 }); c.connect({ n: 2 }); c.domElement = null; c.connect({ n: 3 });
  calls.push(String(c.update(0.5)), String(S.Controls.prototype.update.call(c, 1)), String(c.dispose()));
  c.addEventListener('change', (e) => calls.push(`event ${e.type}`)); c.dispatchEvent({ type: 'change' });
  return [calls, Object.keys(c), c.state, c.enabled];
});
run('Controls base connect', (S) => { const c = new S.Controls({}, { n: 1 }); const d = c.disconnect(); c.connect(7); return [c.domElement, d, c.connect(8), c.update(), c.dispose()]; });
con.restore();

shape('Controls', U.Controls, L.Controls, (C) => new C({}));
shape('ImageUtils', U.ImageUtils, L.ImageUtils);
shape('TextureUtils', U.TextureUtils, L.TextureUtils);
if (Object.getPrototypeOf(L.Controls) !== L.EventDispatcher) throw new Error('Controls extends EventDispatcher');
for (const [C, k] of [['ImageUtils', 'getDataURL'], ['ImageUtils', 'sRGBToLinear'], ['TextureUtils', 'contain'], ['TextureUtils', 'cover'], ['TextureUtils', 'fill'], ['TextureUtils', 'getByteLength']]) {
  if (L[C][k].name !== U[C][k].name || L[C][k].length !== U[C][k].length) throw new Error(`${C}.${k} name/length ${L[C][k].name}/${L[C][k].length}`);
}
console.log(`extras utils: ${count} cases equal`);
