# Compiler issues met by the animation lane

## A1. Declared fields are pre-filled with `null`, changing `=== undefined` reads before assignment

```lil
export class T { JsValue f; init() { if ((this as JsValue).f === undefined) { this.f = 1; } else { this.f = 2; } } }
export constructor T;   // emitted constructor starts with `this.f=null`, so f becomes 2 (upstream JS: 1)
```

Related to issue 18 in the core list (field pre-initialisation). Workaround: leave the member undeclared and access
it through `this as JsValue` (`KeyframeTrack.createInterpolant`).

## A2. Small syntax gaps

- No conditional expression `a ? b : c` ("expected `)`"); written as a block.
- A regex literal is not an expression; `extern JsValue RegExp; new RegExp("...")` instead.
- `JsValue x; x.isArray(v)` is refused ("function expects 0 to 0 arguments, found 1"): a method name that is a
  builtin of some typed receiver seems to be resolved on `JsValue` too; `x["isArray"](v)` works.
- `for (JsValue k in obj)` is refused (keys must be `string`): fine, `string k` works.
- No multiple declarators in a `for` init (`for (JsValue i = a, n = b.length; ...)`: "expected `;`"); hoisted `n`.
- `int o = JS.assume(x) * stride;` is refused ("cannot infer `JS.assume` result type"); `int ai = JS.assume(x);`
  first.

## A3. `override` of a non-virtual method needs a `sealed` base with `virtual`

A JS-visible base class whose methods any subclass may replace (KeyframeTrack's `InterpolantFactoryMethod*`) cannot
be `sealed`-free and still let a LilScript subclass override a member. Workaround: install the override on the
subclass prototype with `defineMethod` (same descriptor as a class method).
