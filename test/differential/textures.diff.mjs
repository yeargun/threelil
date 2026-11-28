// src/textures: every class, upstream vs threelil. Construction (all argument patterns), copy/clone across
// classes, toJSON (root and with meta), setValues (warnings captured), transformUv, accessors, updateMatrix,
// update ranges, layer updates, dispose events, DepthTexture's format check. Math.random is reseeded per
// operation and side so generated uuids match.
import { differential, rng } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as U from '../../vendor/three/src/Three.Core.js';
import * as lil from '../../dist/three.module.js';

const names = ['Texture', 'DataTexture', 'Data3DTexture', 'DataArrayTexture', 'CompressedTexture', 'CompressedArrayTexture',
  'CompressedCubeTexture', 'DepthTexture', 'CubeDepthTexture', 'CubeTexture', 'CanvasTexture', 'FramebufferTexture',
  'ExternalTexture', 'VideoTexture', 'VideoFrameTexture', 'HTMLTexture', 'TextureSource', 'Source'];
const realRandom = Math.random;
const seeded = (n) => { const r = rng(n * 2654435761); Math.random = r.next; };
const con = captureConsole();
const counters = new Map();

const arg = (L, r) => r.pick([() => undefined, () => null, () => r.pick([1000, 1001, 1002, 1003, 1006, 1008, 1009, 1015, 1023, 1026, 1027, 300, 301]),
  () => r.pick(['srgb', 'srgb-linear', '']), () => r.int(5), () => r.num(),
  () => ({ width: r.int(9), height: r.int(9), depth: r.int(4) }), () => ({ width: r.int(9) }), () => []])();
const video = (r) => {
  const v = { videoWidth: 4, videoHeight: 2, readyState: r.int(5), HAVE_CURRENT_DATA: 2, calls: [] };
  if (r.next() < 0.5) { v.requestVideoFrameCallback = (f) => { v.calls.push('rvfc'); return 7; }; v.cancelVideoFrameCallback = (id) => v.calls.push('cancel ' + id); }
  return v;
};
const make = (L, r, name = r.pick(names.slice(0, 16))) => {
  const a = () => arg(L, r);
  const C = L[name];
  switch (name) {
    case 'Texture': return r.next() < 0.3 ? new C() : new C(a(), a(), a(), a(), a(), a(), a(), a(), a(), a());
    case 'DataTexture': return r.next() < 0.3 ? new C() : new C(new Uint8Array([1, 2, 3, r.int(255)]), r.int(4), r.int(4), a(), a(), a(), a(), a(), a(), a(), a(), a());
    case 'Data3DTexture': case 'DataArrayTexture': return r.next() < 0.3 ? new C() : new C(new Float32Array([0.5, r.num()]), r.int(3), r.int(3), r.int(3));
    case 'CompressedTexture': return r.next() < 0.3 ? new C() : new C([{ data: new Uint8Array(2), width: 1, height: 1 }], r.int(8), r.int(8), a(), a(), a(), a(), a(), a(), a(), a(), a());
    case 'CompressedArrayTexture': return new C([], r.int(8), r.int(8), r.int(4), a(), a());
    case 'CompressedCubeTexture': return new C([{ width: 4, height: 4 }, { width: 4, height: 4 }], a(), a());
    case 'DepthTexture': return r.next() < 0.3 ? new C(r.int(9), r.int(9)) : new C(r.int(9), r.int(9), a(), a(), a(), a(), a(), a(), a(), r.pick([1026, 1027, 1023, undefined]), r.pick([1, 2, undefined]));
    case 'CubeDepthTexture': return r.next() < 0.3 ? new C(r.int(9)) : new C(r.int(9), a(), a(), a(), a(), a(), a(), a(), r.pick([1026, 1027, 1023, undefined]));
    case 'CubeTexture': return r.next() < 0.3 ? new C() : new C([{ width: 2, height: 2 }], a(), a(), a(), a(), a(), a(), a(), a(), a());
    case 'CanvasTexture': return new C({ width: r.int(9), height: r.int(9) }, a(), a(), a(), a(), a(), a(), a(), a());
    case 'FramebufferTexture': return new C(r.int(9), r.int(9));
    case 'ExternalTexture': return r.next() < 0.5 ? new C() : new C({ k: 1 });
    case 'VideoTexture': return new C(video(r), a(), a(), a(), a(), a(), a(), a(), a());
    case 'VideoFrameTexture': return new C(a(), a(), a(), a(), a(), a(), a(), a());
    case 'HTMLTexture': {
      const parent = r.next() < 0.5 ? { requestPaint() { this.painted = (this.painted ?? 0) + 1; } } : { onpaint: 1 };
      return new C(r.next() < 0.2 ? null : { parentNode: r.next() < 0.2 ? null : parent, width: 3, height: 1 }, a(), a(), a(), a(), a(), a(), a(), a());
    }
  }
};
const value = (L, r) => r.pick([() => undefined, () => r.num(), () => new L.Vector2(r.num(), r.num()), () => new L.Vector3(1, 2, 3),
  () => new L.Matrix3().set(1, 2, 3, 4, 5, 6, 7, 8, 9), () => 'x', () => true, () => null, () => ({ a: 1 })])();
