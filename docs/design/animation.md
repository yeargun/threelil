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

## Round 2: PropertyBinding + PropertyMixer

**PropertyMixer.** Upstream picks three functions in the constructor and stores them as own fields
(`_mixBufferRegion`, `_mixBufferRegionAdditive`, `_setIdentity`), then calls them through `this` every frame.
Here one `int _kind` (lerp / slerp / select) is chosen once and `accumulate`, `accumulateAdditive`, `apply`,
`saveOriginalState` call module kernels directly (`mixRegion`, `mixRegionAdditive`, `setIdentity`, typed
`Float64Array` lerp loops, int offsets); the private `_select/_slerp/_lerp/...` prototype methods and the
`_origIndex/_addIndex/_workIndex` fields are gone (constants 3/4/5). Public state kept: `binding`, `valueSize`,
`buffer` (Float64Array, or Array for string/bool), `cumulativeWeight(Additive)`, `useCount`, `referenceCount`;
upstream's AnimationMixer still adds `_cacheIndex` as an expando. Quaternion kernels go through
`Quaternion.slerpFlat` / `multiplyQuaternionsFlat` statics as upstream (the module functions in `src/math/Quaternion.lil`
are not exported; exporting them would let the closed world call them directly).

**PropertyBinding.** The public shape is the State pattern itself, so it stays: own `getValue`/`setValue`
function properties (unbound → bound setter or `_unavailable`), the 4 getters + 12 setters on the prototype, the
`BindingType`/`Versioning`/`GetterByBindingType`/`SetterByBindingTypeAndVersioning` tables (users may patch them;
`bind()` reads them through `this` as upstream), `PropertyBinding.Composite`, the four statics with upstream's
`name`/`length`. A per-binding selected function is already the monomorphic call the int switch would give, and
replacing it with one switching `setValue` would change `binding.setValue === proto._setValue_*` identity; not done.
Internal: `parseTrackName`, `findNode` and the subtree search are module functions (no closure per call; internal
callers call them directly, not through the patchable statics), the track regex is one precomputed literal (the
compiler turns `new RegExp("...")` into a regex literal), fields upstream adds only in `bind()` stay undeclared so
own keys match at every point (A1), and the constructor's fields are written through `self` to avoid the null
pre-fill.

