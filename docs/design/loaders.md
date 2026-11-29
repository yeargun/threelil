# threelil design: loaders lane (`src/loaders`, `src/audio`)

Decisions with their evidence, newest first within a round.

## Plan for the slice

- Leaves first (no dependency on other lanes): Cache, LoadingManager, Loader, LoaderUtils, FileLoader,
  ImageLoader, AudioContext (round 1).
- Next: loaders over Texture/CubeTexture/DataTexture/CompressedTexture (materials lane), AnimationLoader /
  AudioLoader (animation lane, AudioContext), ImageBitmapLoader; audio classes over Object3D (core lane).
- Hot part: `BufferGeometryLoader.parse` and `ObjectLoader.parse` on big JSON scenes. Target shape: one pass
  over the JSON, typed arrays built straight from the JSON number arrays (`new Float32Array(json.array)`
  as upstream, no intermediate copies), geometry/material/texture lookups by uuid in flat maps built once,
  no per-node closures; benchmark against upstream on generated 10k/100k-node scenes, plus round-trip
  tests (upstream `toJSON` -> threelil `parse` -> `toJSON` equal, and the reverse). Waits for Object3D,
  BufferGeometry, Material, Texture to land on `main`.

## Round 1: the leaf loaders

The download path is host-bound (fetch, Request, ReadableStream, DOM image events) and runs once per asset,
so these files keep upstream's observable structure and spend no complexity on speed:

- **Cache** is a public mutable object (`THREE.Cache.enabled = true`, users read `Cache.files`), built with
  `JS.object` and receiver lambdas so `this` works as upstream; method `name`s set explicitly (`add`, `get`,
  ...), since the emitted literal names them by mangled key otherwise. Loaders call `Cache.get/add/remove`
  through the object, so a user replacing `Cache.get` is seen.
- **LoadingManager**: upstream's per-instance closures (`itemStart`, `resolveURL`, `getHandler`, ...) are own
  properties users call, replace and destructure, so they stay closures over local counters; own-key order
  equal to upstream (differential test). Arrows where upstream's function reads no `this` (not constructible,
  no `.prototype`: unobservable in practice); receiver functions for `setURLModifier`/`addHandler`/
  `removeHandler`/`abort` (they return `this`). `abortController` getter installed on the prototype.
- **Loader**: `load`, `parse`, `abort` are the override points every subclass replaces, so they are installed on
  the prototype by hand (empty, arity 0) instead of declared: a LilScript subclass cannot shadow a declared
  base method with another arity. Setters are declared methods returning `this`. Fields are `JsValue` where
  upstream tests them against `undefined` or users assign anything (`path`, `crossOrigin`, `manager`).
  `__THREE_DEVTOOLS__` probe: only the binding read is in `try` (compiler issue 9), the dispatch is not.
- **FileLoader**: `HttpError` is a real `class extends Error` (via `extern class Error`), so `instanceof
  Error`, `.response`, `constructor.name === 'HttpError'` hold. The streaming progress reader is a module
  function over one small state object (`StreamRead`) instead of a nested closure; the pending-request table
  stays a plain object keyed by URL (URL modifiers may return non-strings; key coercion must match).
- **ImageLoader**: `_loading` stays a `WeakMap` keyed by the user-visible image (GC semantics); listener closures
  read `this` (the image) as upstream.
- **LoaderUtils / AudioContext**: module functions with the statics installed by name (`.name` equal).
  LoaderUtils' regex literals become module `RegExp`s created once (none has the `g`/`y` flag, so sharing is
  stateless).

Verification: upstream unit tests same pass list (1334/1331, the two DOM-only failures as upstream), all seven
modules redirected to dist. `test/differential/loaders-base.diff.mjs`: class shapes; 20k random
`resolveURL`/`extractUrlBase` inputs; 3k Cache ops; 500 LoadingManager item/handler/modifier sequences;
Loader setters and `loadAsync` through a JS subclass; AudioContext with mocked `window`; 150 FileLoader sessions
against a mocked `fetch` (chunked bodies with/without Content-Length/X-File-Size, json/arraybuffer/blob/text,
charset decoding, 404 HttpError, status 0 warning, network and JSON errors, duplicate in-flight loads, Cache
on/off, abort) comparing the full event log and console output; 150 ImageLoader sessions against a mocked
`document` with a deterministic event queue. 23,802 steps equal.

Size (prod, effort 16, whole bundle): 116,007 / 35,303 / 29,213 B (round 5 of core) -> 123,958 / 38,399 / 31,471
raw/gzip/brotli with the seven files (+7,951 / +3,096 / +2,258; 29,578 B of upstream source). Build 10.7 s.

## Round 2: ImageBitmapLoader, AudioLoader; loader benchmarks

Texture/CubeTexture/DataTexture/CompressedTexture (materials lane) and AnimationClip (animation lane) are not on
`main` yet, so the loaders over them wait; the two loaders that need only converted classes went in:

- **AudioLoader**: a FileLoader (`arraybuffer`) plus the shared context from AudioContext.lil's module
  `getContext()` (called directly, not through the static). The inner `load` call on the FileLoader stays
  dynamic (`(loader as JsValue).load`) so a patched `FileLoader.prototype.load` is seen as upstream.
- **ImageBitmapLoader**: `_errorMap` stays a `WeakMap` keyed by the cached promise (GC semantics); the promise
  chain is upstream's (its `.catch` result is what `Cache` holds, so later loads see the same object).

**Benchmarks** (`benchmarks/loaders.workloads.mjs`, `node benchmarks/run.mjs loaders`, Node 26, median of 5
alternating runs; dist at effort 16 before the fixes below):

| workload | upstream ms | threelil ms | ratio |
| --- | --- | --- | --- |
| LoaderUtils.resolveURL (20k) | 1.187 | 0.895 | 0.75 |
| LoaderUtils.extractUrlBase (20k) | 0.371 | 0.637 | 1.72 |
| Cache add/get/remove (5k) | 16.42 | 17.34 | 1.06 |
| LoadingManager items (5k) | 0.298 | 0.276 | 0.93 |
| Loader construct + setters (3k) | 0.046 | 3.456 | **75.2** |

Two fixes, measured after the rebuild (table "after" in the next entry):

- **Devtools probe.** Upstream's `typeof __THREE_DEVTOOLS__` became a `try { return __THREE_DEVTOOLS__ }` in
  round 1 (compiler issue 9), which throws and catches a ReferenceError on every Loader construction when the
  extension is absent. Now the global object is found once at module load (`self`, else `global`; `globalThis`
  cannot be declared again, issue 5) and the probe reads `_global.__THREE_DEVTOOLS__`: same value at the same
  moment (the extension sets a property on `window`), never throws. Differential test: devtools defined after
  load, then removed, events equal. ImageBitmapLoader's `createImageBitmap`/`fetch` checks use the same object.
- **Static wrappers.** `LoaderUtils.extractUrlBase` was published as `a => (a => {...})(a)` (the compiler
  inlined the module function into the wrapper lambda as an IIFE: one closure per call). The statics are now
  the module functions themselves (`extractUrlBase as JsValue`), named by `defineProperty` as before.

After both fixes (prod build at effort 16, 7 alternating runs): resolveURL 0.840 -> 0.675 ms (0.80),
extractUrlBase 0.407 -> 0.366 (0.90), Cache 14.70 -> 14.62 (0.99), LoadingManager 0.280 -> 0.278 (0.99), Loader
construct + setters 0.047 -> 0.052 (1.11; was 75.2). The remaining 11% is the devtools property read on Node's
`global` plus one extra call frame; open.

**AnimationLoader** (after the animation lane landed AnimationClip): JSON text from a FileLoader, then
`AnimationClip.parse` per entry, called through the published static (users patch it) and `this.parse` through
the instance (subclasses override it). `loaders-file.diff` (was `loaders-bitmap-audio`): random clip JSON of all
six track types with random interpolations, `parse` direct, invalid JSON, a track without type (throws), 404,
`console.error` fallback, warnings compared. 601 steps + the devtools probe, all equal.

