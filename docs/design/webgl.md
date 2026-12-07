# threelil design: webgl lane

Slice: `src/renderers/webgl/**` (30 modules), `src/renderers/webxr/**`, `src/renderers/WebGLRenderer.js`,
`src/renderers/WebGL*RenderTarget.js`, `src/extras/PMREMGenerator.js`. Everything here is written for runtime
speed of `WebGLRenderer.render()` first, bundle size second. Decisions carry their measurement; superseded ones
stay with a note.

## 1. What is public, what is ours

Upstream's 30 `webgl/*.js` modules are factory functions returning method bags; none of them is exported by
`three` (r187 `src/Three.js` exports only `WebGLRenderer`, the `WebGL*RenderTarget` classes, `PMREMGenerator`,
`WebGLUtils`, `ShaderChunk/ShaderLib/UniformsLib/UniformsUtils` (shaders lane)). So the whole renderer is one
unit from the outside, and its internals are free. What *is* observable, and must stay exact:

| Observable | Where | Rule |
| --- | --- | --- |
| `WebGLRenderer` own fields and methods | `new WebGLRenderer()` | same names, same descriptors, same defaults (`autoClear`, `sortObjects`, `clippingPlanes`, `localClippingEnabled`, `toneMapping`, `outputColorSpace`, `shadowMap`, `xr`, `info`, `capabilities`, `extensions`, `properties`, `renderLists`, `state`, `debug`, ...) |
| `renderer.info` | `{memory:{geometries,textures}, render:{frame,calls,triangles,points,lines}, programs, autoReset, reset}` | plain objects, same keys |
| `renderer.info.programs[i]` | `WebGLProgram` objects: `type`, `name`, `id`, `cacheKey`, `usedTimes`, `program`, `vertexShader`, `fragmentShader`, `getUniforms()`, `getAttributes()`, `destroy()` | program objects stay objects (few, created on miss) |
| `renderer.properties.get(obj)` | used by addons (e.g. `__webglTexture`, `__webglFramebuffer`, `__hasExternalTextures`) | keep a `WeakMap` of plain objects with upstream key names for textures and render targets |
| `renderer.state` | `state.buffers.{color,depth,stencil}`, `state.enable/disable/bindFramebuffer/useProgram/setBlending/reset/...` used by addons | public method bag with upstream names over our module-state cache |
| `renderer.capabilities`, `renderer.extensions` | plain objects / `get(name)` | same values |
| `renderer.shadowMap` | `enabled`, `autoUpdate`, `needsUpdate`, `type`, `render()` | same |
| Custom sort comparators | `setOpaqueSort(fn)`/`setTransparentSort(fn)` receive render items `{id, object, geometry, material, materialVariant, groupOrder, renderOrder, z, group}` | materialized only when a custom sort is set (§4) |
| Callbacks | `onBeforeRender(renderer, scene, camera, geometry, material, group)`, `onAfterRender`, `onBeforeShadow`, `onAfterShadow`, `onBeforeCompile(shader, renderer)`, `customProgramCacheKey()`, `scene.onBeforeRender/onAfterRender` | same arguments, same order, same count per frame; dynamic calls through the object (JS overrides) |
| GL call stream | the sequence of `gl.*` calls for a frame | *not fixed* (brief, 28 Nov): a diagnostic. The modules so far still match upstream call for call because that is the cheapest proof; a later module may diverge where that is faster, judged by pixels |
| GLSL sources | `gl.shaderSource` text | *not fixed*: identical pixels; `ShaderChunk`/`ShaderLib` and the `onBeforeCompile` input stay exact |
| Warnings/errors | `warn`/`error`/`warnOnce` text | identical |

Upstream unit tests touching the slice: `test/unit/src/renderers/WebGL*RenderTarget.tests.js` (public classes)
and `webgl/WebGLExtensions.tests.js`, `webgl/WebGLRenderLists.tests.js` (internal factories). The last two test
upstream's internal API, which the native redesign does not have; they keep running against upstream's files
(the redirect loader only redirects modules whose export names threelil provides). Our equivalents are the
differential tests in `test/differential/webgl-*.diff.mjs` (§8).

## 2. Public fields the renderer reads (contract with the other lanes)

The renderer reads these from user-visible objects every frame. Lanes converting these classes keep them as
plain own data properties with upstream names (not accessors), typed as noted, so the renderer can read them
statically once the classes land (today: `JsValue` reads through `extern class` declarations).

- **Object3D family** (core lane): `id` (int), `visible`, `frustumCulled`, `castShadow`, `receiveShadow`
  (bool), `renderOrder` (float: users set fractional orders), `layers.mask`, `matrixWorld.elements`,
  `modelViewMatrix`, `normalMatrix`, `children` (array), `material` (Material or array), `geometry`,
  `boundingSphere` (InstancedMesh/BatchedMesh), type flags `isMesh`, `isLine`, `isLineSegments`, `isLineLoop`,
  `isPoints`, `isSprite`, `isLight`, `isGroup`, `isLOD`, `isInstancedMesh`, `isBatchedMesh`, `isSkinnedMesh`,
  `isScene`, `isCamera`, `isArrayCamera`; InstancedMesh `count`, `instanceMatrix`, `instanceColor`,
  `morphTexture`; SkinnedMesh `skeleton`; BatchedMesh `_multiDrawStarts/_multiDrawCounts/_multiDrawCount`,
  `_matricesTexture`, `_indirectTexture`, `_colorsTexture`; `morphTargetInfluences`; Camera `layers`,
  `matrixWorldInverse`, `projectionMatrix`, `near`, `far`, `reversedDepth`, `coordinateSystem`, `viewport`,
  `cameras`. Dynamic calls: `intersectsFrustum`, `computeBoundingSphere`, `update` (LOD), `onBeforeRender`,
  `onAfterRender`, `onBeforeShadow`, `onAfterShadow`, `updateMatrixWorld` (override point).
  *Request to core:* the type flags should be prototype data properties (as upstream), read by the renderer as
  `bool`; a bitset of type flags on Object3D (`_kind: int`) would let `projectObject` branch on one int, but
  only if it is kept in sync for JS subclasses, so not now.
- **BufferGeometry** (core lane): `id`, `index`, `attributes` (string-keyed object), `morphAttributes`,
  `morphTargetsRelative`, `groups` (`{start,count,materialIndex}`), `drawRange`, `boundingSphere`,
  `instanceCount`, `_maxInstanceCount`, `isInstancedBufferGeometry`; events `dispose`.
- **BufferAttribute** (converted, core): `array`, `itemSize`, `normalized`, `usage`, `version`,
  `updateRanges`, `gpuType`, `isInterleavedBufferAttribute`, `data`, `offset`, `isGLBufferAttribute`,
  `onUploadCallback`.
- **Material** (materials lane): `id` (int), `version` (int), `visible`, `transparent`, `transmission`
  (float), `side`, `shadowSide`, `blending`, `blendSrc/Dst/Equation(+Alpha)`, `blendColor`, `blendAlpha`,
  `premultipliedAlpha`, `depthTest`, `depthWrite`, `depthFunc`, `colorWrite`, `stencil*` (8 fields),
  `polygonOffset*`, `alphaToCoverage`, `alphaTest`, `alphaHash`, `fog`, `toneMapped`, `wireframe`,
  `wireframeLinewidth`, `linewidth`, `clippingPlanes`, `clipIntersection`, `clipShadows`, `forceSinglePass`,
  `vertexColors`, `flatShading`, `dithering`, `precision`, `defines`, `extensions`, `uniforms` (ShaderMaterial),
  `uniformsGroups`, `uniformsNeedUpdate`, `vertexShader/fragmentShader`, `glslVersion`, `index0AttributeName`,
  `isRawShaderMaterial`, `isShaderMaterial`, every map slot (`map`, `alphaMap`, `envMap`, ..., 25 of them) and
  its `channel`, the per-type scalars of `WebGLMaterials.refreshUniforms*`, the `is*Material` flags. Dynamic:
  `onBeforeCompile`, `customProgramCacheKey`, `onBuild`, `dispose` event.
  *Request to materials:* keep `version` an int bumped by the `needsUpdate` setter exactly as upstream; the
  renderer's per-draw program check starts with `material.version === props.version`.
- **Texture** (materials lane): `id`, `version`, `source` (`{data, version, uuid}`), `image`, `mipmaps`,
  `format`, `type`, `internalFormat`, `colorSpace`, `wrapS/T/R`, `magFilter/minFilter`, `anisotropy`,
  `generateMipmaps`, `flipY`, `premultiplyAlpha`, `unpackAlignment`, `compareFunction`, `mapping`,
  `pmremVersion`, `channel`, `matrix`, `matrixAutoUpdate`, `updateRanges`, `layerUpdates`, `isRenderTargetTexture`
  and the other `is*Texture` flags; `onUpdate`, `updateMatrix()`.
- **Shaders lane**: `ShaderLib[name].{uniforms, vertexShader, fragmentShader}`, `ShaderChunk[name]` strings,
  `UniformsUtils.clone/merge/cloneUniformsGroups`, `UniformsLib`. The renderer resolves `#include <x>` at
  program build time (miss path only), so these can stay string data.

## 3. Module state instead of factories

A `WebGLRenderer` instance owns one context. Upstream allocates ~30 closures-of-closures per renderer. Ours:
one internal `RendererState` class per renderer (typed fields: current program id, current material id,
current camera, viewport ints, clear colour floats, ...) plus module functions that take it. The public
`WebGLRenderer` is a thin published class whose methods call module functions. Sub-systems that addons reach
(`renderer.state`, `renderer.properties`, `renderer.capabilities`, `renderer.extensions`, `renderer.info`,
`renderer.shadowMap`, `renderer.xr`, `renderer.renderLists`) are published as small objects with upstream
method names, each a forwarder over the same internal state, created once per renderer.

