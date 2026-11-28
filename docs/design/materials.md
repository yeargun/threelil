# threelil design: materials lane

Slice: `src/materials/**` (39 files, 311 KB upstream) and `src/textures/**` (17 files, 60 KB). Decisions carry
their measurement; superseded ones stay with a note. Contract with the renderer: `docs/design/webgl.md` §2
(webgl lane), which lists the Material and Texture fields read per frame.

## 1. Public line

Fixed: class names, constructors and their `length`, `is*` flags (own data properties, as upstream), every
property name and default, accessors (`Texture.image/width/height/depth/needsUpdate/needsPMREMUpdate`,
`CubeTexture.images`, `Material.alphaTest/needsUpdate/...`), `setValues`/`copy`/`clone`/`toJSON` results,
`dispose` events, warnings (same text through `src/utils.lil` `warn`/`warnOnce`, so `setConsoleFunction` is
honoured), statics (`Texture.DEFAULT_IMAGE/DEFAULT_MAPPING/DEFAULT_ANISOTROPY`).

Override points stay dynamic (prototype methods called through the value): `copy`, `clone`, `toJSON`,
`dispose`, `update` (VideoTexture), and every call on a member a user may have replaced (`texture.offset.copy`,
`texture.matrix.setUvTransform`, `source.getSize`): the differential test found that a static
`this.center.copy(...)` diverges once `setValues({center: matrix3})` replaced the field (upstream then throws).

## 2. Typed fields for the renderer (round 1: Texture)

The renderer-facing fields are typed own data properties with upstream names, so WebGLTextures/WebGLPrograms
read them statically once they are LilScript: `mapping`, `channel`, `wrapS`, `wrapT`, `wrapR`, `magFilter`,
`minFilter`, `format`, `type`, `unpackAlignment` (`int`), `anisotropy`, `rotation`, `version`, `pmremVersion`
(`float`, since `++` on a JS number), `generateMipmaps`, `flipY`, `premultiplyAlpha`, `matrixAutoUpdate`,
`isRenderTargetTexture`, `isArrayTexture`, `isPMREMTexture`, `normalized` (`bool`), `colorSpace` (`string`),
`offset/repeat/center` (`Vector2`), `matrix` (`Matrix3`), `source` (`TextureSource`). Values a user can assign
that do not fit (`internalFormat` string|null, `onUpdate`, `renderTarget`, `userData`, `mipmaps`,
`compareFunction`) stay `JsValue`.

No `kind` int on textures or materials as an extra own property: it would show in `Object.keys`, `for-in` and
spread of user objects. The renderer derives kinds from the `is*` flags (one read each, as upstream), or from a
module-side id-indexed table filled on first sight (planned with the webgl lane for the program key, §4).

## 3. Construction: field pre-fill and `id` (round 1)

The compiler pre-fills every declared field (writes a default first, then the real value) whenever `init`
calls something that could observe `this` before the fields are written: `super()` of any derived class, or a
mid-init `Object.defineProperty(this, 'id', ...)` (filed: docs/compiler-issues/materials.md 1). Measured on
`new Texture(...)` (2000 per batch, prod build, `node benchmarks/run.mjs textures`): `extends EventDispatcher`
+ `id` second = 2.10x upstream; pre-fill removed by hand in dist = 1.24x; no `defineProperty` at all = 0.91x.

Shape adopted:
- `Texture` and `TextureSource` are LilScript *base* classes; Texture's JS chain is linked once at module start
  (`Object.setPrototypeOf(Texture.prototype, EventDispatcher.prototype)`, `Object.setPrototypeOf(Texture,
  EventDispatcher)`), so `instanceof EventDispatcher`, `Object.getPrototypeOf(Texture) === EventDispatcher` and
  inherited methods are upstream's. EventDispatcher's constructor has no effect, so not calling it is not
  observable. Both objects stay in V8 fast mode (`%HasFastProperties`).
- `id` is defined last in `init` (non-enumerable, non-writable as upstream). **Deviation**: `id` is last in
  `Reflect.ownKeys`/`Object.getOwnPropertyNames` (upstream: second). `Object.keys`, `for-in`, JSON, spread and
  `structuredClone` are unchanged. Pure-JS check: defining it early or late costs the same; the win is only the
  missing pre-fill.
- Subclasses (`DataTexture extends Texture`, ...) still pre-fill their own 1–3 fields.