Size: the whole prod bundle after rebasing on main (ShaderChunk, animation data layer, 192 converted files) is
296,746 / 69,368 / 57,590 B raw/gzip/brotli (main's committed dist: 301,619 / 70,555 / 58,139). The three
loaders in isolation, measured before the rebase: 123,958 / 38,399 / 31,471 -> 126,433 / 38,910 / 32,026 for
AudioLoader + ImageBitmapLoader + the probe/static fixes (+2,475 / +511 / +555; 8,316 B of upstream source).

## Round 3: the texture loaders

Texture and all texture classes landed on `main` (materials lane), so the four loaders over them went in:

- **TextureLoader / CubeTextureLoader**: an ImageLoader per call, its `load` reached through the object (a
  patched `ImageLoader.prototype.load` is seen). `image`, `images`, `needsUpdate` are prototype accessors on
  the converted textures, so they are set through the object; `colorSpace` is a typed field set directly.
  The six-face counter is a captured `int` (no holder object).
- **DataTextureLoader**: `parse` is the subclass hook (RGBELoader, EXRLoader, ... in addons) and is called
  through the object; `_applyTexData` is called directly and writes the typed Texture fields
  (`wrapS/T`, filters, `format`, `type` as `int`, `anisotropy` as `float`, `flipY`/`generateMipmaps` as
  `bool`, the same typing Texture.copy uses). `?:` is not in the language yet, so the defaults are if/else.
- **CompressedTextureLoader**: `parse(buffer, true)` through the object; face descriptions are object literals
  in upstream's key order (width, height, format, mipmaps; `{ mipmaps }` then format/width/height for a
  single-file cubemap). `Array.isArray` is read off `[]`'s constructor (a second `extern Array` conflicts,
  compiler issue 5, same as BufferAttribute.lil).

Verification: upstream unit tests same pass list (1334/1331, 2 DOM-only failures as upstream), all 13
converted loader modules redirected to dist. `test/differential/loaders-texture.diff.mjs`: class shapes; 200
TextureLoader/CubeTextureLoader sessions against a mocked `document` (5/6/7 faces, failing images, random
arrival order, Cache on/off) comparing the event log and the public state of every returned texture; 300
DataTextureLoader/CompressedTextureLoader sessions through mocked `fetch` with JS subclasses supplying `parse`
(every texData field present or absent, parse throw with and without onError, 404, `createDataTexture`, six
face files, single-file cubemap and 2D, mipmapCount 1), coverage asserted. 500 steps equal.

Size (prod, effort 16, whole bundle): 317,209 / 74,193 / 61,706 -> 320,204 / 74,922 / 62,355 raw/gzip/brotli
(+2,995 / +729 / +649 for 15,198 B of upstream source).

Benchmark (`DataTextureLoader.createDataTexture`, 2k, JS subclass): ratio 1.11-1.18 over three runs on a
loaded machine. `_applyTexData` alone is at or below upstream (0.6x in two of three runs); the time is the
`new DataTexture()` construction (Texture constructor, materials lane), whose own ratio swung 0.8-2.3x run to
run here. Left to the materials lane's Texture construction work; re-measure on a quiet machine.

## Round 4: BufferGeometryLoader

The core lane landed BufferGeometry, InstancedBufferGeometry and Object3D, so BufferGeometryLoader went in over
the converted geometry and attribute classes:

- **Parse path.** One `getTypedArray(type, jsonArray)` per attribute (the typed array is built straight from
  the JSON array, no copy in between); the converted `BufferAttribute` / `InstancedBufferAttribute` /
  `InterleavedBufferAttribute` / `InterleavedBuffer` constructors and `setIndex`/`setAttribute`/`addGroup` are
  called directly (static calls the closed world can inline). Upstream's two nested closures
  (`getInterleavedBuffer`, `getArrayBuffer`) are module functions taking the two per-parse uuid caches, and
  the attribute body that upstream writes twice (attributes and morph targets) is one `parseAttribute` with an
  `instanced` flag (morph targets never become InstancedBufferAttribute, as upstream).
- **Override point.** `parse` stays a method reached through the object from `load` (users and subclasses
  override it). `json.data` is read once and kept in a local, an observable difference only for a getter on
  `data`, which JSON never has.
- `new Uint32Array(jsonArray)` for an array buffer goes through `getTypedArray("Uint32Array", ...)`: the
  builtin `Uint32Array` is typed and refuses a `JsValue` argument; same call, no glue.