Several renderers in one page are legal, so per-renderer state is a class instance, not module globals; the
module scratch (`_vector4`, `_projScreenMatrix`, `_frustum`) stays module-level as upstream.

## 4. Render lists (round 1, `src/renderers/webgl/RenderLists.lil`)

Upstream: pooled render-item objects (9 fields written per push), three arrays of item references, sorted with
`painterSortStable`/`reversePainterSortStable` through `Array.prototype.sort`.

Ours: struct-of-arrays per list (`Float64Array` `groupOrder`, `renderOrder`, `materialId`, `z`, `id`;
`Int32Array` `materialVariant`; `JsValue[]` `object`, `geometry`, `material`, `group`), and three `Int32Array`
index lists (opaque, transmissive, transparent). Push writes scalars; sort sorts the index list with a
comparator over the typed arrays (same comparison chain as upstream, so the same order: `Array.prototype.sort`
and `TypedArray.prototype.sort` are both stable, and with a consistent comparator a stable sort has a unique
result). `unshift` is not used by the r187 renderer and is dropped.

- **Custom sorts.** When `setOpaqueSort`/`setTransparentSort` set a function, the list materializes pooled item
  objects with upstream's fields (same reuse: one object per slot, rewritten) and sorts those with the user
  comparator, then reads the order back. Same arguments, same comparator call sequence (Array sort over the
  same input order).
- **NaN z** (degenerate matrices): upstream's comparator is then inconsistent and the result depends on V8's
  TimSort over the item array. Ours sorts a plain array of the same length in the same input order with the
  same comparator results, so the comparison sequence is identical. Checked by the differential test.
- **finish()**: nulls the `JsValue` slots past the frame's count up to the previous high-water mark, as upstream
  drops references (GC-observable only).
- Lists per (scene, depth): `WeakMap<scene, RenderList[]>` as upstream (scene is a user object).

- **Key sort (default path).** Each index gets an exact integer key below 2^53: ranks of `groupOrder`,
  `renderOrder` and (opaque) `material.id * 4 + materialVariant` among their distinct values (a component that
  is uniform over the frame costs no bits and no map lookups), then the top bits of an order-preserving map of
  `z`'s float64 bits (-0 folded to 0), then the position in push order. A native `Float64Array.prototype.sort()`
  (no comparator) orders the keys; an insertion pass with the exact comparator repairs groups whose truncated z
  bits tie. Keys are monotone in the exact order and positions break ties in push order, so the result is the
  stable sort's result. Falls back to the merge sort when the keys do not fit (n > 131072 or fewer than 12 z
  bits left), when material ids are not integers, or when the repair pass exceeds 4n shifts (many exact ties,
  e.g. `sortObjects = false` scenes where z is constant).
- **Merge sort (fallback).** Bottom-up stable merge sort over the index list (insertion sort on runs of 16, a
  run-pair copy when already ordered), upstream's comparison chain inlined over the typed arrays.

Measured, plain-JS models (Node 26.13, best of 15, 20 materials, random z), sort only, 1k/10k/50k items:
upstream 0.113/2.70/16.2 ms; comparator index sort over typed arrays 0.109/1.85/10.8; key sort
0.040/1.46/4.13.

## 5. Program cache key and the per-draw program check

Upstream does *not* build the cache key per frame: `setProgram` compares ~25 fields of
`materialProperties` (`needsLights`/`lightsStateVersion`, batching, instancing, instancingColor/Morph,
skinning, envMap, fog, clipping counts, vertexAlphas, vertexTangents, morphTargets/Normals/Colors, morph count,
light-probe-grid count, outputColorSpace, toneMapping) against the current draw. `getParameters` +
`getProgramCacheKey` (a 60-entry `array.join()`) run only when that check fails or `material.version` changed.

Ours:

- **Per-draw check as two ints.** The draw's dynamic state is packed into `drawBits: int` (batching,
  batchingColor, instancing, instancingColor, instancingMorph, skinning, vertexAlphas, vertexTangents,
  morphTargets, morphNormals, morphColors, fog-enabled) plus `drawCounts: int` (morphTargetsCount (8 bits),
  numClippingPlanes (8), numIntersection (8), lightProbeGrids (8)), envMap id and fog identity, lights state
  version. Material props store the same packed values from when the program was chosen: the check is
  `version == v && bits == b && counts == c && envMap == e && fog == f && lightsVersion == l`, then the
  variant check (outputColorSpace id, toneMapping). Same outcome as upstream's chain; the chain's order only
  matters for which branch sets the flag, and all of them set the same flag.
- **Parameters on miss (round 7, `src/renderers/webgl/Programs.lil`).** `getParameters` runs only when the
  per-draw check fails (or `material.version` changed), and its result is the object `onBeforeCompile` receives and
  Program.lil reads, so it stays upstream's object, same keys in the same order, and is filled from module-level key
  tables. Map flags: token runs where `name` stores `gate && !!material[name]`, `> name` sets the gate to
  `material[name] > 0`, and `-` resets it. The `*Uv` channels are one loop over the map names, and the light counts one
  loop over `key list` pairs. Values keep upstream's JS operator results: `flatShading` is `undefined` for an unlit
  material without normals (the last `||` operand), `fogExp2` is `fog.isFogExp2`, `shadowMapEnabled` is
  `shadowMap.enabled` when that is falsy, `envMapMode` is `false` without an env map. `shaderIDs` stays an object
  (`object{}`), so `material.type` is a property lookup as upstream's, inherited keys included. `_activeChannels` is
  three bools. The cache key is a JS array of upstream's entries joined with `,`, so `join`'s formatting comes for
  free, and the two `_programLayers` masks are built from bit-name tables (bit n = n-th name) with no Layers object.
  Programs live in a `Map` by key, and `programs` is a `GLProgram[]` (`renderer.info.programs`). The typed int
  parameter set is still the plan for the per-draw check in WebGLRenderer.setProgram, not for this miss path.
- `onBeforeCompile` receives a `shader` object with upstream's fields (`shaderID`, `shaderType`, `uniforms`,
  `vertexShader`, `fragmentShader`, `defines`, ...) and the parameters object for `customProgramCacheKey`/
  `onBeforeCompile`'s second use: on that path we materialize the upstream-shaped parameters object (miss path).

**Program build (round 6, `src/renderers/webgl/Program.lil`).** WebGLProgram, WebGLShader and WebGLShaderCache
in one module. Program builds happen only on a cache-key miss, so size matters here, not speed:

- The ~150 `parameters.x ? '#define Y' : ''` ternaries of the two prefixes become eight `key NAME` string tables
  read by one loop (`flags`) into one accumulator (`put` appends a non-empty line plus `"\n"`, which is
  upstream's filter + join). Keys ending in `Uv` (the map channels) put their value after the name. The
  compound conditions (fog, tangents, envMap mode/blending, morph counts, tone mapping, colour space) stay as
  code between the table runs, in upstream's order.
- `parameters` is read by name: it is the object `onBeforeCompile(shader)` receives and may edit, so it is the
  upstream-shaped object `WebGLPrograms.getParameters` builds, not a typed struct. If property mangling arrives
  and a typed parameters struct measures smaller in closed builds, `Programs.lil` can switch then.
- The light-count and clipping tokens use `split(token).join(value)` (literal replaceAll, upstream's order kept
  so `NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS` goes before `NUM_SPOT_LIGHT_SHADOWS`). `#include` resolution, loop unrolling
  and the error-line scan keep upstream's regular expressions (`Regex` values): their edge cases (`^` after `\r`
  in multiline mode, lazy loop bodies, `\s` as Unicode white space) are what the shaders lane and users' custom
  shaders rely on, and a hand-written scanner would be larger.
- Lookup tables keyed by constants (`toneMappingFunctions`, `shadowMapTypeDefines`, `envMap*Defines`) are
  compared on the property key (`string(v)`), so a string `'1'` behaves as upstream's object lookup does.
- The program object is `renderer.info.programs[i]` and keeps upstream's public fields. The methods are closure
  fields (W7), and `diagnostics` is an own key only once set, as upstream. `destroy()` calls `bindReleaseProgram`
  on the native binding cache.