Result (prod, effort 16, `--runs 5`, threelil/upstream, shared machine ±0.15): Texture construct 1.40,
DataTexture construct 1.30, clone 1.27, updateMatrix 0.90, transformUv 0.59, needsUpdate+width 0.97,
toJSON 1.02. Construction is not a per-frame path; the rest of the gap is open (generateUUID and default-arg
code are the next suspects).

Size (prod, effort 16, whole bundle): 116,007 / 35,297 / 29,213 B (raw/gzip -9/brotli -Z) before the textures,
129,233 / 38,705 / 32,018 after: textures cost +13,226 / +3,408 / +2,805 B.

## 4. Materials (round 2)

- `Material` is a LilScript base class linked to EventDispatcher like Texture (§3), `id` defined last (same
  deviation: last among Material's own keys in `Reflect.ownKeys`). Typed fields per webgl §2: `blending`, `side`,
  `blendSrc/Dst/Equation`, `depthFunc`, `stencil*` (`int`), `opacity`, `blendAlpha`, `polygonOffsetFactor/Units`,
  `version`, `_alphaTest` (`float`), flags `bool`, `blendColor` (`Color`). Upstream `null` defaults stay `JsValue`:
  `blendSrcAlpha/DstAlpha/EquationAlpha`, `shadowSide`, `precision`, `clippingPlanes`.
- `alphaTest` and MeshPhysicalMaterial's eight 0-crossing accessors (`anisotropy`, `clearcoat`, `sheen`, ...) share
  one helper (`defineThresholdAccessor`): prototype get/set, `version` bumped when the value crosses 0.
  `reflectivity` stays an own non-enumerable accessor per instance, defined after `ior` as upstream (the get/set
  functions are shared module values instead of per-instance closures: not observable through the API).
  **Deviation**: it comes last in `Reflect.ownKeys` (upstream: after `ior`), because the derived-class pre-fill
  (compiler-issues/materials.md 1) creates every declared field before the `defineProperty` runs. Non-enumerable,
  so `Object.keys`, for-in, JSON and spread are unchanged; goes away with issue 1. *(Gone since round 3: derived
  classes declare no fields, §7.)*
- `toJSON`: the 43 always-written keys are one object literal (`metadata` first, as upstream); the ~120
  conditional ones walk a key table (spec string split once at module start into char-code kinds and keys), in
  upstream's statement order, so the output key order is upstream's. Reads each property once instead of up to
  twice (internal call order). Measured (300 x MeshPhysicalMaterial.toJSON): table with per-call `charAt/slice`
  12.1x upstream; kinds precomputed 1.85x; literal head 1.03–1.7x (shared machine noise). *(Replaced in round 4 by named reads: §8, 0.52x upstream.)*
- `fromJSON`: named statements as upstream. A key table was 3.6 KB raw smaller but 25x slower (2,074 / 10,474 ns
  per call for empty / full json vs upstream 27 / 424 ns; now 26 / 395 ns): keyed access misses V8's inline
  caches (compiler-issues/materials.md 6). ObjectLoader.parse is a published benchmark, so speed wins.
- *(Superseded by §7: subclasses no longer declare fields.)* Subclasses (15 in `Materials.lil`, ShaderMaterial + RawShaderMaterial in `ShaderMaterial.lil`) declare their
  fields typed (`Color`, `Vector2`, `Euler`, `float`, `int` for `combine`/`normalMapType`/`depthPacking`, maps
  `JsValue`), end construction with `setValues(parameters)` through the value, and call the parent's `copy` as
  `Parent.prototype.copy.call(this, source)` (= upstream `super.copy`, looked up at call time). They still pay the
  derived-class pre-fill (compiler-issues/materials.md 1).
- ShaderMaterial's default shaders are the built package's strings (build/three.module.js trims the template
  literals), so the differential test compares against `vendor/three/build/three.module.js`.
- `onBeforeCompile`, `onBeforeRender`, `customProgramCacheKey` stay prototype methods (users assign them on
  instances). `customProgramCacheKey()` returns the compiled function's source, which differs from upstream's
  text; program cache keys are internal (brief: not fixed), equality between materials is what the renderer uses.
- Differential test: test/differential/materials.diff.mjs (21,000 steps against the built package, 18 class
  shapes, own-key order of every class).

Size (prod, effort 16, whole bundle, gzip -9 / brotli 11): 313,819 / 73,709 / 61,002 B before the materials,
355,183 / 80,389 / 66,484 after: materials cost +41,364 / +6,680 / +5,482 B. Upstream on the converted boundary
(build-original, best lane) +40,608 / +7,015 / +5,429 B. Gzip wins; raw (+756) and brotli (+53) lose, and the
derived-class pre-fill alone is 6,117 B raw of the slice (compiler-issues/materials.md 1).

Speed (prod, `node benchmarks/run.mjs materials --runs 5`, threelil/upstream, shared machine): MeshBasicMaterial
construct 0.77–0.83, MeshStandardMaterial construct+params 1.07–1.50 (pre-fill), MeshPhysicalMaterial construct
0.26–0.34, clone 0.91–1.22, per-frame field reads with needsUpdate 0.94–1.18, clearcoat set (0-crossing accessor)
0.03–0.05, setValues 0.89–1.10, toJSON 1.03–1.79, fromJSON 0.99.

## 5. DOM edge

`src/textures/dom.lil`: `typeof HTMLVideoElement/VideoFrame/HTMLImageElement/HTMLCanvasElement/ImageBitmap`
guards at call time as upstream (an undeclared extern global throws on read, compiler issue 9, so each guard
catches and reads that as "undefined"). `getDataURL` is a private copy of `ImageUtils.getDataURL` until the
geometry lane converts `src/extras/ImageUtils.js`; then TextureSource calls that one. `JSON` is an extern here
until `src/host.lil` (core lane) grows one.

## 6. R12 object literals, descriptor defaults (round 3)

All 54 `JS.object(...)` calls in the slice are now R12 literals (`object{ k: v }`); dist is byte-identical. The
brief's "omit false defaults in `Object.defineProperty` descriptors" was measured on Texture's and Source's `id`
(`{value, writable:false, enumerable:false, configurable:false}` → `{value}`, same property): raw -84, gzip +21,
brotli +162 B, because five other sites in the bundle spell the full descriptor and the two copies compress for
free. Kept the full descriptor there. The reverse (Material's `{value}` spelled out in full) is +42 / +1 / +159 B,
so Material keeps `{value}`. Whole bundle unchanged: 406,400 / 96,514 / 79,975 B.

## 7. Derived classes declare no fields (round 3): pre-fill was a behaviour bug

The render suite found it: `webgl_lines_fat` threw "Cannot read properties of null (reading 'linewidth')".
examples/jsm/lines/LineMaterial.js extends ShaderMaterial with prototype accessors (`linewidth`, `opacity`, ...);
its `linewidth` setter reads `this.uniforms.linewidth`. The derived-class pre-fill (compiler-issues/materials.md 1)
wrote `this.uniforms = null; ...; this.linewidth = 0` right after `super()`, before upstream's `uniforms = {}`, so the
setter threw. Any JS subclass with an accessor on a construction field sees the same extra calls with defaults
(`isX = false`, `color = null`, ...): measured on all 32 classes with a logging subclass, 23 differed.

Shape adopted (marked `// compiler-issue: 1`): every *derived* class of the slice (15 materials, ShaderMaterial,
RawShaderMaterial, 13 textures) declares no fields; `init` binds `JsValue self = this as JsValue` after `super(...)` and
writes upstream's statements in upstream's order through it; `copy` assigns the source values as upstream does (no
casts). Base classes (Material, Texture, TextureSource) keep their typed fields: a base class has no pre-fill. The
renderer-facing per-draw fields (webgl.md §2: blending, side, depth*, stencil*, version, flags) are Material's and
stay typed; the subclass fields (`color`, maps, scalars of refreshUniforms*) are read through a material value whose
class the renderer cannot know statically anyway. Restore typed declarations when issue 1 is fixed.

Effects, all measured:
- New test `test/differential/subclass-setters.diff.mjs`: 32 classes construct with upstream's setter calls, plus a
  LineMaterial-like ShaderMaterial subclass (fails on the previous dist).
- Own-key order: MeshPhysicalMaterial's `reflectivity` is now where upstream has it (the §4 deviation is gone; the
  materials differential no longer exempts it). `id` last remains (§3).
- Size, whole bundle (prod, effort 16, gzip -9, brotli -Z): 406,400 / 96,506 / 79,975 → 398,801 / 95,986 / 79,796 B
  (raw -7,599, gzip -520, brotli -179); the pre-fill writes are gone.
- Speed (`benchmarks/run.mjs materials --runs 5`, A/B against the previous dist twice, load avg 18 on 12 cores):
  within noise. Basic construct 0.88–0.95, Standard construct+params 0.97–1.04, Physical construct 0.23–0.30, clone
  0.97–1.11, setValues 1.00–1.06 (both builds in the same ranges).
- Render suite: `webgl_lines_fat` now equal (0 px). The 11 examples that still differ on main (camera,
  instancing_dynamic/performance, postprocessing, postprocessing_outline, points_sprites, points_billboards,
  buffergeometry_points/lines, sprites, interactive_cubes) differ identically (same pixel counts) with every
  material/texture export removed from the artifact, i.e. served from upstream: not this slice.

## 8. Round 4: toJSON named reads; pure-leaf rule measured; `super.m()` measured and dropped

Compiler `~/lilscript` binary of 28 Nov 19:04 (02035fd0 and later), effort 16, prod. A/B builds of the same main
(111af5c) with only the change applied; raw / gzip -9 / brotli -Z of `dist/three.module.js`.

**toJSON (adopted).** The key table of §4 walked ~85 conditional keys with `self[key]` reads and `data[key]`
writes: 1.43–1.47x upstream (300 x MeshPhysicalMaterial.toJSON, load 5–6). Two named forms, measured:

| Form | Size vs table | toJSON vs upstream |
| --- | --- | --- |
| table (before) | 512,946 / 127,666 / 105,403 | 1.43–1.47 |
| upstream's statements, unrolled | +3,470 / +491 / +144 | 0.23 |
| named read at the site, keyed write in `putDefined` / `putColor` / `putMap` (adopted) | +1,194 / +236 / +100 | 0.52 |

The helpers keep the monomorphic named read (`self.roughness`) per key, which is what made the table slow; the
keyed write into the fresh `data` object is cheap. Statement order is upstream's (generated from
vendor/three/src/materials/Material.js), so the output key order is upstream's; each property is read once, as the
table did. Multi-key blocks (`normalMap` + `normalMapType` + `normalScale`, ...) are `if (putMap(...)) { ... }`.
The +100 B brotli is the price of a 2.8x faster toJSON; compiler issue 6 (unroll a constant key table) would give
the table's size with this speed.

