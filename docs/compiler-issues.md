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
