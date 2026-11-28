# Compiler issues met by the materials lane

Compiler: `~/lilscript` at `LILSCRIPT_REVISION`. Each entry: minimal repro, what the port does instead.

## 1. Derived-class `init` always pre-fills every declared field (and any mid-init call that takes `this`)

```lil
export class Base { init() {} }
export constructor Base;
export class G extends Base {
  bool isG; JsValue data; float version;
  init(JsValue data = null) { super(); this.isG = true; this.data = data; this.version = 0.0; }
}
export constructor G;
// prod: constructor(data=null){super();this.isG=!1;this.data=null;this.version=0;this.isG=!0;this.data=data;this.version=0}
```

The same class without `extends` emits single writes. `Object.defineProperty(this as JsValue, "id", ...)` in
the middle of `init` does the same (it is fine as the last statement). Cost on `new Texture()` (38 fields): 2.10x
upstream construction with pre-fill vs 1.24x without (hand-edited dist). The base constructor here is
LilScript's own (`EventDispatcher.init() {}`) and observes nothing; a published base can be patched from JS,
but JS cannot observe `this` before `super()` returns either way, and after it the fields are written in
declaration order before any other call. Wanted: no pre-fill when every field is assigned in declaration order
before the first call that can observe `this` (treating `super()` of a class whose init reads no fields, and
`Object.defineProperty` on a key that is not a declared field, as not observing them). Workaround:
`src/textures/Texture.lil` (base class + `Object.setPrototypeOf`, `id` defined last), docs/design/materials.md §3.

## 2. No regex literals

`if (/^data:/i.test(src))` → "expected expression". Workaround (dom.lil): `("" + src).slice(0, 5).toLowerCase()
=== "data:"`, the same string conversion and test.

## 3. Statements before `super(...)`

Upstream `Source` warns before `super(data)` and `DepthTexture` validates `format` (and throws) before it:
"`super(...)` must be the first statement in a derived constructor". Workaround: the effect runs inside a
module function evaluated as `super`'s first argument (`super(warnRenamed(data))`, `super(depthImage(...))`),
which keeps the order of effects. A language rule more than a bug; listed for the next lane that meets it.

## 4. `virtual` requires a `sealed` introducing class

`VideoTexture` (extends sealed `Texture`) introduces `update()`, which `VideoFrameTexture` overrides: "a virtual
method must be introduced by a sealed class". Workaround: `export sealed class VideoTexture extends Texture`,
which compiles and dispatches as wanted.

## 5. `&&` on `JsValue` operands is `JsValue`, not usable as a condition

`if ((a && b) && (a.isVector2 && b.isVector2))` → "expected `bool`, found `JsValue`". Workaround: `(...).truthy()`.
R12 lists truthiness as open; noted so the materials `setValues` port (same shape, 20 classes) keeps the form.