**Pure-leaf rule (brief, 18:07).** Measured on a closed-world app (`.tmp/cw`: `new MeshStandardMaterial()`,
`new Texture()`, two `version` reads; 73,519 / 22,267 / 18,445 B):
- `export constructor X;` in the leaf module costs nothing in a closed app: removing every leaf one that no
  top-level code needs gave a byte-identical app. It is also required: `export constructor X;` in `src/three.lil`
  is refused ("constructor re-export requires an imported constructor value") unless the leaf exports the
  constructor value, so the leaf lines stay.
- What anchors a class is top-level code that touches it as a value: `(X as JsValue).prototype` reads,
  `setPrototypeOf`, `defineAccessor` installs. The `_XBase = (X as JsValue).prototype` reads for super calls
  anchored LineBasicMaterial (kept in an app that never uses it) and the other `copy` parents.
- What remains anchored in the slice is behaviour in both worlds, not public-only glue: Material's and Texture's
  EventDispatcher link (`dispose()` dispatches; the renderer listens), `needsUpdate`/`alphaTest`/Physical's eight
  threshold accessors (they bump `version`, which the renderer keys programs on), `CubeTexture.images`. Moving them
  into an `init*ABI()` called only from `src/three.lil` would change closed-world behaviour. Closed app cost:
  Material 13.4 KB (every method kept: toJSON, fromJSON, ...), Texture ~10 KB, MeshPhysicalMaterial 2.4 KB of the
  73.5 KB; the other ~36 KB is core/math (Matrix3/4, Vector2/3, Quaternion, Euler, Color). Needs compiler support:
  compiler-issues/materials.md 7.

