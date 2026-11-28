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
  so `Object.keys`, for-in, JSON and spread are unchanged; goes away with issue 1.
- `toJSON`: the 43 always-written keys are one object literal (`metadata` first, as upstream); the ~120
  conditional ones walk a key table (spec string split once at module start into char-code kinds and keys), in
  upstream's statement order, so the output key order is upstream's. Reads each property once instead of up to
  twice (internal call order). Measured (300 x MeshPhysicalMaterial.toJSON): table with per-call `charAt/slice`
  12.1x upstream; kinds precomputed 1.85x; literal head 1.03–1.7x (shared machine noise).
- `fromJSON`: named statements as upstream. A key table was 3.6 KB raw smaller but 25x slower (2,074 / 10,474 ns
  per call for empty / full json vs upstream 27 / 424 ns; now 26 / 395 ns): keyed access misses V8's inline
  caches (compiler-issues/materials.md 6). ObjectLoader.parse is a published benchmark, so speed wins.
- Subclasses (15 in `Materials.lil`, ShaderMaterial + RawShaderMaterial in `ShaderMaterial.lil`) declare their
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
