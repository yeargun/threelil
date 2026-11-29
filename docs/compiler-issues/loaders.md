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

Round 13: the workaround is now `globalThis.X` through `host.lil`'s `export extern JsValue globalThis`
(issue 5 resolved there). That costs one property read per probe and no exception. The bare `typeof X` is still wanted.

## L4. Field pre-initialisation, then `Object.defineProperty` on the same key: constructors 2-3.7x slower

Every declared field is first written with a placeholder (`this.id=0;this.name=null;...`) and then assigned
for real. When a field is later made non-enumerable/read-only with `Object.defineProperty` (upstream's `id` on
BufferAttribute, BufferGeometry, Object3D, Material, Texture...), V8 reconfigures an existing data property.

Repro (plain JS, the shape the compiler emits, 2M constructions, Node 26):

```js
class A { constructor() { this.isX = true; Object.defineProperty(this, 'id', { value: n++ }); this.name = ''; this.a = 1; this.b = 2; this.c = []; } }        // upstream: 156 ms
class B { constructor() { this.isX = false; this.id = 0; this.name = null; this.a = 0; this.b = 0; this.c = null; this.isX = true;
  Object.defineProperty(this, 'id', { value: n++, writable: false, enumerable: false, configurable: false }); this.name = ''; this.a = 1; this.b = 2; this.c = []; } } // emitted: 423 ms
// same as B without the `this.id = 0` placeholder: 221 ms
```

Measured in the port (prod effort 16, 2k constructions): `new BufferGeometry` 0.558 -> 1.158 ms (2.1x),
`new BufferAttribute` x3 0.475 -> 1.758 ms (3.7x). It is the whole loss of the `BufferGeometryLoader.parse 2k
small` benchmark row (1.67x); the loader's own work (typed arrays from JSON, interleaved buffers) is at or
below upstream. Wanted: no placeholder writes when `init` assigns every field before any read (definite
assignment already proves it), and a field that `init` creates through `defineProperty` is not pre-written.
Port side (core lane): not declaring `id` as a field removes the redefine (1.4x left from the other placeholders).

## L5. Statically dispatched calls spill arguments into comma sequences; single-call helpers become IIFEs

`geometry.setIndex(new BufferAttribute(...))` is emitted as `Pn((c=new jk(...),b),c)` and
`geometry.addGroup(g.start, g.count, g.materialIndex)` as `Rn((e=a.start,f=a.count,g=a.materialIndex,b),e,f,g)`:
temporaries keep evaluation order when the receiver moves to the first argument, though reading a local
receiver has no side effect. A module function called once is inlined as `((a,b,c)=>{...})(x,y,z)` (same as
L2). Both cost bytes in every converted loader; no runtime loss measured here.

## L6. One added module lengthens mangled names across the whole bundle