- Shader cache: `Map<JsValue, ShaderStage>` by code (SameValueZero as upstream). A material's stage set is a
  `ShaderStage[]` in insertion order (upstream's `Set`, at most a handful of entries). Stage ids count from 0 per
  module as upstream; they are public through ShaderMaterial cache keys.
- The GLSL produced is upstream's text byte for byte. The brief no longer requires that, but it is the cheapest
  proof while the renderer is not assembled.

## 6. Uniform upload (round 5, `src/renderers/webgl/Uniforms.lil`)

Upstream: per program a tree of `SingleUniform` / `PureArrayUniform` / `StructuredUniform` objects built from
`gl.getActiveUniform` by a RegExp walk over the names; each leaf has a plain-array `cache` and one of ~40 setter
functions picked by GL type (`getSingularSetter` / `getPureArraySetter`), called through `u.setValue` (a
polymorphic call site in `upload`).

Ours: one `GLUniform` class for every node. `kind: int` encodes the component count or texture target (bits
0..2), the class float / int / uint / matrix / texture (bits 3..5), pure array (bit 6) and struct (bit 7), so
the upload is one monomorphic function with a few int branches; `kindOf` maps GL types through two range
tables. Caches: scalars and texture units keep the exact last value in a `JsValue` slot (`last === v`, as
upstream); single vectors a 4-entry `Float64Array`; single matrices a `Float32Array` of count² written and
compared in one pass and uploaded directly (no staging copy); array values a grow-only cache with valid
length `n` (mirrors upstream's `copyArray`, which overwrites the head and compares lengths). Pools by size for
`flatten` (`Float32Array`) and texture-unit lists (`Int32Array`) as upstream. The name parser is a hand-written
scan of `\w+`, `]`, `[` / `.` (same tree, no RegExp, no match arrays). `setValue` / `setOptional` are closures
on the root (internal classes carry no prototype methods).

Public surface kept: `program.getUniforms()` returns a `WebGLUniforms` instance with `seq` (array of nodes,
shadow samplers first), `map` (by id), `setValue(gl, name, value, textures)`, `setOptional(gl, object, name)`;
nodes have `id` (string, or int for array indices), `addr`, `type`, `size`, `cache`, `setValue(gl, v,
textures)`, struct nodes `seq`/`map`. The TSL addon `WebGLNodesHandler` reads `seq[i].id`. `upload` and
`seqWithValue` are module functions (`uniformsUpload`, `uniformsWithValue`); `seqWithValue` keeps the `in`
check (inherited keys count).

Known differences, all internal (GL call stream only, same effective uniform state):
- Vector and matrix components go through the typed caches, so booleans inside float vectors are compared as
  numbers (`false` then `-0` skips where upstream sends; same effective state). Scalars and texture units compare with `===` exactly.
- The six fallback textures (`emptyTexture`, shadow, cube shadow, array, 3D, cube) are created at module
  evaluation as upstream, so they take the same texture ids.

## 7. State cache, attributes, bindings, textures

- `WebGLState` (round 2, `src/renderers/webgl/State.lil`): one `GLState` object per renderer with every
  cached GL state as a typed field. Upstream's `null` ("unknown: always call GL") is a bit of one `known: int`
  (17 bits), so `reset()` is `known = 0` plus the typed resets. Enabled capabilities: `Int8Array(7)` tri-state
  (0 unknown / 1 on / 2 off) for the seven capabilities the renderer toggles, a `Map<float,int>` for any other
  enum a user passes. Texture units: `Int32Array` bound target (0 = nothing, no GL target is 0) +
  `JsValue[]` bound texture, indexed by `slot - TEXTURE0`, a Map for out-of-range slots. Framebuffer cache:
  two fields (DRAW and FRAMEBUFFER share one slot, as upstream keeps them equal) + a Map for other targets.
  Scissor/viewport/clear colour/blend colour as scalar fields, not `Vector4`/`Color` objects. GL enums are
  compile-time constants (`src/renderers/webgl/GL.lil`, values checked against Chrome's
  `WebGL2RenderingContext`, `test/webgl/gl-constants.json`) instead of `gl.X` reads.
  `publicState(s)` builds `renderer.state` once: upstream's keys in upstream's order, each a closure over the
  native state; internal renderer code will call the module functions directly.
  Values pass through untyped (`v as T` is a no-code view), so the comparisons and GL arguments are upstream's
  even for odd inputs (`stencilWriteMask = 0xffffffff`, `null` alpha factors, undefined depth funcs under
  reversed depth). One knowing difference: `depth.setReversed` calls the native `setClear`, not
  `this.setClear`, so a user who replaces `state.buffers.depth.setClear` on the object does not see that call.
- **Per-context helpers** (round 3, `src/renderers/webgl/Context.lil`): upstream's eight small factories.
  `GLExtensions` keeps upstream's plain-object cache keyed by name (`null` = unsupported, cached; a `Map` would
  change the odd keys such as `"toString"` that resolve through `Object.prototype` upstream).
  `newCapabilities` builds `renderer.capabilities` once and that object is the store (upstream's renderer reads
  it by key, so a user who edits `capabilities.precision` sees the same effect); GL enums are constants.
  `convertFormat` (`WebGLUtils.convert`) is a `match` over three's type/format constants, then compressed families
  by numeric range, the constant name chosen by `match` and read from the extension object as upstream; the 14
  ASTC names come from one block-size table. `WebGLUtils(gl, extensions)` stays a public export of `three` and
  works with `new` and any upstream-shaped extensions object. `renderer.info.render` / `.memory` are instances of
  the typed classes `InfoRender` / `InfoMemory` (own data fields with upstream's names and order; the renderer
  bumps typed floats). The buffer renderer and the indexed buffer renderer are one `GLDraw` (mode, index type,
  bytes per element) and three functions with an `indexed` flag: the renderer always calls `setMode`/`setIndex`
  right before drawing, so one mode field serves both. `GLAnimation` allocates its frame callback once.
- `WebGLProperties`: textures, render targets, geometries keep a `WeakMap` of plain objects (addons read them:
  `renderer.properties.get(texture).__webglTexture`). Materials' render properties (program, version, packed
  state of §5, uniforms list) live in a typed `MaterialRenderState` object stored in the same WeakMap entry
  under upstream key names for the fields addons read (`currentProgram`, `program`, `uniforms`, `envMap`,
  `lightsStateVersion`); ours are extra keys.
- **Attributes, binding states, geometries, objects** (round 4, `src/renderers/webgl/Buffers.lil`). None of
  the four is reachable from user code upstream, so they are typed objects and module functions; their inputs
  (attributes, geometries, objects, materials, programs) are user objects read through upstream's field names.
  - `GLAttributes`: `WeakMap` (user objects as keys, GC semantics kept) of typed `GLBuffer` records
    (`buffer`, `type: int`, `bytesPerElement`, `version`, `size`); array type by the same `instanceof` chain,
    `Float16Array` read once behind a `typeof` test; update ranges merged in place as upstream.
  - `GLBindings`: geometry.id -> `GeometryBindings` in a plain object with integer keys (upstream's first
    level), then a dense array indexed by `programId * 2 + wireframe` (program ids are the renderer's sequential
    ints), one array for non-instanced objects and one per InstancedMesh. Upstream's four nested objects and
    the `"true"`/`"false"` string key become two element loads. A first version keyed one `Map<float,…>` by
    `(objectId * 2^22 + programId) * 2 + wireframe` was slower than upstream (double keys hash slowly).
    Each state caches, per program attributes object (WebGLProgram builds it once and never mutates it), the
    active attributes (location >= 0) as names + `Int32Array` locations and sizes, so the per-draw
    `needsUpdate` walks only active names with no `programAttributes[name]` lookups (upstream gets V8's
    for-in fast path there; an `Object.keys` loop does not). The last setup is three parallel arrays (name,
    attribute, `data`) instead of an object of `{attribute, data}` records. `newAttributes`/`enabledAttributes`
    are `Uint8Array`, divisors `Float64Array` (upstream compares them with `!==`). Release walks one creation-
    ordered list of states, so VAOs are deleted in creation order (upstream: object-key order; internal).
  - `GLGeometries`: geometry.id -> `GeometryRecord` (WeakRef, last update frame, `WebGLObjects.dispose`
    generation) in a plain object as upstream, `FinalizationRegistry` as upstream. `WebGLObjects.update`'s
    "once per frame" check for the geometry is a field compare on that record instead of a `WeakMap` get/set
    per draw. Upstream's map outlives a geometry's dispose, so a geometry disposed and drawn again in the same
    frame is not re-uploaded there; we keep that: the destroyed record's frame goes to a side `WeakMap` read
    only when a geometry registers.
  - `GLObjects`: instanced meshes and skeletons keep upstream's `WeakMap` frame check.
  - Truthiness (`if (object.isInstancedMesh)`) is exact: `undefined`/`null`/booleans/objects answer without
    the `Boolean()` call (it was ~10% of the profile), anything else goes through `Boolean()`.
- `WebGLTextures`: upload logic unchanged in call order (it is the GL call stream); internal maps keyed by
  texture id; format/type conversion tables as `switch` over ints (`WebGLUtils.convert`).

### Lights and render states (round 8, `src/renderers/webgl/Lights.lil`)

`GLLights` replaces the `WebGLLights` closure and its `state` object with one typed record. The twenty uniform
arrays (`sun`, `directional`, `spot`, `point`, `hemi`, `rectArea`, the shadow arrays, maps and matrices) live in
one `JsValue[] lists`, indexed by `const int L_SUN .. L_HEMI` in upstream's key order. They stay JS arrays because
the renderer assigns them to `material.uniforms.*.value`, where users can see them. The twelve `state.hash`
counters are one `Int32Array(12)`, and this frame's counts are one `Int32Array(14)`. A single loop compares the
two; on a change, `TRUNC[k]` (an `int[]`) names the count that truncates list `k`. That replaces twenty
`length =` lines and twelve compares. The per-light uniform objects keep upstream's keys, because they are GLSL
struct members that Uniforms.lil reads by name. Their vectors and colours are threelil `Vector3`, `Color` and
`Vector2`. The two caches are `Map<int, JsValue>` keyed by `light.id`. A miss still dispatches on the public
`light.type` string, so an unknown type fails the way upstream fails. `ambient` is a `float[]` and `probe` is a
`Vector3[]`. No class has an `init` body (an init body is emitted as an IIFE, and field initializers give one
object literal).

Light order: upstream sorts with `shadowCastingAndTexturingLightsFirst`, which returns a key difference
(`castShadow` weighs 2, `map` weighs 1). A stable sort by that key is a stable partition into four buckets.
`sortLights` stores (light, key) pairs once in a reusable scratch array, then writes keys 3, 2, 1, 0 back in
input order. There is no comparator closure and no `Array.prototype.sort`. Recomputing the key on each pass was
measured slower (1.18 vs 0.88 at 8 lights).

`setupView` calls threelil's own `Vector3`/`Matrix4` methods in upstream's order: setFromMatrixPosition, `sub`,
transformDirection, applyMatrix4, and `extractRotation(copy(world).premultiply(view))` on module scratch
matrices. Calling the methods keeps upstream semantics for free, including extractRotation's
`determinantAffine() === 0` identity branch, which the differential found against an earlier scalar version.
It is also smaller than the scalar code. `setupLights` takes the `GLExtensions` record and checks
`OES_texture_float_linear` for the LTC choice.

