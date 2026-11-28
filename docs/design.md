# threelil design

Decisions with their evidence. Newest measurements win; superseded decisions stay with a note.

## Public ABI through published LilScript classes (round 1, measured on Vector2)

Each upstream class is a LilScript `class` with `export constructor Name;`. The compiler emits a real
ES `class Name { constructor(...) {...} method(...) {...} }`, so `instanceof`, JS subclassing
(`class MyMesh extends Mesh`), `.name`, constructor/method arity (defaults keep upstream `length`) and
prototype patching from JS work as upstream. Fields keep their names (no property renaming exists in
the compiler today, so public names like `x`, `elements`, `matrixWorld` stay exact).

What the class syntax cannot say is installed once at module start on the prototype, through
`src/host.lil` helpers (`Object.defineProperty` with upstream's descriptor flags):

| Upstream construct | threelil |
| --- | --- |
| `static { this.prototype.isVector2 = true }` | `JS.set(JS.get(Vector2, "prototype"), "isVector2", true)` |
| `get width()` / `set width(v)` | `defineAccessor(proto, "width", JS.method0(...), JS.method1(...))` (configurable, non-enumerable) |
| `*[Symbol.iterator]()` | module `generator float components(Vector2 v)` + `defineMethod(proto, Symbol.iterator, ...)` (writable, configurable, non-enumerable) |
| `new this.constructor(...)` in `clone()` | `JS.construct(JS.get(this, "constructor"), ...)` |
| `throw new Error(...)` | `throw JS.construct(Error, ...)`; same message text |
| `switch (index) { case 0: ...}` (strict) | `JS.strictEqual(index, 0)` on a `JsValue` index, so `'0'` or `0.5` throw like upstream |
| `length \|\| 1` | `orOne(v)`: `v == 0 \|\| v != v ? 1 : v` |

Any method on a published class becomes a public prototype member, so internal helpers (the
iterator body, `orOne`) are module functions: the prototype's own-name list equals upstream's (the
differential test checks names, descriptors and arity).

### Dispatch rule

Calls from LilScript to a method of a LilScript class are statically bound (the language's default;
the compiler inlines or shares the body). Upstream calls `this.multiplyScalar(...)` dynamically, so a
JS subclass overriding `multiplyScalar` would see a difference. Rule:

- math/value classes (`Vector*`, `Matrix*`, `Quaternion`, `Euler`, `Color`, `Box*`, `Sphere`, `Ray`,
  `Plane`, `Triangle`, `Frustum`...): static internal calls. Nothing in three or its addons overrides
  their methods; this is where static binding wins speed.
- known override points (`Object3D.raycast`, `updateMatrix`, `updateMatrixWorld`, `updateWorldMatrix`,
  `copy`/`clone` of subclassable scene classes, `onBeforeRender`/`onAfterRender`, `onBeforeShadow`,
  `Material.onBeforeCompile`, `customProgramCacheKey`, `Loader.load/parse`, `Curve.getPoint`, ...):
  dynamic, `JS.invoke(obj, "name", ...)`, so JS overrides and `Mesh.prototype.raycast = ...` patching
  (three-mesh-bvh) behave as upstream. Probe: `JS.invoke` on a published-class instance calls the JS
  subclass's override (scratch probe p2, round 1).

Calls on *arguments* (`v.lengthSq()` in `angleTo(v)`) follow the declared parameter type statically.

### Typed parameters stay duck-typed

A `Vector2 v` parameter compiles to plain property reads (`v.x`), so plain objects and other classes
still work as upstream (e.g. `copy({x, y})`). Values whose JS type is open (`fromArray(array)` accepts
any array-like, `applyMatrix3(m)` any `{elements}`, `fromBufferAttribute(attr)`) are `JsValue` until
their class is converted; then they take the LilScript class type.

## Verification harness (round 1)

- `npm run test:upstream`: `vendor/three/test/unit` unchanged, in Node with QUnit 2.25.0 (the version
  upstream's UnitTests.html loads). Baseline on upstream r187 sources in Node: 203 files, 1334 tests,
  1331 passed, 2 failed (`ImageBitmapLoader > load`, `ImageLoader > image request priority`: need a
  DOM), 1 todo (`Mesh > raycast`). `test/upstream-baseline.json` holds the per-test list; the run with
  threelil must match it exactly.
- `test/redirect-loader.mjs` redirects every `vendor/three/src/**` module whose export names the
  threelil build provides in full to `dist/three.module.js`, for test files *and* for unconverted
  upstream modules (mixed mode: upstream `Box2` runs on threelil's `Vector2`).
- `npm run test:differential`: random operation sequences through upstream and threelil classes,
  every number compared with `Object.is` after every step, plus prototype names, descriptors and arity.
- Browser runs of the unit page and the rendering suite come later (puppeteer, own Chrome).

## Math core (round 2): Vector3/4, Quaternion, Euler, Matrix3/4, MathUtils

Converted by three parallel agents against a shared machine-wide compiler lock (`scripts/build.mjs`,
`--dev` for iteration). Cyclic imports between the class files link fine. Choices:

- `Matrix3`/`Matrix4` constructors keep upstream arity (9/16) with required `JsValue` parameters;
  LilScript callers use `newMatrix3()`/`newMatrix4()` (compiler issue 7).
- Quaternion/Euler keep `_x/_y/_z/_w/_order` fields and install the `x/y/z/w/order` accessors;
  `_onChangeCallback` is a prototype method as upstream; statics (`slerpFlat`,
  `multiplyQuaternionsFlat`, `Euler.DEFAULT_ORDER`) set on the constructor with upstream descriptors.
- Arguments that users pass as plain objects (`applyQuaternion({x,y,z,w})`, `makeRotationFromEuler`)
  are read through the property names upstream reads.
- Warnings go to `console.warn('THREE.' + msg)` directly (same output as upstream's `warn`), and
  `warnOnce` keeps its own cache until `src/utils.js` is converted; `setConsoleFunction` is not yet
  honoured by converted files.
- MathUtils publishes the `MathUtils` object (as `three` does) and typed module functions for internal
  static calls. `test/redirect-loader.mjs` maps MathUtils.js named exports to the object's properties.

Size (production build, effort 13, math core + Vector2): 42,019 B raw, 12,211 gzip, 9,707 brotli.

Speed (`node benchmarks/run.mjs math`, Node 26.13, ms per batch, median of 5 alternating processes,
upstream = `build/three.module.js`): Matrix4 multiply 0.98, invert 1.00, compose/decompose 1.01,
Euler<->Quaternion 1.00, slerp 1.03, applyQuaternion 1.06, Vector3 add/scale/dot 1.10,
applyMatrix4/normalize 1.32, lookAt/makePerspective 1.42, Matrix3 getNormalMatrix 1.43 (threelil/upstream).
The losses trace to module-level `let` bindings (compiler issue 4): the same build with its top-level
`let` rewritten to `var` gives applyMatrix4/normalize 0.96 and setFromMatrix4 at upstream speed;
lookAt (1.26) and getNormalMatrix (1.40) still lose after that and are the next thing to profile.

## Rest of src/math + src/utils.js (round 3)

Converted by three parallel agents (Box2/Box3/Sphere/Plane/Line3; Ray/Triangle/Frustum/FrustumArray/Interpolant
+ 5 interpolants; Color/ColorManagement/utils/Spherical/Cylindrical/Matrix2/SphericalHarmonics3). 30/387 files.

- Scalar hot paths, same operations in upstream's order, scratch vectors no longer written (module-private):
  `Matrix4.lookAt`, `Matrix3.getNormalMatrix` (setFromMatrix4+invert+transpose fused), `Box3.expandByPoint/
  applyMatrix4/intersectsSphere/satForAxes`, `Plane.distanceToPoint`, `Sphere.intersectsSphere`, `Triangle.
  getBarycoord/containsPoint/getInterpolation/isFrontFacing/getArea`, `Ray.distanceSqToPoint/intersectSphere`,
  `Frustum.intersectsSphere/intersectsBox/containsPoint`.
- Interpolant: `evaluate` keeps upstream's control flow (labelled blocks as flags, same read/write/call order);
  `interpolate_`, `intervalChanged_`, `copySampleValue_`, `getSettings_` dispatch through the prototype (override
  points, JS-subclass differential test). Abstract base methods are installed on the prototype.
- Warnings go through `src/utils.lil` (`warn`, `warnOnce`), so `setConsoleFunction` is honoured (round-2
  deviation removed).
- Color calls colour-space conversion statically (`colorSpaceConvert`), honouring `enabled`, `workingColorSpace`
  and `define()`. Deviation: replacing `ColorManagement.convert` from JS is not seen by Color, and
  ColorManagement's methods have `.name === ''`.
- Deviation, temporary: for the redirect loader, dist exports 13 internal names `three` does not
  (`arrayMin`, `arrayMax`, `arrayNeedsUint32`, `getTypedArray`, `createElementNS`, `probeAsync`, `yieldToMain`,
  `toNormalizedProjectionMatrix`, `toReversedProjectionMatrix`, `isTypedArray`, `ReversedDepthFuncs`,
  `SRGBToLinear`, `LinearToSRGB`). To fix: a separate internal test entry, public entry = `three`'s exact list.
- constants.js values are hardcoded where used (2000/2001, 2400–2402, colour-space strings) until it is converted.

**let→var post-pass** (`scripts/build.mjs`, stopgap for compiler issue 4): top-level `let` lists of the emitted
module become `var` (acorn 8.19.0). Same bytes. Measured on the same prod build, 9 alternating runs × 2:
Vector3 applyMatrix4/normalize 1.69/1.71 → 1.05/1.03 vs upstream, applyQuaternion 1.09 → 1.02; other rows within
noise. Kept.

Size (prod, effort 13, all of src/math + utils): 88,677 B raw, 28,109 gzip, 23,078 brotli. Build 11.7 s.

Speed (`node benchmarks/run.mjs math --runs 7`, threelil/upstream): lookAt/makePerspective 1.38 → 0.79,
getNormalMatrix 1.44 → 0.82 (scalar rewrites), Triangle 0.74, Frustum 0.83, Box3 0.93, Ray 0.95, Color 0.96,
Matrix4 multiply 0.99, invert 1.01, compose 1.01, Euler<->Quat 1.01, slerp 1.02, applyQuaternion 1.02,
LinearInterpolant.evaluate 1.05, applyMatrix4/normalize 1.07, Vector3 add/scale/dot 1.17 (losses open: methods
delegate to shared module helpers, e.g. `multiplyScalar(a){return x(this,a)}`).

## Round 4: compiler-owned delivery, effort 16, constants.js

**let→var post-pass removed** (owner rule: delivery is compiler-owned, no JS post-pass over `dist`). Cost, measured on
the same source at effort 16 (`node benchmarks/run.mjs math --runs 7`, threelil/upstream; the machine was shared
with another session's builds, so upstream's own times moved up to 2× between runs and single rows are ±0.15):
Vector3 applyMatrix4/normalize 1.03 (round 3, with post-pass) → 1.22 without it, then 0.82 on a later run;
Matrix4 multiply 0.99 → 1.12, then 0.95. Filed as the open cost of compiler issue 4; acorn devDependency dropped.

**`[delivery] lazy_functions = true` tried as a compiler-owned alternative**: it does emit `function` declarations,
but +1,643 B raw / +60 gzip / +29 brotli and applyMatrix4/normalize 1.70, Vector3 applyQuaternion 1.25 (same load).
Dropped.

**Effort 13 → 16** (owner rule: most expensive settings). Same source (round-3 math): 88,677 / 28,220 / 23,078 at
13 vs 88,677 / 28,215 / 23,106 at 16: effort 16 is 28 B *larger* in brotli (no monotonicity across levels, see
compiler issue 14). Kept at 16 as the rule says; build 13.8 s.

**constants.js**: `src/constants.lil` is generated from upstream by `scripts/gen/constants.mjs` (same 211 exports in
the same order): numbers `export const int`, strings `export const string`, the seven object constants (`MOUSE`,
`TOUCH`, `TimestampQuery`, ...) as `shape` literals, which emit plain extensible objects with upstream's key order.
Math files now import `WebGLCoordinateSystem`/`WebGPUCoordinateSystem` and the colour-space/transfer strings
instead of hardcoding them (Matrix4.makePerspective/makeOrthographic also moved from `JS.strictEqual` to `===`).
Internal `enum Name: int` types (Side, Blending, Wrapping, formats...) come with their first internal consumer
(materials/renderer): with no consumer an enum only adds a second spelling; the public names stay `const int`.

Size (prod, effort 16, src/math + utils + constants): 96,438 B raw, 30,962 gzip, 25,226 brotli. Build 19.7 s.

## Round 5: core basics (EventDispatcher, Layers, Clock, Timer, Uniform, UniformsGroup, BufferAttribute family, DataUtils, Interleaved*)

Three parallel agents (groups D/E/F), 13 files, 44/387 converted.

- **EventDispatcher**: field-less published class, `_listeners` lazily created and read through `this`
  dynamically, so JS subclasses and `Object.assign(X.prototype, EventDispatcher.prototype)` mixins behave as upstream.
- **Layers.mask** is a `float` field (upstream's `>>> 0` gives 2147483648 for layer 31, which an int can't hold);
  the bit operations are `int`.
- **Clock/Timer**: internal calls (`start`, `getDelta`, ...) dispatch through the prototype: a JS subclass
  overriding `start` showed static binding was not exact here.
- **BufferAttribute**: `sealed class` with `virtual` copy/toJSON/accessors (Float16 overrides them). The normalized
  path calls `this._normalize/_denormalize` through the prototype like upstream (static module helpers were slower,
  compiler issue 4). Bulk transforms (applyMatrix3/4, applyNormalMatrix, transformDirection) do the vector math on
  locals in upstream's order. A per-attribute "array kind" int was dropped: r187 already caches
  `_normalizationScale`. `id`/UniformsGroup `id`: declared field then redefined, to keep `Reflect.ownKeys` order
  against field pre-initialisation (compiler issues 17, 18).
- **DataUtils**: lookup tables are module typed arrays filled once; `DataUtils` statics keep upstream `.name`;
  redirect-loader maps the named exports through the `DataUtils` namespace.
- **InterleavedBuffer/Attribute**: init made straight-line (branches moved into `countOf`/`scaleOf`), so the prod
  build emits fields once in upstream order with no pre-fill (compiler issue 18; found because the prod build put
  `isInterleavedBuffer` last). `super.method()` is `Base.prototype.m.call(this, ...)` (issue 16).

Size (prod, effort 16): 116,007 B raw, 35,303 gzip, 29,213 brotli. Build ~7 s.

Speed (prod, `node benchmarks/run.mjs <suite> --runs 5`, threelil/upstream):
InterleavedBufferAttribute getX 0.99, setXYZ 0.99, normalized Int16 0.97, applyMatrix4 0.95, transformDirection/
normal 0.85; BufferAttribute applyNormalMatrix 0.77, applyMatrix4 1.00, setXYZ 1.04, getX 1.06, Vector3
fromBufferAttribute 1.15, normalized Int16 1.49, Float16 get/set 1.50, Float16 applyMatrix4 1.49, DataUtils 1.78
(module functions emitted as top-level `let` arrows, issue 4), construct+clone 2.11 (pre-fill + `id` redefinition,
issues 17/18). Math suite unchanged within noise (Vector3 add/scale/dot 1.13, applyMatrix4/normalize 1.24 open).

## Round 7: Object3D, BufferGeometry, InstancedBufferGeometry, Raycaster

- **Public entry = `three`'s names only** (`test/differential/exports.diff.mjs`): internal helpers (utils `arrayMin`...,
  ColorManagement `SRGBToLinear`, UniformsUtils `cloneUniforms`...) are no longer exported; their differential tests go
  through the public API (`UniformsUtils.clone/merge`); the redirect loader keeps upstream's file for modules whose
  only unprovided names are internal.
- **Object3D declares no fields.** A declared field is pre-filled (`this.x = null` for every field at the top of the
  constructor) whenever `this` escapes before init ends; Object3D's `defineProperty(this, 'id')` is its second
  statement, and redefining a pre-filled property (writable → read-only) cost ~3× per object (micro: 337 vs 114 ms per
  200k; `construct 10k` 2.80× → 1.08–1.19×). All own properties are written dynamically in upstream's order; internal
  reads use `as Matrix4`/`as Vector3` views (no code), so compose/multiply/decompose stay static calls on the math
  classes. Cost: closed-world builds cannot mangle these property names until the compiler stops pre-filling for an
  early escape (compiler issue 19).
- **Object3D dispatch:** calls on other nodes (children, parent, arguments) and on `this` at override points
  (updateMatrix, updateMatrixWorld, updateWorldMatrix, add/remove, clone/copy/toJSON, getObjectByProperty) go through
  the prototype as upstream (Camera overrides updateMatrixWorld; three-mesh-bvh patches prototypes); the test patches
  `Object3D.prototype.updateMatrix` and checks the internal call reaches it. rotateX/translateX also dispatch (cheap).
  User-assignable flags are JsValue so `=== true` and truthiness match upstream for non-booleans.
- **BufferGeometry** (agent H): per-vertex loops on scalar locals in upstream's float order, with a direct typed-array
  path when an attribute's accessors are BufferAttribute's own and it is not normalized (identical reads/writes);
  everything else through the accessors. computeTangents accumulators are typed arrays. `lookAt` reproduces
  Object3D's non-camera math without an Object3D.
- **Write own properties as `this.x =` in init, not through an alias.** V8 sizes a class's in-object property slots
  from the `this.x =` writes it counts in the constructor source; `let a = this; a.x = ...` (what `JsValue self =
  this as JsValue; self.x = ...` emits) gave 12 in-object properties + a 21-slot out-of-object array vs upstream's 31
  in-object, and traverse 100k ran 1.8-2.7x upstream. With `(this as JsValue).x = ...` per line the emitted
  constructor writes `this.x=` and the layout matches upstream (31 in-object); traverse then measured 0.89.
- Bench (prod, machine at load 40+, so only large ratios mean anything): BufferGeometry computeVertexNormals indexed
  0.18, non-indexed 0.39, computeBoundingSphere 0.32, computeBoundingBox 0.25. Object3D (after both fixes, load ~30): traverse 100k 0.89,
  updateWorldMatrix(false,true) 0.75, lookAt+getWorldPosition 0.84, add/remove 1.04 (rest-parameter array per call),
  updateMatrixWorld 10k/100k 1.11/1.18 and construct 1.34 (both swung 0.68-1.5 between runs at this load; re-measure
  on an idle machine).
