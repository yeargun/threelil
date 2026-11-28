// Loader micro-benchmarks (loaders lane): URL helpers, Cache, LoadingManager item bookkeeping, loader
// construction and setters. ObjectLoader/BufferGeometryLoader.parse on large scenes join when converted.
const urls = Array.from({ length: 64 }, (_, i) => (i % 4 === 0 ? `data:x${i}` : i % 4 === 1 ? `//cdn.test/a${i}/b.png` : i % 4 === 2 ? `https://h.test/m/${i}.bin` : `tex/${i}.jpg`));
export const workloads = {
  'LoaderUtils.resolveURL': (T) => () => { let s = 0; for (let i = 0; i < 20000; i++) s += T.LoaderUtils.resolveURL(urls[i & 63], 'models/scene/').length; return s; },
  'LoaderUtils.extractUrlBase': (T) => () => { let s = 0; for (let i = 0; i < 20000; i++) s += T.LoaderUtils.extractUrlBase(urls[i & 63]).length; return s; },
  'Cache add/get/remove': (T) => () => {
    T.Cache.enabled = true; let s = 0;
    for (let i = 0; i < 5000; i++) { const k = urls[i & 63]; T.Cache.add(k, i); s += T.Cache.get(k); if (i & 1) T.Cache.remove(k); }
    T.Cache.clear(); T.Cache.enabled = false; return s;
  },
  'LoadingManager items': (T) => () => {
    let s = 0; const m = new T.LoadingManager(() => s++, (u, a, b) => { s += a; }, () => s--);
    for (let i = 0; i < 5000; i++) { const u = urls[i & 63]; m.itemStart(u); m.resolveURL(u); if (i % 7 === 0) m.itemError(u); m.itemEnd(u); }
    return s;
  },
  'Loader construct + setters': (T) => () => {
    let s = 0;
    for (let i = 0; i < 3000; i++) { const l = new T.FileLoader(); l.setPath('a/').setResponseType('json').setWithCredentials(true).setRequestHeader({ a: 1 }); s += l.path.length; }
    return s;
  },
  // A DataTextureLoader subclass (as RGBELoader/EXRLoader): parse result applied to a fresh DataTexture.
  'DataTextureLoader.createDataTexture': (T) => {
    const td = { data: new Float32Array(16), width: 2, height: 2, format: 1023, type: 1015, flipY: true, colorSpace: 'srgb-linear', mipmapCount: 1, generateMipmaps: false };
    class L extends T.DataTextureLoader { parse() { return td; } }
    const l = new L(); const buf = new ArrayBuffer(8);
    return () => { let s = 0; for (let i = 0; i < 2000; i++) s += l.createDataTexture(buf).minFilter; return s; };
  },
};