`GLRenderState` holds `lights`, the three push arrays, `camera`, `transmissionRenderTarget` (a JS object keyed by
camera id, as upstream) and `textureUnits` as typed fields. `GLRenderStates` keeps upstream's `WeakMap` from scene
to a per-depth array. The light-probe-grid sort keeps upstream's comparator, because a NaN priority falls through
`||` to the id.

### Materials and clipping (round 9, `Materials.lil`, `Clipping.lil`)

`WebGLMaterials` has no state of its own. It becomes two module functions, `refreshFogUniforms(renderer,
uniforms, fog)` and `refreshMaterialUniforms(props, uniforms, material, pixelRatio, height, transmissionRT)`, and
the renderer calls them with its `GLProperties`. `uniforms` is the shader's uniform object. Users see it as
`material.uniforms` and patch it in `onBeforeCompile`, so it is read by upstream's names. Material fields are
read in upstream's order (materials have getters, and JS subclasses must see the same reads). The material kind
is upstream's `is*` chain in its order, so subclasses keep matching the first branch upstream picks; a cached
int kind would break `isX` flags set after construction. Uniform values (UniformsLib clones: `Color`, `Vector2`,
`Vector3`, `Matrix3`) are written through the typed math classes. `map.updateMatrix()` stays a dynamic call,
because users override it. The cube-map flip `diag(-1, 1, 1)` is a module scratch `Matrix3` used through
`premultiply`, as upstream. A scalar row negation was rejected: it gives `-0` where upstream's product gives `+0`,
and that would change a public uniform value. Each map slot is one call, `setMap(map, u.X, u.XTransform)`. It sets the value, then
updates and copies the transform, in upstream's order. Every read stays a named property load: keyed loads with
a computed `name + 'Transform'` were rejected for speed. The helper replaced an inlined value-plus-transform pair
at 27 sites, which lost gzip by 58 B. lightMap and aoMap keep the inlined pair, because upstream sets the
intensity between the value and the transform.

`GLClipping` is one typed record with int and bool fields (`numGlobalPlanes`, `localClippingEnabled`,
`renderingShadows`, `numPlanes`, `numIntersection`), the scratch `Plane` and the view normal matrix. `uniform`
stays upstream's `{ value, needsUpdate }` object, because it becomes `material.uniforms.clippingPlanes`. The flat
plane arrays are upstream's Float32Arrays, with the same allocation and sharing rule: the renderer compares
`uniform.value` with the global state, and each material caches its array in `properties.clippingState`. The
normal is written straight to the array instead of through `toArray`. Programs.lil still reads
`clipping.numPlanes` / `.numIntersection` by name from a JS object. It switches to `GLClipping` when the renderer
is assembled.

### Morph targets and uniform buffers (round 10, `Morphtargets.lil`, `UniformsGroups.lil`)

`GLMorphtargets` is one typed record (`gl`, `capabilities`, `textures`, scratch `Vector4`) with a WeakMap from
geometry to a typed `MorphEntry { int count; texture; Vector2 size }`. Geometries are user objects, so the WeakMap
stays, as upstream's. The texture is upstream's `DataArrayTexture` (texture module and users see it), filled through
a typed `Float32Array`. The build keeps upstream's per-entry dispose closure on purpose: when the target count
changes, upstream disposes the old texture but leaves the old listener registered, and a later
`geometry.dispose()` runs both listeners (the old texture gets a second `dispose` event). One shared listener
would drop that event. `program.getUniforms()` is read once per update instead of four times (it caches, so the
calls are the same); the four `setValue` calls stay dynamic until the renderer passes its `GLProgram`.

`GLUniformsGroups` replaces upstream's two id-keyed objects (`buffers`, `updateList`) with one id-indexed JS array
of typed `UBORecord { buffer; float frame; bool updated }`. Group ids are small sequential ints, and walking the
array in index order gives `dispose()` the ascending-id order of upstream's `for…in`. The std140 size of a value
comes back in two float fields of the record (`boundary`, `storage`) instead of a fresh object per value. The
change cache is nested arrays (`__cache[i][j]`, plus one more level for array values) instead of `i + '_' + j`
string keys, so a frame's update builds no strings and keeps array-indexed (not dictionary) objects. Layout
offsets stay doubles: an unsupported value (a texture, a string) warns and gives a 0 boundary, so upstream's
`offset % 0` is NaN from there on. The doubles keep that NaN layout exact (same `__offset`, `__size`, and
`new Float32Array(NaN)` is empty). The typed-array constructor is called through a JsValue for the same reason:
a fractional length throws as upstream. `__size`, `__offset` and `__data` stay on the user's objects with
upstream's names; `__cache` stays too, holding the nested arrays.

### Textures (round 11, `Textures.lil`)

`GLTextures` is one typed record (gl, both extension views, `GLState`, `GLProperties`, capabilities, `InfoRender`,
`InfoMemory`). The NPOT/size check writes into two float fields (`dimWidth`, `dimHeight`) instead of a `Vector2`.
The video, HTML-texture and FinalizationRegistry sets are made once, and so are the two dispose listeners. GL
enums are `GL.lil` constants; `wrapGL`, `filterGL` and `compareGL` are `match` and range checks instead of lookup
objects. Upstream's shared-source cache is a WeakMap from source to an object keyed by a 15-field `array.join()`
string, built on every `initTexture`. Here the WeakMap maps the source to a JS array of typed
`TexEntry` records (the 15 fields plus `texture` and `usedTimes`), compared field by field with upstream's
string-equality semantics (null equals undefined, NaN equals NaN). `__cacheKey` on the texture's properties
holds the entry instead of the string. It is internal: nothing outside this module reads it. Upstream's call
order is kept everywhere the GL or state sees it, including the redundant `state.pixelStorei` restores around
update ranges and the unpack-parameter reads through the state cache. The ten `tex(Sub)Image`/`Storage`/
`compressed*` uploads go through `State.lil` wrappers with upstream's try/catch-to-`console.error`.
`getByteLength` (TextureUtils, geometry lane, still todo) is passed in by the caller until it is native.

Two fixes outside the module came out of the differential. `GLState.parameters` was a `Map<float, JsValue>`,
and its nullable `get` turned a cached `null` (fake GL's `getParameter` result for unpack values) into a miss:
`getParameter` then read GL again and `pixelStorei` re-sent a null. It is now a plain object, as upstream. Also,
`convertFormat` treats an `undefined` colour space as upstream's `NoColorSpace` default. And `typeof X` on an
extern throws for an undeclared global (compiler issue W10), so the DOM classes are read off `globalThis`.

### Render targets (round 12, `src/renderers/WebGLRenderTarget.lil`)

`WebGLRenderTarget`, `WebGLArrayRenderTarget`, `WebGL3DRenderTarget` and `WebGLCubeRenderTarget` are public classes
(exported from dist), plain LilScript subclasses of core's `RenderTarget` with upstream's own-key order. The
array, 3D and cube targets share one helper (`initLayered`: set `texture`, `_setTextureOptions`, flag
`isRenderTargetTexture`); like upstream, the replaced `textures[0]` is not given `renderTarget`.
`fromEquirectangularTexture` builds the uniforms object directly (equal to upstream's `cloneUniforms` plus
assignment, so no UniformsUtils import) and ships the equirect GLSL without indentation or blank lines. The
program differs only in whitespace; the brief does not fix the assembled program source. Methods are not
`virtual`: the compiler accepts `virtual` only on a sealed class, and subclass overrides from JS still work
because calls go through the prototype.

### Shadow maps (round 13, `src/renderers/webgl/ShadowMap.lil`)

`GLShadowMap` is a record in place of the factory closure. `renderer.shadowMap` is the plain object
`publicShadowMap` returns, with upstream's own keys in order (`enabled`, `autoUpdate`, `needsUpdate`, `type`,
`render`); every place upstream reads `this.type` reads that object again, so user writes between lights are seen.
State, properties and objects are the native `GLState`/`GLProperties`/`GLObjects`; the renderer stays a JsValue.
The traversal context (camera, shadow camera, light, frustum, layers mask, VSM flag, point-light flag) lives in
record fields, not recursion arguments, and `Layers.test` is inlined as a mask `&`. Construction order matches
upstream (depth material, distance material, the VSM ShaderMaterial and its clone, the full-screen
BufferGeometry/BufferAttribute/Mesh), so ids and uuids are the same. The variant caches are two typed
`Map<string, JsValue>`s keyed by material uuid, and `distanceFirst` keeps upstream's for…in order on dispose.
Cube faces read a 36-entry direction/up table and add each component (`+ 0` turns -0 into +0 as upstream's
`Vector3.add` does). The VSM GLSL is upstream's string byte for byte: a whitespace-compacted copy was 123 B
smaller raw, but `material.fragmentShader` is user-visible and the differential flagged it, so it was dropped.
A compare-before-store pass over the variant material's fields gave no gain (ratio 1.00) and was reverted.

### Output and background (round 14, `Output.lil`, `Background.lil`)

- `GLOutput` and `GLBackground` are typed records with module functions (`outputBegin/End/SetSize/SetEffects/
  HasRenderPass/IsCompositing/Dispose`, `backgroundRender/AddToRenderList/GetClearColor/SetClearColor/
  GetClearAlpha/SetClearAlpha/Dispose`); WebGLRenderer will call them directly. Neither is public upstream.
- Output: the renderer's `depth` / `stencil` / `antialias` parameters stay raw values because upstream tests
  `depth === true` but passes `depth` itself to the scene target. The tone-mapping define comes from a string
  table indexed by the constant (upstream's object keyed by the same numbers; only array-only property names such
  as `"length"` would differ). The output material's GLSL drops indentation: the material is internal and the
  assembled program is not part of the contract.