Verification: `test/differential/loaders-geometry.diff.mjs`, 1,250 steps. 500 random geometries built with
upstream classes (every typed-array type, index, interleaved buffers shared between attributes, instanced
attributes, morph targets including interleaved ones, groups with and without materialIndex, bounding sphere,
names, userData, usage, gpuType) plus legacy `drawcalls`/`offsets` and `isInstancedBufferGeometry: 1`,
serialized with upstream `toJSON`; 100 malformed JSON documents. Both sides parse with the same seeded
`Math.random` (so uuids compare); the public state of the result (constructor names, own keys in order, every
array element, shared-buffer identity) and its `toJSON` are equal, thrown errors have the same class and
message. Round trips: upstream JSON -> threelil parse -> toJSON equals upstream's own, and threelil's JSON
parsed by upstream and by threelil gives the same JSON. 150 `load` sessions through a mocked fetch (bad JSON,
`{}`, 404, onError absent -> console.error, manager events). V8's "x is not a constructor" quotes the source
expression, which differs (upstream's minified build differs too), so that expression is normalized in the
test; the class and the rest of the message compare.

Benchmarks (prod effort 16, 7 alternating runs): `BufferGeometryLoader.parse 100k verts` (index + position,
normal, uv from JSON arrays) 0.555 -> 0.546 ms (0.98); `BufferGeometryLoader.parse 2k small` (three attributes
incl. interleaved, groups, every third with a morph target) 2.93 -> 4.90 ms (1.67). Split: `new
Float32Array(jsonArray)` 0.83x, InterleavedBuffer+Attribute 1.06x, but `new BufferGeometry` 2.1x and `new
BufferAttribute` 3.7x: the constructors pre-write every field and then redefine `id` with `defineProperty`
(compiler issue L4, with a plain-JS repro: 2.7x from that shape alone). The loss is in the constructors, not
the loader's own code; it goes when L4 is fixed or the core lane stops declaring `id` as a field.

Size (prod effort 16, whole bundle vs main's dist at 14c6c4c): 364,977 / 90,123 / 74,598 -> 367,397 / 90,718 /
75,047 raw/gzip/brotli (+2,420 / +595 / +449). Upstream's file alone minified by esbuild is 2,640 B; the
emitted loader is about 2.4 KB, with comma-sequence arguments and IIFE helpers (compiler issue L5).

## Round 5: MaterialLoader

Over the materials lane's 18 classes. Upstream builds the type -> class table as an object literal on every
`createMaterialFromType` call, with `..._customMaterials` spread last. Here the built-in table is one
module-level object (the compiler folds the 18 assignments into a single literal) and the registered classes
are looked up first: the same precedence (a registered name shadows a built-in), and since both are plain
objects a prototype key (`constructor`, `toString`, `__proto__`) resolves exactly as upstream's literal does.
`parse` and the instance `createMaterialFromType` stay override points; the instance method calls the static
through the constructor (`MaterialLoader.createMaterialFromType`), so a patched static is seen, as upstream.
Statics are published as the functions with their `name` (as LoaderUtils). `material.fromJSON` is dynamic
(ShaderMaterial and user subclasses override it).

Verification: `test/differential/loaders-material.diff.mjs`, 2,617 steps. 1,200 parses of random upstream
materials (all 18 classes, random properties incl. textures, uniforms of every type, clipping planes, defines),
serialized with upstream `toJSON`, with 85% of their textures injected via `setTextures` (missing ones warn in
`fromJSON`); every 8th document malformed (`{}`, unknown and prototype-key types, null, bad uniforms). Result:
constructor, base class, enumerable state, `toJSON`, warnings, thrown errors; round trips both ways compare to
upstream's own trip. Then `createMaterialFromType` for every name, unknown twice (warnOnce), undefined, 7; an
overridden instance method; a patched static; `registerMaterial` of a new class and of one shadowing
`MeshBasicMaterial`; 150 `load` sessions through a mocked fetch. Coverage asserted.

Benchmark `MaterialLoader.parse 2k` (six classes, half with a map): 6.48 -> 5.48 ms (0.85).

Size (prod effort 16, whole bundle, same compiler, with vs without MaterialLoader): 412,624 / 98,181 / 81,062
-> 412,509 / 98,516 / 81,184 raw/gzip/brotli (-115 / +335 / +122; raw went down with the class added, the size
search landed elsewhere).
After rebasing on main 20f6fed: 426,329 / 102,573 / 84,692 -> 427,113 / 102,978 / 85,044 (+784 / +405 / +352).
On 418793c, with vs without: 439,235 / 106,288 / 87,764 -> 442,882 / 106,773 / 87,876 (+3,647 / +485 / +112),
about 2.6 KB of it longer mangled names elsewhere in the bundle (compiler issue L6).

## Round 6: Audio, PositionalAudio, AudioListener, AudioAnalyser

ObjectLoader still waits on Mesh, Line, Points, Sprite, SkinnedMesh, InstancedMesh, BatchedMesh (core lane) and
the geometries (geometry lane), so this round converts the audio classes over the core lane's Object3D and Timer.

- **Host edge.** The WebAudio context, nodes and AudioParams are `JsValue`; everything the classes do to them is
  a direct member call (R12 syntax), no glue. `AudioContext.getContext()` is called through the class, as
  upstream (a patched static is seen).
- **Shape.** No declared fields, as Object3D and its other subclasses: init writes each own property once, in
  upstream's order (own keys compare equal). `Audio` is `sealed` (a class that introduces virtuals must be);
  `connect`, `disconnect`, `getOutput` are virtual so PositionalAudio and JS subclasses override them (the
  base calls them through `this`, a JS subclass's `getOutput` is seen by `connect`/`disconnect`).
- **`super.m()`** (compiler issue 16): PositionalAudio's `connect`/`disconnect` call Audio's bodies as module
  functions (`audioConnect`, `audioDisconnect`) instead of a prototype lookup; `updateMatrixWorld` calls
  `object3DUpdateMatrixWorld`, as Camera does. A user patch of `Audio.prototype.connect` is therefore not seen by
  PositionalAudio's override (upstream's `super.connect()` would see it); no addon does that.
- **Arity.** `copy(source, recursive)` has length 2 upstream; Object3D's virtual is `copy(source, recursive =
  true)` (length 1) and an override cannot change the signature, so `copy` is installed with `defineMethod`
  (class-method descriptor), as Camera does. Same behaviour: `recursive` undefined takes Object3D's default.
- **Typed where it pays.** AudioListener/PositionalAudio per-frame work (decompose, applyQuaternion) is on the
  typed math scratch objects; `AudioAnalyser.getAverageFrequency` sums a typed `Uint8Array` with an int loop.

Verification: `test/differential/audio.diff.mjs`, 16,000 steps (400 sequences x 40 ops) over a recording mock of
the WebAudio graph (node ids, every connect/disconnect target, AudioParam setTargetAtTime/linearRamp calls,
source start/stop arguments, panner writes; Chrome-style AudioParam listener/panner and the legacy
setPosition/setOrientation path), `performance.now()` as a counter so the listener's Timer delta is
deterministic. Ops: Audio and PositionalAudio construction, setBuffer with autoplay, play/pause/stop with and
without delay (loop modulo path), onended, node/media-element/media-stream sources (no playback control
warnings), filters (set/get, connected and not), detune, playback rate, loop, loop start/end, volume, panner
setters, listener filter/remove/master volume, movement and updateMatrixWorld on listener and sources, copy
(buffer and non-buffer source warning), clone, AudioAnalyser with default and given fftSize. Each step
compares the result, warnings, the host-call log and the public state of every object. Class shapes (prototype
members, arity, descriptors, instance keys) and a plain-JS subclass overriding `getOutput` are checked.

Benchmarks (prod effort 16, machine at load average 46-76 on 12 cores, so only rough): `Audio: listener + 200
PositionalAudio updateMatrixWorld` 0.99 and 1.04 in two runs; `Audio: construct + play/pause/stop 1k` 1.06 and
1.01 (construction is Object3D's constructor). Other rows in the same noisy run: BGL 2k small 1.96 (L4), Loader
construct 1.25, extractUrlBase 1.17, createDataTexture 1.16; re-measure on a quiet machine.

Size (prod effort 16, whole bundle vs main's dist at a2e93e3): 466,963 / 114,183 / 93,999 -> 474,986 / 116,231 /
95,679 raw/gzip/brotli (+8,023 / +2,048 / +1,680). Upstream's four files minified one by one with esbuild:
4,713 + 1,675 + 1,933 + 416 = 8,737 B. The emitted classes read like hand-minified code apart from a `let a=this`
alias per method (from the `JsValue self = this as JsValue` spelling).
After rebasing on main d8c582a: 474,701 / 116,228 / 95,854 -> 482,261 / 118,434 / 97,551 (+7,560 / +2,206 / +1,697).
After rebasing on main 0cdfabd (core's Mesh/Line/Points/Sprite/...): 511,014 / 126,316 / 104,001 -> 519,085 /
128,477 / 105,687 (+8,071 / +2,161 / +1,686). That build first failed with `WorkExhausted(Baseline)` at
`logical_work = 4e9`; raised to 8e9 in `lilscript.toml` (compile work only; the webgl lane raised it from 2e9 the
same way). On main 807d3bb: 511,970 / 126,356 / 104,044 -> 520,221 / 128,505 / 105,676 (+8,251 / +2,149 / +1,632).

## Round 7: ObjectLoader

`src/loaders/ObjectLoader.lil`, a full port (parse, parseAsync, load, loadAsync, every parse* method, bindSkeletons,
bindLightTargets, static registerGeometry).

- **Native parse, dynamic construction where upstream relies on it.** parseObject is one if/else chain over the
  types. Constructors that upstream calls with arguments from the document go through
  `new (Ctor as JsValue)(args)`, so missing fields take JS default arguments exactly as upstream (a typed `new X()`
  must pass every declared parameter). Internal calls go through `JsValue self`, so a JS subclass that overrides
  parseObject/parseMaterials/... is seen, as upstream's `this.parseX` is.
- **Built-in geometries.** `builtinGeometry(type)` covers the geometry classes the build provides (Box, Plane,
  Sphere today; it grows as the geometry lane lands). It is checked before the registered table, as upstream's
  `type in Geometries` is. The registered table is a plain object tested with `Reflect.has`, so prototype keys
  (`"toString"`) behave as upstream.
- **Tick-exact async.** A Promise resolved with another promise costs two extra microtask ticks, while upstream's
  `await` costs one. Each `await` is `Promise.resolve(v).then(next, reject)`, and the outer `new Promise` is
  resolved only with plain values. loadAsync's rejection was first two ticks late, and the differential caught it.
- **Loader** is now `sealed` with `virtual loadAsync`, so ObjectLoader overrides it.
- **Extern contracts** (one per global per program, compiler issue 5): `Array.isArray` is read as
  `([] as JsValue).constructor["isArray"]`, `Number.isInteger` as `typeof === "number"` plus a `Math.trunc` check,
  and `new Float32Array(json)` as `getTypedArray("Float32Array", ...)`.
- **Mixed mode.** Upstream ObjectLoader does `import * as Geometries from '../geometries/Geometries.js'`, so the
  barrel's whole membership is behaviour. 13 upstream geometry tests (Capsule ... TorusKnot) round-trip through
  ObjectLoader with geometry classes the build does not have yet. `test/redirect-loader.mjs` now keeps a module on
  upstream while a barrel it namespace-imports is not fully provided, so ObjectLoader is redirected once the
  geometry lane provides Geometries.js. With the redirect forced, upstream's ObjectLoader tests and the
  Directional/Spot/PointLightShadow tests pass against the build. The differential tests ours directly.

Verification: `test/differential/loaders-object.diff.mjs`, 1,409 steps. It covers random upstream scenes of every
object, geometry and material type, and url/cube/data/empty images. It also covers string constants, 13 malformed
documents, sync/onLoad/async parse with a mocked image DOM, textures and round trips both ways. Then
registerGeometry (custom class, prototype key, built-in name with a bogus class), a JS subclass overriding
parseObject/parseMaterials, and load/loadAsync through a mocked fetch (bad JSON, no metadata, geometry document,
404, nested resource paths). Upstream: 1331 passed / 2 failed (baseline list).

Benchmarks (prod effort 16, load average about 8 on 12 cores, 15 runs): `ObjectLoader.parse 10k nodes` 24.90 ->
25.08 ms (1.007), `100k nodes` 269.9 -> 271.6 ms (1.006). This is parity, not a win. In the profile, Object3D's
constructor is about 38% on both sides and GC about 23%. Core's generateUUID is 5.6% here against 4.7% upstream.
ObjectLoader's own parseObject self time is lower: 8.1% against 9.4%, about 2.2 against 2.6 ms. The rest is in
core's constructors (core lane: Object3D construction and generateUUID). Same run, other rows: MaterialLoader 2k
0.89, BGL 100k 0.99, BGL 2k small 1.64 (L4), Loader construct 1.17, createDataTexture 1.06.

Size (prod effort 16, whole bundle vs main's dist at afef994): 515,784 / 129,305 / 106,639 -> 531,059 / 133,882 /
109,693 raw/gzip/brotli (+15,275 / +4,577 / +3,054). Upstream ObjectLoader.js minified alone with esbuild is
17,126 B.
On main 131f4fd: 518,283 / 129,680 / 106,743 -> 532,591 / 134,118 / 109,762 (+14,308 / +4,438 / +3,019).

## Round 8: straight-line Loader construction

- **Loader.init is straight-line.** The `if/else` on `manager` is an expression `if`, and the devtools probe moved
  to `observeDevtools(this)`, the last statement. The prod build no longer pre-fills the 8 fields with `null`. The
  per-call IIFE (the inlined `try` of the bare `__THREE_DEVTOOLS__` read) now sits only in the branch for a host
  with neither `self` nor `global`. Browsers and Node read `_global.__THREE_DEVTOOLS__`, as Scene does.
- **FileLoader and ImageBitmapLoader are fieldless.** They write `mimeType`/`responseType`/`_abortController` and
  `isImageBitmapLoader`/`options`/`_abortController` through `this as JsValue`. This is core's Mesh pattern for
  derived-class pre-fill (materials compiler issue 1). Own-key order is unchanged: loaders-file checks
  `Object.keys`.
- Measured (prod effort 16, load avg about 24, median of 15 x 100k constructions plus 3 setters): Loader
  1.52 -> 1.28 ms against upstream's 1.25-1.31. TextureLoader 1.68-2.09 -> 1.46-1.80 against 1.35-1.46 (noisy).
  FileLoader 1.80 -> 1.66 against 1.66. Suite row `Loader construct + setters`: 1.17 -> 1.03.
- Size: 532,591/133,219/109,762 -> 532,321/133,178/109,794 (raw/gzip -9/brotli 11: -270/-41/+32).

## Round 9: radial, profile and polyhedron geometries in ObjectLoader

- **builtinGeometry** now also returns the geometry lane's Circle, Ring, Cylinder, Cone, Torus, TorusKnot
  (`Radial.lil`), Lathe, Capsule (`Profiles.lil`), Polyhedron, Tetrahedron, Octahedron, Icosahedron and
  Dodecahedron (`Polyhedra.lil`) classes. That is 16 built-in types. Upstream's `type in Geometries` finds them,
  and so does ours. A JS `registerGeometry` with one of these names still never shadows the built-in class.
  Still on upstream through `registerGeometry` in the differential: Shape, Extrude, Tube, Edges and Wireframe
  (todo in the geometry lane). Until they land, the Geometries.js barrel keeps ObjectLoader on upstream in the
  redirected upstream suite.
- `loaders-object.diff.mjs` builds random instances of all 13 in its upstream scenes and requires a `geo:` path
  for each: 1,402 steps equal. The step count changed (1,409 to 1,402) because the random scene mix changed.
- New benchmark row `ObjectLoader.parse 500 parametric geometries`: 500 geometries of 13 built-in types rebuilt
  from parameters, plus 2k meshes. Upstream 10.43 ms, threelil 7.25 ms (0.70). The geometry lane's builders do
  the work. Same run (9 runs, load avg about 5): ObjectLoader.parse 10k 0.99, 100k 1.01.
- The earlier full-suite run (round-9 Radial-only build) gave: MaterialLoader 0.88, BGL 100k 0.61,
  resolveURL 0.92. Still losing there: BGL 2k small 1.60 (L4, core), createDataTexture 1.09 (mostly
  `new DataTexture()`, materials), Audio listener 1.06, Audio construct 1.04, Loader construct 1.05.
- Size (prod effort 16, whole bundle vs main a50dd70's dist): 546,403 / 138,897 / 113,415 -> 546,311 / 138,514 /
  113,343 raw/gzip/brotli (-92 / -383 / -72). The Radial-only step measured against a rebuilt base, which
  matched main's dist byte for byte: -619 / -302 / +3.

## Round 10: all 21 Geometries.js classes in ObjectLoader

- **builtinGeometry** now returns every Geometries.js class. The geometry lane's dfcbb22 added Edges, Wireframe,
  Tube, Shape and Extrude, and this round's own change for Edges/Wireframe/Tube merged into it. Upstream's Edges and
  Wireframe classes have no static `fromJSON`, so loading either type throws a TypeError. Ours finds the class and
  throws the same TypeError at the same point. With the barrel fully provided, the redirected upstream suite runs
  ObjectLoader.tests against threelil's ObjectLoader.
- `loaders-object.diff.mjs` no longer registers upstream's ShapeGeometry on threelil. It adds random upstream Tube
  geometries (CatmullRom with all three curve types, quadratic Bézier and line paths, closed or open) and Extrude
  geometries (one or two shapes with holes, bevels, an optional extrude path), plus rare Edges/Wireframe scenes.
  It requires a `geo:` path for all 21 types.
- Benchmark row `ObjectLoader.parse 500 parametric geometries` now has 14 kinds (adds Tube with a 6-point
  CatmullRom path): upstream 14.57 ms, threelil 10.13 ms (0.70; load avg 49, 9 runs).
- Size against a rebuilt base (which matched main's dist byte for byte): 550,716 / 139,636 / 114,802 ->
  550,361 / 139,513 / 114,980 raw/gzip/brotli (-355 / -123 / +178). The source change is a few lines.
  Most of the difference is the effort-16 search picking another layout: FileLoader's stream-state fields
  (`reader`, `controller`, `loaded`, `callbacks`) stay unmangled, and the string-table decoder changes shape.
  Raw is smaller, so this fits a raw-first objective. Brotli pays for it.

## Round 11: rendering evidence, 15 loader files verified

No upstream WebGL example uses ObjectLoader, MaterialLoader or AnimationLoader. Two new scripts supply the
pixel bar the other lanes use; all runs are chrome-headless-shell 151 on SwiftShader.

- `scripts/loaders/render-objectloader.mjs`: upstream r187 builds seeded random scenes: 19 geometry kinds
  (Extrude, Tube, Shape, Lathe, Capsule, polyhedra, raw BufferGeometry) and 8 mesh material classes with canvas
  (data-URL) or DataTexture maps; InstancedMesh with colours, Points, Line/LineLoop/LineSegments (dashed), Sprite,
  LOD, Group; fog, background; ambient/directional/point/spot/hemisphere lights; perspective or orthographic
  camera; an optional animation clip. `toJSON` serializes each scene. Each view parses the JSON with its own
  `ObjectLoader.parseAsync`, samples the clip with its own AnimationMixer, renders with its own WebGLRenderer
  (160×100) and returns `readPixels`. It also hashes the parsed object's `toJSON` with UUIDs renamed, and loads
  `models/json/lightmap/lightmap.json` (ObjectLoader.load with three image textures), the three
  `*_buffergeometry.json` models (BufferGeometryLoader.load) and AnimationLoader.parse clips at three mixer times.
  Upstream renders twice; a render counts only when both upstream runs agree.
  - Result, 80 scenes, two runs: 87 renders equal, 80/80 state hashes equal, 0 unstable, 0 failures.
  - Shadow maps are off for the pixels. With them on, 1–4 of 40 scenes differed between two **upstream** runs.
    That held with PCF and with BasicShadowMap, with point-light shadows removed, and with a fresh renderer per
    scene. Light `castShadow` and shadow JSON are still compared exactly through the state hash.
- Rendering suite (`test/render/run.mjs`, self-check first, all 15 deterministic): webgl_panorama_cube,
  texture2darray, geometry_colors_lookuptable, materials_wireframe, materials_cubemap, materials_envmaps_hdr,
  loader_texture_tga, postprocessing_3dlut, loader_texture_dds, loader_texture_ktx, loader_gltf, materials_matcap,
  materials_envmaps_exr are equal. webgl_loader_imagebitmap (27,765 px) and webgl_geometry_text (10,733 px)
  differ, but not because of the loaders:
  - **Import-time random draws.** Upstream's `build/three.module.js` draws 80 `Math.random` numbers at import (20
    module-level UUIDs, 4 Object3D). threelil's dist draws 0 and creates 0 objects, because its module scratch
    objects are lazy. Under the suite's seeded `Math.random`, every later random number in an example is shifted.
    Callback order, the number of draws per callback and the material/texture kinds per cube are identical (traced
    with `scripts/loaders/probe-example.mjs`); only the cube positions and the text light hue move. Unseeded
    apps cannot observe this. It is the suite's limit for random-placing examples (infra and core lanes' call).
  - `scripts/loaders/render-aligned.mjs` uses the same injection and one-frame flow, but restarts the seeded
    generator at the first draw whose stack contains the example page. Result: webgl_loader_imagebitmap,
    webgl_geometry_text and webgl_materials_wireframe all 0 px differ. The console is equal once the SwiftShader
    "GPU stall due to ReadPixels" driver message is filtered out; it also differs upstream vs upstream.
- Ledger: Loader, LoadingManager, Cache, FileLoader, ImageLoader, ImageBitmapLoader, TextureLoader,
  CubeTextureLoader, DataTextureLoader, CompressedTextureLoader, BufferGeometryLoader, MaterialLoader,
  ObjectLoader, AnimationLoader and LoaderUtils are now `verified` (15 of 16 loader files). AudioLoader and the
  five `src/audio` files stay `converted`: they produce sound, not pixels. Their bar is next: render an
  OfflineAudioContext graph through each side and compare the samples.

## Round 12: audio evidence (src/audio, AudioLoader verified)

What a user hears is the judge for the audio classes, so `scripts/loaders/render-audio.mjs` renders sound and
compares samples. Each view (/upstream = r187, /threelil = mixed mode as the rendering suite serves it) runs the
same seeded scenes with its own three:
- A real `OfflineAudioContext` (2 ch, 22,050 Hz, 1.2 s) installed with `AudioContext.setContext`.
- Two seeded WAV files (mono and stereo, 8-48 kHz) decoded through the view's `AudioLoader` (`loadAsync` and
  `load`) from blob URLs.
- A camera with an `AudioListener` (master volume, listener filter), 1-4 `Audio`/`PositionalAudio` sources under
  rotated holders: ref/rolloff/max distance, the three distance models, directional cones, loops with loop
  start/end, playback rate, detune, offset, duration, volume, `setFilters` with 1-2 biquads or `setFilter`,
  `play(delay)`, and a node source (`setNodeSource`, no playback control). One `AudioAnalyser`.
- The context suspends every 0.1 s. Like an app's frame loop, each step moves the camera and sources, calls
  `scene.updateMatrixWorld()` (the listener and panner AudioParam ramps), then applies a random action: play,
  pause, stop, volume, rate, detune, loop, filters, disconnect/connect, cone, master volume, listener filter. Every
  getter, `timeDelta`, the listener matrix, `getFrequencyData`/`getAverageFrequency` and the warnings are recorded.
- `performance.now` is a fixed 60 fps clock, so AudioListener's Timer deltas (and the ramp end times) are exact.

What WebAudio itself does not reproduce, measured upstream against upstream:
- **HRTF panning** (PositionalAudio's default) loads its database off the main thread: the first frames differ by
  up to 0.1 between two upstream runs. The scenes record the default `panningModel` and then use `equalpower`.
- **OscillatorNode** output varied by 1 ulp between runs; the node source is a looping buffer source instead.
- **Several sources into one node**: the sum's order varies, 1-2 ulp (max 1.19e-7) in about 1 of 8 scenes.
  Rarely (1 of 60) a scene differs by 2e-2 between upstream runs.
- `onended` reaches the main thread at a varying time, and upstream's `onEnded` flips `isPlaying`, so a later
  `play()` would warn or not. The scenes override `onEnded` on the instance and call `Audio.prototype.onEnded`
  once rendering is over.

So upstream renders four times. A scene's samples pass when threelil equals one upstream run, or when its distance
to the nearest run is within upstream's own noise (that scene's upstream-vs-upstream distance; for multi-source
scenes also the run's largest summing-order distance). Main-thread records and the console must be equal.

Result, two runs of 120 scenes (6.35 M samples, 7,718 records each): 105 and 106 scenes bit-identical; the other
15 and 14 are within noise, and in every one of them threelil's distance to the nearest upstream run (max 5.96e-8)
is no larger than that scene's own upstream-vs-upstream distance. Records and console (217 lines) are equal, with
0 failures. AudioLoader and the five `src/audio` files are now `verified`, so all 21 files of the slice are.

## Round 13: global probes through `globalThis`, perf rows re-attributed

`host.lil` now exports `globalThis` as a plain `JsValue`, so the round-2 workaround for issue 9 / L3 (find the
global object once from `self` or `global`, and an IIFE with a try/catch around the bare read when neither exists)
is gone. `Loader`'s devtools announcement reads `globalThis.__THREE_DEVTOOLS__`. `ImageBitmapLoader` checks
`typeof globalThis.createImageBitmap` / `typeof globalThis.fetch`. The constructor is straight-line: 8 field
writes, one property read, one compare. The `_global` export and `findGlobal`/`devtoolsBare` are deleted. Same
observable behaviour, which `loaders-file.diff.mjs` covers: it installs and removes `__THREE_DEVTOOLS__` and
`createImageBitmap` on `globalThis`.

Size against a fresh build of the same tree: on b52c845 555,332/142,343/116,881 → 554,889/142,251/116,801
(−443/−92/−80). After rebasing onto 190de5f: 557,825/143,385/118,012 → 557,539/143,287/117,811 (−286/−98/−201).
Main's committed dist on 190de5f (557,903/143,258/117,666) is stale and not a valid base.

Loaders bench, 5 runs, load avg 6-9: Loader construct + setters 1.02 (0.997 before the change; 3k constructions
take 47 µs, so this row is noise either way), ObjectLoader.parse 10k 0.985, 100k 0.954, parametric 0.594,
BGL 2k small 0.922, MaterialLoader 2k 0.819. The remaining losing rows are not in the slice's own code:
- `DataTextureLoader.createDataTexture` 1.036: a bare `new DataTexture()` (materials lane) is 1.07× upstream
  (1.244/1.252 vs 1.164/1.168 ms per 2k). The loader's own part (`parse` plus applying 13 fields) costs less than
  upstream's: −0.03 vs +0.02 ms per 2k.
- `Audio: listener + 200 PositionalAudio updateMatrixWorld` 1.086 in the suite, but 0.99/0.97 when measured on
  its own (21 medians). A plain 201-node Object3D tree is 1.03/1.00. That makes it noise.
- `Audio: construct + play/pause/stop` 1.028: the emitted constructor is upstream's field list as written, after
  `Object3D`'s super call.

## Round 14: pure-ABI statics into `init*ABI()`, first closed-world loaders app

L7 is still open on this binary (3cbdfd53): the leaf `export constructor X;` lines stay. The materials lane
measured them as free in a closed app. So the pure-leaf rule comes down to the leaf's top-level installs. This
round moves the three that are public ABI only:
- `Loader.DEFAULT_MATERIAL_NAME` → `initLoaderABI()`. Nothing in `src` reads it; GLTFLoader reads it in an open app.
- `LoaderUtils.extractUrlBase/resolveURL` → `initLoaderUtilsABI()`. ObjectLoader's two `LoaderUtils.extractUrlBase(url)`
  calls now go to the module function directly (a static call instead of a property lookup on the class).
- `AudioContext.getContext/setContext` → `initAudioContextABI()`. AudioListener calls the module `getContext()`, as
  AudioLoader already did.

`src/three.lil` calls each init right after its `export constructor`, so the classes' own-key order is unchanged.
Kept on purpose, because they are behaviour in a closed app too: Loader's `load`/`parse`/`abort` prototype stubs
(`loadAsync` and subclasses dispatch through them), `MaterialLoader.createMaterialFromType`/`registerMaterial` (the
instance method dispatches through the static, as upstream), `Audio.prototype.copy`, the `abortController`
accessor (FileLoader/ImageBitmapLoader read it), and `DefaultLoadingManager`.

Public build, same binary, base = a fresh build of 6739590 (equal to main's committed dist this time),
raw / gzip -9 / brotli 11: 557,681/143,240/117,644 → 557,601/143,240/117,568 (−80/0/−76).

**Closed-world app** `test/loaders/closed/app.lil` parses a small upstream-toJSON scene (`scene.mjs`: Scene with
fog, a BoxGeometry/MeshStandardMaterial mesh, a PointLight with its shadow camera) and prints five reads. The JS twin
`app.mjs` does the same against `three`; `scripts/loaders/twin-size.mjs` bundles it with Vite (Rolldown + Oxc, es2022).
- Twin: 297,962/77,240/63,712, prints `2 4 3 0.5 100`.
- LilScript app: 290,084/84,596/69,812 before this change → 289,953/84,444/69,617 after (−131/−152/−195).
  The `DEFAULT_MATERIAL_NAME`, `extractUrlBase` and `AudioContext` statics are gone from the app. That makes it
  2.7% smaller raw than the twin, but 9.3% larger in gzip and 9.3% larger in brotli: a loss.
- **The app does not run**: `TypeError: BoxGeometry.fromJSON is not a function`. The geometry lane moved every
  geometry `fromJSON` static into `init<File>ABI()` (Primitives, Radial, Polyhedra, Profiles, Shapes, Derived).
  ObjectLoader dispatches through those statics, as upstream's `Geometries[type].fromJSON(data, shapes)` does, so in
  a closed app no built-in geometry parses. Calling `initPrimitivesABI()` from the app makes it print
  `2 4 3 0.5 100`, the same as upstream, at 290,224/84,499/69,669. The geometry lane owns the fix. Either the
  `fromJSON` statics go back to being top-level installs (behaviour, like `AnimationClip.parse` in the animation
  lane), or the geometry files export their fromJSON functions so ObjectLoader can call them directly (the
  `registerGeometry` path still dispatches through the class).

## Round 15: re-bench at low load; where the closed app's bytes go

**Benchmarks** (`node benchmarks/run.mjs loaders --runs 9`, load avg 6.6–8.6, main 2d399e4, public dist):
resolveURL 0.921, extractUrlBase 0.996, Cache 0.974, LoadingManager 0.993, Loader construct + setters 1.021,
createDataTexture **0.947** (was 1.036; materials' DataTexture fix), BGL 100k 0.996, BGL 2k small 1.023,
MaterialLoader 2k 0.826, ObjectLoader 10k 1.009, 100k 0.987, 500 parametric 0.592, Audio listener 1.047,
Audio construct 1.033. Six rows are above 1.00 and none above 1.05. Loader construct is a 0.9 µs difference on a
44 µs batch. The two Audio rows are upstream's constructors after core's Object3D `super` (round 13 shows their
code).

**Closed-world attribution**: new `scripts/loaders/closed-breakdown.mjs`. It builds the app (with
`initPrimitivesABI()`, so it runs; round 14) with source maps, and builds the Vite twin with a map against
`vendor/three/src`, so each byte maps to an upstream file. Bytes are then attributed per lane.
The twin built from the source tree tree-shakes further than the round-14 twin from `three.module.js`:
290,191/75,409/62,187 against 297,962/77,240/63,712. App (source-mapped build) 290,637/85,679/70,171:
equal raw, +13.6% gzip, +12.8% brotli.

| lane | app raw/gz/br | twin raw/gz/br | Δ gzip |
| --- | --- | --- | --- |
| core | 154,898/46,415/38,663 | 159,101/41,430/34,712 | +4,985 |
| geometry | 57,402/18,912/16,393 | 50,539/15,220/13,210 | +3,692 |
| loaders | 24,650/8,056/7,166 | 23,237/7,088/6,313 | +968 |
| materials | 42,714/8,743/7,563 | 45,888/8,084/7,165 | +659 |
| animation | 8,849/2,740/2,476 | 9,209/2,818/2,570 | −78 |
| shaders | 625/356/329 | 787/429/398 | −73 |

Loaders files (gzip Δ): ObjectLoader +748 (15,148 vs 14,059 raw), FileLoader +178, Cache +81, MaterialLoader +45,
Loader +34, LoadingManager +33, BufferGeometryLoader −10, ImageLoader −15, LoaderUtils −145. ObjectLoader stays
a whole class with all its methods: the app passes the parsed JSON as `JsValue`, so nothing dissolves. Its
geometry dispatch is a 21-way `a==="BoxGeometry"?kl:…` chain (about 800 B) where upstream has one namespace
object. Most of the loss is outside this slice (core +4,985, geometry +3,692 gzip). Those lanes can rerun the
script for per-file rows (`--dump <src/x/Y.js>` writes both sides' fragments).

Two compiler issues came out of this round (docs/compiler-issues/loaders.md). L8: source maps change the emitted
code, and the mapped closed build hits a TDZ error. L9: an instance stored in a `JsValue` field is dissolved, so a
dynamic call on it fails.

## Round 16: ObjectLoader helpers in upstream's compact shapes; what anchors the closed app

Closed app = `.tmp/loaders-closed/nomap` (app.lil + `initPrimitivesABI()`, no source maps), binary 3cbdfd53,
raw / gzip -9 / brotli 11. Base 290,224/84,499/69,669, prints `2 4 3 0.5 100`.

- **Built-in geometry table.** The 21-way `type === "BoxGeometry" ? … :` chain is now an object literal with a null
  prototype, built on first `builtinGeometry` call (module-level, so a closed app without ObjectLoader drops it).
  A null prototype keeps upstream's `type in Geometries` result for prototype keys (`"toString"` is not built in
  and falls through to the registered table). **Absolute URLs** use upstream's regex as a `Regex` literal
  (`/^(\/\/)|([a-z]+:(\/\/)?)/i`) instead of the hand-written char loop.
  App: 289,980/84,480/69,668 (−244/−19/−1). Public build vs a fresh base of 44ae4e5 (equal to the committed
  dist): 559,440/143,857/118,135 → 559,182/143,802/117,935 (−258/−55/−200).
  After rebasing on e1d85a7 (geometry helpers, animation round 18), against a fresh base equal to main's committed
  dist: 571,194/147,555/121,234 → 571,469/147,525/121,137 (+275/−30/−97). The raw side flips with the size
  search's plan, as L6 describes; gzip and brotli (the objective) still win.
  Landed on d515d4f (geometry round 12) against its rebuilt dist: 571,125/147,735/121,470 → 570,896/147,694/121,357
  (−229/−41/−113).
- **FileLoader charset** pattern is a `Regex` literal (no `extern RegExp`): byte-identical in the closed app (the
  compiler already emitted the literal).
- Measured and not taken:
  - `typeof globalThis.ReadableStream` in FileLoader instead of the try/catch IIFE: app +350/+31/+73. The emitted
    code changes far from the edit (StreamRead's fields stop being mangled, two string-pool decoders go), so this
    is the size search choosing a different plan (as L6), not the cost of the expression.
  - `ObjectLoader self = this` (static `this.parseX` calls) in parse/parseAsync: −220/−8/+100. Brotli is the
    objective, so it stays `JsValue self`.
  - Leaf `export constructor ObjectLoader;` removed (L7's question): byte-identical app. The class is not kept by
    the leaf ABI line. Every class in this app stays a real class (all geometries, materials, lights) because the
    JSON drives construction through `JsValue`, and a class whose instance escapes is kept whole, `load`,
    `loadAsync` and FileLoader included. The same is true of the twin, so this is not where the gzip loss is.
  - The three Loader prototype stubs moved into `initLoaderABI()`: app +479 raw (on the typed-self variant), FileLoader still present.

npm test on this tree: upstream 1331 pass / 2 fail (upstream's list), every differential equal (loaders-object
1400 steps, incl. registerGeometry with a prototype key). Bench at load avg 18 (5 runs), noise level: OL 10k 1.00,
100k 1.088, 500 parametric 0.72, BGL 2k small 1.27 (code untouched). Not a measurement; rerun quiet.

## Round 17: quiet re-bench; Audio rows trace to core math; Cache `named()` measured and dropped

**Benchmarks** (`node benchmarks/run.mjs loaders --runs 9`, load avg 6.9–7.8, main 4d3c8cc, public dist):
resolveURL 0.926, extractUrlBase 1.025 (1.003 at 15 runs), Cache 0.960, LoadingManager 0.989, Loader construct +
setters 1.055 (1.038 at 15 runs), createDataTexture 0.995, BGL 100k 0.998, BGL 2k small 0.989 (round 16's 1.27
was load), MaterialLoader 2k 0.834, ObjectLoader 10k 0.954, 100k 0.979, 500 parametric 0.610, Audio listener
1.071, Audio construct 1.050.

- **Audio rows are core's math.** Split of the listener row (9 runs): 201 plain Object3D 0.992; 200
  PositionalAudio not playing (early return after `updateMatrixWorld`) 0.928; one AudioListener + 200 plain 1.047;
  full row 1.069. With `decompose` + `applyQuaternion` cut from PositionalAudio on both sides (patched copies of
  both builds) the row drops to 1.043, and the core math suite itself loses on those two calls:
  `Vector3 applyQuaternion` 1.066, `Matrix4 compose/decompose` 1.032. A direct loop over `m.decompose` +
  `applyQuaternion` is 1.15–1.27× upstream. The emitted `uf`/`ag` bodies are the same statements as upstream, and
  shapes match (`%HasFastProperties`, same 49 keys in the same order). PositionalAudio/AudioListener already call
  the module functions directly. This is for the lane that owns `src/math`.
- **Loader construct** (3000 × FileLoader + 4 setters, 44 µs) is within 0.5 ns per object. A copy with the
  setter trampolines (`setPath(a){return ul(this,a)}`) written inline: 1.008 against upstream, but head to head with
  the real dist 1.000 and 0.968 (15 runs each), so not a measured gain. The devtools probe as upstream's
  `typeof __THREE_DEVTOOLS__` is 1.037 (no gain; `globalThis.X` is 3.7 ns vs 5.0 ns per probe in a micro loop).
  Dropping the probe gives 0.807, but the probe is behaviour.
- **Cache without `named()`.** The emitted literal `{add:function(a,b){…}}` already names each method through
  JavaScript's name inference (the loaders-base check `Cache[k].name === k` passes), so the four
  `Object.defineProperty(fn, "name")` calls look redundant. Public build: 570,896/147,155/121,357 →
  570,738/147,102/121,454 (−158/−53/+97; mangled names shift across the whole bundle, as L6). Closed app
  against a same-tree rebuild: 289,965/84,038/69,702 → 290,267/84,051/69,792 (+302/+13/+90). Brotli loses in
  both, so it stays. (gzip here is `gzip -9`; round 16's gzip column came from another tool. Two rebuilds of the
  same tree are byte-identical, so the compiler is deterministic. The round-16 app file came from an earlier
  tree.)

npm test with the Cache change: upstream 1331 pass / 2 fail (upstream's list), loaders-base 23802, file 601 +
devtools probe, geometry 1250, material 2617, object 1400, texture 500, all equal (the change is reverted; no
src change lands this round).

## Round 18: closed-world crash on skinned and batched scenes (compiler issue L10)

The per-method comparison of the closed app's ObjectLoader with the Vite twin (raw, after round 16's rewrite:
14,915/4,864/4,344 against 14,059/4,161/3,708) showed five constructions emitted as dissolved literals:
`new Skeleton()` in parseSkeletons, plus `new Box3()` and `new Sphere()` twice each in the BatchedMesh branch, each followed by a
dynamic `.fromJSON`. A closed app over an upstream-toJSON scene with a SkinnedMesh and a BatchedMesh
(`test/loaders/closed-skin`) threw `TypeError: (c , Kd(...) , c).fromJSON is not a function`. With typed calls
on Box3 and Sphere it then threw `a.init is not a function` inside Skeleton's constructor, which calls
`(this as JsValue).init()`. Minimal repro and impact: compiler issue L10.

- Box3, Sphere, SphericalHarmonics3 (LightProbe) and Vector3 (pivot) are now created and filled with typed calls,
  the native form, which needs no marker. As one expression (`new Box3().fromJSON(j) as JsValue`) the public build
  spills the receiver into a comma sequence, `(c=new kh,Ph((d=j,c),d))` (L5): 570,473/147,499/121,090 →
  570,969/147,595/121,181. As statements (`Box3 b = new Box3(); b.fromJSON(j); box = b as JsValue;`) it emits
  `let c=new kh;Ph(c,j);b=c`: 570,631/147,559/121,042 (+158/+60/−48, same-tree base equal to main's dist). The
  LightProbe site written as statements too gave 570,709/147,535/121,055 (brotli −13 worse), so it stays one expression.
- Skeleton is `new (Skeleton as JsValue)().fromJSON(...)`, upstream's shape, with `// compiler-issue: L10`. The
  class stays whole, so `init` dispatches.
- `node scripts/loaders/closed-skin.mjs` builds the app and compares its output with upstream's ObjectLoader on the
  same JSON: `1 b0 0.5 0.7071067811865476 -0.5` on both.
- Closed app (`closed-breakdown.mjs`, gzip -9): 290,073/85,590/70,058 at the start of the round, when the build
  was broken, → 292,323/86,455/70,563. The growth is Skeleton kept as a whole class (the twin keeps it too, 2,467 raw).
  ObjectLoader's own fragment: 14,915/4,864/4,344 → 14,765/4,832/4,311 (twin 14,059/4,161/3,708).

## Round 19: native `async`/`await` for ObjectLoader's async methods

Round 9 wrote upstream's three async methods (`loadAsync`, `parseAsync`, `parseImagesAsync`, plus the
`deserializeImage` closure) as hand-built Promise chains: an executor, one `Promise.resolve(v).then(next, reject)`
per `await`, a try/catch per continuation, and a recursive step function with a state object for the image loop.
LilScript has `async T f()` and `await` (language-v0.1 "Async tasks and exceptions"), emitted as native
`async`/`await`, so the bodies are now upstream's own shape: a `for` loop with `await deserializeImage(...)`, and
`await (jsPromise as Task<JsValue>)` for the dynamic calls.