**`super.copy(source)` (measured, dropped).** The compiler now has `super.m(...)` (02035fd0): it calls the parent
class's implementation directly (`copy(a){Jo(this,a);...}`), not the parent prototype's current `copy`. Replacing
the 27 `_XBase.m.call(this, ...)` sites: public −918 / +83 / −15, closed app −584 / +58 / +28 (LineBasicMaterial no
longer kept), clone speed in noise (Standard clone 1.06 → 1.04, Texture clone 1.04 → 1.06). Mixed on size, no speed
gain, and a JS patch of `Material.prototype.copy` would no longer reach the subclasses' `super.copy` (upstream's
`super` resolves through the prototype at call time). Dropped.

## 9. Round 5: where the texture 1.04–1.13x ratios come from

`benchmarks/run.mjs textures --runs 9`, three runs, load 7–16: Texture construct 1.05, DataTexture construct
1.06–1.09, Texture clone 1.04–1.07, updateMatrix 1.09–1.13. The emitted Texture constructor and `updateMatrix`
are upstream's statements, so each part was timed in isolation (scratch script, 21 medians):

| Part | upstream | threelil | threelil, top-level `let` → `var` (measurement copy) |
| --- | --- | --- | --- |
| `Matrix3.setUvTransform` x 20,000 | 4.85–4.88 ms | 4.85–5.21 | 4.67–4.72 |
| `generateUUID` x 2,000 | 1.82–1.85 | — | 1.90–1.93 |
| `new Source(null)` x 2,000 | 2.88–2.91 | — | 3.10–3.13 |
| `new Texture(...)` x 2,000 | 5.73–5.76 | — | 6.13–6.23 |

