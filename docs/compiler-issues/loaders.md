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