- Background: the clear colour is a native `Color`, cleared through `colorSetClear` / `depthSetTest` / masks on the
  native `GLState`. Upstream gives the background materials an `envMap` / `map` getter over the uniform
  (`Object.defineProperty` per instance); here the property is assigned whenever the uniform is, so every read
  sees the same value with no accessor. The flip matrix and the Euler rotation matrix are module scratch values;
  the uniform's `Matrix3` is used with static calls.
- `RenderLists.listUnshift` (new): fills a slot like `listPush` (shared `fill`) and puts it at the front of its
  kind's index list (`copyWithin`), after the sort, as upstream's `renderList.unshift`.
- Known differences, all unreachable from public API with numeric input: `setClearAlpha` with a non-number (the
  native state cache stores a float, so `undefined` re-issues `clearColor` where upstream caches `undefined`).

### Environments and PMREM (round 15, `Environments.lil`, `src/extras/PMREMGenerator.lil`)

- `GLEnvironments` is a typed record with `envGet(e, texture, usePMREM)` / `envDispose(e)`; the renderer will
  call them directly (Background.lil and Programs.lil still take the dynamic `environments` object until the
  renderer assembly hands them the record). The two caches stay `WeakMap`s keyed by the user's textures (upstream
  relies on their GC semantics). The dispose listeners are one closure per record (`onCubemapDispose`,
  `onPMREMDispose`), sharing one `release` helper; they read the record's current maps, as upstream's closures
  read the reassigned variables after `dispose()`.
- `PMREMGenerator` is public (`three` exports it): constructor, `fromScene`, `fromEquirectangular`,
  `fromCubemap`, `compileCubemapShader`, `compileEquirectangularShader`, `dispose` on the prototype, static
  `lodToRoughness` installed by `initPMREMGeneratorABI` from `three.lil` (pure leaf). The private state is typed
  fields with module functions instead of `_`-prefixed methods (`setSize`, `fromTexture`, `allocateTarget`,
  `getSourceTarget`, `renderCube`, `textureToCubemap`, `applyPMREM`, `blur`); the cube size is a `float`, the
  upstream constants (MIN_SIZE 256, LOD_MIN 3, GGX_SAMPLES 256, INTEGRATION_SIZE 16, INTEGRATION_LEVELS 3) are
  inlined. Construction and lazy material creation are in upstream's order (same uuids).
- The five private materials' GLSL ships without comments and token-separating whitespace (preprocessor lines
  kept on their own lines; generated from upstream's template literals with `${GGX_SAMPLES}` / `${BLUR_SAMPLES}`
  substituted). The materials are private, the program is the same, and `ShaderChunk.cube_vert` is still read
  when each material is built (user patches apply).
- Fixed on the way: `WebGLCubeRenderTarget.fromEquirectangularTexture` (round 12) built the material before the
  box geometry, so the two uuids were swapped against upstream; the Environments differential compares uuids and
  caught it. Now geometry first, as upstream.
- Known differences: `fromScene(scene, sigma, near, far, null)` throws a TypeError with a different message
  (upstream destructures `options`); `lodToRoughness` and `sigma` are typed floats (same results for numbers).

### WebXR controllers and depth sensing (round 16, `src/renderers/webxr/Controller.lil`, `DepthSensing.lil`)

- Both classes are private upstream (WebXRManager hands users the controller's three groups, the depth texture
  and the depth mesh), so each is a record with module functions: `GLXRController` (`targetRay`, `grip`, `hand`)
  with `xrcHandSpace` / `xrcTargetRaySpace` / `xrcGripSpace` / `xrcDispatch` / `xrcConnect` / `xrcDisconnect` /
  `xrcUpdate`, and `GLXRDepthSensing` (`texture`, `mesh`, `depthNear`, `depthFar`) with `xrdInit` / `xrdGetMesh`
  / `xrdReset` (`getDepthTexture` is the `texture` field). The manager (still upstream JS) switches to them when
  it is converted.
- The groups are public `Group`s with upstream's expando fields written in upstream's order (`matrixAutoUpdate`,
  `visible`, then `hasLinearVelocity`, `linearVelocity`, `hasAngularVelocity`, `angularVelocity`, grip's
  `eventsEnabled`, hand's `joints` / `inputState`, joints' `jointRadius`). Users read and reassign all of them,
  so the groups and the XR objects stay dynamic; one `applyPose` helper serves grip and target ray.
- Events omit upstream's `target: this` (the controller): `EventDispatcher.dispatchEvent` overwrites `target`
  before any listener runs and nulls it afterwards, and the key is appended at the same position, so a listener
  sees the same keys in the same order and the same values. The pinch thresholds are folded
  (`0.02 + 0.005 === 0.025`, `0.02 - 0.005 === 0.015` in doubles). `_moveEvent` stays one shared module object.
- The depth mesh is handed to the user, so its GLSL is upstream's string byte for byte; material, geometry and
  mesh are built in upstream's order (same uuids).

### WebXR manager (round 17, `src/renderers/webxr/Manager.lil`)

- Upstream's constructor is one closure: ~25 `let`s shared by ~30 method closures. Ours: the shared state is one
  typed record, `GLXRManager` (session, layers, binding, frame, reference spaces, saved size / pixel ratio, the
  saved user-camera settings as three fields instead of a `{camera, fov, zoom}` object, cameraL/R/XR, the sent
  depth near/far, the native `GLAnimation`, the three session listeners), and module functions over it
  (`newXRManager`, `publicXR`, `xrUpdateCamera`, plus private sessionEvent / sessionEnd / inputSourcesChange /
  setSession / animationFrame).
- `renderer.xr` is public: an `EventDispatcher` with upstream's own keys in upstream's order (`cameraAutoUpdate`,
  `enabled`, `isPresenting`, then the 23 methods as closure fields, W7). Calls that upstream makes through
  `this`/`scope` (`getBinding`, `setFoveation`, `isPresenting`, `dispatchEvent`) still go through that object, so
  an override is honoured at the same points. Differences that no caller can see in practice: its prototype is
  `EventDispatcher.prototype` (the class `WebXRManager` is not exported), and `setSession` uses the xr object
  instead of the call's `this` (upstream throws when the method is called detached).
- Controllers are the native `GLXRController` records in a plain JS array that keeps upstream's holes
  (`getController(2)` first leaves 0 and 1 empty): the input-source assignment walks them, the per-frame loop
  skips them, and session end / removal on a hole throws a `TypeError` as upstream (message text differs:
  upstream reads `disconnect`, ours a field). Input sources stay a JS array (`indexOf`, `undefined` beyond the
  end is passed to `update` as upstream).
- Globals: `XRWebGLBinding` / `XRWebGLLayer` read through `globalThis` (W10); `'createProjectionLayer' in
  XRWebGLBinding.prototype` is `Reflect.has`. Without `XRWebGLLayer` upstream throws `ReferenceError`, ours
  `TypeError` (a browser that offers an XR session has the class).
- `cameraAccessTextures` is reset by assigning a new object instead of deleting every key (same lookups).

## 8. Verification

- **Differential (Node, no GL).** `test/webgl/` is an internal LilScript project (own `lilscript.toml`,
  entry `test/webgl/entry.lil`) that publishes the lane's internal modules for tests only; built by
  `node scripts/build.mjs --project test/webgl` into `test/webgl/dist/`. Each `test/differential/webgl-*.diff.mjs`
  drives the upstream module (`vendor/three/src/renderers/webgl/*.js`) and ours with the same random inputs and
  compares results exactly.
- **GL call streams (Node).** `test/webgl/fake-gl.mjs`: a recording fake `WebGL2RenderingContext` with
  Chrome's real enum values and method list (`test/webgl/gl-constants.json`, dumped once from
  chrome-headless-shell 1243), every call appended as a string with GL objects replaced by creation ids and
  arrays copied at call time; extensions from the same dump. Runs upstream's renderer pieces and ours; streams,
  `console.error` output and return values must be equal. Then whole frames of `WebGLRenderer.render` once
  the renderer is converted.
- **Browser.** The infra lane's `test/render/` suite: program sources, call streams and screenshots against
  upstream in headless Chrome.
- **Benchmarks.** `benchmarks/webgl.*`: render lists (Node), then `render()` CPU frame time on 1k/10k/50k
  meshes, instancing, skinning, shadows in headless Chrome against upstream.

## 9. Measurements

### Round 1: render lists

`THREELIL_ARTIFACT=test/webgl/dist/webgl-internal.js node benchmarks/run.mjs webgl --runs 5` (Node 26.13, prod
build at effort 16, median of 5 alternating processes; one frame = `init`, one `push` per mesh, `finish`,
default `sort`; upstream = `vendor/three/src/renderers/webgl/WebGLRenderLists.js`):

| Workload | upstream ms | threelil ms | ratio |
| --- | ---: | ---: | ---: |
| 1k opaque | 0.137 | 0.068 | 0.50 |
| 10k opaque | 2.42 | 1.53 | 0.63 |
| 50k opaque | 18.2 | 8.61 | 0.47 |
| 10k, 30% transparent | 2.48 | 1.22 | 0.49 |
| 10k, 4 renderOrders | 3.19 | 1.64 | 0.51 |
| 50k, 4 renderOrders | 18.6 | 8.28 | 0.45 |

History: with the merge sort as the only default path the same rows were 0.52 / 0.70 / 0.60 / 0.55, and with
non-uniform renderOrder 0.99 (10k) / 0.83 (50k); the first merge-sort version (generic `after` with a
`reverse` flag, no key sort) lost at 50k (1.07). The machine was shared (upstream's own 50k time moved
13.6–18.2 ms between runs), so compare ratios, not absolute times.

Internal build size (test-only, all of RenderLists + test exports): 9,214 B raw.

### Round 2: state cache

