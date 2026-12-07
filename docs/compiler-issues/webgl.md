# Compiler issues found by the webgl lane

Compiler: `~/lilscript/target/release/lilscript` at the revision in `LILSCRIPT_REVISION`.

## W1. `new Int32Array(f64.buffer)` refused: `.buffer` is typed `ArrayBuffer | SharedArrayBuffer`

```lilscript
Float64Array f = new Float64Array(1);
Int32Array i = new Int32Array(f.buffer);
// error: `Int32Array` expects an `int`, `ArrayBuffer`, or `SharedArrayBuffer`, found `ArrayBuffer | SharedArrayBuffer`
```

The constructor accepts each member of the union but not the union. Workaround: allocate the `ArrayBuffer`
first and build both views on it (`src/renderers/webgl/RenderLists.lil`, `_zBuffer`).

## W2. No typed `sort()` on typed arrays

`Float64Array.prototype.sort()` (numeric, no comparator) is the fastest sort the platform has; the render-list
key sort uses it through `(keys.subarray(0, n) as JsValue).sort()`. A typed intrinsic would let the compiler
know it is pure on the receiver and drop the `JsValue` crossing. No measured cost today.

## W3. A helper called from one site in a hot loop is emitted as an IIFE inside a conditional

`after(l, reverse, a, b)` (`RenderLists.lil`) is emitted as
`b?((a,b,c)=>{...})(a,c,d):((a,b,c)=>{...})(a,c,d)`: a closure literal per call in the merge sort's inner
loop. V8 usually inlines it, but the shape depends on that. Not measured separately (the merge sort is the
fallback path now).

## W4. Small shapes in the State module's output (`src/renderers/webgl/State.lil`)

Measured in the effort-16 build of the module alone (test project, round 2):
- Single-use helpers become IIFEs inside closures: `unbindTexture:()=>{(a=>{...})(a)}`,
  `bindFramebuffer:(b,c)=>((a,b,c)=>{if(((a,b)=>{...})(a,b)!==c)...})(a,b,c)`.
- `(m.get(k) ?? undefined)` on a `Map<float, JsValue>` keeps the `??void 0`.
- `Boolean(v) as bool` stays a `Boolean(v)` call (JsValue truthiness is not in force yet, so this is the only
  spelling); `!!v` is 4 bytes shorter.
- A small int helper `int unset(int v, int bits) { return (v | bits) ^ bits; }` (no unary `~`) is kept as a
  call with constant `bits`; `v & -9` would be shorter.
- Language gaps met (not bugs, noted for porters): no unary `~`, no `?:` (use `if` expressions / `match`),
  no `switch` (use `match` expressions), no integer literal above 2^31-1 (`4294967295.0`).
- Replacing ten `(JsValue... a) => { try { gl.x(...a) } catch ... }` closures by one factory call each
  changed the public object from a literal to member assignments: gz +93 B overall.

## W5. The public build fails outright when the work budget runs out in the baseline candidate

At `[policy.resources] logical_work = 2000000000` (root `lilscript.toml`, effort 16), `origin/main` at 48e5729
builds, and adding one more export (`WebGLUtils`, ~2.4 KB of output) makes it fail with
`compiler (javascript): Candidate(Budget(WorkExhausted(Baseline)))`: no output at all instead of a less searched
one. At `4000000000` it builds in 16 s. Every lane adds code, so a fixed budget turns into a build failure for
whoever lands next. Ask: when the budget is exhausted in the baseline, emit the baseline (or scale the budget
with input size) and warn. Raised to 4e9 in the webgl lane's round 3 commit (compile time is not a concern per
the owner).

## W6. Spelling gaps met in `src/renderers/webgl/Buffers.lil` (round 4)

