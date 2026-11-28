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

