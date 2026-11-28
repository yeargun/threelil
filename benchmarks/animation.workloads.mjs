// Animation data-layer benchmarks: a skinned character clip (60 bones x position/quaternion/scale tracks,
// 120 keys each) plus 20 morph-target tracks, through parse/toJSON/clone/subclip/makeClipAdditive/optimize.
function character(T) {
  const tracks = [];
  const keys = 120, times = []; for (let i = 0; i < keys; i++) times.push(i / 30);
  for (let b = 0; b < 60; b++) {
    const p = [], q = [], s = [];
    for (let i = 0; i < keys; i++) {
      p.push(Math.sin(b + i * 0.1), Math.cos(b * 0.5 + i * 0.05), (i % 7) * 0.01);
      const a = (b + i) * 0.02, l = Math.hypot(Math.sin(a), 0.3, Math.cos(a), 0.2);
      q.push(Math.sin(a) / l, 0.3 / l, Math.cos(a) / l, 0.2 / l);
      s.push(1, 1, i % 30 < 15 ? 1 : 1.05); // runs of equal keys for optimize()
    }
    tracks.push(new T.VectorKeyframeTrack(`bone${b}.position`, times, p),
      new T.QuaternionKeyframeTrack(`bone${b}.quaternion`, times, q),
      new T.VectorKeyframeTrack(`bone${b}.scale`, times, s));
  }
  for (let m = 0; m < 20; m++) {
    const v = []; for (let i = 0; i < keys; i++) v.push(i % 40 < 20 ? 0 : (i % 40) / 40);
    tracks.push(new T.NumberKeyframeTrack(`.morphTargetInfluences[${m}]`, times, v));
  }
  return new T.AnimationClip('walk', -1, tracks);
}
// The mixer's per-frame core without AnimationMixer (not converted yet): 16 characters x 20 bones x
// position/quaternion/scale plus 16 meshes x 4 morph influences = 1,024 PropertyMixers over PropertyBindings into
// Object3D-shaped nodes; two blended actions (walk, run) and an additive layer on a third of the mixers, each
// frame: interpolant.evaluate -> accumulate / accumulateAdditive -> apply -> binding.setValue, as AnimationMixer.update.
function rig(T) {
  const walk = character(T), run = character(T);
  const roots = [], mixers = [];
  for (let c = 0; c < 16; c++) {
    const root = { name: 'char' + c, uuid: 'c' + c, children: [], isObject3D: true };
    for (let b = 0; b < 20; b++) root.children.push({ name: 'bone' + b, uuid: c + 'b' + b, children: [], isObject3D: true, position: new T.Vector3(), quaternion: new T.Quaternion(), scale: new T.Vector3(1, 1, 1) });
    const mesh = { name: 'mesh', uuid: 'm' + c, children: [], isObject3D: true, geometry: { morphAttributes: { position: [] } }, morphTargetInfluences: [0, 0, 0, 0], morphTargetDictionary: {} };
    root.children.push(mesh);
    roots.push(root);
    const tracks = [];
    for (let i = 0; i < 60; i++) tracks.push(i);
    for (let i = 180; i < 184; i++) tracks.push(i);
    for (const i of tracks) {
      const tw = walk.tracks[i], tr = run.tracks[i];
      const path = i < 180 ? tw.name : 'mesh.morphTargetInfluences[' + (i - 180) + ']';
      const m = new T.PropertyMixer(T.PropertyBinding.create(root, path), tw.ValueTypeName, tw.getValueSize());
      m.saveOriginalState();
      const a = tw.createInterpolant(null), b = tr.createInterpolant(null);
      a.resultBuffer = m.buffer; b.resultBuffer = m.buffer;
      mixers.push({ m, a, b, add: i % 3 === 0 });
    }
  }
  return { roots, mixers };
}
function frames(R, n, t0) {
  let accu = 0, t = t0;
  for (let f = 0; f < n; f++) {
    t += 1 / 60; const tw = t % 3.9, tr = (t * 1.3) % 3.9;
    for (let i = 0; i < R.mixers.length; i++) {
      const x = R.mixers[i];
      x.a.evaluate(tw); x.m.accumulate(accu, 0.7);
      x.b.evaluate(tr); x.m.accumulate(accu, 0.3);
      if (x.add) { x.a.evaluate(tr); x.m.accumulateAdditive(0.2); }
    }
    for (let i = 0; i < R.mixers.length; i++) R.mixers[i].m.apply(accu);
    accu = 1 - accu;
  }
  let s = 0;
  for (const r of R.roots) for (const b of r.children) s += b.position ? b.position.x + b.quaternion.w + b.scale.z : b.morphTargetInfluences[1];
  return s;
}
const sum = (clip) => { let s = clip.duration + clip.tracks.length; for (const t of clip.tracks) s += t.times.length + t.values[t.values.length - 1]; return s; };
export const workloads = {
  'AnimationClip.parse (200 tracks)': (T) => {
    const json = T.AnimationClip.toJSON(character(T));
    return () => sum(T.AnimationClip.parse(json));
  },
  'AnimationClip.toJSON (200 tracks)': (T) => {
    const clip = character(T);
    return () => { const j = T.AnimationClip.toJSON(clip); return j.tracks.length + j.tracks[5].values[9]; };
  },
  'AnimationClip.clone': (T) => { const clip = character(T); return () => sum(clip.clone()); },
  'AnimationUtils.subclip': (T) => { const clip = character(T); return () => sum(T.AnimationUtils.subclip(clip, 'part', 10, 90)); },
  'AnimationUtils.makeClipAdditive': (T) => {
    const clip = character(T);
    return () => sum(T.AnimationUtils.makeClipAdditive(clip.clone(), 15));
  },
  'AnimationClip.optimize': (T) => { const clip = character(T); return () => sum(clip.clone().optimize()); },
  'mixer core: 1k PropertyMixers x 10 frames': (T) => { const R = rig(T); let t = 0; return () => frames(R, 10, (t = (t + 0.37) % 4)); },
  'PropertyBinding create + bind (1k)': (T) => {
    const R = rig(T); const paths = R.mixers.map((x) => x.m.binding.path);
    return () => { let s = 0; for (let i = 0; i < paths.length; i++) { const b = T.PropertyBinding.create(R.roots[i >> 6], paths[i]); b.bind(); s += b.setValue.name.length; } return s; };
  },
  'tracks construct + validate': (T) => () => { const c = character(T); return sum(c) + (c.validate() ? 1 : 0); },
};