Verification: upstream tests 1334, same list (PropertyBinding, AnimationMixer, AnimationAction,
AnimationObjectGroup tests now run upstream's mixer/action/group JS on these two files). `test/differential/
PropertyBinding.diff.mjs`: 1,500 sequences × 16 steps over random Object3D-shaped trees (materials, `materials[]`,
`map`, skeletons with `getBoneByName`, morph dictionaries), random/invalid paths, Composite over a fake group,
all mixer kinds and branches (counted: every setter but two NeedsUpdate array variants is hit, all 12
kind×weight<1×additive combinations of `apply`), tree, binding own state, mixer buffer and console compared
bit-for-bit; a mutated setter is caught at sequence 23.

Size (prod, effort 16, whole package): 56,941 → 59,069 brotli (+2,128), 69,135 → 71,555 gzip, 293,662 → 302,962
raw, for 26 KB of upstream source.

Speed (`node benchmarks/run.mjs animation`, threelil/upstream, shared machine): `mixer core: 1k PropertyMixers x 10
frames` (16 characters × 20 bones × pos/quat/scale + morphs, two blended actions + additive layer, evaluate →
accumulate → apply → setValue) 0.94 / 0.68 / 1.03 over three runs; `PropertyBinding create + bind (1k)` 1.06 /
0.92. Parity within noise: the frame cost is dominated by the interpolants and the setters' writes into JS
objects, which are the same work on both sides. The remaining per-frame overhead upstream is in
AnimationAction/AnimationMixer (`_update`, weight/timeScale interpolants, `_lendBinding` bookkeeping): next.

## Round 3: AnimationAction + AnimationMixer + AnimationObjectGroup

**One module for action and mixer** (`src/animation/AnimationMixer.lil`): they call each other's internals every
frame, and one module avoids an import cycle. Per frame, `AnimationMixer.update` loops over the active prefix of
`_actions`. It calls `AnimationAction._update` statically, and in the same way `PropertyMixer.apply` on the active
prefix of `_bindings` (static calls on our own classes). `_update` calls `PropertyMixer.accumulate/accumulateAdditive`
statically; only `interpolant.evaluate` stays dynamic, because tracks' `createInterpolant` is a user/loader
override point.
Action scalar state is typed: `float time, timeScale, weight`, effective values, `_loopCount` (float, so a
non-finite loop delta keeps JS semantics; parity via `toInt()` = ToInt32), `bool paused/enabled/clampWhenFinished/
zeroSlope*`. Mixer: `float time, timeScale`, `int _accuIndex`, `_nActive*`.

Kept as upstream, because it is observable: field names and own-key order; `null` for `_startTime`, `_cacheIndex`,
`_byClipCacheIndex`, `_restoreTimeScale` and interpolant slots; the `_actions`/`_bindings`/`_controlInterpolants`
arrays with their active-prefix swaps; `_actionsByClip`/`_bindingsByRootAndName` dictionaries; `stats` as enumerable
configurable getters; event objects (`finished` with `direction`, `loop` with `loopDelta`, same keys); the
`__THREE_DEVTOOLS__` `observe` event (probed through the global object, as Loader). Control interpolants stay
`LinearInterpolant`s over Float32Array(2) writing one shared Float32Array(1): upstream rounds fade weights and
warp factors to float32. Calls from the action into the mixer (`_activateAction`, `_deactivateAction`,
`_isActiveAction`, `_lend/_takeBackControlInterpolant`, `dispatchEvent`) are dynamic: upstream tests patch
`mixer._activateAction` on the instance, and these calls are cold.

**AnimationObjectGroup** is cold (add/remove/uncache, `subscribe_`). Its methods take variadic arguments (`JsValue...`,
`length` 0 as upstream). Every field is written through `self`: when declared, the prod build pre-fills them in its
own order and `isAnimationObjectGroup`/`uuid` become the last own keys (A4; caught by the shape check of the
differential test, not by the dev build).

Verification: upstream 1334 tests, same list. `test/differential/AnimationMixer.diff.mjs` runs 1,200 sequences of
24 steps over random clips (vector/quaternion/number/bool tracks, all interpolations, explicit and derived
durations, normal/additive) on Object3D-shaped trees, two extra roots and a group root. It covers every public
action and mixer method, groups, and `update` with any sign. Compared after every step: trees, every action's
state, mixer layout and stats, control interpolant times/values, PropertyMixer buffers, events, console output.
Result: 28,800 steps equal, plus shape and stats descriptors. Mutations caught: Float64 control buffer (seq 110),
ping-pong ending (seq 910), loop event payload (seq 84).

Size (prod, effort 16, whole package, same sources ± these modules): 63,784 → 67,410 brotli (+3,626), 76,688 →
81,164 gzip, 326,130 → 341,203 raw. Upstream's three files minified alone (esbuild): 15,353 raw / 4,547 gzip /
4,081 brotli.

Speed (`node benchmarks/run.mjs animation`, threelil/upstream, shared machine under load): new workload
`AnimationMixer.update: 1k actions x 4 frames` (200 characters, one mixer each, five 64-track clips with blends, an
additive layer, a ping-pong clamp, cross-fades/warps re-armed every 30 frames): 0.90 / 0.94 / 0.62 / 0.98.
`AnimationMixer setup: 100 x 5 clipAction + play + uncacheRoot`: 1.09 / 0.91 / 1.07 / 0.94. Parity or better
within noise. The frame cost is the interpolants and the setters' writes into the scene objects.

## Round 4: verification in the browser, open-world `PropertyBinding.findNode`

**Multi-frame rendering.** The rendering suite (`test/render`, infra lane) freezes the clock at 0 and draws one
frame, so a mixer there only applies its clips at t = 0. `test/animation/render-frames.mjs` reuses its server (all 14
`src/animation` modules served from `dist`, everything else upstream) with upstream's deterministic injection
changed in two places: the clock runs at +1000/60 ms per animation frame, and the page draws N frames. It compares
screenshots after 1, 15, 60 and 150 frames pixel by pixel; `--self-check` renders upstream twice. Pages: keyframes,
skinning blending / additive blending / morph / IK, walk, multiple (SkeletonUtils clones), morph targets (cube, horse,
sphere), instancing + morph (`setMorphAt` via `mixer.setTime` per instance), Collada skinning, glTF, glTF
KHR_animation_pointer (material/node pointer tracks), `misc_animation_groups` (AnimationObjectGroup),
`misc_animation_keys`. `webgl_morphtargets_face` is left out: upstream differs from itself there (KTX2 textures
decoded in workers arrive at different frames; self-check diffs 456–25,877 pixels), and threelil's diffs have the same sizes.

**Bug found: patched statics ignored.** `webgl_loader_gltf_animation_pointer` differed from frame 1 (10–49% of
pixels, the dragon in the wrong place). `@needle-tools/three-animation-pointer` replaces `PropertyBinding.findNode`
with its own resolver for `.materials.<id>…`/`.nodes.<id>…` paths, and upstream's constructor, `bind()` and
`Composite` call `PropertyBinding.findNode`/`parseTrackName` through the class. The port called the module functions
directly, so the addon's resolver never ran. Fixed: those four calls go through the public statics (one property
read per binding creation/bind, cold). `PropertyBinding.diff.mjs` now replaces both statics on each side and compares
the calls (`this`, arguments), the resolved node and the written values; it fails on the old dist. Every other
upstream self-call through a public static in the slice (`PropertyBinding.create`, `AnimationClip.findByName`,
`KeyframeTrack.toJSON`, `this.CreateFromMorphTargetSequence`) already went through the class.

**Result** (dist after the fix, rebased on 48fbed0, `reports/animation-frames.json`): 16 pages, 64 screenshots, 59
equal, 42 of them showing motion since the previous screenshot. The 15 pages that run the animation API are equal at every frame
apart from `webgl_instancing_morph` (below). `webgl_loader_gltf_animation_pointer` was equal only after the fix. The
other one, `webgl_animation_skinning_ik`, calls no animation API (CCDIKSolver on a SkinnedMesh). It shows 1–2
differing pixels intermittently in threelil runs (2 of 5), and never in 3 upstream self-checks (12/12 equal). This is
an open item for core/math, not for this slice. The suite's own one-frame run (`test/render/run.mjs`) of its five
animation/morph pages is equal on programs, setup, frame calls and pixels. `webgl_instancing_morph`
differs because threelil draws 28 fewer `Math.random()` values before the page's own (3,228 vs 3,256 on that page):
upstream's `three.core.js` creates module-level scratch `Object3D`/`BufferGeometry`/`Material` objects whose uuids
draw randoms at load, and the converted core classes don't, so the page's random instance offsets shift. The animation
slice draws the same randoms per operation as upstream (clip constructor/clone/parse 4, group 4, mixer/action 0).
The same dist with `for(let i=0;i<28;i++)Math.random();` prepended is pixel-equal on that page at all four frames.
Core lane item: draw upstream's module-load uuids (the shaders lane traced the same shift to `BufferGeometry._obj`).

## Plan: the per-frame path (next rounds)

- PropertyBinding: parse once, binding kind (`Direct`, `EntireArray`, `ArrayElement`, `HasFromToArray`) ×
  versioning (`None`, `NeedsUpdate`, `MatrixWorldNeedsUpdate`) as an int; `getValue/setValue` an int switch
  instead of upstream's `GetterByBindingType[...]` / `SetterByBindingTypeAndVersioning[...][...]` tables (the
  public `GetterByBindingType`/`SetterByBindingTypeAndVersioning` arrays stay on the prototype for ABI).
- PropertyMixer: `buffer` stays a public Float64Array; mix function kind chosen once as an int (`_select`,
  `_slerp`, `_lerp`, additive variants).
- Done in round 3: AnimationAction/AnimationMixer/AnimationObjectGroup, the `AnimationMixer.update` benchmark.
- Done in round 4: the slice is `verified` (browser frames + the findNode open-world fix).
- ~~Next: switch node access to the converted Object3D when the core lane lands it~~ closed in round 27: node
  access stays `JsValue` by design (see round 27). Interpolants typed in the closed world: done in rounds 1–3.
  Then promote the slice to `verified` once the rendering suite's skinning/morph pages pass.

## Round 5: benchmarks on a quiet machine, typed `clipAction`, closed-world app blocked (A6)

**Speed** (`node benchmarks/run.mjs animation --runs 7`, load average ~5.5, dist d63ec40, threelil/upstream):
AnimationClip.parse 1.016, toJSON 1.005, clone 1.045, AnimationUtils.subclip 0.996, makeClipAdditive 1.033,
optimize 0.989, mixer core (1k PropertyMixers x 10 frames) 0.983, PropertyBinding create+bind 0.971,
**AnimationMixer.update 1k actions x 4 frames 0.886**, **setup 100x5 clipAction+play+uncacheRoot 0.925**, tracks
construct+validate 1.015. After this round's change (load spiking to 35): update 0.886, setup 0.93. The per-frame
mixer path wins by 11%. The clip-building paths are within ±5%, with clone (+4.5%) and makeClipAdditive (+3.3%)
the largest gaps. Those two run through `JsValue` track/array code (KeyframeTrack is prototype-driven: A3).

**Typed `clipAction`/`existingAction`.** Both return `AnimationAction?` (were `JsValue`); `uncacheAction` uses
the typed result. A closed app can now call `action.play()` statically. Public build: +272 raw / −1 gzip / +2
brotli against the committed dist (that dist predates other lanes' commits, so this is not a strict A/B; the only
animation diff in the output is `if(c!==null)` → `if(c)` in `uncacheAction`). Upstream tests are on the same list,
and the differentials are equal.

**Closed-world app** (`test/animation/closed/app.lil` + JS twin `app.mjs`; one Object3D, a position+quaternion clip,
`clipAction().play()`, 60 updates). It builds to 77,438 B raw but does not run: compiler issue A6. A class
instance converted with `as JsValue` is dissolved into a method-less object literal. The app first failed at
`clipAction(...).play()`. After the typed return it fails at `(this._mixer as JsValue)._activateAction(this)`, a call
that stays dynamic because upstream's tests patch it on the instance. Sizes are recorded once A6 is fixed. The pure-leaf
rule: as the materials lane measured, `export constructor` in the leaf costs nothing in a closed app. The slice's
remaining top-level installs are statics/prototype data. Most of them are behaviour: `PropertyBinding.create/
findNode/parseTrackName`, the Getter/Setter tables read via `self`, `AnimationClip.findByName`,
`KeyframeTrack.toJSON`, and the tracks' `ValueTypeName`/buffer types. They can't move into an `init*ABI()`. Pure
ABI candidates once the app runs: the AnimationUtils statics, `sanitizeNodeName`, `BindingType`/`Versioning`, and
the clip `parse`/morph-sequence statics.

## Round 6: the slice's own size per codec, and the Loader import dropped

**Measure** (`node test/animation/size/measure.mjs`, report `reports/animation-size.json`). The slice is built as a public
entry on its own (`test/animation/size`, the same 14 exports as `src/three.lil`, effort 16), and upstream's same
14 exports go through every original lane (Vite = Rolldown + Oxc, Rolldown, esbuild, Terser, Oxc, with
`build-original.mjs` settings). Both sides are also built with only the dependencies upstream's `src/animation`
imports (Quaternion, Interpolant + 5 interpolants, EventDispatcher, generateUUID; `test/animation/size/deps`), and
those are subtracted, so "own" is the slice's own bytes. Both bundles give the same result on a cross-faded
position + morph clip over 90 frames, plus the same `toJSON` and devtools `observe` event.

| | raw | gzip 9 | brotli 11 |
| --- | --- | --- | --- |
| Oxc (best lane on every codec), whole | 46,953 | 13,829 | 11,956 |
| threelil, whole, before | 74,285 | 23,050 | 19,289 |
| threelil, whole, after | 71,740 | 22,270 | 18,627 |
| deps: Oxc / threelil | 11,353 / 35,051 | 4,261 / 11,811 | 3,397 / 9,376 |
| own: Oxc | 35,600 | 9,568 | 8,559 |
| own: threelil before | 39,234 (1.102) | 11,239 (1.175) | 9,913 (1.158) |
| own: threelil after | 36,689 (1.031) | 10,459 (1.093) | 9,251 (1.081) |

- **Most of the whole-bundle gap is the dependencies, not the slice.** The converted `Quaternion.lil` imports
  Euler/Matrix3/Vector3/Matrix4 (≈22 KB raw), while upstream's Quaternion imports only MathUtils. In the full `three`
  bundle they are there anyway, so this only shows up for apps that use animation without the rest. Math/core lane item.
- **Fixed: AnimationMixer imported `_global` from Loader.lil** for the devtools probe, which pulled in Loader +
  LoadingManager. Compiler issue 9 (`typeof` of an undeclared extern global threw) is fixed in the current
  binary (`typeof __THREE_DEVTOOLS__!="undefined"` is emitted as written), so the mixer now uses upstream's probe
  exactly: −2,545 raw / −780 gzip / −662 brotli for the slice. Loader.lil's `findGlobal` workaround can go the
  same way (loaders lane). `extern JsValue globalThis` is still refused next to MathUtils' typed extern (issue 5).
- **What is left** (+1,089 raw / +891 gzip / +692 brotli of own code) is compiler output shape: 32 forwarding methods
  (`m(a){return f(this,a)}` next to the module function `f`, ≈1.7 KB raw, **A7**) and 32 declared-field
  null pre-fills (713 B raw, A1/A4, compiler lane P3).
- **Speed:** round 5's clone (1.045) and makeClipAdditive (1.033) gaps. Their emitted code matches upstream
  op for op (same `slice`/`find`/interpolant calls, the same `convertArray` short-circuit). At load 32–76 this round,
  makeClipAdditive measured 1.095 / 0.688 / 1.067 in three runs of 15. That is noise, not a code difference.
  Rerun on a quiet machine.
- A6 (closed world: `as JsValue` instance dissolved without methods) still reproduces on this binary.

## Round 7: AnimationUtils statics behind `initAnimationUtilsABI()` (pure-leaf rule)

Compiler binary 02035fd0 (A6/A7 still open), effort 16. Strict A/B: HEAD c78527f built in a scratch worktree vs this
change, same binary; raw / gzip -9 / brotli 11.

- The eight `AnimationUtils` statics are public API only: internal callers (AnimationClip, KeyframeTrack) import the
  module functions. They now install in `export void initAnimationUtilsABI()`, called from `src/three.lil` (and the
  slice entry `test/animation/size/entry.lil`) after the lane's `export constructor` lines. Same names, `name`,
  `length` and defaults; same own-key order on the class.
- Leaf `export constructor X;` lines stay: removing them makes `export constructor X;` in `src/three.lil` fail
  ("constructor re-export requires an imported constructor value") and `X as JsValue` in sibling modules an unknown
  identifier. The materials lane measured them as free in a closed app.
- Not moved, because they are behaviour in a closed app too: `PropertyBinding.create/findNode/parseTrackName`
  (the mixer and `bind()` call them through the class, round 4), `AnimationClip.parse` (AnimationLoader/ObjectLoader
  call it through the class), `AnimationClip.toJSON`/`KeyframeTrack.toJSON` (instance `toJSON` and clip `toJSON`
  dispatch through them), `findByName` (`clipAction` with a name), the track prototype data
  (`ValueTypeName`, buffer types, interpolations). `CreateFromMorphTargetSequence`/`CreateClipsFromMorphTargetSequences`
  and `sanitizeNodeName` are pure API but sit between behavioural statics; moving them would reorder the class's own
  keys, for ~0.5 KB. Not done.

| Build | before | after | delta |
| --- | --- | --- | --- |
| closed app (`test/animation/closed`, still blocked by A6 at run time) | 74,097 / 23,195 / 19,501 | 72,906 / 22,572 / 18,942 | −1,191 / −623 / −559 |
| public `dist/three.module.js` | 538,513 / 136,577 / 111,645 | 539,609 / 136,764 / 111,594 | +1,096 / +187 / −51 |
| slice entry (`test/animation/size`) | 71,740 / 22,270 / 18,627 | 71,774 / 22,286 / 18,657 | +34 / +16 / +30 |

The emitted static bodies are identical; the open-world deltas are the brotli-objective search placing the same code
differently (full dist brotli −51, slice +30). Slice own code vs Oxc: 1.032 / 1.095 / 1.084 (was 1.031 / 1.093 / 1.081).
Tests: upstream 1334, same pass/fail list; differentials 21,000 / 28,800 / 24,000 equal.

## Round 8: `?:` instead of the A2 block workarounds

Compiler binary 02035fd0 (has `?:`, d985d6ff), effort 16. Baselines are round 7's numbers: same binary, same tree
(origin/main was the round 7 rebuild). The compiler does not turn `if (c) { x = a; } else { x = b; }` into a
conditional itself, so each block costs `if(...)x=a;else x=b` vs `x=c?a:b`.

Rewritten (all exact equivalents, same evaluation order): `setEffectiveWeight`, `setEffectiveTimeScale`, `_setEndings`
(nested conditionals), the `finished` event direction in `_updateTime`, `clipAction`/`existingAction` clip lookup and
uuid, `clipAction` default blend mode, `parseKeyframeTrack` (parse vs constructor), `makeClipAdditive`'s default
reference clip. Blocks with more than one statement per branch stay as they are.

| Build | before | after | delta |
| --- | --- | --- | --- |
| closed app (`test/animation/closed`) | 72,906 / 22,572 / 18,942 | 72,338 / 22,553 / 18,934 | −568 / −19 / −8 |
| public `dist/three.module.js` | 545,745 / 138,967 / 113,420 | 545,101 / 138,966 / 113,411 | −644 / −1 / −9 |
| slice entry (`test/animation/size`) | 71,774 / 22,286 / 18,657 | 71,616 / 22,293 / 18,652 | −158 / +7 / −5 |

After rebasing on materials round 5 + webgl round 7 (2c9593d), strict A/B of the public dist against a fresh build of
origin/main in a scratch worktree: 545,301 / 138,999 / 113,394 → 545,767 / 138,938 / 113,339 (+466 / −61 / −55).
The raw sign flips between the two trees while gzip and brotli shrink both times: the effort-16 search places the
same, shorter code differently; the emitted conditionals themselves are strictly shorter.

Slice own code vs Oxc: 1.027 / 1.096 / 1.084. Tests: upstream 1334, same pass/fail list; differentials 21,000 /
28,800 / 24,000 equal.

## Round 9: `v.isArray()` intrinsic instead of the `_Array["isArray"]` workaround

Compiler binary 02035fd0, effort 16. The JsValue intrinsic `v.isArray()` (used by the shaders lane in round 15) emits
`Array.isArray(v)`, so `AnimationClip.findByName` and `flattenJSON` drop `_Array["isArray"](x) as bool`;
AnimationClip loses its `_Array` global altogether (AnimationUtils, PropertyMixer and KeyframeTrack still need the
`Array` constructor for `new _Array(n)` / `convertArray`, no typed spelling for it yet).

Re-probed the A5 workarounds on the same binary: `Infinity` is still an unknown identifier and `float` still has no
`sign()`, so `(1.0 / 0.0)` and `Math.sign` stay.

| Build | before | after | delta |
| --- | --- | --- | --- |
| slice entry (`test/animation/size`) | 71,616 / 22,293 / 18,652 | 71,187 / 22,070 / 18,541 | −429 / −223 / −111 |
| closed app (`test/animation/closed`), strict A/B, `gzip -9` / `brotli -q 11` CLI | 72,338 / 22,419 / 18,934 | 72,732 / 22,408 / 18,915 | +394 / −11 / −19 |

| public `dist/three.module.js`, strict A/B vs a fresh build of origin/main fb2e0de | 550,716 / 140,555 / 114,802 | 550,684 / 140,814 / 114,840 | −32 / +259 / +38 |

The closed-app baseline was rebuilt with the two files reverted and reproduces round 8 byte for byte (raw), so the
A/B is exact. Its raw growth is the brotli-objective search taking a different path (the fragment diff is mostly
renamed identifiers); the two rewritten sites are shorter. Slice own code vs Oxc: 1.015 / 1.072 / 1.071 (was 1.027 /
1.096 / 1.084).

The public dist loses 38 B brotli although the emitted change is a few bytes (two `x.isArray(` become
`Array.isArray(`, one `getPrototypeOf([]).constructor` global goes): the effort-16 search places the code
differently, the same sign flipping round 8 saw. Kept, because the source is now the intended spelling and the
slice and closed app shrink on the objective codec. Tests: upstream 1334, same pass/fail list; differentials 21,000 /
28,800 / 24,000 equal.

## Round 10: A7 fix measured (compiler lane binary 82a6b587 + e07d89fd)

The installed compiler is still 02035fd0; the compiler lane's binary (`~/lilscript-lanes/threelil-compiler/target/release`,
22:20) carries 82a6b587 (published methods stay in the class) and e07d89fd (template literals). Same source
(38f63db), effort 16, both binaries built back to back; sizes with `gzip -9` / `brotli -q 11` CLI, own-vs-Oxc from
`test/animation/size/measure.mjs`.

| Build | 02035fd0 | 82a6b587+ | delta |
| --- | --- | --- | --- |
| slice entry (`test/animation/size`) | 71,187 / 22,001 / 18,542 | 71,991 / 21,242 / 17,857 | +804 / −759 / −685 |
| slice own code vs Oxc (35,600 / 9,568 / 8,559) | 1.015 / 1.072 / 1.071 | 1.038 / 0.998 / 0.991 | |
| closed app (`test/animation/closed`) | 72,732 / 22,404 / 18,915 | 72,454 / 21,635 / 18,340 | −278 / −769 / −575 |

Forwarding methods in the slice: 87 → 0. With the fix the slice's own code beats every original lane on gzip and
brotli; raw stays 3.8% over Oxc (method bodies use `this.` and prototype calls instead of a mangled parameter and a
module function), and the rest of the raw gap is the A1/A4 field pre-fill. No source change needed on our side: the
gain lands when the binary is installed. The closed app still fails A6 on the new binary
(`_mixer._activateAction is not a function`), so the closed-world runtime row stays blocked. Deps in the slice
entry (Quaternion, interpolants, EventDispatcher, MathUtils, plus Vector3, Matrix3, Matrix4 and Euler that the converted Quaternion drags in; no Object3D) are 35,051 /
11,811 / 9,376 against Oxc's 11,353 / 4,261 / 3,397; those files belong to the core and math owners.
Benchmarks not rerun (load 12).


## Round 11: A7 binary on the whole public dist, and its runtime

The installed compiler is still 02035fd0. Same source (2a22dcf), effort 16, `node scripts/build.mjs` once with the installed
binary and once with the compiler lane's (82a6b587 + e07d89fd, built 22:20), back to back. The installed build reproduces
the committed dist byte for byte.

| `dist/three.module.js` | raw | gzip -9 | brotli -q 11 |
| --- | --- | --- | --- |
| 02035fd0 (installed) | 560,008 | 142,695 | 117,421 |
| 82a6b587+ (compiler lane) | 555,362 | 139,700 | 114,953 |
| delta | −4,646 | −2,995 | −2,468 |

A7 shrinks the whole library, not only the slice (other lanes' classes have the same forwarding methods).

**Speed.** Load average 18–27, so these numbers are noisy. `benchmarks/run.mjs animation --runs 7` against upstream, one pass
per binary (threelil/upstream):

| workload | 02035fd0 | 82a6b587+ |
| --- | --- | --- |
| AnimationClip.parse (200 tracks) | 0.983 | 1.004 |
| AnimationClip.toJSON (200 tracks) | 0.925 | 1.087 |
| AnimationClip.clone | 0.978 | 0.973 |
| AnimationUtils.subclip | 0.888 | 0.738 |
| AnimationUtils.makeClipAdditive | 0.807 | 1.046 |
| AnimationClip.optimize | 1.004 | 0.891 |
| mixer core: 1k PropertyMixers x 10 frames | 0.877 | 0.824 |
| PropertyBinding create + bind (1k) | 0.976 | 0.942 |
| AnimationMixer.update: 1k actions x 4 frames | 0.923 | 0.877 |
| AnimationMixer setup: 100 x 5 clipAction + play + uncacheRoot | 0.882 | 0.893 |
| tracks construct + validate | 1.033 | 1.008 |

Repeats of toJSON (A7 1.344, then 1.009) and makeClipAdditive (1.050, then 1.017) show the noise is as large as any effect.
Direct head-to-head (the two dists only, 15 alternating process pairs per workload, run twice with the order swapped),
time with A7 / time without:

| workload | pass 1 | pass 2 |
| --- | --- | --- |
| AnimationMixer.update: 1k actions x 4 frames | 1.042 | 1.083 |
| tracks construct + validate | 1.072 | 1.046 |
| AnimationUtils.makeClipAdditive | 1.045 | 0.983 |
| AnimationClip.parse (200 tracks) | 1.040 | 0.969 |
| others (pass 1 only) | toJSON 1.012, mixer core 0.961, setup 0.984, subclip 0.927, clone 1.022, optimize 1.035, bind 1.012 | |

Only two workloads come out slower with A7 in both passes: `AnimationMixer.update` (+4 to +8%) and track
construction (+5 to +7%). `validate` is byte-identical in both dists. The difference is in the calls: 02035fd0 calls
private helpers as module functions (`vx(a,…)` for `_setEndings`, `xx(this,…)` for `_bindAction`), while 82a6b587+
emits `this._setEndings(…)` and puts the `_bindAction` body in the class. That is upstream's dispatch shape, so the
A7 build stays at or under upstream on every per-frame workload (update 0.877 vs upstream in the same session). It
gives up part of the margin the module-function form had. Noted in compiler-issues A7 for a quiet-machine recheck. If
it holds, the size-first search could keep the static call for hot private methods that nobody patches. No source change this round.


## Round 12: AnimationAction's per-frame helpers as module functions (measured, dropped)

Tried: move `_update`, `_updateWeight`, `_updateTimeScale`, `_updateTime` and `_setEndings` out of `AnimationAction`
into module functions (`updateAction(a, …)` etc.; upstream's tests never touch them). The aim was to get back in source the
static calls that round 11 blamed for A7's +4–8% on `AnimationMixer.update`. Same source otherwise (28e6844), effort 16,
both binaries (installed 02035fd0, compiler lane 82a6b587+e07d89fd). raw / gzip -9 / brotli 11:

| build | before | after | delta |
| --- | --- | --- | --- |
| slice (`test/animation/size`), 02035fd0 | 47,247 / 14,305 / 12,629 | 46,687 / 14,215 / 12,553 | −560 / −90 / −76 |
| slice, 82a6b587+ | 47,153 / 13,784 / 12,200 | 46,773 / 13,756 / 12,223 | −380 / −28 / +23 |
| public dist, 02035fd0 | 556,134 / 142,620 / 117,062 | 555,739 / 142,662 / 117,179 | −395 / +42 / +117 |
| public dist, 82a6b587+ | 549,438 / 139,297 / 114,041 | 549,884 / 139,374 / 114,275 | +446 / +77 / +234 |

(The slice is ~24 KB smaller than in round 9 because other lanes' Quaternion/math deps shrank, not because of this change.)
The after builds emit what was intended: `us(a,c,!c,f)` where the lane binary's before build has `this._setEndings(…)`.

`AnimationMixer.update` (1k actions × 4 frames), time(after)/time(before), alternating child processes:

| binary | 11 pairs, A→B | 11 pairs, B→A | 21 pairs, A→B | 21 pairs, B→A |
| --- | --- | --- | --- | --- |
| 02035fd0 | 0.912 | 0.858 (1/1.166) | 1.037 | 1.006 (1/0.994) |
| 82a6b587+ | 1.016 | 1.082 (1/0.924) | 1.008 | 0.978 (1/1.023) |

Load was 10–52 during these runs. The sign flips between passes on both binaries, so there is no runtime effect
that can be measured here. Most importantly, the lane binary's method-call build (before) is not reliably slower than its
module-call build (after), so round 11's "+4–8% from A7" doesn't reproduce either. On the binary about to be installed,
the change makes the whole dist bigger on every codec. **Dropped** (source reverted). compiler-issues A7: the runtime ask
is withdrawn until a quiet-machine run shows a difference.

## Round 13 (28 Nov 23:40): A6 status, no source change

Installed `~/lilscript` binary is still 02035fd0 (19:04), so the dist rebuild on 82a6b587 is still waiting. Load is 42,
so no benchmarks were run. A6 was rechecked on the compiler lane's 23:16 binary and is still open (the repro emits
`{time:0}` with no methods). A source-side fix was considered: typing the action→mixer calls as `AnimationMixer`
instead of `as JsValue`. It was rejected. Language R8 gives unsealed classes static dispatch, and upstream's
AnimationAction tests replace `mixer._activateAction` / `_deactivateAction` on the instance, so these calls are a real
dynamic override point. The repro was sent to the compiler lane session directly.

## Round 14: AnimationClip's pure-API statics behind `initAnimationClipABI()` (closed world)

Installed binary 02035fd0, effort 16. Upper-bound probes on the closed app (`test/animation/closed`, one Object3D,
position + quaternion clip, 60 updates; raw / gzip -9 / brotli 11). A6 still blocks running the app, so these are size only.

| probe | closed app | delta |
| --- | --- | --- |
| baseline (origin/main 73e1311) | 70,195 / 21,929 / 18,669 | |
| P1: all 5 clip statics + Boolean/Color/Number/String proto data out of top level | 66,553 / 20,916 / 17,786 | −3,642 / −1,013 / −883 |
| P2: all 5 clip statics only | 67,525 / 20,865 / 17,781 | −2,670 / −1,064 / −888 |
| **P3 (landed)**: `CreateFromMorphTargetSequence`, `findByName`, `CreateClipsFromMorphTargetSequences` | 68,897 / 21,412 / 18,258 | −1,298 / −517 / −411 |

- P1 and P2 are not behaviour-preserving. `parse` is read through the class by AnimationLoader/ObjectLoader (users
  patch it). Instance `toJSON` dispatches through `this.constructor.toJSON`. Track prototype data is read by
  PropertyMixer and by user subclasses. They show where the bytes are. The track classes cost raw only
  (P1 vs P2: −972 / +51 / +5), filed as compiler issue A8.
- P3: the three statics have no internal caller once the mixer calls the module function `findClipByName`
  directly instead of `AnimationClip.findByName` (no upstream test or addon patches that static). They come after
  `parse`/`toJSON` in upstream's key order, so installing them from `src/three.lil` keeps the own-key order. Own-key
  order, names, `length` and descriptors match upstream's dist (checked); `clipAction("Walk")` by name works.
  Pre-existing and unchanged: the statics written with `JS.method*` (`parse` and the two `Create*`) are emitted as
  `function`, so they have a `prototype` and are constructible, while upstream's static methods are not (compiler issue A9).
- Passing `findClipByName as JsValue` directly instead of the arrow forwarder emits a plain `function`, which is
  constructible and has a `prototype`, unlike upstream's static method. Not used (public dist would have been −89 / +20 / +24).
- Public `dist/three.module.js`: 555,696 / 142,378 / 116,912 → 555,584 / 142,380 / 116,965 (−112 / +2 / +53).
  The emitted bodies are the same. The mixer drops a property load (`zw.findByName(…)` → `Mm(…)`) and the static
  becomes `(a,b)=>Mm(a,b)`, so the brotli +53 is the search placing the relocated install differently (the same kind of
  move gave −51 in round 7). The closed-world win (−2.2% brotli) is kept for it.

## Round 15: `AnimationUtils.subclip` fills the default Float32Array buffers in place (runtime)

Benchmarks rerun at load 7–8 (`benchmarks/run.mjs animation`, 7 runs; the rows that looked like losses rerun with 15):
parse 1.01, toJSON 1.05, clone 1.03 (15 runs: 1.00), subclip 1.09 (15 runs: 1.02), makeClipAdditive 1.01, optimize 0.94,
mixer core 1.07 (15 runs: 0.99), PropertyBinding create+bind 0.94, `AnimationMixer.update` 1k actions 0.88, mixer setup
0.99, tracks construct+validate 0.99. Everything was at parity or a win. `subclip` was published as 1.174 in reports/bench.json.

`subclip` was upstream's shape: push the kept keys into two Arrays, then `convertArray` them into new typed arrays.
It now counts the kept keys first. When both buffers are exactly `Float32Array` (the default `TimeBufferType` /
`ValueBufferType`) and the value size is an integer, it allocates the result arrays and fills them in place.
For any other buffer type (Float64Array, Arrays of string/bool tracks, user subclasses whose constructor would see
a length instead of an array), the same loop writes into `[]` sequentially, which is the same as `push`, and goes
through `convertArray` as upstream does. Results are the same: the same kept entries in order, the same float32
rounding, and NaN times kept in both passes. The `_Float32Array` constant is now shared from AnimationUtils with
KeyframeTrack and AnimationClip.

| variant (installed 02035fd0, effort 16) | slice `test/animation/size` | delta |
| --- | --- | --- |
| base (origin/main b52c845) | 46,837 / 14,176 / 12,572 | |
| v3: Float32Array or Float64Array, helper `isFloatArrayType` | 46,955 / 14,341 / 12,643 | +118 / +165 / +71 |
| **v4 (landed)**: Float32Array only | 46,872 / 14,271 / 12,651 | +35 / +95 / +79 |

- Runtime: a plain-JS prototype was 0.42 → 0.33 ms, of which `clone` is 0.085. The compiled dist (v3 shape,
  same loop) measured subclip 0.791 against upstream (15 runs). The landed v4 dist measured 0.643 (15 runs, under heavier load: upstream 0.94 ms). `npm test` green: upstream 1331/2, same list; animation differentials 21,000 + 28,800 equal. Public dist 555,332 / 142,343 / 116,881 → 555,348 / 142,447 / 116,970 (+16 / +104 / +89).
- The whole dist under v3 was 555,332 / 142,343 / 116,881 → 555,158 / 142,533 / 117,241. The compiler switched the dist's
  key pool to a prefix-coded encoding, so whole-dist deltas from this change are placement, not code. The slice
  numbers above are the code's cost.
- Trade-off: ~80 B brotli on the slice for a 21% `subclip` win. The slice already loses gzip/brotli to Oxc
  (11,956 br), mostly from the Quaternion→Euler/Matrix deps (core/math lane) and the prototype data (A8).

## Round 16: A6 fixed on the compiler lane's wip binary; first closed-world run (measurement only)

Compiler lane binary 222fabff ("wip a6", 29 Nov 01:16), effort 16. No source change.

| build | raw / gzip -9 / brotli 11 | runs |
| --- | --- | --- |
| closed app (`test/animation/closed`), installed 02035fd0 | 68,897 / 21,412 / 18,258 | throws (A6) |
| closed app, 222fabff | 77,632 / 22,193 / 18,991 | prints `29.99999999999996 0.7070999741554254`, same as the twin |
| JS twin `app.mjs`, esbuild 0.28.2 `--minify`, upstream src | 76,502 / 21,931 / 18,657 | same output |
| JS twin, Vite 8.3.8 lib mode (Rolldown + Oxc) | 98,160 / 23,414 / 19,833 | same output |

- The closed world now runs correctly. Size moves from a (broken) win to a loss against esbuild of +1,130 / +262 / +334.
  The fix keeps every reflected class whole: all prototype methods, no property mangling. Per class (closed app
  vs esbuild twin, raw): AnimationMixer 7,064 vs 6,046 (keeps the uncache*/existingAction/stopAllAction/setTime/getRoot
  methods the app never calls), AnimationAction 5,444 vs 5,342, Matrix4 9,161 vs 8,809, Matrix3 3,580 vs 3,248, Vector3
  6,640 vs 6,401. Wins: Object3D 10,238 vs 11,168, PropertyBinding 4,243 vs 5,680, PropertyMixer 1,436 vs 2,544,
  AnimationClip 892 vs 2,093, Quaternion 4,476 vs 5,442, KeyframeTrack 3,846 vs 4,131. The narrower ask (keep only the
  members a JsValue access names) went to the compiler lane, recorded under A6.
- A10 filed: any `this` escape in a constructor (method call, module function, closure capture) pre-fills every
  declared field. AnimationMixer's constructor pays 13 extra stores (~230 B raw) in the public dist. No source shape
  avoids it, because the `stats` getters capture `this`.
- Slice report refreshed (`reports/animation-size.json`, installed 02035fd0): threelil 46,872 / 14,271 / 12,651 vs Oxc
  46,953 / 13,829 / 11,956, unchanged from round 15.

## Round 17: compiler-lane wip 5040088a measured; where the slice's last bytes go (measurement only)

Compiler lane binary 5040088a ("wip a6", 29 Nov 01:37), effort 16, load ~37, no source change.

| build | installed 02035fd0 | 5040088a | Oxc |
| --- | --- | --- | --- |
| closed app (`test/animation/closed`) | 68,897 / 21,412 / 18,258 (throws, A6) | 77,632 / 22,055 / 18,991, byte-identical to 222fabff, runs | esbuild twin 76,502 / 21,931 / 18,657 |
| slice (`test/animation/size`) | 46,872 / 14,271 / 12,651 | 47,164 / 13,859 / 12,276 | 46,953 / 13,829 / 11,956 |

(gzip -9 / brotli 11; the closed-app gzip here is the `gzip -9c` CLI: 22,055 for the same bytes
round 16 listed as 22,193.) With A7 and the A6 fix the slice is at +211 / +30 / +320 against Oxc.

Per class, slice vs Oxc, raw (matched by method-name sets, `acorn`): AnimationMixer +614 (constructor +300 = A10
pre-fill; the rest is `x=x+1|0` int updates instead of `++`, ~30 B per lend/takeBack method, geometry issue 4),
AnimationAction +134, BezierInterpolant +392. Wins: PropertyBinding −1,432, AnimationClip −1,195, PropertyMixer
−1,134, Quaternion −906, KeyframeTrack −299. Outside class bodies threelil has 12,680 vs 8,705: statics installed
through `n`/`j`/`p` define helpers instead of class members, makeClipAdditive +60, subclip +136, and core's
`warn`/`error` keep a dead `if(null)null(...)` arm (filed A11).

The compiler lane's message (29 Nov): the narrow keep (only names a JsValue member access uses) applies only to
`(x as JsValue).name(...)` with the value used as nothing else. For AnimationMixer this does not help as the source
stands: the constructor's devtools `observe` event (`JS.object("detail", this)`) and `dispatchEvent` (event.target)
hand the whole mixer to JS, both upstream behaviour. PropertyMixer stays whole because bindings are held in
`JsValue` variables and arrays; typing `_bindings`/`_propertyBindings` as `PropertyMixer[]` is the source step that
lets the narrow keep shrink it once the compiler lands it.

## Round 18: the mixer's binding arrays typed as `PropertyMixer[]`

`AnimationMixer._bindings` and `AnimationAction._propertyBindings` were `JsValue` arrays read back through
`JS.assume`; both are now `PropertyMixer[]`, and the memory manager's `_addInactiveBinding` / `_removeInactiveBinding` /
`_lendBinding` / `_takeBackBinding` take a `PropertyMixer` with an `int _cacheIndex` declared on PropertyMixer (upstream's
expando from the mixer). The action's array no longer starts as `nTracks` holes: `_bindAction` fills it in track order,
so upstream's `bindings[ i ] !== undefined` is `i < bindings.length` (the first bind always reaches index `i` with
length `i`; a rebind finds it full). Upstream's re-add branch (`binding._cacheIndex === null`) never fires for a
PropertyMixer (the mixer only writes indices into it), so it is the plain `continue` upstream takes. The prototype
action is read through a typed `AnimationAction`, so no JsValue access names `_propertyBindings`. This is the source
step the compiler lane's narrow keep needs to shrink PropertyMixer in closed builds; on today's binaries:

| build (raw / gzip -9 / brotli 11) | before | after |
| --- | --- | --- |
| slice, compiler-lane 5040088a | 47,164 / 13,859 / 12,276 | 47,177 / 13,858 / 12,274 |
| slice, installed 02035fd0 | 46,872 / 14,271 / 12,651 | 47,018 / 14,251 / 12,644 |
| closed app, 5040088a | 77,632 / 22,055 / 18,991 | 77,090 / 22,069 / 18,997 (output unchanged) |

Size-neutral within noise compressed (the constructor gains `this._cacheIndex=0`, the `JS.assume` reads go). Oxc
slice row stays 46,953 / 13,829 / 11,956.

Public dist (installed 02035fd0): 557,681 / 142,363 / 117,644 committed → 557,549 / 142,386 / 117,596. `npm test` green
(upstream 1331 passed / 2 failed, same list; mixer differential 28,800 steps equal). Bench at load 9–13 (7 runs):
mixer setup (clipAction + play + uncacheRoot) 0.943 (round 15: 0.99), mixer.update 1k 0.911, mixer core 0.979,
binding 0.946, subclip 0.778; parse 1.012 / additive 1.013 are untouched paths at noise level.

## Round 19: typing `_actions` and the uuid maps, measured and dropped

Two variants of AnimationMixer, same tree (main e1d85a7), effort 16, raw / gzip -9 / brotli 11:

| build | HEAD (JsValue `_actions`, maps) | A: `AnimationAction[]`, `int?` cache indices, `ClipActions` class, `Record<…>` maps | B: `AnimationAction[]` + `int?` only, maps stay objects |
| --- | --- | --- | --- |
| slice, installed 02035fd0 | 47,018 / 14,251 / 12,644 | 47,272 / 14,320 / 12,701 | 47,336 / 14,302 / 12,669 |
| closed app, 5040088a | 77,090 / 22,069 / 18,997 | 76,925 / 22,157 / 19,101 | 77,549 / 22,096 / 19,034 |

Neither variant wins on any compressed row. Both closed apps print the same output (29.99999999999996
0.7070999741554254). Per binding, where the bytes go:
- A: each record read lowers to `r[k]??null`, 16 sites, even where the value only feeds `!= null`. Empty records
  are `{__proto__:null}`. `delete` on a record has to go through `(r as JsValue)[k]` (compiler issue A12).
- B: the typed array element call `actions[i]._update(...)` spills a comma temp in the hot loop (+17 B, A13).
- Both: the effort-16 search inlines the 154 B `defineGetter` helper into `_initMemoryManager` (+336) and the
  AnimationObjectGroup constructor (+168), and changes Object3D/Matrix4 inlining in the closed app. That swing (A14)
  is larger than the typed code's own ±70 B.

Source reverted; the diffs are described here and in A12/A13. The typing is the right shape once A12/A13 land and
A14 stops making the whole-build number move by itself: retry it then. The differential test already reads `_cacheIndex`
as `null`/int, so `int?` keeps it green without test changes. `reports/animation-size.json` refreshed:
47,018 / 14,251 / 12,644 vs Oxc 46,953 / 13,829 / 11,956 (+65 / +422 / +688).

## Round 20: compiler-lane binary 05356028 + wip measured (no source change)

Compiler lane binary 05356028 ("Keep a class whose instances reach JavaScript as a class with prototype methods",
the A6 fix) plus its uncommitted `bound` wip, built 29 Nov 02:47. Effort 16, load ~74, no bench. Same source as
round 18/19 (main c6e502c).

| build | 5040088a | 05356028 + wip | Oxc / esbuild twin |
| --- | --- | --- | --- |
| slice (`test/animation/size`) | 47,177 / 13,858 / 12,274 | 47,177 / 13,858 / 12,274 (identical) | Oxc 46,953 / 13,829 / 11,956 |
| closed app (`test/animation/closed`) | 77,090 / 22,069 / 18,997 | 75,814 / 22,286 / 19,165 | esbuild twin 76,502 / 21,931 / 18,657 |

The closed app runs and matches the twin. Raw now beats esbuild by 688 B. gzip and brotli lose by 355 and 508 B,
because hosted classes keep 34 one-line forwarders, `m(a){return f(this,a)}` (1,250 B raw, ~331 gzip, ~231
brotli, filed as A15). Cut by hand, the output would be 74,564 / 21,955 / 18,934: a win on raw and brotli
against 5040088a, within 24 B of esbuild on gzip. Nothing in the slice's source can avoid this: the forwarders sit on
methods that LilScript calls statically. Note: `gzip -9c file` stores the file name, so compare gzip sizes of files with
the same name (or use `gzip -n`).

## Round 21: benchmarks at low load, A15 call-site counts

**Speed** (`node benchmarks/run.mjs animation --runs 7`, threelil/upstream, dist d515d4f; animation source unchanged since
round 18). Load was 7.7 at the start and 11.7 at the end. Results: parse 0.999, toJSON 0.991, clone 0.915, subclip 0.849,
makeClipAdditive 0.886, optimize 0.919, mixer core 0.968, PropertyBinding create+bind 0.976, mixer.update 1k 0.839,
mixer setup 0.921, tracks construct+validate 0.977. Every row is at parity or a win. The round-18 1.012/1.013 for
parse/additive were noise. Log: test-output/anim-bench-r21.log (ignored).

**A15.** The compiler lane keeps the forwarders for hosted classes. A JS-reshaped instance (motionlil's MotionValue
own `updateAndNotify`) recursed when LilScript called `this.m()`. The next shape it plans is `m.call(r, …)` through
a hoisted prototype method. On the measured closed app (05356028+wip), the 34 forwarders (1,250 B) have 57 direct
LilScript call sites in total: at most 5 per method, 19 methods with exactly one. Per-method counts were sent to
the compiler lane.

## Round 22: `_initMemoryManager` inline in the mixer constructor (measured, dropped)

Tried: write upstream's private `_initMemoryManager()` (called once, from the constructor) inline in
`AnimationMixer.init`. The dist then loses the prototype forwarder `_initMemoryManager(){return Pe(this)}` (A15) and
the separate module function. `stats` keeps its shape.

Slice (`test/animation/size`, installed 02035fd0, effort 16, same-tree baseline 47,018 / 14,251 / 12,644):

| variant | raw | gzip | brotli |
| --- | --- | --- | --- |
| inline, `this.stats = {…}` literal at the end | 47,035 (+17) | 14,235 (−16) | 12,636 (−8) |
| inline, `stats` stored empty first, filled after | 46,932 (−86) | 14,215 (−36) | 12,604 (−40) |

The second variant puts raw below Oxc (46,953). The gap between the two variants is larger than the source
difference, probably from the effort-16 search (A14). Dropped anyway: `npm test` fails in
`test/differential/class-shape.mjs`, which requires upstream's prototype member set, and `_initMemoryManager` is one of
those members. Keeping it as a method next to the inline body would add back more than it saves. The upstream
suite (1,331 passed / 2 failed / 1 todo, the same list as upstream) and the 21,000 track/clip differential steps
passed with the change.

The aim was A10 (the 13 pre-fill stores, ~230 B raw), and the change did not remove them. Two diagnostic builds
kept the pre-fill with the stats closures removed and with the devtools probe removed. So the trigger is the
`super()` to `EventDispatcher` (or the class being hosted), not an escape. A10 in docs/compiler-issues/animation.md
is updated. This leaves the pre-fill to the compiler; no source shape in the mixer avoids it.

## Round 23: the global `Array` from `src/host.lil` instead of `Object.getPrototypeOf([]).constructor`

Five animation files (AnimationUtils, KeyframeTrack, PropertyMixer, BooleanKeyframeTrack, StringKeyframeTrack) spelled the
`Array` constructor `Object.getPrototypeOf([] as JsValue).constructor`. That workaround dates from before `src/host.lil`
exported `extern JsValue Array` (round 9 note). They now import `Array` from `host.lil`, and the output names the global
directly: five `Object.getPrototypeOf([]).constructor` expressions and three module bindings are gone. The behaviour is
the same: it is the same realm's `Array`, and with `assume_pristine_builtins` the compiler already treats it as pristine.

Slice (`test/animation/size`, installed 02035fd0, effort 16, `measure.mjs`):

| build | raw | gzip -9 | brotli 11 |
| --- | --- | --- | --- |
| before (round 18 source) | 47,018 | 14,251 | 12,644 |
| after | 46,780 (−238) | 14,220 (−31) | 12,605 (−39) |
| Oxc | 46,953 | 13,829 | 11,956 |

Raw now beats Oxc (0.996). gzip (+391) and brotli (+649) still lose. In the slice, the largest pieces left outside class
bodies are the define-helper static installs (AnimationUtils' `makeClipAdditive` 966 B / `subclip` 694 B, and
PropertyBinding's and AnimationClip's statics, all through the `init*ABI()` pure-leaf rule), Quaternion's four
`Object.defineProperty` accessors (math, not this slice), and QuaternionKeyframeTrack's `JS.method1` +
`defineProperty(name)` override.

## Round 24: class-body `InterpolantFactoryMethodLinear` override in QuaternionKeyframeTrack (measured, dropped)

Variant: `export sealed class KeyframeTrack`, `virtual JsValue InterpolantFactoryMethodLinear(...)` in the base,
`override JsValue InterpolantFactoryMethodLinear(...) { return new QuaternionLinearInterpolant(...) }` in the class
body, and no `JS.method1` / `Object.defineProperty(name)` / `defineMethod` install (A3 workaround). The compiler
accepts it (plain unsealed bases still refuse an override). The public shape is unchanged: own, non-enumerable, writable
`InterpolantFactoryMethodLinear` on `QuaternionKeyframeTrack.prototype` with `name` and `length` 1, the base method
untouched, `createInterpolant` gives `QuaternionLinearInterpolant` with the same values, a JS subclass override wins.

Same tree (main 74874ed), installed 02035fd0, effort 16:

| build | raw | gzip -9 | brotli 11 |
| --- | --- | --- | --- |
| slice, baseline | 46,780 | 14,220 | 12,605 |
| slice, variant | 46,995 (+215) | 14,357 (+137) | 12,646 (+41) |
| public dist, baseline | 570,473 | 147,499 | 121,090 |
| public dist, variant | 570,751 (+278) | 147,494 (−5) | 121,147 (+57) |

The edited code itself shrinks from 206 B to 95 B. The rest is the search: the variant's build renames the whole
file from another naming start, which ends larger (A14, round 24 data point). Dropped by the size-neutral-or-smaller
rule; the slice would also lose its raw win over Oxc (46,953). The diff is 6 lines (KeyframeTrack: `sealed`, `virtual`;
QuaternionKeyframeTrack: the class method, drop the install and the `Object`/`defineMethod` import). Retry it
whenever the binary changes, together with the round-19 typing.


## Round 25: compiler-lane wip binary of 29 Nov 03:55 measured (no source change)

Compiler lane 05356028 plus its uncommitted A15 wip (`javascript_methods.rs`, `reflected_methods` test: "LilScript's own
calls stay bound to the method bodies"), binary built 29 Nov 03:55 (sha1 48290434dc1f), effort 16, load 10–43. Same
source as round 24 (main 4206a8d). gzip -9 / brotli 11 through node zlib.

| build | installed 02035fd0 | 05356028 + wip 02:47 | wip 03:55 | best original |
| --- | --- | --- | --- | --- |
| slice (`test/animation/size`) | 46,780 / 14,220 / 12,605 | 47,177 / 13,858 / 12,274 | 46,882 / 13,806 / 12,242 | Oxc 46,953 / 13,829 / 11,956 |
| closed app (`test/animation/closed`) | throws (A6) | 75,814 / 22,286 / 19,165 | 75,734 / 22,227 / 19,091 | esbuild twin 76,502 / 21,931 / 18,657 |

- On this binary the slice beats Oxc on raw (0.998) and gzip (0.998); brotli loses by 286 B (1.024). All five original
  lanes and threelil export the same names and give the same mixer result (`measure.mjs`).
- The closed app runs and prints the twin's output. Against the esbuild twin: raw −768, gzip +296, brotli +434.
  It still has the 34 one-line hosted-class forwarders `m(a){return f(this,a)}`, 1,250 B raw, the same count as on the
  02:47 binary, so the wip's A15 change does not remove them for this app yet. Without them the app would win on gzip as well
  (round 20 estimate: −331 gzip, −231 brotli).
- reports/animation-size.json stays on the installed binary (the published one). Nothing to change in the source.


## Round 26: benchmarks on main 4b018f5 (no source change)

Compiler unchanged: installed 02035fd0 (Nov 28 19:04); compiler-lane binary still the 03:55 wip (sha1 48290434dc1f, now
committed there as b5a19772 "WIP ... not landed"), so nothing new to measure for size. dist matches src (no src/dist change
since 74874ed). Load 6.7 → 7.2 (lowest since round 21).

`node benchmarks/run.mjs animation --runs 7`, threelil/upstream: parse 0.993, toJSON 0.996, clone 0.991, subclip 0.788,
makeClipAdditive 1.011, optimize 0.994, mixer core 0.949, PropertyBinding create+bind 0.981, mixer.update 1k 0.878,
mixer setup 0.939, tracks construct+validate 1.009. The two rows above 1.0 re-run twice at `--runs 15`: makeClipAdditive
0.993 / 1.010, tracks 0.989 / 0.999, so they are parity (noise within ±1%), as in rounds 18 and 21. Every row is at parity or
a win. Log: test-output/anim-bench-r26.log (ignored).

## Round 27: node access stays `JsValue` (decision, no source change)

Object3D, Bone and SkinnedMesh are `converted` on main, so the round-4 plan item "switch PropertyBinding's node
access to the converted Object3D" came up again. It is closed without a change, because the type would be wrong,
not just costly:

- `PropertyBinding.findNode` is a public static that addons replace (@needle-tools/three-animation-pointer resolves
  KHR_animation_pointer paths through it), and `bind()` calls it through the static, as upstream does. What it
  returns is whatever the replacement returns.
- The root is any object: an Object3D, an `AnimationObjectGroup` (via `Composite`), a user's plain JS object. Its
  targets are anything a track path names: `material`/`materials[i]`, `skeleton.bones`, `morphTargetInfluences`, a
  uniform's `value`, user fields. Upstream walks it by duck typing (`root.skeleton`, `root.children`,
  `node[propertyName]`).
- A typed `Object3D` path would need an `as? Object3D` check plus the existing dynamic path for everything else:
  more code in both worlds, and the per-frame writes go through the bound `targetObject[propertyName]` /
  `resolvedProperty` slots either way, not through Object3D fields.

The per-frame cost is already in the int-selected getter/setter kinds (rounds 2 and 18). mixer.update 1k is 0.878
of upstream (round 26).

Compiler state this round: installed ~/lilscript binary unchanged (Nov 28 19:04, 02035fd0). Compiler lane binary
still the 03:55 wip (b5a19772, not landed); its round-7 log lists A15 (the 34 forwarders) as next item (3), so the
round-25 note was read. It is now working on dead constructor pre-fill (P3, which includes A1: AnimationMixer's
289 B), uncommitted in `src/js/initializers.rs`. Nothing to re-measure until a binary changes.

## Round 28: compiler-lane wip binary of 29 Nov 04:11 measured (no source change)

Compiler lane b5a19772 plus uncommitted `src/js/initializers.rs` / `src/build_tests.rs` (its P3 work: dead constructor
pre-fill), binary built 29 Nov 04:11 (sha1 e25a672576cc), effort 16, load 6–12. Same source as round 27 (main ed1b1da).
The installed ~/lilscript binary is unchanged (02035fd0, Nov 28 19:04).

| build | installed 02035fd0 | wip 03:55 | wip 04:11 | best original |
| --- | --- | --- | --- | --- |
| slice (`test/animation/size`) | 46,780 / 14,220 / 12,605 | 46,882 / 13,806 / 12,242 | 46,972 / 13,815 / 12,246 | Oxc 46,953 / 13,829 / 11,956 |
| closed app (`test/animation/closed`) | throws (A6) | 75,734 / 22,227 / 19,091 | 76,089 / 22,226 / 19,080 | esbuild twin 76,502 / 21,931 / 18,657 |

- Slice: +90 / +9 / +4 against 03:55. Raw goes from a win to +19 B over Oxc (1.000); gzip still wins (0.999); brotli
  +290 (1.024). Every lane gives the same exports and the same mixer result.
- Closed app: +355 / −1 / −11. It still runs and its output is byte-equal to the twin. 33 hosted-class forwarders
  (1,213 B raw), was 34 (1,250 B), so A15 is still open. The A1 pre-fill (289 B) does not show up as a raw drop.
- Sent to the compiler-lane session (threelil-compiler-8a). Nothing to change in the source, and
  reports/animation-size.json stays on the installed binary. test/animation/{size,closed}/dist (untracked) now hold
  04:11-wip builds.

## Round 29: compiler-lane binary of 29 Nov 04:15 measured (no source change)

The compiler lane moved to a new branch, `lane/p3-super-defaults`, cut from e07d89fd. It does not contain the
05356028/b5a19772 wip (A6 fix, hosted-class narrowing). The 04:15 binary (sha1 e49fe88e6b4e) is e07d89fd plus the
uncommitted P3 work (`src/js/initializers.rs`, dead constructor pre-fill). Effort 16, same source as round 28.
The installed ~/lilscript binary is unchanged (02035fd0, Nov 28 19:04).

| build | installed 02035fd0 | wip 04:11 | p3 04:15 | best original |
| --- | --- | --- | --- | --- |
| slice (`test/animation/size`) | 46,780 / 14,220 / 12,605 | 46,972 / 13,815 / 12,246 | 46,972 / 13,815 / 12,246 | Oxc 46,953 / 13,829 / 11,956 |
| closed app (`test/animation/closed`) | throws (A6) | 75,734 → 76,089 / 22,226 / 19,080 | throws (A6), 69,548 / 20,789 / 17,793 | esbuild twin 76,502 / 21,931 / 18,657 |

- Slice: byte-identical to the 04:11 build in all three codecs, so the +90 raw against 03:55 comes from P3 and not
  from the hosted-class wip. Every lane gives the same exports and the same mixer result.
- Closed app: `_mixer._activateAction is not a function` again, because A6's fix is not on this branch. The
  smaller size is a broken build and not a result. Noted under A6 in docs/compiler-issues/animation.md and sent to
  the compiler lane.
- Nothing to change in the source, and reports/animation-size.json stays on the installed binary.
  test/animation/{size,closed}/dist (untracked) now hold p3-04:15 builds.

## Round 30: compiler-lane binary of 29 Nov 04:21 measured (no source change)

Binary sha1 ab13baab3cdb, branch `lane/p3-super-defaults`: P3 plus a fix that stops counting stores into
base-created fields as defaults. Pinned as a scratchpad copy, because the compiler lane's target binary changes with
each branch it builds. Effort 16.

- Slice: 46,972 / 13,815 / 12,246, byte-identical to 04:11 and 04:15. Against Oxc 46,953 / 13,829 / 11,956 that is
  raw 1.000 (+19 B), gzip 0.999, brotli 1.024.
- Closed app: 69,548 / 20,789 / 17,793, byte-identical to 04:15, and it still throws `_mixer._activateAction is
  not a function` (A6). The compiler lane says A6 was never landed. It needs the owner's call because of its size
  growth elsewhere.
- P3 on AnimationMixer, per the compiler lane: the 12 pre-filled defaults stay, because the pre-fill analysis stops
  at the inlined `_initMemoryManager()` call, which could read the fields. Removing them needs an interprocedural
  step (a known callee that stores before it reads), which is next on the compiler lane's A10. The lane will
  check the +90 raw (likely issue-14 path noise) after its gates.
- reports/animation-size.json stays on the installed binary (02035fd0, unchanged).

## Round 31: compiler-lane binary of 29 Nov 04:26 measured (no source change)

Binary sha1 61c5ec96fe30, branch `lane/p3-super-defaults` (e07d89fd + uncommitted initializers.rs/build_tests.rs,
221 lines), pinned as scratchpad `lilscript-p3-0426`. Effort 16.

- Slice: 46,972 / 13,815 / 12,246, byte-identical to 04:11, 04:15 and 04:21. Against Oxc 46,953 / 13,829 / 11,956:
  raw 1.000 (+19 B), gzip 0.999, brotli 1.024. Every lane gives all exports and the same result.
- Closed app: 69,548 / 20,789 / 17,793, byte-identical to 04:15/04:21, still throws `Vb._mixer._activateAction is
  not a function` (A6, not landed; waits on the owner). The twin prints `29.99999999999996 0.7070999741554254`.
- Installed ~/lilscript binary unchanged (Nov 28 19:04); reports/animation-size.json stays on it.

## Round 32: nothing new to measure

The compiler lane committed its P3 work as 06d7ecff ("Skip a derived constructor's field defaults that a quiet base
cannot expose") on `lane/p3-super-defaults`, but its binary is still the 04:26 build (sha1 61c5ec96fe30) measured in
round 31, so slice and closed-app numbers stand: slice 46,972 / 13,815 / 12,246, closed app still throws (A6).
Installed ~/lilscript binary unchanged (Nov 28 19:04, 02035fd0). A6 and A10's interprocedural pre-fill are not on
lilscript main.

## Round 33: nothing new to measure

The compiler worktree still holds the 04:26 binary (sha1 61c5ec96fe30, `lane/p3-super-defaults` at 06d7ecff),
measured in round 31. Correction to round 32: lilscript `origin/main` is at e07d89fd (82a6b587 + e07d89fd, the A7
fix measured in round 10). The local `main` checkout is at 62a4d082 (the site row), so its compiler code is still
02035fd0. Neither has A6 or A10's interprocedural pre-fill. The installed binary is unchanged (Nov 28 19:04,
sha1 6f6a29d8da2d). The slice stays at 46,972 / 13,815 / 12,246 and the closed app still throws (A6).
