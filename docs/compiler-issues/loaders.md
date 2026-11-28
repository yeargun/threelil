# Compiler issues met by the loaders lane

## L1. `if (v)` on a `JsValue` is refused ("expected `bool`, found `JsValue`")

R12 lists `||`, `&&`, `??` on `JsValue` with JavaScript's meaning, but a `JsValue` condition is refused:

```lil
export JsValue f(JsValue g, JsValue x) { if (g) return g(x); return x; }   // expected `bool`, found `JsValue`
```

Upstream loaders test callbacks by truthiness everywhere (`if ( onLoad ) onLoad( data )`). Workaround: `if (g as
bool)`, which emits plain `if(g)` (checked: production output, and the differential tests pass falsy non-boolean
values). Wanted: JavaScript truthiness for a `JsValue` condition, as for `!`/`&&`.

## L2. A forwarding lambda is emitted as an IIFE of the inlined callee (one closure per call)

```lil
export JsValue base(JsValue url) { JsValue i = url.lastIndexOf("/"); if (i === -1) return "./"; return url.slice(0, i + 1); }
JsValue pub = ((JsValue url) => base(url)) as JsValue;
// emitted (effort 16): pub = a => (a => { let b = a.lastIndexOf("/"); ... })(a)
```

The inlined body is wrapped in a fresh arrow and called, so each call allocates a closure: 1.72x slower than
upstream's static on 20k calls (0.637 vs 0.371 ms). Workaround: publish the function value itself
(`base as JsValue`). Wanted: inline as a block, or call the hoisted function.

## L3. Issue 9 + issue 5 together make `typeof SomeGlobal` cost an exception per call

`typeof X` on an undeclared extern throws (issue 9) and `globalThis` cannot be declared a second time with
another contract (issue 5), so a per-call probe of an optional global (`__THREE_DEVTOOLS__`,
`createImageBitmap`) becomes try/catch around a throwing read: Loader construction 75x slower than upstream
(3.456 vs 0.046 ms per 3k). Workaround: find the global object once (`self` / `global`) and read properties
off it. Wanted: `typeof` of an extern global emitted as a bare `typeof X`.