- `parseAsync` and `parseImagesAsync` are `async JsValue` methods (emitted `async parseAsync(a){…}`).
  `loadAsync` overrides Loader's virtual, and an override must keep the contract (`async` changes the result to
  `Task<JsValue>`: "a virtual override must preserve its parameter, result … contract"), so it stays a non-async
  method returning a module-level `async` body (emitted as an async arrow IIFE, L5). Upstream's Loader.loadAsync is
  not async either, so making the base async would add a tick.
- Ticks: `scripts/loaders/async-ticks.mjs` (a microtask counter running beside each call) over ten paths (data
  images, url and cube url images, empty, a throwing parse, bad/geometry/rejected `loadAsync`, a null cube face):
  settle tick, outcome and message equal to upstream on all ten, as with the old chains.
- `(e as JsValue).message` is typed `string?` (the catch-reason rule), so the parse error reads `["message"]`.
- Public, same-tree base (round 18 dist, 570,631/147,559/121,042): with all three as async-body IIFEs
  570,809/147,401/120,972 (+178/−158/−70); with `parseAsync`/`parseImagesAsync` as async methods
  570,066/147,341/121,012 (−565/−218/−30). The second is taken (all three codecs win).
- Closed app (`closed-breakdown.mjs`): 292,323/86,455/70,563 → 291,847/86,324/70,410 (−476/−131/−153).
  ObjectLoader fragment 14,765/4,832/4,311 → 14,288/4,643/4,114 (twin 14,059/4,161/3,708): the gap is now
  +229/+482/+406. `closed-skin` still equal (`1 b0 0.5 0.7071067811865476 -0.5`).