- updateMatrix: the whole gap is the top-level `let` list (root compiler issue #4, the compiler lane's P0);
  with `var` it is 0.99x. Nothing to change in this slice.
- Construct: about 0.16 of the 0.4 ms gap is core's `generateUUID` (two per texture: Texture.uuid and
  TextureSource.uuid), which reads `Math.random` through the module alias `_math`. The rest is spread over
  TextureSource/Vector2/Matrix3 (core) and is under 2% of construction each.
- Found on the way: `Source` (deprecated alias of TextureSource, r186) was missed in round 3 and still pre-filled
  `isSource = false` before `isSource = true` (a JS subclass setter saw both). Fixed with the §7 shape;
  subclass-setters.diff.mjs now covers 33 classes and failed on the old dist.
- The same pre-fill pattern exists outside this slice (emitted `super(...);this.isX=!1;...`): BufferAttribute,
  BufferGeometry, InstancedBufferAttribute/Geometry, InstancedInterleavedBuffer, UniformsGroup (core); FileLoader,
  ImageBitmapLoader, MaterialLoader, HttpError (loaders); the Curve classes, CurvePath, Path, Shape (geometry);
  AnimationMixer, CubicInterpolant (animation).

## 10. Round 6: rendering evidence for the classes the default suite never constructs

The default 43-example suite constructed none of PointsMaterial (in an equal example), ShadowMaterial, the three
Compressed* textures, VideoTexture or HTMLTexture. Sixteen more upstream examples were rendered (dist 2c9593d,
`node test/render/run.mjs <names>`, upstream self-check first) and `scripts/materials/render-coverage.mjs` (the
artifact with an `isX` setter counter on every material/texture prototype) listed what each constructs:

| Example | self-check | vs threelil | frame calls | constructs (this slice, new evidence) |
| --- | --- | --- | --- | --- |
| webgl_clipping_stencil | equal | equal | 691 | ShadowMaterial |
| webgl_random_uv | equal | equal | 0 | ShadowMaterial |
| webgl_geometry_convex | equal | equal | 282 | PointsMaterial |
| webgl_loader_texture_dds / _ktx / _pvrtc / _ktx2 | equal | equal | 669 / 422 / 349 / 98 | CompressedTexture |
| webgl_texture2darray_compressed / _layerupdate | equal | equal | 79 / 0 | CompressedArrayTexture |
| webgl_materials_envmaps_fasthdr | equal | equal | 575 | CompressedCubeTexture (KTX2 cube) |
| webgl_materials_video / webgl_video_panorama_equirectangular | equal | equal | 5,692 / 85 | VideoTexture (media fetch aborted on both sides in headless shell) |
| webgl_materials_texture_html | equal | equal | 119 | HTMLTexture |
| webgl_geometry_spline_editor | equal | DIFF 112 px, setup≠ | 0 | (core/geometry randoms, not this slice) |
| webgl_buffergeometry_drawrange / _points_interleaved | equal | DIFF 22,397 / 50,983 px, frame≠ | 156 / 75 | same BufferGeometry-randoms family as round 3 |

Those 8 files plus the `Materials.js` index are now `verified` (slice 34/36). ExternalTexture and VideoFrameTexture are used by no upstream WebGL example (only XR and `webgpu_video_frame`), so they stay `converted`
with textures.diff.mjs evidence. Adding the 13 equal examples to the default `EXAMPLES` list is the infra lane's
call (test/render is theirs).