`test/differential/webgl-State.diff.mjs`: 400 random scripts (setMaterial over every blending, factor,
equation, side, depth func, stencil and polygon-offset combination incl. invalid values; capabilities incl.
unknown enums; framebuffers on the three targets; drawBuffers; programs; textures on implicit, explicit and
out-of-range units; unbind; pixel store; get/setParameter; scissor/viewport; UBO mapping; reversed depth;
locks; clears; throwing tex uploads; reset) on four context variants (default, 640x480, "OpenGL ES" version
string, 8 texture units): 120,656 GL calls identical. Mutation checks on the built output (sign of
reversed polygon offset, active-unit check in bindTexture, reversed clearDepth, polygon-offset cache bit,
one call dropped from reset): 5 of 5 caught.

`benchmarks/webgl.workloads.mjs` `state *` (no-op GL, per draw: setMaterial + useProgram + 3 bindTexture;
20 materials, 8 programs, 30 textures; median of 7 alternating processes):

| Workload | upstream ms | threelil ms | ratio |
| --- | ---: | ---: | ---: |
| state 1k draws | 0.676 | 0.301 | 0.45 |
| state 10k draws | 5.15 | 2.96 | 0.57 |

Size (module alone, delta over a build holding only its imports Color/Vector4/utils, both sides minified):
upstream (esbuild) raw 9,182 / gz 2,971 / br 2,694; threelil (effort 16) raw 11,375 / gz 4,111 / br 3,599.
Larger: the ~45 forwarding closures of the public object (upstream's bag references its functions directly),
compiler-made IIFEs and helper shapes (W4). Folding the ten try/catch upload wrappers into one factory made
it worse (gz +93: the compiler then emits the object as assignments, not a literal), so they stay
separate. Not in dist yet; the size pass happens when WebGLRenderer assembles the pieces (the public object
may become a class with upstream method names on its prototype if the compiler can keep those names).

### Round 3: per-context helpers

`test/differential/webgl-Context.diff.mjs`: 300 random scripts (15,279 public calls: convert, extensions
has/get/init, textureFormat/TypeReadable, getMaxPrecision/getMaxAnisotropy, info update/reset over every draw
mode incl. invalid ones, buffer/indexed renderers render/renderInstances/renderMultiDraw, properties
has/get/remove/update/dispose, animation start/stop/loop/context with a fake rAF) over 3 context variants × 4
extension/precision variants × 7 renderer parameter sets: 26,563 GL calls, console output, returns and public
object keys identical; plus 2,464 `convert` inputs (every numeric three constant, odd numbers, strings,
`undefined`/`null`, × 4 colour spaces × 4 extension sets) identical. Mutation checks on the built output (sRGB
ETC2 constant, the `isAnimating` guard, an `init()` extension name, an error text, the capabilities key): 5 of 5
caught.

`benchmarks/webgl.workloads.mjs` `draw 10k` (setIndex/setMode/render or renderInstances through the public
objects on a no-op GL, info counters; median of 7 alternating processes): upstream 0.430 ms, threelil 0.365 ms,
ratio 0.85. The renderer will call the native functions directly, without the test's forwarding closures.

Size: `WebGLUtils` in dist adds raw 2,356 / gz 695 / br 610 B (whole-bundle delta, both builds at effort 16 and `logical_work = 4e9`); upstream's module costs raw
4,828 / gz 1,136 / br 1,002 (esbuild, bundle with ColorManagement minus ColorManagement alone). The other seven
modules are not in dist until WebGLRenderer lands.

### Round 4: attributes, binding states, geometries, objects

`test/differential/webgl-Buffers.diff.mjs`: 400 random worlds (1-4 geometries with plain attributes of all
nine array types, Float16BufferAttribute, `gpuType = IntType`, interleaved and instanced-interleaved buffers,
InstancedBufferAttribute, interleaved views of instanced attributes, GLBufferAttribute, 16/32-bit indices,
geometries of 65,535+ vertices; 1-4 fake programs with inactive and multi-location attributes; wireframe
materials with default attribute values; instanced and skinned objects), 20,756 renderer-shaped calls (update,
setup with wireframe index, version bumps with update ranges, resizes that throw, buffer swaps of interleaved
attributes, frames, geometry and InstancedMesh dispose events, release by program/object/geometry, reset,
attribute get/remove, objects/geometries/bindingStates dispose): 87,347 GL calls, results, `onUpload` and
skeleton logs identical (runs of `deleteVertexArray` compared as sets). Mutation checks on the built output
(range merge `+ 1`, `forceUpdate` after reset, wireframe edge order, cached index compare, cached `data`
compare): 5 of 5 caught (the last only after adding the buffer-swap op).

`benchmarks/webgl.workloads.mjs` `bind *` (per draw `objects.update` + `bindingStates.setup` as
renderBufferDirect calls them, draws grouped by program; 200 geometries, 8 programs, 10% instanced, 1% of the
attributes re-uploaded per frame; no-op GL). The machine ran at load 25-44 on 12 cores this round, so the
numbers are min-of-5 alternating processes (1,000 frames each after 300 warm-up):

| Workload | upstream ms | threelil ms | ratio |
| --- | ---: | ---: | ---: |
| bind 1k draws | 0.165 | 0.152 | 0.92 |
| bind 10k draws | 2.22 | 2.03 | 0.91 |

Steps (same method): `Map<float>` keys 0.98 / 1.02; dense per-geometry arrays 0.98 / 1.00; cached active
attributes 0.82 / 0.90; geometry frame on the record 0.84 / 1.01 (noisy); call-free truthiness 0.92 / 0.91.
Not in dist until WebGLRenderer lands.

### Round 5: uniforms

`test/differential/webgl-Uniforms.diff.mjs`: 500 random programs (singles, pure arrays, structs and arrays of
structs to depth 2, every GL uniform type, shuffled `getActiveUniform` order), 4,035 active uniforms, 12,421
steps (upload full / filtered with unit reset, `setValue`, `setOptional`, in-place component tweaks,
`seqWithValue`): tree shape, effective per-location GL state (a tracker that models WebGL's rejection of
non-array / empty `*v` values), texture-binding log and thrown error types identical over 80,073 location
states. Mutation checks on the built output: shadow-first sort, shadow fallback compare, shadow type list,
grow-only cache, `w` compare, flatten fast path caught; re-sending the texture unit, the `n` max in the vector
cache and `n === 0` in the matrix path are state-neutral and not caught.

`uniforms *` (MeshStandard-like program, 39 active uniforms with light structs and samplers, 20 materials;
per draw `setValue` of receiveShadow / modelViewMatrix / normalMatrix / modelMatrix, `upload` on material
change; no-op GL), min of 30, load 14-16:

| Workload | upstream ms | threelil ms | ratio |
| --- | ---: | ---: | ---: |
| uniforms 1k draws | 0.185 | 0.118 | 0.64 |
| uniforms 10k draws | 1.66 | 0.99 | 0.59 |

Module size (Uniforms slice, textures and constants external; upstream esbuild-minified): raw 5,717 vs 8,780,
gzip 2,141 vs 2,117 (+24), brotli 1,894 vs 1,828 (+66). Gzip/brotli still lose: open for a later pass (the
per-type setter tables upstream compress well; our branches do not repeat as much).

### Round 6: program build and shader cache

`test/differential/webgl-Program.diff.mjs`: 1,000 random upstream-shaped parameter sets. Each uses a ShaderLib
pair or random custom shaders (`#include` chains with odd white space and missing chunks, unroll loops bounded by
tokens, every `NUM_*` token), with odd flag values (`0`, `''`, `NaN`, `null`, string channels), unsupported tone
mappings, precisions and colour spaces, and raw and GLSL3 variants. The fake context scripts link and compile
status, info logs, active attributes and parallel-compile status. Compared: the full GL call stream (29.2 MB of
`shaderSource` text), console output (54 shader-error reports, 522 warnings), thrown errors (69), public fields,
`diagnostics` (550), `getAttributes()`, uniform ids, `isReady()` twice, `onShaderError` calls (19) and
`destroy()`. All identical. Shader cache: 200 random scripts, 3,960 operations, identical. Both sides read
`three`'s shipped minified chunks, which is what threelil's ShaderChunk equals.

Mutation checks: 8 of 8 caught (precision define, `*Uv` value, the GLSL3 fragment header, token replacement
order, `isReady` strictness, the stage-set duplicate check, the diagnostics condition, the error-line marker).

`program 12 builds`: six ShaderLib programs with typical flags, prefix assembly through link on a no-op GL. The
first version used `split(token).join(v)` and ran at 1.215 against upstream. With `replaceAll`, which also keeps
upstream's `$` replacement semantics, it runs at 0.868 and 0.929 (min of 7 and 15 runs under load 23-71, so
noisy).

Size (the Program slice as the difference of two internal builds whose shared dependencies, ShaderChunk,
Uniforms, Buffers, ColorManagement and Matrix3, are kept in both; upstream is the esbuild-minified
WebGLProgram + WebGLShader + WebGLShaderCache, compressed after the same baseline so both get the same context):

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | 18,656 | 5,177 | 4,257 |
| threelil | 14,293 | 4,629 | 3,789 |
| ratio | 0.77 | 0.89 | 0.89 |

### Round 7: program parameters and cache key

`test/differential/webgl-Programs.diff.mjs`: 600 random worlds. Each has materials of every ShaderLib type plus
ShaderMaterial and RawShaderMaterial with shared custom sources, objects of every kind with random attributes and
morph targets, scenes with fog and environments, light states, render targets (XR included) and renderer settings.
Odd values are mixed in: `0`, `'1'`, `-1`, `undefined`, non-boolean truthy flags, `type: 'toString'`, channels 4 and
`'1'`, PMREM and compressed-cube env maps. Each world runs a random script of getParameters, getProgramCacheKey,
getUniforms, acquireProgram, releaseProgram, releaseShaderCache, dispose and material edits: 4,830 steps, 2,354
program builds, 2,216 distinct keys. Compared after every step: the parameters object (key order and values, input
objects by identity), the key string, cloned uniforms, program ids, usedTimes, cacheKey, `programs` order, throws
(428), console (238 precision warnings), environments.get arguments and the GL call stream. All identical.
Mutation checks: 8 of 8 caught (mask bit order, the flatShading operand value, the channel set, the
retroreflectivity gate, the swap-remove in releaseProgram, the fogExp2 value, the gate reset, the shadowMapEnabled
value).

