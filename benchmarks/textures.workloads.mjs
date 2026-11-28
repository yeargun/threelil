// Texture micro-benchmarks (materials lane): construction, copy/clone, per-frame uv matrix, transformUv,
// needsUpdate, toJSON.
export const workloads = {
  'Texture construct': (T) => () => { let s = 0; for (let i = 0; i < 2000; i++) s += new T.Texture(null, 300, 1000).wrapS; return s; },
  'DataTexture construct': (T) => { const d = new Uint8Array(16); return () => { let s = 0; for (let i = 0; i < 2000; i++) s += new T.DataTexture(d, 2, 2).image.width; return s; }; },
  'Texture clone': (T) => { const t = new T.Texture(); t.userData = { a: 1 }; return () => { let s = 0; for (let i = 0; i < 1000; i++) s += t.clone().version; return s; }; },
  'Texture updateMatrix': (T) => {
    const t = new T.Texture(); t.offset.set(0.1, 0.2); t.repeat.set(2, 3); t.center.set(0.5, 0.5);
    return () => { let s = 0; for (let i = 0; i < 20000; i++) { t.rotation = i * 1e-4; t.updateMatrix(); s += t.matrix.elements[0]; } return s; };
  },
  'Texture transformUv': (T) => {
    const t = new T.Texture(); t.wrapS = 1000; t.wrapT = 1002; t.repeat.set(3, 3); t.updateMatrix(); const uv = new T.Vector2();
    return () => { let s = 0; for (let i = 0; i < 20000; i++) { uv.set(i * 1e-4, 1 - i * 1e-4); t.transformUv(uv); s += uv.x + uv.y; } return s; };
  },
  'Texture needsUpdate/width': (T) => {
    const t = new T.Texture({ width: 4, height: 2 });
    return () => { let s = 0; for (let i = 0; i < 20000; i++) { t.needsUpdate = true; s += t.width + t.version; } return s; };
  },
  'Texture toJSON': (T) => {
    const t = new T.DataTexture(new Uint8Array(64), 4, 4);
    return () => { let s = 0; for (let i = 0; i < 300; i++) { const meta = { textures: {}, images: {} }; s += t.toJSON(meta).wrap[0] + meta.images[t.source.uuid].url.data.length; } return s; };
  },
};