- Landed on a300b3e (geometry round 15), against its fresh build (equal to main's committed dist):
  570,123/147,335/120,900 → 571,418/147,184/120,859 (+1,295/−151/−41). No class but ObjectLoader changes size
  (+27); the raw growth is renamed identifiers across the bundle, the plan shift of L6 (on the round-18 tree the same
  change was −565 raw). gzip and brotli win on both trees.

npm test on the landed tree: upstream 1331 pass / 2 fail (upstream's list); loaders-base 23802, file 601 + probe,
geometry 1250, material 2617, object 1400, texture 500, all equal.
- Re-landed on fe3b8cf (webgl round 15) against main's committed dist: 578,652/149,808/123,241 →
  578,288/149,631/123,117 (−364/−177/−124, all three codecs win); npm test green again (same lists, 7 loaders
  differentials equal), async-ticks 10/10.

## Round 20: FileLoader's progress stream as upstream's closure; where the ObjectLoader closed gap really is

**Closed ObjectLoader fragment, per method** (`closed-breakdown.mjs --dump`, gzip -9 per method slice): the
methods are at parity or better (parseImages 361 vs 462, parseImagesAsync 272 vs 418, parseTextures 619 vs 676,
bindLightTargets 198 vs 284; parseObject 2,020 vs 1,980). The gap sits in the module head: 1,212 gz against the
twin's head + `parse` + `registerGeometry` 728. 221 gz of it (427 raw) is the built-in geometry table
`Object.setPrototypeOf({BoxGeometry:…},null)`; the twin has the same table as Vite's `Geometries` namespace
object, which the source map attributes to the geometry files, not ObjectLoader. Net of that the fragment gap is
about +260 gz, spread over the small module helpers.

**FileLoader stream.** The progress-reporting `ReadableStream` used a `StreamRead` class plus a module
`readData(s)`, which the closed app emitted as a struct literal and an argument-spilling constructor IIFE
(`H((b={c:null,…},((a,b,c,d,e,f)=>{a.c=b;…})(b,d,a,c,i,f),b))`, L5). It is now upstream's closure: `loaded` and a
recursive `readData` lambda local to `start` (LilScript has no local function declarations; a `func()->void`
local assigned a placeholder, then the body, emits `e=()=>{};e=()=>{…}`, closures share the binding).
- Public, against main's committed dist (same tree, 52020db): 578,288/149,631/123,117 → 578,052/149,563/123,067
  (−236/−68/−50).
- Closed app (`closed-breakdown.mjs`): 291,210/86,076/70,423 → 291,253/85,845/70,273 (+43/−231/−150); FileLoader
  fragment 2,869/1,286/1,122 → 2,739/1,215/1,062 (twin 2,558/1,136/985).

npm test: upstream 1331 pass / 2 fail (upstream's list); loaders-base 23802 (mocked fetch with progress streams),
file 601 + probe, geometry 1250, material 2617, object 1400, texture 500, all equal; async-ticks 10/10.

## Round 21: one `fileLoaderFor` instead of eight copies of the FileLoader setup

Seven loaders (Animation, Audio, BufferGeometry, CompressedTexture, DataTexture, Material, and Object twice, in
`load` and `loadAsync`) each built a FileLoader and copied the settings with five setter calls:
`setPriority`, `setCache`, `setPath`, `setRequestHeader`, `setWithCredentials`. Upstream writes the same six lines
per loader. All of it is now one `FileLoader fileLoaderFor(Loader scope)` in FileLoader.lil, which writes the five fields
directly. The order the inner FileLoader's setters run in is internal and not observable. The two ImageLoader
sites in ObjectLoader's parseImages and parseImagesAsync set no path, so they keep their own calls. Base: round 20
tree, main's committed dist (same tree) and the round-20 closed app (`closed-breakdown.mjs` map build). Sizes are
whole files, gzip -9 / brotli 11.

| variant | public raw/gz/br | closed app raw/gz/br |
| --- | --- | --- |
| base | 578,052/149,563/123,067 | 291,253/85,027/70,120 |
| A: `shareSettings(from, to)` in Loader.lil, `new FileLoader` kept at each site | 577,337/149,427/123,076 (−715/−136/+9) | 291,210/85,021/70,028 (−43/−6/−92) |
| B: `fileLoaderFor(scope)` in FileLoader.lil, which also constructs | 580,154/149,506/123,055 (+2,102/−57/−12) | 290,976/84,961/70,011 (−277/−66/−109) |

B is taken: gzip and brotli win in both worlds. Its public raw growth is the L6 plan shift. The emitted FileLoader
slice (class + helper) grows only 2,632 → 2,793 B, and ObjectLoader shrinks 12,434 → 12,375. The extra raw is
longer mangled names across the bundle (the 4-character identifier count rises 10,118 → 10,476). The closed
ObjectLoader fragment is now 14,063/4,576/4,061 against the twin's 14,059/4,161/3,708: raw parity, +415 gz.

npm test: upstream 1331 pass / 2 fail (upstream's list); loaders-base 23802, file 601 + probe, geometry 1250,
material 2617, object 1400, texture 500, all equal; async-ticks 10/10; closed-skin equal.

## Round 22: FileLoader's response steps written in the `.then` lambdas; `for in` in ObjectLoader.parse

FileLoader's two response steps were the module functions `checkResponse(url, response)` and
`readBody(response, responseType, mimeType)`, called from forwarding lambdas. Each is used once, so the compiler
inlined them as IIFEs (`.then(a=>((a,b)=>{…})(f,a))`, L2/L5). Their bodies now sit in the lambdas, as upstream
writes them. ObjectLoader.parse looks for HTMLImageElement images with upstream's `for (const uuid in images)`
(`for (string uuid in images)`), not `Object.keys` and an index loop. `for in` also sees inherited keys, as
upstream does. Base: the round-21 tree. Public is main's committed dist (same tree). Closed is the
`closed-breakdown.mjs` map build, rebuilt this round. Sizes are whole files without the source-map comment, gzip -9 / brotli 11.

| variant | public raw/gz/br | closed app raw/gz/br |
| --- | --- | --- |
| base | 580,154/149,506/123,055 | 290,976/84,961/70,011 |
| A+B+C: inline steps, `typeof globalThis.ReadableStream` in place of the try/catch probe, `for in` | 577,470/149,382/123,080 (−2,684/−124/+25) | 290,521/84,858/69,838 (−455/−103/−173) |
| A+C: inline steps, `for in`; `noReadableStream()` try/catch kept | 577,060/149,332/123,015 (−3,094/−174/−40) | 290,777/84,846/69,915 (−199/−115/−96) |

A+C is taken: it wins all three codecs in both worlds. The `globalThis` probe (B) wins the closed app again
(round 16 measured it +73 br there, when StreamRead still existed) but costs public brotli +25, so it stays out.

npm test: upstream 1331 pass / 2 fail (upstream's list); loaders-base 23802, file 601 + probe, geometry 1250,
material 2617, object 1400, texture 500, all equal; async-ticks 10/10; closed-skin equal. Rebased on 1e90e2d: a
fresh base build equals main's committed dist, and the new build is byte-identical to the tested one.

## Round 23: Audio constructors store through `this`, so instances keep every field in-object

`Audio: construct + play/pause/stop 1k` split into construct-only and play/pause/stop rows (CPU time,
`process.cpuUsage`, min and median of 6 alternating fresh processes; load average 30-150, wall time swung 2x):
construct was at parity (Audio 0.99, PositionalAudio 1.04 noisy), play/pause/stop was 1.15-1.20. `%DebugPrint`
showed why. Upstream's Audio instance has a 432-byte map with all 48 fields in-object. Threelil's had 312 bytes
with 15 fields in the out-of-object property array (PositionalAudio 14). V8 sizes instances from the `this.x =`
stores it counts in the constructor chain, and the emitted `let b=this;b.type=…` (from the `JsValue self = this
as JsValue` spelling) hides them. Compiler issue L11.

Audio, PositionalAudio and AudioListener `init` now write `(this as JsValue).x = …`; the emitted constructors
are `this.type="Audio";…`, as upstream. Methods keep the alias (it does not affect layout).

| | base (c8bb33b dist) | new |
| --- | --- | --- |
| public raw/gz/br (gzip -9 / brotli 11, whole file) | 577,060/148,888/123,015 | 577,121/148,892/122,953 (+61/+4/−62) |
| Audio / PositionalAudio out-of-object fields | 15 / 14 | 0 / 0 |
| play/pause/stop 1k, ratio to upstream (min / median) | 1.203 / 1.196 | 1.045 / 0.977 |
| suite row `Audio: construct + play/pause/stop 1k` (min / median) | 0.964 / 0.992 | 0.953 / 0.956 |
| suite row `Audio: listener + 200 PositionalAudio` (min, 6 runs, CPU µs) | 364.9 | 367.6 (noise: 358-368 across variants) |

LoadingManager has the same symptom (1 field out of object). Writing its nine method stores through `this`
fixes it, but costs +107/+15/+60 on a row that already wins (`LoadingManager items` 0.989), so it was dropped.
The same probe over all exports finds 16 classes of other lanes with out-of-object fields where upstream has
none (BatchedMesh 29, ArrayCamera 11, PerspectiveCamera 9, OrthographicCamera 8, RenderTarget family 7-8, Scene 5,
InstancedMesh/SkinnedMesh 5, SpotLight 4, Mesh/Camera 1); listed in L11.

After rebasing on 927bc16 (main's dist, same measure): 577,062/148,884/123,048 → 577,402/148,905/122,894
(+340/+21/−154). The raw and gzip growth is the L6 rename shift; the Audio constructors themselves lose the
`let b=this` and grow by `this` × 20.

npm test: upstream 1331 pass / 2 fail (upstream's list); audio 16000 differential steps equal (class shapes and
instance keys included); loaders-base 23802, file 601 + probe, geometry 1250, all other suites equal.