`program params+key 200`: getParameters + getProgramCacheKey for 200 mixed materials (standard, physical, phong,
basic, ShaderMaterial; maps, fog, lights, skinning). The first version split its key tables on every call and ran at
1.029 of upstream. With the tables split once at module level and gate tokens that need no slicing, it runs at 0.811
(0.931 vs 1.149 ms, min of 7, load 6–11). `program 12 builds`: 0.959.

Size: the Programs slice measured as the difference of two internal builds, both keeping its shared dependencies
(Program, ShaderLib, UniformsUtils, ColorManagement, extensions). Upstream is the esbuild-minified WebGLPrograms on
top of the same dependencies, and both are compressed after the same baseline. The threelil side includes the
test entry's upstream-shaped wrapper object.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | 11,441 | 3,229 | 2,962 |
| threelil | 8,944 | 2,951 | 2,580 |
| ratio | 0.78 | 0.91 | 0.87 |

### Round 8: lights and render states

- Differential `webgl-Lights`: 500 worlds, 3,275 lights, 10,436 steps identical (104 steps throw identically).
  Mutations: 8/9 caught. The miss (PointLight shadow `cameraFar` default) is equivalent, because setup overwrites
  it every frame.
- Size of the slice. The delta between two internal builds, with and without the Lights exports, is compared
  against upstream WebGLRenderStates + WebGLLights minified by esbuild, deps external, import header stripped,
  appended to the same baseline. gzip 2,213 vs 2,255; brotli 1,858 vs 1,957. Raw is 5,783 vs 7,940 in a clean
  pair. One pair measured 8,205 raw, because the compiler search inlined `new Color(void 0, ...)` in UniformsLib
  in one build and not the other. UniformsLib is in the baseline now; the noise is the compiler's, not this slice's.
- Bench `webgl --only lights` (9 runs, load 12-15): lights frame 8 ratio 0.76-0.90; lights frame 64 ratio
  0.60-0.67.
- Not in dist yet (internal until WebGLRenderer lands), so the public dist is unchanged.

### Round 9: materials and clipping

- Differential `webgl-Materials`: 2,000 worlds over 19 material kinds (every built-in material, Shader/Raw, a
  node-material stand-in, plain objects), 6,855 refresh / fog / edit steps, 2,561 logged `updateMatrix` calls,
  234 identical throws. Every uniform value matches, with -0 and NaN told apart. Mutations: 12 of 13 caught; the
  miss (`dashSize + gapSize` swapped) is equivalent. Mutants are scratch copies of upstream's module, swapped in
  through `UPSTREAM_MODULE`, so no rebuild is needed per mutant. Two no-op controls pass.
- Differential `webgl-Clipping`: 600 scripts, 11,778 steps, 1,480 distinct plane arrays compared by content and
  identity, 101 identical throws. Mutations: 9 of 9 caught.
- Size: a release internal build against a baseline that keeps the same dependencies (a `depKeep` export calls
  the math methods both modules use). Upstream is esbuild-minified WebGLMaterials + WebGLClipping, appended to
  the same baseline.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | 8,234 | 2,043 | 1,906 |
| threelil | 7,383 | 1,921 | 1,617 |
| ratio | 0.90 | 0.94 | 0.85 |

  Materials alone, as extracted code appended to the baseline: 5,996 / 1,516 / 1,358 vs 7,033 / 1,501 / 1,414
  (gzip +15 B, raw and brotli win). The first measurement, 12,480 / 2,626 / 2,349, came from a build in which
  the compiler had turned off property mangling for the whole bundle; that is compiler issue W9.
- Bench, new workloads `material refresh 1k` and `clipping frame 1k`. Load was 10–25 and `run.mjs` medians were
  0.72–1.25 for one build, so the numbers here are an in-process A/B instead: both sides alternate, min of 200
  batches of 5 ms or more. Material refresh 0.85–0.94, clipping frame 0.92–0.96.

### Round 10: morph targets and uniform buffers

- Differential `webgl-Morphtargets`: 600 cases, 7,528 steps, 14,283 setValue calls. Geometries cover every
  position/normal/color combination, normalized Uint8 and interleaved targets, itemSize 3/4 colours, short lists
  and count changes; `maxTextureSize` is 4/7/16/64/8192. Compared: texture image data, dims, type, version,
  filters, dispose events, influences by identity, 728 identical throws. Mutants 11/11 caught; a no-op control passes.
- Differential `webgl-UniformsGroups`: 600 cases, 10,554 steps, 9,003 `bufferSubData` calls. Every std140 kind is
  covered (scalars, bools, vectors, Color, Matrix3/4, typed arrays with odd byte lengths, arrays of values and of
  uniforms, int/uint, textures/strings with warnings). Compared: GL streams over the native State against
  upstream's WebGLState, warnings, every `__offset`/`__data`/`__size`, 504 identical throws. Mutants 11/12 caught;
  the miss (`slice()` of a typed array in the cache dropped) is equivalent, because typed arrays always upload.
- Size: marginal bytes over the round-9 internal bundle (317,174 / 77,233 / 63,995), with both sides measured the
  same way. Upstream is esbuild-minified WebGLMorphtargets + WebGLUniformsGroups, imports external, appended to
  the bundle.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +4,936 | +1,923 | +1,653 |
| threelil | +4,578 | +1,705 | +1,512 |
| ratio | 0.93 | 0.89 | 0.91 |

  Morphtargets alone: +2,490 / +661 / +561 vs upstream +1,696 / +678 / +572. Raw loses, because the bundle grows
  by more than the module (the DataArrayTexture constructor and Vector4.fromBufferAttribute are reached for the
  first time); gzip and brotli win.
- The test project's `logical_work = 2e9` ran out once both modules were in, and the compiler then dropped
  property mangling for the whole bundle (+5.6 KB raw / +700 B brotli). The test project now uses 8e9, the public
  build's value. W9's round-9 diagnosis (an extern) was this budget effect; corrected in
  `docs/compiler-issues/webgl.md` W9.
- Bench (`benchmarks/webgl.workloads.mjs`, `run.mjs`, 9 runs, load 5–12): `morph frame 1k` 0.91 (steady state,
  20 geometries × 4 position+normal targets). `ubo frame 200` 0.44 (six uniforms per group incl. a vec4[4] array,
  two programs, a quarter of groups changing per frame); at load 30 it was 0.30. The win is the string keys and
  dictionary-mode cache objects upstream builds per uniform per frame.

### Round 11: textures

- Differential `webgl-Textures`: 1,500 cases, 30,543 steps, 179,866 GL calls. Each case draws an extension set
  (float-linear, anisotropic and colour-buffer-float off at random; fake `EXT_texture_norm16` and
  `WEBGL_multisampled_render_to_texture`), texture/cube/sample limits small enough to force resizes, an
  Oculus user agent (framebuffer invalidation) and HTML-in-canvas textures. The world has DOM-image, canvas,
  bitmap, video, data (mipmaps, update ranges), array/compressed-array (layer updates), 3D, compressed,
  cube (images, data faces, compressed faces), depth and framebuffer textures, plus clones sharing a source
  (one differs only in a cache-key field). Render targets: 2D, cube, 3D, array, MRT, multisampled, with depth
  textures and mipmaps, some XR. Compared after every step: the GL stream, console output, returns and throws
  (1,769 identical), `info.memory.textures`, every property record (except `__cacheKey`), and the textures'
  public state. Mutants 16/16 caught; the no-op control passes. Adding the one-field clone caught the cache-key
  mutant, which survived without it.
- Size: marginal bytes over the internal bundle without `texNew` (322,278 / 78,935 / 65,501, rebased tree),
  both built at effort 16. Upstream is esbuild-minified WebGLTextures.js, imports external, appended to the same bundle.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +30,537 | +7,777 | +6,785 |
| threelil | +25,936 | +7,773 | +6,113 |
| ratio | 0.85 | 1.00 | 0.90 |

  gzip wins by 4 bytes only. Before the property-key fold for numeric strings (`keyNumber`) and the rebase, it
  was +25,807 / +7,698 / +6,086. Where the gzip bytes go is not yet measured.

- Bench `texture frame 1k` (resets texture units, makes 1,000 `setTexture2D` calls over 100 textures and
  re-uploads 10 data textures per frame; GL methods do nothing after setup): 0.0556 → 0.0313 ms, ratio 0.56,
  load 14.

### Round 12: render targets

