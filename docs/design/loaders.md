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
