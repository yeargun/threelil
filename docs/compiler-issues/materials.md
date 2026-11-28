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

## 1 (cont.). Measured cost on the materials (round 2)

The 15 material subclasses pre-fill 6,117 B raw of `this.f=<default>` writes in their constructors
(`constructor(a){super();this.isPointsMaterial=!1;this.color=null;...;this.isPointsMaterial=!0;...}`), which is more
than the slice's raw loss: the materials slice is +41,364 B raw in threelil against +40,608 B upstream (oxc), and
about 35.2 KB without the pre-fill. Speed: `new MeshStandardMaterial({...})` 1.07–1.5x upstream while `new MeshBasicMaterial()`
(fewer subclass fields) is 0.77–0.83x (the base Material is a pre-fill-free base class, §3 of the design).
Same fix wanted as above.

## 6. Keyed access over a key table is far slower than named access (not a bug, a codegen opportunity)

`for (i...) { v = json[keys[i]]; if (v !== undefined) this[keys[i]] = v; }` over ~150 keys: 2,074 ns with an
empty `json` and 10,474 ns with a full one, against 27 / 424 ns for upstream's 150 named `if (json.k !== undefined)
this.k = json.k;` statements (V8 megamorphic keyed ICs). The table was 3.6 KB raw smaller. The port uses the named
form (Material.fromJSON). A compiler that unrolled a loop over a constant string table into named accesses (or a
`static for` construct) would give both.

## 1 (cont.). Pre-fill is observable: JS subclass accessors see the default writes (round 3)

```js
class LineLike extends ShaderMaterial {           // examples/jsm/lines/LineMaterial.js does this
  get linewidth() { return this.uniforms.linewidth.value; }
  set linewidth(v) { if (!this.uniforms.linewidth) return; this.uniforms.linewidth.value = v; }
}
new LineLike();   // upstream: fine. threelil with declared fields: TypeError (uniforms pre-filled as null)
```

The pre-fill writes `this.uniforms = null` and `this.linewidth = 0` before the real statements, so the setter runs on
`null`. More generally every prototype accessor of a JS subclass is called once more, with the default, for every
declared field. So this is a correctness issue, not only bytes: when a published class can be subclassed from JS,
derived-class `init` must write each field exactly once, in source order. The port now declares no fields in derived
classes (docs/design/materials.md §7, `// compiler-issue: 1` in Materials.lil, ShaderMaterial.lil and the texture
subclasses), which costs the typed subclass fields until this is fixed. Test: test/differential/subclass-setters.diff.mjs.

## 7. Closed world: a class needs top-level code for behaviour, so it is anchored with every method (round 4)

Material and Texture must be JS-linked to EventDispatcher (`Object.setPrototypeOf`, because `extends` pre-fills:
issue 1) and need prototype accessors (`needsUpdate`, `alphaTest`, MeshPhysicalMaterial's eight threshold
accessors that bump `version`). Both are top-level statements on `(X as JsValue).prototype`, so a closed-world app
that only constructs a MeshStandardMaterial and a Texture keeps Material whole (13.4 KB: toJSON, fromJSON, copy,
...), Texture (~10 KB) and MeshPhysicalMaterial (2.4 KB, never used) of its 73.5 KB (docs/design/materials.md §8).

```lil
export sealed class M { float version; init() { this.version = 0.0; } JsValue unused() { return null; } }
export constructor M;
defineAccessor((M as JsValue).prototype, "needsUpdate", undefined,
  ((this JsValue self, JsValue v) => { if (v === true) self.version = self.version + 1; }) as JsValue);
// app: M m = new M(); -> class M, unused() and the accessor all kept
```

Wanted, either: class accessors in the language (`set needsUpdate(bool v) { ... }`) so the install is a class
member the closed world can prune with its class, and issue 1 fixed so `extends EventDispatcher` replaces the
`setPrototypeOf` link; or pruning of unreferenced methods of an anchored class in application builds.