- Differential `WebGLRenderTarget`: 800 sequences, 11,200 steps over the four classes and JS subclasses
  (random options, setSize, clone, copy, texture swaps, `_setTextureOptions`, dispose, and the cube target's
  `fromEquirectangularTexture`/`clear` on a recording fake renderer). Compared: snapshots of every target and
  texture (key order, flags, images, filters, version), and the call log (setRenderTarget face/mip, clear
  arguments, each CubeCamera render with the mesh, box parameters, material fields, normalised GLSL, the source
  texture's minFilter during the render, the camera matrices, xr/mipmapsAutoUpdate state), plus dispose events.
  Mutants 17/17 caught via `UPSTREAM_MODULE` copies; the no-op control passes. The upstream
  `WebGL*RenderTarget.tests.js` now run against dist (the redirect covers all four files).
- Size: marginal bytes over the same tree without the four exports (557,791 / 143,340 / 117,623), effort 16.
  Upstream is the four files esbuild-minified with imports external, appended to that bundle.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +2,836 | +839 | +928 |
| threelil | +1,937 | +597 | +440 |
| ratio | 0.68 | 0.71 | 0.47 |

- Constructor speed (Node, min of 40 runs × 2,000 constructions, load 7.6): 0.95 / 1.00 / 1.00 / 1.00
  (2D / array / 3D / cube). The time is in core's `RenderTarget` and `Texture` constructors, which another lane owns.

### Round 13: shadow maps

- Differential `webgl-ShadowMap`: 400 cases, 6,256 steps over a seeded world built from upstream classes on both
  sides (render, shadow-map type/flags, light/object moves, material edits and dispose, reversed depth, local
  clipping, render target, per-shadow flags, point-light distance, map resizes beyond maxTextureSize). Compared
  per step: GL call stream, console, throws, every light shadow (map/mapPass/depth texture shape), the recorded
  renderer calls (render target, clear, each renderBufferDirect with a material snapshot), modelViewMatrix,
  material versions, disposed objects. 10,494 shadow draws, 4,425 GL calls, 175 warnings, 45 throws.
  Mutants 25/25 caught via `UPSTREAM_MODULE`; the no-op control passes.
- Size: marginal over the same tree whose entry already constructs every class the shadow map reaches
  (depth/distance/shader materials, BufferGeometry, BufferAttribute, Mesh, the 2D and cube render targets,
  depth textures) (420,777 / 107,860 / 88,218), effort 16. Upstream is WebGLShadowMap.js plus vsm.glsl,
  esbuild-minified with the other imports external, appended to that bundle.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +9,163 | +3,139 | +2,693 |
| threelil | +8,161 | +2,845 | +2,330 |
| ratio | 0.89 | 0.91 | 0.87 |

- Speed, `shadow frame 1k` (Node, noop GL, 1k meshes, half alpha-tested, directional + point light,
  needsUpdate every frame): 0.938 at load 7–10 with each side's own world classes (threelil from dist); 1.00–1.015
  when both worlds use upstream classes, so the shadow map itself is at parity and the gain is in core classes.
  At load 40–50 the paired in-process A/B swings 0.99–1.08. The shared drawShadow helper and the cube table
  against the pre-refactor build: 0.91–0.99 (not slower).

### Round 14: output and background

- Differential `webgl-Output`: 600 cases, 11,189 steps (1,996 output renders, 1,349 effect renders, 90 throws from an
  unregistered colour space) through a recording renderer double: return values, throws, setRenderTarget targets
  (size, samples, depth/stencil/resolve/store flags, depth texture), the output mesh/material/camera at render
  (defines, tDiffuse, version, normalised GLSL), effect calls (buffers by identity, delta time, setSize,
  setDepthTexture, re-entrant begin), dispose events, toneMapping. Mutants 21/21 caught; the no-op passes.
- Differential `webgl-Background`: 500 cases, 9,224 steps on the fake context (734 background meshes, 1,923 clears,
  5,117 GL calls): GL stream, renderer clears, environments calls, render-list order after unshift, each background
  mesh's geometry/material/uniforms/envMap/map/layers/matrixWorld after onBeforeRender, clear colour/alpha, dispose
  events. Mutants 28/29 caught; the miss (the item's groupOrder after the sort) is equivalent.
  ShaderLib's GLSL is the built package's (comments dropped), so the test compares GLSL without comments.
- Size: marginal over the test tree whose entry already constructs every dependency (render target, raw/shader
  material, Float32BufferAttribute, BufferGeometry, Mesh, OrthographicCamera, DepthTexture, Box/Plane geometry,
  ShaderLib + cloneUniforms, unlit colour space, Color, Matrix3/4 ops, ColorManagement, the State setters)
  (431,039 / 111,239 / 90,967), effort 16; ours includes `listUnshift` and the test wrappers. Upstream is
  WebGLOutput.js + WebGLBackground.js esbuild-minified with every import external.

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +8,267 | +2,527 | +2,107 |
| threelil | +7,440 | +2,387 | +1,801 |
| ratio | 0.90 | 0.94 | 0.85 |

- Speed, new workload `background frame 1k` (Node, no-op GL, 1,000 × render + addToRenderList over colour /
  texture / cube scenes): upstream 0.200 ms, threelil 0.087 ms (0.43) at load 7.


### Round 15: environments and PMREM

- Differential `webgl-Environments` (300 cases). PMREMGenerator part, upstream src vs dist, each side's own
  classes: 2,237 steps identical (1,459 PMREMs, 68,652 recorded renders, 85 throws). Every public method runs
  through a recording renderer (setRenderTarget face/mip, render and compile snapshots with material uniforms,
  token-normalised GLSL, uuids, camera matrices, target viewport and texture flags, clear/XR flags, dispose
  events). The prototype/static shape and a plain-JS subclass also match. Environments part, upstream vs the
  internal build, upstream textures on both sides: 4,200 steps identical. Mutants: PMREMGenerator 23/23,
  Environments 11/11; the no-op control passes. Mutant runner and lists are in the round's scratchpad
  (`mut/run.mjs`, `pmrem.json`, `env.json`). `PART=pmrem` skips the environments part, so mutant runs need
  only the dist build.
- Size, PMREMGenerator (public): dist with vs without the export (effort 16) against an esbuild bundle of
  Three.Core + WebGLCubeRenderTarget + ShaderChunk with vs without it (both bases already contain every
  dependency). Environments is internal and is measured when the renderer lands (upstream file alone, esbuild:
  1,828 / 707 / 643).

| | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| upstream | +11,124 | +3,421 | +2,792 |
| threelil | +9,138 | +2,359 | +1,813 |
| ratio | 0.82 | 0.69 | 0.65 |

- Speed, new workload `environments get 10k` (Node: 10,000 `get` calls over cached equirect-to-cube and PMREM
  conversions, a cube render-target texture, a plain texture and null, PMREM and cube lookups alternating):
  upstream 0.124 ms, threelil 0.107 ms (0.86) at load 7.

### Round 16: WebXR controllers and depth sensing

- Differential `webgl-WebXR` (400 cases, upstream `vendor/three/src/renderers/webxr` vs the internal build, each
  side's own classes): 10,037 steps identical (1,838 updates, 232 listener events: move, connected, disconnected,
  pinchstart, pinchend, gripUpdated, custom; 529 depth meshes; 18 throws from hands missing a pinch joint).
  Compared after every step: return values, listener logs (type, target, own keys in order, data, handedness),
  every group (uuid, own expando keys in order, visibility, matrix and decomposed transform, velocities, joints
  with radius, children) and the depth mesh (uuids, geometry, uniforms, GLSL byte for byte). Mutants 27/29
  caught; the two survivors are equivalent (a fresh `move` event object instead of the shared one, and clearing
  `mesh` in `init`, where it is always null already); the no-op control passes. Half the hand cases put the
  pinch joints at exact distances so the `>` / `<=` thresholds are tested (the `>=` mutant is caught).
- Size, marginal in the internal test build (entry with vs without the XR block, effort 16; ours includes 13
  test adapter exports): +3,919 / +1,242 / +990. Upstream, the two files minified alone with esbuild (imports
  external, compressed separately, so the compressed sums are an upper bound): 4,847 / 1,689 / 1,486
  (0.81 / 0.74 / 0.67). The manager's measurement replaces this when WebXRManager lands.
- Speed, new workload `xr controllers update 1k` (Node: two controllers with ray + grip poses and velocities and
  two 25-joint hands, one `update` per source): upstream 2.349 ms, threelil 2.002 ms (0.85) at load 36.

### Round 17: WebXR manager

- Differential `webgl-WebXRManager` (300 cases; recording doubles for renderer, gl, sessions, frames,
  `XRWebGLBinding` with or without `createProjectionLayer`, `XRWebGLLayer`): 7,913 steps identical (503 sessions
  started, 460 frames, 216 throws or rejections: input sources on a hole, upstream's own `DepthTexture` format
  error on the layers path without depth, end on a hole). Compared after every step: own keys and flags,
  cameraXR and both eyes, every controller group, base layer, framebuffer scale, reference space, render target,
  camera textures, depth sensing, foveation and the last three user cameras. Mutants 36/37 caught; the survivor
  (the order of the projection-layer / base-layer test in `getBaseLayer`) is equivalent, since the two are
  never both set. The no-op control passes.
- Size, marginal in the internal build (with vs without `xrmNew`, effort 16): +7,743 / +2,658 / +2,346. Upstream
  WebXRManager.js minified alone with esbuild: 8,673 / 3,015 / 2,720 (0.89 / 0.88 / 0.86).
- Bench fix: the webgl suite now names its artifact (`test/webgl/dist/webgl-internal.js`, built by `prepare`);
  `benchmarks/run.mjs` reads `artifact` / `prepare` from a suite module (`THREELIL_ARTIFACT` still overrides).
  Before this, the published webgl rows ran upstream on both sides (dist has no internal adapters), and the 12
  "slower" rows at 1.003–1.029 were noise.
- Speed, new row `xr manager frame 1k` (one `updateCamera` on a parented camera with two eye cameras, plus one
  `select` event, per iteration; each side's own classes). Minimum of three alternating fresh runs: **1.056
  (a loss; runs 1.056 / 1.069 / 1.082 / 0.98 / 1.24 at load 12–20)**. Split: updateCamera 0.342 vs 0.309 µs, events
  0.173 vs 0.164 µs. Cause, measured: ~3% is the core classes (the same Matrix4/Object3D calls in plain JS, 0.287
  vs 0.279); the rest is how V8 inlines the emitted function (W11; −2.5% when split by hand). The emitted body
  matches upstream statement for statement. `xr controllers update 1k` reruns at 1.004–1.029 (round 16 had
  0.85 at load 36); it is not in the published report yet. Both rows are this lane's first fix next round.