- `for (k, v of map)` over a `Map<K, V>` (language.md §R11 "`for (k, v of map)` … iterate in insertion
  order") is a parse error (`expected ';' after statement`); `m.values()` on a typed map is not accepted
  either. Worked around with a parallel creation-ordered `BindingState[]`.
- `new Map()` needs explicit type arguments even when the field it is assigned to is declared
  (`Map<float, Map<float, BindingState>> states; … this.states = new Map();` -> "cannot infer `Map` type
  arguments").
- `JsValue.length` is typed `float`, so `int n = v.length as int` is refused; the spelling is
  `v.length as JsValue as int` (or a `float`). `x.length as float` is refused too ("view it as JsValue first").
- `extern JsValue globalThis` conflicts with `MathUtils.lil`'s private `extern GlobalHost globalThis`, and
  `GlobalHost` is not exported, so another module cannot read `globalThis.Float16Array`; used
  `extern JsValue Float16Array` behind `typeof Float16Array !== "undefined"` (emitted as written).
- `extern JsValue Math` conflicts with `host.lil`'s `MathHost`, which has no `ceil`/`max`; wrote both by hand
  (exact for the ranges involved). Core lane: consider adding `ceil`, `floor`, `max`, `min` to `MathHost`.
- Class construction is emitted as an object literal with placeholder values, then the `init` body:
  `{newAttributes:new Uint8Array(0), …}` followed by `newAttributes = new Uint8Array(max)` allocates three
  throwaway typed arrays per binding state (cold path here, but the same pattern on a hot constructor would
  cost). Ask: use the field's type default (`null`) for placeholders that `init` assigns unconditionally.


## W7. Gaps met in `src/renderers/webgl/Uniforms.lil` (round 5)

- Internal classes dissolve into plain objects without prototype methods, so a public method on an instance
  (`uniforms.setValue(...)`) must be a closure field assigned after construction.
- `match` arms cannot be statement blocks (`0 => { stmt; }` parses as a record literal); used if/else chains.
- `else if` inside an expression-if (`x = if (a) { 1 } else if (b) { 2 } else { 3 }`) is refused; nest it.
- `pure` is reserved (not listed in language.md keywords).
- Placeholder typed arrays again (see W6): `Float64Array cache; Float32Array mat;` allocate `new Float64Array(0)`
  / `new Float32Array(0)` per node before `init` assigns them.
- A helper called from one site (`newNode`) is inlined as an IIFE wrapping the constructor body instead of a
  plain call or flat inline, costing bytes.

## W8. Gaps met in `src/renderers/webgl/Program.lil` (round 6)

- A regex literal (`JsValue p = /^[ \t]*#include +<([\w\d./]+)>/gm;`) is a lexer error ("unrecognized token");
  `new Regex("…", "gm")` works but every backslash is doubled in the string, and `s.replace(re as JsValue, fn)` /
  `(re as JsValue).exec(x)` need the view because `Regex` has no `replace`/`exec` with a callback on JsValue strings.
- `new Matrix3()` is refused ("constructor expects 9 arguments"): the converted class declares upstream's
  optional `n11..n33` as required, so a module scratch matrix spells out the identity.
- `extern JsValue Map;` does not shadow the builtin: `new Map()` still asks for type arguments. The typed
  `Map<K, V>.get` returns `V?`, which `===`/`as` refuse (`as` wants `x as JsValue as T`); `== null` narrows.
- `string.split(" ")` is `string[]` but `JsValue.length` is `float`, so `JsValue.length as int` is refused
  ("view it as JsValue first"); loops over a dynamic array's length run on a `float` bound.
- `constructor(...)` in a class body is "expected class member name"; internal classes use `init(...)` (as
  Buffers.lil), which W7 already notes dissolve without prototype methods.

## W9. Property mangling silently dropped when the work budget runs out (round 9, corrected in round 10)

Measured on the internal build `test/webgl` (effort 16, brotli objective). The first version of
`src/renderers/webgl/Clipping.lil` declared `extern JsValue Float32Array;` and allocated with `new Float32Array(n)`
on it. In that build, every internal record in the bundle kept its field names, including State.lil's `gl`,
`extensions`, `colorLocked` and `clearR`, and Clipping's own fields. The same entry without Clipping mangled them
(`b`, `na`, ...), and so did the same entry with Clipping once the line was removed and the typed builtin
`new Float32Array(n)` was used instead (assigned to a `JsValue`). Nothing else changed between the two Clipping
builds. Cost: +4.8 KB raw, +735 B gzip, +610 B brotli on the bundle (Materials + Clipping delta 12,480 / 2,626 /
2,349 vs 7,383 / 1,921 / 1,617 after the fix). `--dev` builds never mangle, so the switch is visible only in
release builds. Repro: any entry that has mangled internal classes, plus one module with
`extern JsValue Float32Array;` and `JsValue a = new Float32Array(4);`. Expected: the extern binding is a host
global read; it should not change the mangling of unrelated classes. A diagnostic would help too: an `extern`
declaration that shadows a builtin type (the W8 `Map` case is the same family).

**Round 10 correction: W9 is a work-budget effect, not the extern.** Round 10 saw the same switch (internal records
keep `colorLocked`, `numGlobalPlanes`, ... unmangled) with no `Float32Array` extern anywhere. Measured on
`test/webgl` (compiler 62a4d082 binary of 28 Nov 19:04, effort 16, brotli objective, `logical_work = 2e9`):

| entry | mangled | raw / gzip / brotli |
| --- | --- | ---: |
| round 9 entry | yes | 317,174 / 77,233 / 63,995 |
| + Morphtargets.lil | yes | 319,664 / 77,894 / 64,556 |
| + UniformsGroups.lil (with `extern JsValue ArrayBuffer;`) | **no** | 325,700 / 79,100 / 65,747 |
| + UniformsGroups.lil (ArrayBuffer derived from a typed array) | yes | 320,866 / 78,399 / 64,999 |
| + both (derived ArrayBuffer) | **no** | 327,360 / 79,720 / 66,199 |
| + both (derived ArrayBuffer), `logical_work = 8e9` | yes | 321,872 / 78,958 / 65,502 |
| + both (`extern JsValue ArrayBuffer;`), `logical_work = 8e9` | yes | 321,752 / 78,938 / 65,507 |

Mangling is dropped once the bundle's search exceeds the `logical_work` budget, which an extern can tip but does
not cause. At 8e9 (the public `lilscript.toml`'s value) every variant mangles, the extern included; the build
takes 70 s instead of 9 s. `test/webgl/lilscript.toml` now uses 8e9 and UniformsGroups.lil keeps the plain extern.
Asks: (1) a budget overrun should report itself (a warning or a manifest field such as `mangling: skipped
(budget)`), never change the output silently; (2) mangling is cheap and worth ~5 KB raw / 700 B brotli here, so it
should be the last phase the budget drops, after search refinement (W5 is the same family: the budget changes
what the build is).

## W10. `typeof X` on an `extern` global reads the binding first, so an undeclared global throws (round 11)

```lil
extern JsValue VideoFrame;
export bool isFrame(JsValue v) { return typeof VideoFrame !== "undefined" && v instanceof VideoFrame; }
```

This is emitted as `typeof (b = VideoFrame, b)`. Unlike a bare `typeof VideoFrame`, that throws `ReferenceError` when
the global is not declared (Node has no `VideoFrame`). Upstream WebGLTextures relies on the bare form for
`OffscreenCanvas`, `HTMLImageElement`, `HTMLCanvasElement`, `ImageBitmap`, `VideoFrame` and `navigator`.
Workaround in `Textures.lil`: read them as `globalThis.X !== undefined` and `instanceof globalThis.X`. This is
equivalent for globals that live on the global object, which all of these are.

## W11. Inlining a single-use helper makes the caller small enough for V8 to inline whole (round 17)

```lil
void inner(JsValue c, JsValue p) { c.matrix.copy(p.matrixWorld); c.matrix.invert(); c.matrix.decompose(c.position, c.quaternion, c.scale); c.updateMatrixWorld(true); }
void step(JsValue c, JsValue p) { c.matrixWorld.multiplyMatrices(p.matrixWorld, c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert(); }
export void outer(JsValue a, JsValue c, JsValue p) { step(a, p); step(c, p); inner(c, p); }
```

`inner` has one caller, so it is pasted into `outer`; `step` has two and stays a function. For WebXRManager's
`updateCamera` (`xrUpdateCamera` in `src/renderers/webxr/Manager.lil`, `updateUserCamera` pasted in) the result
is 411 bytecodes. That is under V8's 460 limit, so TurboFan inlines all of it into the caller's loop. The
caller's cumulative budget is then spent, and the `updateWorld` helper (`zo`) is only "considered", never inlined
(`--trace-turbo-inlining`). Upstream's method is bigger, is never inlined, and gets its own budget, which inlines
its `updateCamera` helper twice. Measured on `xr manager frame 1k`: splitting the pasted half back out by hand
(`Ao` → `Ao` + `UU` in the emitted JS) gives −2.5% (0.342 → 0.333 µs per call; upstream 0.309). `export` on the
helper does not stop the paste. Ask: a way to keep a function out of line (an attribute), or no pasting of
single-use helpers above a size where the caller crosses V8's 460-bytecode inlining limit. The other ~3% of the
row is the core classes' Matrix4/Object3D calls (same calls in plain JS: 0.287 vs 0.279 µs).
