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

## 4 (root, compiler-issues.md #4) measured on this slice: top-level `let` lists (round 5)

Not a new issue; measurement for the compiler lane's P0. `Texture.updateMatrix` is a straight forward to
`Matrix3.setUvTransform` (emitted as upstream's statement). Same dist with only its leading `let a,b=...` list turned
into `var` (measurement copy, not delivered), `benchmarks/run.mjs textures --runs 9`, load 7–16:
`Texture updateMatrix` 1.09–1.13x upstream → 0.99x; isolated `Matrix3.setUvTransform` 4.85–4.91 ms → 4.67–4.72
(upstream 4.85–4.88). Texture/DataTexture construct (1.05–1.09x) do not move with `var`: two `generateUUID` calls
are 3.7 of 5.7 ms per texture, and core's `generateUUID` reads `Math` through the module alias `_math`
(`Vf.random()`, 1.90 vs 1.83 ms per 2,000 calls); see the digest line for the core lane.

### 4, round 10: `const`, not `var`; load-independent evidence

Timing cannot settle the last texture rows on this machine (load 150–190: `Texture updateMatrix` measured 0.71 and
1.59 in back-to-back in-process runs). V8's optimized code can: `scripts/materials/opt-code.mjs <suite> "<workload>"`
prints the final Turbofan code size of the workload's batch loop and its module-context loads (`ctx`) and
hole compares (`hole`), for upstream's build, our dist, and a measurement copy of dist where every top-level `let`
list is rewritten into runs of `const` (bindings never assigned after init, 1,183 of 1,274) and `var` (the rest).
Node 26.13, arm64:

| Workload | upstream | threelil (`let`) | threelil, `const` copy |
| --- | --- | --- | --- |
| Texture needsUpdate/width | 996 B, ctx 0 | 1,144 B, ctx 3, hole 2 | 900 B, ctx 0 |
| Texture updateMatrix | 1,260 B, ctx 0 | 1,072 B, ctx 2, hole 1 | 1,260 B, ctx 0 (same as upstream) |
| Texture transformUv | 716 B, ctx 0 | 1,100 B, ctx 2, hole 1 | 972 B, ctx 0 |
| Texture clone | 4,196 B, ctx 0 | 2,720 B, ctx 2, hole 2 | 4,864 B, ctx 0 |
| MeshStandardMaterial clone | 4,156 B, ctx 3 | 2,420 B, ctx 3, hole 2 | 4,012 B, ctx 3 |
| Texture construct, Material setValues | identical on all three builds | | |

In `width` the `let` costs are the scratch vector (`hn`, Texture.lil `_tempVec3`) and the Vector3 `set` helper
(`Qf`, emitted `let …,Qf=(a,b,c,d)=>{…}`): each is a ModuleContext load plus a TDZ compare and a deopt exit. Upstream's
`const _tempVec3` and its prototype `set` are embedded as constants. In the clones the `let` copy does not inline
`copy` at all (smaller code, but a call); the `const` copy inlines it as upstream does. `var` alone is not enough: it
drops the hole check but keeps the context load (`width` 992 B, ctx 2; `updateMatrix` 1,304 B, ctx 1), because V8
only treats a module `const` slot as a constant.

Size of the copy (whole bundle, gzip -9, brotli -Z): 557,819 / 142,376 / 117,659 → `const`+`var` runs 558,187 /
142,473 / 117,785 (+368 / +97 / +126); `const`+`let` runs +368 / +83 / +169; one `const` per binding +7,190 / +587 /
+487; all-`var` ±0 / +9 / −5. Wanted: emit module bindings that are never reassigned as `const` (grouped, and ordered
so the reassigned few form one `let`/`var` list); the brotli cost should shrink further if the emitter orders the
declarations for it. With that, every remaining materials/textures speed row over 1.0 has no source-shape cause left:
the optimized code is upstream's or smaller.

## 8. Size search flips literal-table encodings on unrelated edits (round 5)

Dropping the declared `bool isSource` field of `Source` (TextureSource.lil; emitted code shrinks by
`this.isSource=!1;`, 16 B) moved the whole bundle by −866 raw / −109 gzip / **+103 brotli** (518,283 / 129,680 /
106,743 → 517,417 / 129,571 / 106,846, same compiler 02035fd0, effort 16; baseline rebuilt byte-identical). With short
identifiers normalized, the first difference is the prelude: the four key-table decoders (`Mw`, `Nw`, `Ow`, `Pw`)
became one (`Mw`), i.e. the search packed the literal tables differently. Lanes cannot land "size-neutral" reliably
while a 16 B source change swings brotli by ±100 B; a search that keeps the per-table choice stable (or scores the
choice with brotli as well) would make per-change measurements meaningful.

## 9. A `this` alias in a constructor costs V8 its in-object slots (round 8)

V8 sizes a class's instances from the number of literal `this.x = ...` assignments in its constructors (the
parser's expected-properties count, plus 8 slack slots). Writes through an alias (`let b=this;b.x=...`) are not
counted, so a derived class that writes its own properties through an alias gets the base's slot count. Its own
fields then go to the out-of-object property array, and every read, write, construction and clone pays for it.

```lil
export class Base { float version; init() { this.version = 0.0; } }
export constructor Base;
export class A extends Base {
  init(JsValue p) { super(); JsValue self = this as JsValue; self.isA = true; self.r = 1.0; self.setValues(p); }
}
// prod: class A extends s{constructor(s){super();let a=this;a.isA=!0;a.r=1;a.setValues(s)}}
export class B extends Base {
  init(JsValue p) { super(); (this as JsValue).isB = true; (this as JsValue).r = 1.0; (this as JsValue).setValues(p); }
}
// prod: class B extends s{constructor(s){super();this.isB=!0;this.r=1;this.setValues(s)}}
```

Measured on the slice (`%DebugPrint`, node 26): upstream `MeshStandardMaterial` is 680 B with every field in-object.
threelil's was 496 B plus a `PropertyArray[24]` (Basic: `PropertyArray[9]`, Phong: 24, ShaderMaterial: 6). Speed cost,
in-process interleaved A/B, 300 samples, ratio to upstream: Standard clone 1.056–1.064, construct+params
1.035–1.037, Physical construct 0.350 (0.259 without the alias). The port now writes `(this as JsValue).x` in
derived constructors (docs/design/materials.md §12), which costs +485 B raw for the 31 constructors (−27 gzip,
−87 brotli). Wanted: the compiler never introduces or keeps a `this` alias inside a JS `constructor` body (a
`this`-typed local in `init` emits as `this`). The same alias is in 13 constructors outside this slice (from the
round-8 dist): InstancedMesh, LineLoop, LineSegments, LOD, SkinnedMesh, Scene, HemisphereLight, Camera,
DirectionalLight, AmbientLight, CubeCamera (core); Audio, AudioListener (loaders). HTMLTexture keeps its alias
because a closure in `init` captures it.
