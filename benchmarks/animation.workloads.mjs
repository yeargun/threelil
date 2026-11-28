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
  'tracks construct + validate': (T) => () => { const c = character(T); return sum(c) + (c.validate() ? 1 : 0); },
};
