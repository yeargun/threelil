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

## A4. Prod build: declared-field pre-fill reorders an instance's own keys

```lil
export class G {
  bool isG; string uuid; JsValue _objects; int n_;
  init(JsValue... objects) { this.isG = true; this.uuid = "u"; this._objects = objects as JsValue; this.n_ = 0; }
}
export constructor G;
// --dev:  Object.keys(new G()) = isG,uuid,_objects,n_   (declaration order, as upstream)
// effort 16: _objects,n_,...,isG,uuid   (emitted: this._objects=a;this.n_=0;...nulls...;this.isG=!0;this.uuid=...)
```

The search moves the stores of the constant/call-initialised fields after the other pre-filled fields, so
`Object.keys` (observable: JSON, for-in, spread) differs from upstream and from the dev build. Seen on
AnimationObjectGroup (`isAnimationObjectGroup`, `uuid` moved last); workaround: every field undeclared, written
through `self` (cold class). Same family as A1: no pre-fill for fields the constructor assigns unconditionally
would fix both and save the null stores (8 for AnimationObjectGroup, 26 for AnimationAction).

## A5. Missing globals/members met in AnimationAction/AnimationMixer

- `Infinity` is an unknown identifier: `(1.0 / 0.0) as JsValue` instead.
- `float` has no `sign()` (`floor()`/`abs()` exist): `Math.sign` through the `MathHost` extern.