The 28 Nov 18:23 audit in the lane brief (subclass constructor pre-fill, 5,550 B) describes the dist before round 3:
the current emitted `MeshStandardMaterial` constructor is `super();let b=this;b.isMeshStandardMaterial=!0;...`
with no pre-fill, and subclass-setters.diff.mjs guards it.

## 11. Round 7: ExternalTexture and VideoFrameTexture rendered

No upstream WebGL example builds these two classes. `scripts/materials/render-external.mjs` builds one scene with
upstream r187 (`/upstream/build`) and with threelil in mixed mode (`/threelil/build`, the rendering suite's server),
in chrome-headless-shell 151 on SwiftShader at 48×32. It compares public state and `readPixels` at each step:

| Step | Result |
| --- | --- |
| `VideoFrameTexture()` state; `setFrame(VideoFrame from canvas)` gives version 1 | equal |
| frame 0 render, then `setFrame` frame 1 and `update()` (no-op), render | equal, 128 colours each, frames differ |
| `clone()`: constructor, image, filters, colorSpace; render the clone | equal |
| `ExternalTexture(raw GL 2D texture)`: state, render, `clone()` render | equal, 16 colours |
| `sourceTexture = null` render | equal |
| `ExternalTexture(raw GL 2D-array texture)` as a `sampler2DArray` ShaderMaterial uniform (setTexture2DArray path) | equal, 4 colours |
| `gl.getError()`, console | 0, empty on both sides |

The slice now has 36 of 36 files verified. Speed rows still over 1.0 (round 5): Material setValues at 1.02–1.07
and MeshStandard clone at 1.04, neither explained by a filed issue yet.

## 12. Round 8: derived constructors write through `this` (V8 in-object slots)

The remaining material speed rows (Standard clone 1.04–1.09, setValues 1.02–1.08 in separate-process runs) came
from object shape, not from the code. The emitted `setValues`, `copy` and `clone` are upstream's statements, and
each `setValues` key timed alone (roughness, opacity, color hex, normalScale) is 0.98–1.03. The shape is the
cause: V8 reserves in-object slots from the literal `this.x =` writes in a constructor, and §7's derived classes
wrote through `JsValue self = this as JsValue`, emitted as `let b=this;b.x=...`, which V8 does not count.
`%DebugPrint` on upstream `MeshStandardMaterial`: 680 B, every field in-object. On threelil before this round:
496 B plus `PropertyArray[24]` (compiler-issues/materials.md 9).

Change: each derived `init` in the slice writes `(this as JsValue).x = ...` and declares no alias. That is 31
constructors (15 materials, ShaderMaterial, 15 textures/sources, `.tmp/initself.mjs`). HTMLTexture keeps `self`
because its `onpaint` closure captures it. After the change every material and texture class has upstream's
instance size with an empty out-of-object store (checked for 33 classes: 680/568/688/552/... B, `FixedArray[0]`).

Speed, in-process interleaved A/B (upstream, before, after in one node process, 300 samples each, two runs, load
8–25), ratio to upstream:

| Workload | before | after |
| --- | --- | --- |
| MeshBasicMaterial construct | 0.996–0.998 | 0.979–0.989 |
| MeshStandardMaterial construct+params | 1.035–1.037 | 0.986–0.991 |
| MeshPhysicalMaterial construct | 0.350–0.351 | 0.259–0.261 |
| MeshStandardMaterial clone | 1.056–1.064 | 0.973–0.984 |
| Material per-frame fields | 1.008–1.021 | 1.003–1.022 |
| Material setValues | 1.000–1.009 | 1.000–1.026 |
| MeshPhysicalMaterial toJSON | 0.546–0.557 | 0.542–0.557 |
| MeshStandardMaterial fromJSON | 0.957–0.998 | 0.925–0.996 |

`setValues` is in noise at 1.00 in both builds; the 1.02–1.08 of separate-process runs does not reproduce in
process (the machine's load swings upstream's own time by 2x between processes). Its one non-material part,
core's `Color.set(hex)`, is 0.99–1.07 alone.

The textures suite does not move (texture shapes already matched upstream): construct 1.07–1.08, DataTexture
1.05, clone 1.05, transformUv 1.05, toJSON 1.00, updateMatrix 0.69–0.72 (the top-level `let` fix has landed).
`needsUpdate/width` is 1.11 before and 1.16 after. The Texture and TextureSource code on that path is
byte-identical in both builds; the size search outlined Box3's empty test and re-packed two literal tables
(issue 8), so function boundaries moved elsewhere.

Size, whole bundle (prod, effort 16; the baseline was rebuilt from unchanged sources and is byte-identical to the
committed dist): 550,636 / 139,808 / 114,832 → 551,121 / 139,781 / 114,745 B (+485 raw, −27 gzip -9, −87 brotli -Z).

## 13. Texture `id` descriptor and DOM checks without try/catch (round 9)

Three causes of the texture ratios left after §12, each found by patching the built dist in place and measuring
the patch in-process against the same-tree baseline (interleaved, 300 samples, load average 40–80):

- **Long `id` descriptor.** TextureSource and Texture defined `id` with `{ value, writable: false, enumerable:
  false, configurable: false }`; upstream (and our Material) pass `{ value }`, which has the same attributes. The
  long literal costs `Object.defineProperty` ~8%: Source construct 1.08–1.10 with it, 1.00–1.01 with `{ value }`.
  The position of `id` (last here, second upstream) does not matter (1.08 at second position with the long
  form). Moving it to second would also make the compiler pre-fill every Texture field (issue 1), so it stays last.
  Both classes now call one module function `defineId(o, id)` in TextureSource.lil. Written inline in each class
  the same change landed at −475 / +87 / +199 B (the size search re-packed the key tables, issue 8); through the
  helper it lands smaller on all three codecs.
- **try/catch in the DOM checks.** `dom.lil` wrapped each `typeof HTMLVideoElement !== "undefined" && v instanceof
  ...` in try/catch for compiler-issues.md 9. The compiler now emits `typeof X` on the extern directly, so the
  try is gone and `getSize` inlines exactly upstream's tests. `Texture.width` alone: 1.24 → 1.06–1.09.

| Workload (ratio to upstream, in-process) | before | after |
| --- | --- | --- |
| Texture construct | 1.07–1.09 | 0.99–1.00 |
| DataTexture construct | 1.05 | 0.97–0.99 |
| Texture clone | 1.03–1.05 | 0.98–0.99 |
| Source construct | 1.06–1.10 | 1.00 |
| Texture getSize | 1.00–1.13 | 0.99–1.08 |
| Texture needsUpdate/width (repo runner, 9 runs, separate processes) | 1.01–1.14 | 1.03 |
| Material suite (all rows) | unchanged | unchanged |

Size, whole bundle (prod, effort 16, same-tree baseline byte-identical to the committed dist):
555,696 / 141,522 / 116,912 → 555,173 / 141,455 / 116,881 B (−523 raw, −67 gzip -9, −31 brotli -Z).

Still over 1.0 and not explained: `Texture.width` 1.06–1.09 in-process (getter and getSize emitted as upstream's;
the getter is installed with `Object.defineProperty` on the prototype instead of a class `get`, and the scratch
vector is a top-level `let` instead of `const`; patching either alone measured inside the noise of this load),
`updateMatrix` 1.03–1.11 (0.69–0.72 in round 8 at lower load). Separate-process runs swing 1.0 → 1.65 between
back-to-back runs at load 80, so these need a quiet machine before a compiler issue is filed.

## 14. Round 10: the last ratios are compiler issue 4 (`let` module bindings), shown in V8's optimized code

At load 150–190 wall-clock A/B is noise (`updateMatrix` 0.71 → 1.59 between back-to-back runs), so round 10 compares
the optimized machine code instead (`scripts/materials/opt-code.mjs`, table in compiler-issues/materials.md §4
round 10). `Texture.width` and `updateMatrix` differ from upstream only by module-context loads and TDZ checks of
top-level `let` bindings (`_tempVec3`, the Vector3/Matrix3 `set` helpers); in a copy of dist with those lists
rewritten to `const`, `updateMatrix` compiles to exactly upstream's size and `width` to 900 B against 996. The class
getter vs `defineAccessor` question from §13 is moot: the getter is inlined into the loop, and with `const` the loop
is already smaller than upstream's. `transformUv` with inlining off is 1,096 B against upstream's 1,492 B. Texture construct and Material
setValues compile to identical code on both builds. No source change in this slice can remove these loads (scratch
objects and helpers must be module bindings); the fix is emitting `const`, which costs about +126 B brotli on the
whole bundle.