Adding MaterialLoader (about 1 KB of emitted code: one object literal of 18 classes, two statics, a small
class) to main at 418793c, same compiler and effort 16, built with and without it: 439,235 / 106,288 / 87,764
-> 442,882 / 106,773 / 87,876 raw/gzip/brotli (+3,647 / +485 / +112). Identifier characters over the whole
file go 305,487 -> 308,556 (+3,069) for only 356 more identifier tokens, so about 2.6 KB of the raw growth
is other bindings getting longer names. On the previous base (20f6fed) the same change was -115 raw. Raw size
swings by kilobytes on unrelated additions; wanted: name assignment by use frequency that stays stable when a
low-use module is added (the new module's 20 or so bindings take the long names).
Repro: `src/three.lil` with and without the two `MaterialLoader` lines in the loaders block, `node scripts/build.mjs`.

## L7. Leaf modules must `export constructor X` before the entry can re-export it

`src/three.lil` re-exporting `ObjectLoader` fails with "constructor re-export requires an imported constructor
value" unless `src/loaders/ObjectLoader.lil` itself has `export constructor ObjectLoader;`. A leaf therefore
cannot stay free of public-ABI lines (the pure-leaf rule). Static installs go in an `initObjectLoaderABI()`
that the entry calls. Repro: delete that line from the leaf, then `node scripts/build.mjs`.

## L8. `source_maps = "external"` changes codegen: a hoisted class temp is declared after its use (TDZ)

Binary 3cbdfd53. The closed loaders app (`test/loaders/closed/app.lil` plus an `initPrimitivesABI()` call) runs
and prints `2 4 3 0.5 100` when built as is. Built with `source_maps = "external"` and `sources_content = false`
added under `[delivery]`, it throws `ReferenceError: Cannot access 'a' before initialization` at
`_k=a=class Shape extends $k{…}` (src/extras/core/Paths.lil). Without maps, `let a,…` is top-level statement 2
of 259. With maps, `a` is declared inside top-level statement 266 of 271 (`let Pn=class ObjectLoader…,a,…`).
The module order changes too (Shape at byte 193,201 without maps, 229,845 with them), and the sizes do:
290,224/84,499/69,669 → 290,669/84,828/69,951. A source map setting should never change the emitted code.
Repro: `node scripts/loaders/closed-breakdown.mjs` builds `.tmp/loaders-closed/map` with maps, then
`node .tmp/loaders-closed/map/dist/app.js`. Cost today: source-mapped closed builds cannot be run, only
attributed. Their bytes are close to the build that runs (within 0.4%).

## L9. A class instance stored in a `JsValue` field is dissolved; a dynamic call on it fails

Binary 3cbdfd53, closed-app toml (`test/loaders/closed/lilscript.toml`), with or without source maps:

```
// shapes.lil
export class Path { JsValue pts; init() { this.pts = JS.array(); } Path add(JsValue p) { this.pts.push(p); return this; } }
export class Shape extends Path { JsValue holes; init() { super(); this.holes = JS.array(); } }
export constructor Shape;
export class Later { JsValue s; init() { this.s = new Shape(); } }
// app.lil
import { Later } from "./shapes.lil";
extern JsValue console;
console.log(new Later().s.add(1).pts.length);
```

Emitted: `let l;console.log((l={s:null},l.s={pts:[],holes:[]},l.s.add(1).pts.length));`, which throws
`TypeError: l.s.add is not a function`. Expected `1`. `docs/knowledge/language/boundaries-escape.md` lists
`JsValue` as an escape, which blocks scalar replacement and dissolving. The Shape instance reaches a `JsValue`
field, so it has to keep its class and its methods. The loaders slice survives this only because ObjectLoader's
objects also escape through calls the compiler cannot see through. A smaller closed app hits it.
(With `virtual` on `add`, the same file fails to compile, with the error span on that method.)

## L10. A class whose constructor calls `(this as JsValue).m()` is dissolved; the call throws

Binary in `~/lilscript/target/release` (repo HEAD 62a4d082, 29 Nov), closed-app toml (`test/loaders/closed/lilscript.toml`):

```
extern JsValue console;
class K {
  float v;
  init() { this.v = 1.0; (this as JsValue).m(); }
  void m() { this.v = 2.0; }
}
K k = new K();
console.log(k.v);
```

Emitted: `({v:1}).m();console.log(1);`, which throws `TypeError: {(intermediate value)}.m is not a function`.
Expected `2`. Folding `k.v` to 1 is wrong as well: the dynamic call writes `v`. `this as JsValue` is an escape
(`boundaries-escape.md`), so the class has to stay whole with its methods. The same thing happens with
`(new Box3() as JsValue).fromJSON(j)`, which the compiler emits as `(c={isBox3:!1,min:null,max:null},Kd(c),c).fromJSON(j)`.
This is L9's family.

Port impact, measured in round 18: in a closed app, `ObjectLoader.parse` threw on any scene with a BatchedMesh
(`Box3`/`Sphere` `fromJSON`) or a SkinnedMesh (`Skeleton`: core's `Skeleton.lil` calls `(this as JsValue).init()`
in its constructor and in `fromJSON`). Repro app: `test/loaders/closed-skin`, check `node scripts/loaders/closed-skin.mjs`.
ObjectLoader now calls Box3/Sphere/SphericalHarmonics3/Vector3 typed, which needs no workaround, and constructs
Skeleton as `new (Skeleton as JsValue)()` with a `// compiler-issue: L10` marker. Any LilScript app that writes
`new Skeleton(...)` itself still throws until this is fixed (core's file, compiler's fix).

## L11. A `this` alias in a constructor is kept; V8 then gives instances too few in-object slots

Binary in `~/lilscript/target/release` (19:04 Nov 28), public build:

```
export class K {
  init() { JsValue self = this as JsValue; self.a = 1.0; self.b = 2.0; /* … 40 fields */ }
}
```

Emitted: `constructor(){let b=this;b.a=1;b.b=2;…}`. V8 sizes a class's instances from the `this.x =` stores it
counts in the constructor chain at parse time (expected_nof_properties). Stores through `b` are not counted,
so the instance gets the base-class estimate plus slack, and every field past that lands in the
out-of-object property array: one extra load per access, and a reallocation of the array while the
constructor runs. Upstream writes `this.x =` and gets every field in-object.

Measured on main c8bb33b's public dist (`%DebugPrint` on the 30th instance, after slack tracking), upstream
vs threelil, map size / out-of-object properties:
Audio 432/0 vs 312/15, PositionalAudio 440/0 vs 328/14, LoadingManager 136/0 vs 128/1. Other lanes' classes show
the same symptom (cause not checked, it may also be fields written outside the constructor): BatchedMesh
560/0 vs 328/29, ArrayCamera 0 vs 11, PerspectiveCamera 0 vs 9, OrthographicCamera 0 vs 8, RenderTarget and
the WebGL*RenderTarget family 0 vs 7-8, Scene 0 vs 5, InstancedMesh/SkinnedMesh 0 vs 5, SpotLight 0 vs 4, Mesh
and Camera 0 vs 1. `Audio play/pause/stop 1k` (CPU time, min of 6 alternating processes, load average 80-150):
1.15 against upstream with the alias, 0.89 with the constructor patched to `this.x=`.

Port shape until the compiler propagates the alias: write `(this as JsValue).x = …` (or typed `this.x`) in
constructors; closures keep a `scope` local as upstream does. The compiler could copy-propagate a local that is
only ever `this` (never reassigned) back to `this` inside constructors, where the alias saves bytes but costs
the instance layout.
