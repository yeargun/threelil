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

## 4. Materials plan (next rounds)

- `Material` base as a LilScript base class (same pre-fill workaround) with the webgl §2 fields typed:
  `blending`, `side`, `depthFunc`, `blendSrc/Dst/Equation`, `stencilFunc/Fail/ZFail/ZPass`, `stencilRef`,
  `stencilWriteMask`, `stencilFuncMask` (`int`), `blendSrcAlpha/DstAlpha/EquationAlpha`, `shadowSide`,
  `precision`, `clippingPlanes` (`JsValue`: null or value), `opacity`, `alphaHash`, `polygonOffsetFactor/Units`,
  `blendAlpha` (`float`), flags `bool`, `version` (`float`, bumped by the `needsUpdate` setter exactly as
  upstream), `_alphaTest` with the `alphaTest` accessor bumping `version` when crossing 0.
- `setValues` and `toJSON` are the large shared bodies; every material subclass only declares fields and its
  `copy`. `toJSON` keeps upstream's key order (it is visible).
- `onBeforeCompile`, `customProgramCacheKey`, `onBuild`, `onBeforeRender` stay prototype methods (webgl calls
  them dynamically); the program cache key moves to an int bitset built from the typed fields on the webgl
  side.
- Differential tests: construct/setValues/copy/clone/toJSON across all 20 materials, `ObjectLoader`/
  `MaterialLoader` round trips once the loaders lane lands MaterialLoader.

## 5. DOM edge

`src/textures/dom.lil`: `typeof HTMLVideoElement/VideoFrame/HTMLImageElement/HTMLCanvasElement/ImageBitmap`
guards at call time as upstream (an undeclared extern global throws on read, compiler issue 9, so each guard
catches and reads that as "undefined"). `getDataURL` is a private copy of `ImageUtils.getDataURL` until the
geometry lane converts `src/extras/ImageUtils.js`; then TextureSource calls that one. `JSON` is an extern here
until `src/host.lil` (core lane) grows one.
