// Loader micro-benchmarks (loaders lane): URL helpers, Cache, LoadingManager item bookkeeping, loader
// construction and setters. ObjectLoader/BufferGeometryLoader.parse on large scenes join when converted.
// Geometry JSON as upstream toJSON writes it, built in plain JS so both sides parse identical input.
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
function bigGeometryJSON(verts) {
  return { metadata: { version: 4.7, type: 'BufferGeometry' }, uuid: 'g', type: 'BufferGeometry', data: {
    index: { type: 'Uint32Array', array: seq(verts * 3, (i) => (i * 7) % verts) },
    attributes: {
      position: { itemSize: 3, type: 'Float32Array', array: seq(verts * 3, (i) => Math.sin(i) * 10), normalized: false },
      normal: { itemSize: 3, type: 'Float32Array', array: seq(verts * 3, (i) => Math.cos(i)), normalized: false },
      uv: { itemSize: 2, type: 'Float32Array', array: seq(verts * 2, (i) => (i % 97) / 97), normalized: false },
    },
    boundingSphere: { center: [0, 0, 0], radius: 17.3 } } };
}
function smallGeometryJSON(i) {
  const data = {
    attributes: {
      position: { itemSize: 3, type: 'Float32Array', array: seq(24, (k) => k + i), normalized: false },
      color: { itemSize: 4, type: 'Uint8Array', array: seq(32, (k) => k * 3), normalized: true, name: 'c' },
      packed: { isInterleavedBufferAttribute: true, itemSize: 2, data: 'ib', offset: 2, normalized: false },
    },
    interleavedBuffers: { ib: { uuid: 'ib', buffer: 'ab', type: 'Float32Array', stride: 4 } },
    arrayBuffers: { ab: seq(32, (k) => 1065353216 + k) },
    groups: [{ start: 0, count: 3, materialIndex: 0 }, { start: 3, count: 3, materialIndex: 1 }],
  };
  if (i % 3 === 0) data.morphAttributes = { position: [{ itemSize: 3, type: 'Float32Array', array: seq(24, (k) => -k), normalized: false }] };
  return { uuid: 's' + i, type: 'BufferGeometry', name: 'g' + i, data };
}
const urls = Array.from({ length: 64 }, (_, i) => (i % 4 === 0 ? `data:x${i}` : i % 4 === 1 ? `//cdn.test/a${i}/b.png` : i % 4 === 2 ? `https://h.test/m/${i}.bin` : `tex/${i}.jpg`));
// A minimal WebAudio context for the audio rows: nodes with no-op methods, AudioParams counting ramps.
function audioMock() {
  const ctx = { currentTime: 0, ramps: 0 };
  const param = () => ({ value: 1, setTargetAtTime() {}, linearRampToValueAtTime() { ctx.ramps++; } });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, setPosition() {}, setOrientation() {} });
  ctx.destination = node();
  ctx.createGain = () => Object.assign(node(), { gain: param() });
  ctx.createBufferSource = () => Object.assign(node(), { detune: param(), playbackRate: param() });
  ctx.createPanner = () => Object.assign(node(), { positionX: param(), positionY: param(), positionZ: param(), orientationX: param(), orientationY: param(), orientationZ: param() });
  ctx.listener = Object.assign(node(), Object.fromEntries(['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'].map((k) => [k, param()])));
  return ctx;
}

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
  'BufferGeometryLoader.parse 100k verts': (T) => {
    const json = bigGeometryJSON(100000); const l = new T.BufferGeometryLoader();
    return () => { const g = l.parse(json); return g.attributes.position.count + g.index.count + g.boundingSphere.radius; };
  },
  'BufferGeometryLoader.parse 2k small': (T) => {
    const jsons = seq(2000, smallGeometryJSON); const l = new T.BufferGeometryLoader();
    return () => { let s = 0; for (const j of jsons) { const g = l.parse(j); s += g.attributes.packed.count + g.groups.length; } return s; };
  },
  // 2k material JSON of six classes (as upstream toJSON writes them; setup is not timed), textures injected.
  'MaterialLoader.parse 2k': (T) => {
    const tex = new T.Texture(); const kinds = ['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshBasicMaterial', 'MeshPhongMaterial', 'LineBasicMaterial', 'PointsMaterial'];
    const jsons = seq(2000, (i) => { const m = new T[kinds[i % 6]](); m.color.setHex(i * 77); m.opacity = (i % 10) / 10; m.transparent = i % 3 === 0; if (i % 2) m.map = tex; m.name = 'm' + i; const j = m.toJSON(); delete j.textures; delete j.images; return j; });
    const l = new T.MaterialLoader().setTextures({ [tex.uuid]: tex });
    return () => { let s = 0; for (const j of jsons) { const m = l.parse(j); s += m.opacity + (m.map ? 1 : 0); } return s; };
  },
  // Per-frame audio: a listener and 200 playing PositionalAudio under one root, updateMatrixWorld (mock WebAudio).
  'Audio: listener + 200 PositionalAudio updateMatrixWorld': (T) => {
    const ctx = audioMock(); T.AudioContext.setContext(ctx);
    const root = new T.Object3D(); const listener = new T.AudioListener(); root.add(listener);
    for (let i = 0; i < 200; i++) { const a = new T.PositionalAudio(listener); a.setBuffer({ duration: 3 }); a.play(); a.position.set(i, i & 7, -i); root.add(a); }
    let f = 0;
    return () => { let s = 0; for (let k = 0; k < 20; k++) { root.rotation.y = (f++) * 0.01; root.updateMatrixWorld(); s += ctx.ramps; } return s; };
  },
  'Audio: construct + play/pause/stop 1k': (T) => {
    const ctx = audioMock(); T.AudioContext.setContext(ctx); const listener = new T.AudioListener(); const buf = { duration: 2 };
    return () => { let s = 0; for (let i = 0; i < 1000; i++) { const a = i & 1 ? new T.Audio(listener) : new T.PositionalAudio(listener); a.setBuffer(buf); a.setLoop(true); a.play(); ctx.currentTime += 0.1; a.pause(); a.setPlaybackRate(1.5); a.stop(); s += a._progress + a.filters.length; } return s; };
  },
};
