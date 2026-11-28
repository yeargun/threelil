// Material micro-benchmarks (materials lane): construction (bare and with parameters), clone, per-frame reads
// of the renderer's fields with needsUpdate/version, setValues, toJSON.
export const workloads = {
  'MeshBasicMaterial construct': (T) => () => { let s = 0; for (let i = 0; i < 1000; i++) s += new T.MeshBasicMaterial().side; return s; },
  'MeshStandardMaterial construct+params': (T) => () => { let s = 0; for (let i = 0; i < 1000; i++) s += new T.MeshStandardMaterial({ color: 0xff0000, roughness: 0.5, transparent: true }).roughness; return s; },
  'MeshPhysicalMaterial construct': (T) => () => { let s = 0; for (let i = 0; i < 500; i++) s += new T.MeshPhysicalMaterial().ior; return s; },
  'MeshStandardMaterial clone': (T) => { const m = new T.MeshStandardMaterial({ color: 0x336699 }); m.userData = { a: 1 }; return () => { let s = 0; for (let i = 0; i < 500; i++) s += m.clone().roughness; return s; }; },
  'Material per-frame fields': (T) => {
    const ms = [new T.MeshBasicMaterial(), new T.MeshStandardMaterial(), new T.MeshPhongMaterial(), new T.LineBasicMaterial()];
    return () => { let s = 0; for (let i = 0; i < 20000; i++) { const m = ms[i & 3]; if ((i & 63) === 0) m.needsUpdate = true; s += m.version + m.blending + m.side + (m.transparent ? 1 : 0) + (m.depthTest ? 1 : 0) + m.opacity + m.alphaTest; } return s; };
  },
  'MeshPhysicalMaterial clearcoat set': (T) => { const m = new T.MeshPhysicalMaterial(); return () => { let s = 0; for (let i = 0; i < 20000; i++) { m.clearcoat = i & 1; s += m.version + m.clearcoat; } return s; }; },
  'Material setValues': (T) => { const m = new T.MeshStandardMaterial(); const p = { roughness: 0.3, metalness: 0.7, opacity: 0.5, color: 0x00ff00, normalScale: new T.Vector2(2, 2) }; return () => { let s = 0; for (let i = 0; i < 5000; i++) { m.setValues(p); s += m.roughness; } return s; }; },
  'MeshPhysicalMaterial toJSON': (T) => { const m = new T.MeshPhysicalMaterial({ clearcoat: 1, sheen: 0.5 }); return () => { let s = 0; for (let i = 0; i < 300; i++) s += Object.keys(m.toJSON()).length; return s; }; },
  'MeshStandardMaterial fromJSON': (T) => { const json = JSON.parse(JSON.stringify(new T.MeshStandardMaterial({ color: 0x123456, roughness: 0.2, alphaTest: 0.5, normalScale: new T.Vector2(2, 1) }).toJSON())); return () => { let s = 0; for (let i = 0; i < 300; i++) s += new T.MeshStandardMaterial().fromJSON(json, {}).roughness; return s; }; },
  'MeshStandardMaterial fromJSON': (T) => { const json = JSON.parse(JSON.stringify(new T.MeshStandardMaterial({ color: 0x123456, roughness: 0.2, alphaTest: 0.5, normalScale: new T.Vector2(2, 1) }).toJSON())); return () => { let s = 0; for (let i = 0; i < 300; i++) s += new T.MeshStandardMaterial().fromJSON(json, {}).roughness; return s; }; },
};
