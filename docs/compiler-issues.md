# Compiler issues and gaps met by threelil

Compiler: `~/lilscript` at the revision in `LILSCRIPT_REVISION`. Each entry: minimal repro, what the
port does instead.

## 1. Published classes: no accessors, static blocks, symbol-keyed or computed members

Three's public classes use `get`/`set` accessors (`Vector2.width`), `static { this.prototype.isX = true }`,
`*[Symbol.iterator]()`, and static fields (`Object3D.DEFAULT_UP`). LilScript classes have fields,
`init` and methods only.

```lil
export class V { float x; init(float x = 0.0) { this.x = x; } }
export constructor V;
// wanted: get width() { return this.x; }   static { this.prototype.isV = true; }
```

Workaround: install them at module start with `Object.defineProperty` through `JS.object` and
`JS.method0/1` (`src/host.lil`). Cost: one `defineProperty` call per member at startup and anonymous
accessor functions (upstream's are named `get width`).

## 2. `JS.set` takes only string keys

`JS.set(proto, JS.get(Symbol, "iterator"), fn)` is refused (`expected string, found JsValue`).
Workaround: `Object.defineProperty(proto, key, {value, writable: true, configurable: true})`, which is
also the exact descriptor of a class-body method.

## 3. Static dispatch bypasses JS overrides of published-class methods

```lil
class Node { init() {} int raycast(int a) { return a + 1; } }
export constructor Node;
export int callRay(Node n, int a) { return n.raycast(a); }   // emitted: callRay=(a,b)=>b+1|0
```

A JS `class N2 extends Node { raycast() { return 99 } }` is ignored by `callRay`. Static binding is the
language's contract, but for a *published* class the prototype is public ABI that JS can override or
patch. Wanted: a declaration (e.g. `open` method) meaning "dispatch through the prototype". Workaround:
`JS.invoke(n, "raycast", a)` plus `JS.assume` on the result at override points (docs/design.md,
Dispatch rule).

## 4. Module-level bindings emitted as `let` make hot helper calls 1.4–3× slower in V8 (Node 26)

The JS backend emits module helpers, classes and scratch objects as one `let a=…,b=…,C=class …` list,
with class methods calling helpers declared later in the list (`getNormalMatrix(a){return m(l(i(this,a)))}`).
V8 (Node 26.13) does not optimize calls through such `let` context slots as well as through `var`,
`function` or class declarations. Pure-JS repro (scratch, 1e6 calls of a 2-deep helper chain):

```js
let h = (a, b, c, d) => { let k = a.e; k[0] = b; k[1] = c; k[2] = d; return a; },
    i = (a, b) => { let c = b.e; h(a, c[0], c[4], c[8]); return a; };
class M { constructor() { this.e = [1,0,0,0,1,0,0,0,1]; } g(m) { return i(this, m); } }
```

`let` 6.1–6.3 ms; the same with `const` separate statements 4.3 ms, `var` 4.1 ms, `function h(){}` 4.1 ms,
methods calling `this.set` 4.1 ms. On threelil's build (math core, round 2), rewriting the 7 top-level
`let` lists of dist/three.module.js to `var` (no other change): `Matrix3.setFromMatrix4` 0.072 → 0.026 ms
per 20k calls (upstream 0.024), `Vector3.applyMatrix4/normalize` ratio vs upstream 1.32 → 0.96. Same
bytes. Wanted: `var` (or hoisted `function`) for module bindings that are never read before
initialization, or a declared speed objective that picks it. No workaround in the port (emission).

Round 3 used a let→var post-pass in `scripts/build.mjs`; round 4 removed it (delivery is compiler-owned). Open cost on
the effort-16 build (shared machine, ±0.15): Vector3 applyMatrix4/normalize 1.03 → 1.22, Matrix4 multiply 0.99 → 1.12
vs upstream. `[delivery] lazy_functions = true` emits `function` declarations but is larger (+29 B brotli) and no
faster (applyMatrix4/normalize 1.70), so it is not a workaround either.

## 5. Second `extern ... Math;` in another module conflicts

`extern MathHost Math;` lives in `src/host.lil`; any other module declaring `extern X Math;` (with a
different extern class, to reach `Math.asin`, `Math.pow`, `Math.imul`) fails with "conflicting extern
contracts for `Math`", and with host's `Math` in scope the builtin `Math` intrinsics are gone
("unknown identifier `Math`"). Floats have `acos` but no `asin`/`pow`. Workaround: MathUtils.lil reaches
them through `extern GlobalHost globalThis` and exports `mathAsin`; the cleanup is to grow `MathHost`
in host.lil.

## 6. Module values declared after a class cannot be read in its methods

```lil
export class M { float v = 0.0; init() {} float twice() { return _m.v * 2.0; } }
export constructor M;
M _m = new M();   // error: cannot read `_m` before its declaration (in twice)
```

Upstream declares scratch objects (`_v1`, `_m1`) after the class; methods run later. Workaround: declare
them above the class (the emitted code is correct).

## 7. Optional parameters without a default (arity)

`fn.length` counts parameters before the first default, so `Matrix4`'s 16 optional constructor arguments
(`length === 16` upstream) must be required `JsValue` parameters, and LilScript code then cannot write
`new Matrix4()`. Workaround: exported `newMatrix4()` / `newMatrix3()` factories. Wanted: an optional
parameter (`JsValue? n11`) that counts toward `length` and may be omitted.

## 8. `JS.isFalse(x)` is `x === false`, not falsiness

Easy to misread as a truthiness test (`reversedDepth = 0`, `makeTranslation(number)` differed). The port
uses `bool b = JS.assume(v); if (b)`, which emits plain JS truthiness. Documentation gap more than a bug.

## 9. `typeof` on an extern global throws when the global is undeclared

```lil
extern JsValue self;
export bool hasSelf() { return typeof self === "undefined"; }   // emitted: typeof (a=self,a) -> ReferenceError
```

JS `typeof undeclared` is `"undefined"`; the emitted temp read throws. Workaround: `try`/`catch` (utils.lil
`yieldToMain`). `globalThis.self` is blocked by issue 5 (one typed `globalThis` extern already exists).

## 10. `JS.object` keys must be literal strings, and the failure is an internal error

`string K = "srgb"; JS.object(K, 1)` fails in the JS backend with `Candidate(Unsupported … "plain-object key is not
a constant string")`, no span. A `const`/`define` string should fold; otherwise a checker message. Workaround:
literals.

## 11. No conditional expression `c ? a : b`

"expected `;` after statement". Workaround: `if (c) { a } else { b }` expressions.

## 12. `new (expr).member(...)` and `PublishedClass.prototype`

`new (this as JsValue).constructor()` → "expected `(` after the constructor"; workaround
`JsValue self = this as JsValue; new self.constructor()`. `Interpolant.prototype` on a published class →
"type `function(...) -> Interpolant` has no member `prototype`"; workaround `(Interpolant as JsValue).prototype`.

## 13. Small diagnostics

- `JS.null()` → "unknown identifier `JS`" (misleading; `null` literal works).
- `.length` on a `JsValue` is typed `float`, so `x.length as float` is refused with a message about `as`
  needing a `JsValue` (other members stay `JsValue`). Inconsistent with R12 ("each is an observable evaluation
  point").
- `int` has no `toFloat()` (`float(x)` works).
- A `JS.method0` lambda whose body only throws is typed `-> void` and refused; workaround
  `if (true) throw …; return undefined;`.
- Inherited member shadowing is rejected, so a LilScript subclass cannot override a base method of a published
  class (needed for Interpolant's `interpolate_`); workaround: base method installed on the prototype by hand.

## 14. Effort 16 is larger than effort 13 on the same source

Round-3 source (all of src/math + utils), compiler 3cbdfd53, `objective.codecs = "brotli"`: effort 13 gives
88,677 / 28,220 / 23,078 B (raw/gzip/brotli), effort 16 gives 88,677 / 28,215 / 23,106: +28 B brotli at the level
that is documented to widen the search. `protect_effort = true` (default) should retain the level-13 winner.
Repro: build `~/threelil` at c3152aa with `[effort] level = 13` and `= 16`. The port stays at 16 (owner rule).

## 15. No unary `~`; `extern JsValue Array` cannot call `Array.isArray` (round 5, group D)

```lil
export int clear(int m, int b) { return m & ~(1 << b); }   // error: unrecognized token (at `~`)
extern JsValue Array;
export bool isArr(JsValue v) { return Array.isArray(v); }  // error: function expects 0 to 0 arguments, found 1
```

`~x` is not tokenized; workaround `x ^ -1` (Layers.disable). `Array` declared as a `JsValue` extern still resolves
`Array.isArray` to a zero-argument builtin; workaround `extern class ArrayHost { bool isArray(JsValue value); }` +
`extern ArrayHost Array;` (UniformsGroup.copy). Also issue 5 again for `performance`: Clock.lil and Timer.lil cannot both
declare `extern PerformanceHost performance;`, so Timer.lil exports it and Clock.lil imports it.

## 16. No `super.method(...)` in an `override` (round 5, group F)

```lil
export sealed class B { init() {} virtual int f(int a) { return a; } }
export constructor B;
export class D extends B { init() { super(); } override int f(int a) { return super.f(a) + 1; } }  // expected `(` after `super`
export constructor D;
```

Upstream `InstancedInterleavedBuffer.copy/clone/toJSON` call `super.copy(source)` etc. Workaround
(`src/core/InstancedInterleavedBuffer.lil`): `JsValue _base = (B as JsValue).prototype;` then
`_base.f.call(this, a)`, which is what `super.f(a)` means in JS (home-object prototype lookup at call time).
Related: two modules cannot both declare `extern ArrayHost Array` with identical contracts ("conflicting extern
contracts", issue 5); InterleavedBuffer.lil reaches `Array.from` as `([] as JsValue).constructor`. Moving one
`Array` contract into `src/host.lil` fixes that.

## 17. Typed-array builtins, Uint32 reads and field pre-initialisation (round 5, group E)
Found porting `src/core/BufferAttribute.js` and `src/extras/DataUtils.js`.
- Builtin typed-array constructors take only `int`/`ArrayBuffer` and are not values:
  `new Int8Array(jsValue)` is refused, and `Int8Array as JsValue` does not compile. Repro:
  `JsValue a = [1,2] as JsValue; Int8Array t = new Int8Array(a);`. Workaround in BufferAttribute.lil:
  `JsValue _Int8Array = (new Int8Array(0) as JsValue).constructor;` then `new _Int8Array(array)`.
- `JsValue.isArray(x)` on a JsValue holding `Array` resolves to a 0-argument builtin
  ("function expects 0 to 0 arguments"): `JsValue A = ([] as JsValue).constructor; A.isArray(x);`.
  Workaround: `A["isArray"](x) as bool`. Same root as issue 15.
- `Uint32Array` element reads are `int` and emit `|0`, so reading past the end gives 0, not `undefined`;
  code that relies on JS out-of-range NaN propagation (upstream `fromHalfFloat` for inputs outside 0..65535)
  needs an explicit bounds check. Not a bug, but worth a line in the language docs.
- Field pre-initialisation (dev; prod when init is not straight-line) creates every declared field at
  constructor start, so a property upstream adds with `Object.defineProperty` mid-constructor (`id`) lands
  last in `Reflect.ownKeys` unless it is declared as a field and then redefined; the redefinition costs
  construction speed (about 2.4x on a micro-bench of define-on-existing vs define-new). A field modifier
  for "non-writable, non-enumerable" (or skipping pre-init for a field) would remove it.
- Dev output (ANF) of small accessors with a `normalized` branch runs 2-3.3x slower than upstream while the
  same logic in plain JS matches it (BufferAttribute normalized get/set, Float16 get/set); benchmarks of such
  code are only meaningful on the prod build.

## 18. Field pre-initialisation also skips never-read constant fields, reordering own keys (round 5, lead)
Prod build, `sealed class B { bool isB; JsValue a; float n; init(JsValue a, float s) { this.isB = true;
this.a = a; if (a !== undefined) { this.n = a.length / s; } else { this.n = 0.0; } } }`: because init has a
branch, every field is pre-filled at constructor start *except* `isB` (written once with a constant, never read
in LilScript), so `Object.keys(new B(...))` is `a,n,isB` where upstream gives `isB,a,n`. It also writes every
field twice. Workaround (InterleavedBuffer.lil, InterleavedBufferAttribute.lil): move the branch into a module
function (`this.n = countOf(a, s)`), init becomes straight-line, no pre-fill, upstream order, single writes.
The workaround did not work for `BufferAttribute` (extends EventDispatcher, `throw` on arrays, defineProperty of
`id`): the helpers are inlined back and pre-fill stays. Measured cost there: `BufferAttribute` construct+clone
2.1x upstream (prod, `node benchmarks/run.mjs bufferattribute`). Wanted: emit fields in init's first-assignment
order (or skip pre-fill when every path assigns the field before any read).

## 19. Early `this` escape pre-fills every declared field

```lil
export class O { bool a; JsValue b;
  init() { Object.defineProperty(this as JsValue, "id", JS.object("value", 1)); this.a = true; this.b = null; } }
export constructor O;
// emitted: constructor(){this.a=!1;this.b=null;Object.defineProperty(this,"id",...);this.a=!0;this.b=null}
```

A declared field that is redefined by `defineProperty` (non-writable `id`, Object3D's read-only `position`...) is then a
reconfiguration of an existing property, ~3× slower per construction in V8 than defining it fresh (Object3D
`construct 10k` 2.80× upstream). Wanted: no pre-fill when every declared field is written exactly once on all paths
(the escape only exposes fields that are not yet written, which upstream code also has), or a way to declare a field
as "defined by defineProperty". Workaround: Object3D declares no fields and reads them through `as T` views; costs
closed-world property mangling of those names.

## 20. Single-caller inlining of variadic `JsValue... rest` drops the rest array wrapper

```lil
export void warn(JsValue... rest) {
  JsValue params = rest as JsValue;
  JsValue msg = params.shift();
  ...
}
// When only one call site exists in a closed-world bundle (e.g. `warn("msg")`),
// the compiler inlines `warn` and binds `rest` directly to `"msg"` instead of `["msg"]`,
// causing `params.shift()` to throw `TypeError: a.shift is not a function`.
```

Triggered in `test/shaders/closed` once `src/utils.lil` dropped its `Matrix4` import and shrank to a single `warn` caller (1,151 B bundle). Workaround (`src/utils.lil`): `JsValue raw = rest as JsValue; JsValue params = raw.isArray() ? raw : ([raw] as JsValue);`.

## 21. Escaping a class instance via `new C() as JsValue` still dissolves `C` and drops its prototype methods

```lil
export class L { float mask; init() { this.mask = 1.0; } bool test(L o) { return (this.mask.toInt() & o.mask.toInt()) != 0; } }
export constructor L;
// In closed-world app calling foreign JS `render(obj)` where `obj.layers = new L() as JsValue`:
// emitted: `obj.layers = (a = { mask: 0 }, a.mask = 1, a)` -> `obj.layers.test is not a function`
```

Because `new L()` is cast to `JsValue` without escaping the constructor `L as JsValue`, the compiler dissolves `L` into a plain object literal and drops all methods on `L.prototype`, breaking foreign JS callers (`WebGLRenderer` calling `object.layers.test(camera.layers)` or `WebGLShadowMap` calling `light.shadow.updateMatrices(light)`). Workaround (`Object3D.lil`, `LightShadow.lil`): zero-byte dead branch `if (false) _._ = Layers as JsValue;`.
