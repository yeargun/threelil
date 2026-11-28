# Animation lane design (`src/animation`)

Slice: AnimationMixer, AnimationAction, AnimationClip, KeyframeTrack + 6 tracks, PropertyBinding, PropertyMixer,
AnimationObjectGroup, AnimationUtils (14 files, 122 KB). Hot path: `AnimationMixer.update` →
`AnimationAction._update` → interpolants → `PropertyMixer.accumulate/apply` → `PropertyBinding.setValue`.

## Round 1: the data layer (AnimationUtils, KeyframeTrack, tracks/*, AnimationClip)

These are construction-time objects (loaders, clip edits); no per-frame work happens in them. Their public
surface is prototype-driven upstream and stays so, because it is observable and overridden:

- `KeyframeTrack.prototype.{ValueTypeName, TimeBufferType, ValueBufferType, DefaultInterpolation}` are plain
  assigned data properties; tracks replace them and set `InterpolantFactoryMethodLinear/Smooth = undefined`.
- `getInterpolation()` compares `createInterpolant` by identity against `this.InterpolantFactoryMethod*`, and
  GLTFLoader installs its own `createInterpolant` on instances, so `createInterpolant` is **not a declared field**:
  declared fields are pre-filled with `null` by the JS backend, and upstream's fallback
  (`this.createInterpolant === undefined` during construction with an unsupported interpolation) then stopped
  falling back. Found by the differential test; recorded in `docs/compiler-issues/animation.md` (A1).
- `QuaternionKeyframeTrack.InterpolantFactoryMethodLinear` is installed on the prototype with a class method's
  descriptor and name (a class-body override needs a `sealed` base with `virtual`, A3).
- Statics (`KeyframeTrack.toJSON`, `AnimationClip.parse/toJSON/CreateFromMorphTargetSequence/findByName/
  CreateClipsFromMorphTargetSequences`, the eight `AnimationUtils` statics) are installed with upstream's `name` and
  `length`; the ones that read `this` (`new this(...)`, `this.toJSON`) are receiver functions, so JS subclasses of
  `AnimationClip`/tracks get their own type (checked in the diff test).
- Internal calls between these files are static module functions (`convertArray`, `hasTangents`, `flattenJSON`,
  `trackToJSON`); calls on tracks/clips (`track.getValueSize()`, `clip.resetDuration()`) stay dynamic since tracks
  are any user/loader subclass.
- `AnimationUtils` is a namespace module upstream (named exports + class); `test/redirect-loader.mjs` maps its
  named exports through the class statics, as for MathUtils/DataUtils.

Verification: the 12 upstream animation test files green with these 9 files redirected (54 tests), and the whole
suite (1334) same list as upstream. `test/differential/Animation.diff.mjs`: 1,500 random sequences × 14 steps over
all track types/interpolations (incl. invalid ones), typed and plain inputs, Bezier tangents, trim/shift/scale/
optimize/validate/clone/toJSON/evaluate, clip parse/toJSON/clone/trim/optimize/subclip/makeClipAdditive/morph
sequences/findByName; state compared with typed-array types, function names and console output. Upstream itself
loops forever when a track's value size is not an integer, or a quaternion track's is not a multiple of 4
(`i !== stride` / slerp by 4): the test keeps such tracks away from the ops that would hang on both sides.

Size (prod, effort 16, whole package): 116,007 → 128,268 B raw, 35,303 → 39,010 gzip, 29,213 → 32,307 brotli
(+3,094 brotli for 46 KB of upstream source).

Speed (`node benchmarks/run.mjs animation`, threelil/upstream, 200-track character clip; two runs, 5 and 9
alternating processes, machine shared with other builds): parse 0.88 / 1.12, toJSON 1.09 / 1.02, clone 1.15 / 1.08,
subclip 0.92 / 0.94, makeClipAdditive 0.81 / 1.00, optimize 0.88 / 0.95, construct+validate 0.65 / 1.09. Parity
within noise; single-call micro (scratch): track construct 0.0095 vs 0.0103 µs, clone 0.45 vs 0.46 µs,
KeyframeTrack.toJSON 11.8 vs 15.1 µs. Native redesign of these cold paths is not worth complexity; the typed
design goes into the mixer path.

## Plan: the per-frame path (next rounds)

- PropertyBinding: parse once, binding kind (`Direct`, `EntireArray`, `ArrayElement`, `HasFromToArray`) ×
  versioning (`None`, `NeedsUpdate`, `MatrixWorldNeedsUpdate`) as an int; `getValue/setValue` an int switch
  instead of upstream's `GetterByBindingType[...]` / `SetterByBindingTypeAndVersioning[...][...]` tables (the
  public `GetterByBindingType`/`SetterByBindingTypeAndVersioning` arrays stay on the prototype for ABI).
- PropertyMixer: `buffer` stays a public Float64Array; mix function kind chosen once as an int (`_select`,
  `_slerp`, `_lerp`, additive variants).
- AnimationAction: scalar fields typed (`float time, timeScale, weight`, `int loop`), no per-frame allocation.
- AnimationMixer: `_actions`, `_bindings` arrays as upstream (their layout is read by tests), `_controlInterpolants`.
- Benchmarks: `AnimationMixer.update` with 1k actions over skinned/morph clips.