const keys = ['offset', 'repeat', 'center', 'matrix', 'rotation', 'name', 'flipY', 'wrapS', 'nope', 'userData', 'format', 'image', 'wrapR', 'anisotropy'];
const seq = (L, s) => { const k = L === U ? 'u' : 'l'; const n = (counters.get(k) ?? 0) + 1; counters.set(k, n); seeded(n); };

const ops = [
  { name: 'new', run: (L, s, r) => { s.t[r.int(3)] = make(L, r); } },
  { name: 'copy', run: (L, s, r) => { const a = s.t[r.int(3)], b = s.t[r.int(3)]; return a.copy(b) === a; } },
  { name: 'clone', run: (L, s, r) => { const c = s.t[r.int(3)].clone(); s.t[r.int(3)] = c; return c.constructor.name; } },
  { name: 'toJSON', run: (L, s, r) => r.next() < 0.5 ? s.t[r.int(3)].toJSON() : (s.t[r.int(3)].toJSON(s.meta), s.meta) },
  { name: 'source.toJSON', run: (L, s, r) => s.t[r.int(3)].source.toJSON(r.next() < 0.5 ? undefined : s.meta) },
  { name: 'setValues', run: (L, s, r) => { const v = {}; for (let i = r.int(4); i > 0; i--) v[r.pick(keys)] = value(L, r); s.t[r.int(3)].setValues(v); } },
  { name: 'transformUv', run: (L, s, r) => {
    const t = s.t[r.int(3)]; t.wrapS = r.pick([1000, 1001, 1002, 7]); t.wrapT = r.pick([1000, 1001, 1002]); t.flipY = r.next() < 0.5;
    if (r.next() < 0.2) t.mapping = 301;
    t.offset.set(r.num(), r.num()); t.rotation = r.num(); t.updateMatrix();
    const uv = new L.Vector2(r.num() * 3, r.num() * 3); return t.transformUv(uv);
  } },
  { name: 'size', run: (L, s, r) => { const t = s.t[r.int(3)]; return [t.width, t.height, t.depth, t.image === t.source.data, t.images === t.image]; } },
  { name: 'image=', run: (L, s, r) => { const t = s.t[r.int(3)]; t.image = r.pick([null, { width: 2, height: 3 }, { data: new Uint16Array(3), width: 3, height: 1, depth: 1 }]); } },
  { name: 'needsUpdate', run: (L, s, r) => { const t = s.t[r.int(3)]; t.needsUpdate = r.pick([true, false, 1]); t.needsPMREMUpdate = r.pick([true, 1]); return [t.version, t.source.version, t.pmremVersion]; } },
  { name: 'ranges', run: (L, s, r) => { const t = s.t[r.int(3)]; if (r.next() < 0.3) t.clearUpdateRanges(); else t.addUpdateRange(r.int(9), r.int(9)); } },
  { name: 'layers', run: (L, s, r) => { const t = s.t[r.int(3)]; if (!t.layerUpdates) return 'none'; if (r.next() < 0.3) t.clearLayerUpdates(); else t.addLayerUpdate(r.int(4)); return [...t.layerUpdates]; } },
  { name: 'dispose', run: (L, s, r) => { const t = s.t[r.int(3)]; const ev = []; t.addEventListener('dispose', (e) => ev.push(e.type, e.target === t)); t.dispose(); return [ev, t.image?.calls]; } },
  { name: 'update', run: (L, s, r) => { const t = s.t[r.int(3)]; if (t.update) t.update(); return t.version; } },
  { name: 'setFrame', run: (L, s, r) => { const t = s.t[r.int(3)]; if (t.setFrame) t.setFrame({ displayWidth: 2, width: 9 }); return t.version; } },
  { name: 'source', run: (L, s, r) => { const src = r.next() < 0.5 ? new L.TextureSource(r.pick([null, { width: 1 }, [{ isDataTexture: true, image: { data: [1], width: 1, height: 1 } }]])) : new L.TextureSource(); s.t[r.int(3)].source = src; src.needsUpdate = r.pick([true, false]); return [src.version, src.dataReady]; } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => { seq(L, s); try { return con.run(s.log, () => run(L, s, r)); } catch (e) { if (e instanceof TypeError) throw new TypeError('engine TypeError (message names minified identifiers)'); throw e; } finally { Math.random = realRandom; } }; }

const n = differential({
  title: 'textures', upstream: U, threelil: lil, ops, sequences: 1500, length: 14,
  setup: (L, r) => { seq(L); const safe = () => { try { return make(L, r); } catch { return new L.Texture(); } };
    const s = { t: [safe(), safe(), safe()], meta: { textures: {}, images: {} }, log: [] }; Math.random = realRandom; s.objects = [s.t, s.meta, s.log]; return s; },
});
con.restore();
const args = { DepthTexture: (C) => new C(2, 2), CubeDepthTexture: (C) => new C(2), CompressedArrayTexture: (C) => new C([], 1, 1, 1), CompressedCubeTexture: (C) => new C([{ width: 1, height: 1 }]), CanvasTexture: (C) => new C({}), VideoTexture: (C) => new C({}), HTMLTexture: (C) => new C(null) };
for (const name of names) shape(name, U[name], lil[name], args[name] ?? ((C) => new C()));
for (const name of names) if (Object.getPrototypeOf(lil[name]).name !== Object.getPrototypeOf(U[name]).name) throw new Error(`${name} base class`);
console.log(`textures: ${n} differential steps equal, ${names.length} class shapes equal`);
