# Compiler issues met by the geometry lane

1. **No `do … while`.** `do { x(); } while (c);` gives "expected `}`". Workaround: `while (true) { x(); if (!(c)) break; }`.
   **Round 15 (still no `do`, low priority for size):** rewriting the 12 `while(!0){…;if(c)break}` loops of the
   prod dist that end in a break to `do{…}while(!c)` changes 570,616 / 147,515 / 121,089 by -114 / 0 / +156.
2. **A module lambda value can't be read by a function declared above it.**
   `int f() { return g(1); }  JsValue g = ((int a) => a) as JsValue;` gives "cannot read g before its declaration",
   even though it would only be read at call time. Workaround: write the lambda at the use site.
3. **Issue 4 also hits small helpers and table reads.** On earcut, V8 doesn't inline `sign(x)` or `equals(a,b)`
   called through module `let` bindings: 1.58x→0.91x on the hashed path once inlined by hand. DataUtils.fromHalfFloat
   reading 3 module `Uint32Array` tables ran 3.7x slower than with the same tables as closure parameters.
   **Round 13: the inlining half is stale on node 26.13.** `--trace-turbo-inlining` on a hashed triangulation of the
   current dist shows `equals`, `signedArea`, `removeNode`, `zOrder`, `pushTri` inlined into their callers. The
   table-read half (module `let` typed arrays) was not re-measured.
4. **`|0` on every int expression costs size.** It's the main reason the earcut port is about 15% larger than
   esbuild's output of upstream (7.6 KB vs 6.6 KB raw). Int sums that can't overflow (indices < 2^31) don't need it.
5. **An object default parameter is lowered to `= void 0` plus a test.** `JsValue f(JsValue o = new V()) {...}`
   becomes `f(a=void 0){if(a===void 0)a=new V;...}` where `f(a=new V){...}` is the same JS (the default runs only
   on `undefined`, and `length` is the same). Literal defaults stay (`getPoints(a=5)`). About 26 B raw per
   method, 10 constructors/methods in the curves (≈260 B). Same for constructors (`constructor(a=void 0,b){if(a===void 0)a=new Mf;if(b===void 0)b=new Mf;`, where `constructor(a=new Mf,b=new Mf)` keeps `length` 0).
   **Round 17: still open on the P3 binary (61c5ec96fe30).** Literal defaults stay in the parameter list there
   (`EllipseCurve constructor(a=0,b=0,...)`), object defaults don't (`LineCurve constructor(a=void 0,b){if(a===void 0)a=new S;...`).
   `=void 0` parameters and `void 0` account for 960 raw / 67 br of the slice's bytes (`scripts/agent/patterns.mjs`).
6. **Derived-class pre-fill (materials issue 1) costs 725 B raw on the ten curve classes.** Every subclass
   constructor writes each declared field twice (`super();this.isEllipseCurve=!1;this.aX=0;...;this.isEllipseCurve=!0;this.aX=a;...`).
   The fields are assigned in declaration order right after `super()` (Curve's init reads no fields), so the
   pre-fill can't be observed. It's the biggest part of the curves' raw-size loss (+1.6 KB vs esbuild).
   **Round 17: fixed by the compiler lane's P3 (06d7ecff, binary 29 Nov 04:26, sha1 61c5ec96fe30, not on
   lilscript origin/main yet).** Same tree with that binary: the ten curves, CurvePath and Controls write each
   field once; the slice is -558 / -260 / -275 (Curves.lil -383 raw), the bundle -5,073 / -3,592 / -2,860.
   Still pre-filled: `Shape` (`this.uuid=null;this.holes=null;`, its base Path calls the overridable
   `setFromPoints`, so it isn't quiet; about 30 B). Issue 11 (object-literal duplicate keys) is not touched.
7. **`Vector2/3` methods forward to outlined module functions, and V8 doesn't inline them (issue 4).**
   `copy(a){return ig(this,a)}`, `sub(a){return mg(this,a)}`... on the public classes. A
   `p.copy(b).sub(a); p.multiplyScalar(t).add(a)` chain on a threelil Vector2 runs 4.9 us vs upstream's 0.77 us
   per 1000. Measured from the curves, where it made LineCurve.getPoints 1.11-1.16x. The curves avoid it when no
   target is passed; with a caller's target they keep upstream's calls (core lane's Vector2, compiler's lowering).

8. **A constructor can't be re-exported from `src/three.lil` unless the leaf module exports it too.** The brief's
   leaf-purity rule (`export constructor Foo;` in `src/three.lil` only) doesn't compile: removing the leaf's
   `export constructor DataUtils;` gives "constructor re-export requires an imported constructor value"
   (`src/check/modules.rs`, the re-export needs an `InterfaceTarget::Value` from the leaf). Repro:
   `// a.lil` `export class A { init() {} }` and `// main.lil` `import { A } from "./a.lil"; export { A }; export constructor A;`.
   Status in the geometry files: the static installs (ShapeUtils, DataUtils, the three geometries' `fromJSON`) moved into
   `export void init<Name>ABI()` functions called from `src/three.lil` only; the leaf `export constructor` lines stay
   until the compiler accepts the re-export. Curve's `getTangent`/`getPoint` prototype installs stay at module top level:
   they are behaviour, not ABI (every curve's getTangentAt and computeFrenetFrames call them through the prototype).

9. **Issue 8 still open on lilscript 02035fd0 (round 5).** Dropping the leaf `export constructor PlaneGeometry;`
   again gives "constructor re-export requires an imported constructor value" (`src/three.lil:377`). The nine
   geometry classes keep their leaf `export constructor` lines.
10. **Zero-argument `new Matrix3()` became `new o(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)`
    at every site when the six radial geometries were added (round 5).** Same source elsewhere, prod build
    (effort 16, brotli objective): the build without them had one factory `p=()=>new o(...)` and `p()` at the sites.
    Roughly 1.4 KB raw of the radial delta (+8,617 raw) sits in Matrix3 construction sites outside the geometry
    files; brotli moves less (+1,604 br). The lowering of a no-argument `new` should not spell out the declared
    parameters as `void 0` (`new o` is the same call); with that, the choice between factory and inline would not
    swing raw size by 1 KB+.
11. **A dissolved internal class becomes an object literal with every key written twice (round 8).** Prod build
    (effort 16) of `src/geometries/Shapes.lil`: `class Outline { Float64Array x; Float64Array y; Int32Array start;
    Int32Array len; Int32Array tlen; int count; init(...) { this.x = x; ... this.count = count; } }` (every field
    assigned once, in declaration order, no reads or calls on `this`) is emitted as
    `return{a:new Float64Array(0),c:new Float64Array(0),e:new Int32Array(0),d:new Int32Array(0),f:new Int32Array(0),b:0,a:h,c:i,e,d:f,f:new Int32Array(m),b:m}`,
    and `new Extruder(self)` as `{h:null,g:new Float32Array(0),...,c:0,h:c,g:new Float32Array(0),...}`. In an
    object literal a later key replaces an earlier one, so the first (typed-default pre-fill) half is dead code:
    ~240 B raw for these two classes. Wanted: drop pre-fill entries that the same literal overwrites, at least when
    their value has no side effects (`new Float64Array(0)`, `0`, `null`, `void 0`). Same family as materials
    issue 1 / geometry issue 6, but here it can be removed after lowering. Passing every field as a constructor
    parameter instead made it worse (+250 raw: the pre-fill stays and the call sites grow).
    **Runtime cost too (round 12):** V8 evaluates the dead entries, so the literal allocates five extra typed
    arrays. Plain-JS probe of the emitted Outline literal (`node`, 200k constructions): with the pre-fill
    237-292 ns, without it 122-149 ns, about 2x per construction. Round 12 moved ShapeGeometry to one reused
    Outline (a single `new Outline` site), which recovers this for ShapeGeometry. ExtrudeGeometry still pays it
    once per shape.
    **Round 17: still there on the P3 binary (61c5ec96fe30)**: P3 handles constructor pre-fill, not this
    object-literal lowering (`{h:null,g:new Float32Array(0),...,h:c,g:Yp,...}` for Extruder, the same for Outline).
    **Round 18, third class.** A 7-field writer `class Emit { Float32Array p, n, u; Float64Array ix; int o, t, k; }`
    built through one factory (`Emit emit(float vc, float ic) { return new Emit(vc, ic); }`) emits
    `it=(a,b)=>({d:new Float32Array(0),e:new Float32Array(0),f:new Float32Array(0),g:new Float64Array(0),b:0,c:0,a:0,d:new Float32Array(a*3|0),...})`:
    +100 B raw and four dead typed-array allocations per geometry (CircleGeometry(1, 64) x50 0.72 -> 0.80-0.88 of
    upstream's time; with `new Emit` at each of the 8 call sites the literal is repeated 8 times).
12. **Consecutive `match` arms with the same result aren't merged, and the prod build lowers `==` on `int`
    parameters to JS `==` (round 10).** `int t = match (type) { 1009 => 9, 1010 => 9, 1012 => 17, ... }` emits
    `d==1009?9:d==1010?9:d==1012?17:...`, one comparison and one result per arm. `d==1009||d==1010?9:...` is
    shorter, and gzip/brotli would see one result per group. The `==` matters for behaviour: a public `int`
    parameter is a raw JS value, so `'1009' == 1009` and `[1009] == 1009` are true where upstream's
    `switch`/`===` is false. TextureUtils.getByteLength guards both parameters with `typeof … === "number"`
    (about 40 B raw). Dev builds emit `===`, so a test that only runs in dev misses the difference. Wanted: merge
    same-result arms; keep `===` (or check numbers at the ABI) when an `int` parameter is reachable from JS.
    Repro: `export int f(int t) { return match (t) { 1 => 9, 2 => 9, _ => 0 }; }`, prod, then `f('1')` returns 9.

13. **`super(...)` has to be the first statement of a derived `init` (round 11).** JS allows statements that don't
    touch `this` before `super()`, and upstream's helpers use them: SkeletonHelper collects the bone list,
    CameraHelper builds `pointMap`, then both pass the geometry to `super` and store the list on `this`. LilScript
    rejects any statement before `super(...)` ("`super(...)` must be the first statement in a derived
    constructor"). The port builds the geometry in a module function that hands the second value over through a
    module variable (`_bones`, `_pointMap` in `src/helpers/*.lil`): one extra module binding and two writes per
    helper, about 40 B raw. Wanted: accept `this`-free statements (locals, calls) before `super(...)`.
    Repro: `class B { init(JsValue a) {} } class D extends B { init(JsValue x) { JsValue y = [x] as JsValue; super(y); } }`.
14. **Identifier naming costs brotli everywhere (round 14).** The prod dist (effort 16) re-mangled with no other
    change compresses better: `oxc-minify` with `compress: false, mangle: { toplevel: true }` 571,125 / 147,735 /
    121,470 -> 559,018 / 145,249 / 120,017 (-1,453 br), Terser `mangle` only -> 568,065 / 145,708 / 119,931
    (-1,539 br). In the geometry lane's own bytes (source-map attribution, `scripts/infra/size-breakdown.mjs`),
    rewriting every 1-char identifier to `v` on both sides closes the brotli gap with upstream from +4,278 to
    +2,341. Threelil has 10,334 1-char identifier uses against upstream's 8,012, and 306 distinct 2-3-char names
    against 239. Our locals are assigned `a, b, c, ...` in declaration order per function, and nested `let`s
    shadow the parameters (`for(let a=0;...)` in a function with parameter `a`). Oxc assigns names by frequency,
    so the same name ends up in the same role across functions (`e[t]`, `function(e,t)`), which brotli models
    well. Wanted: frequency-ranked slot names (the most-used binding of every function gets the same name),
    module bindings named by use count, and the mangler choosing its naming for the brotli objective. Core loses
    +5.9 KB br on -2.6 KB raw from the same cause.
    **Round 15 correction, slice level.** Normalizing names overstates this for the geometry lane. Re-mangling the
    attributed dist with Oxc (mangle only, toplevel), with every output byte charged to the owner of the original
    byte its Oxc mapping points at (`scripts/agent/.marginal-tmp.mjs REMANGLE=1`, not committed): whole bundle
    121,601 -> 120,152 br, but the geometry slice's marginal brotli gap with upstream only goes from +3,971 to
    +3,748 (raw +4,130 -> +3,226). So for this slice naming explains about 0.2 KB br of the 3.7 KB. The rest is
    structure (Earcut, Shapes, Primitives raw).

15. **An unrelated source change flips whether a shared one-line method body is kept (round 15).** Same tree,
    one change in `src/extras/Earcut.lil` (a `reserve(int)` helper with a single call site): the 18
    `dispose(){tp(this)}` methods across the bundle (`tp=a=>{a.dispatchEvent({type:"dispose"})}`, core, materials
    and geometry classes) become `dispose(){this.dispatchEvent({type:"dispose"})}`. That's deterministic (rebuilt
    twice, byte-identical) and costs +504 / +3 / +56 on the bundle (measured by swapping the two forms in each
    dist). The single-call `reserve` was also emitted as an IIFE, `(a=>{...})(h)`, inside its caller. Writing the
    body inline in the caller gave the old `tp(this)` form back. Wanted: the decision to share or inline a body
    shouldn't depend on unrelated functions elsewhere, and a single-call function should be inlined as
    statements, not as an IIFE. Repro: in the committed `Earcut.lil`, move the `if (bound > _cap) { ... }` block of
    `earcut` into `void reserve(int need)` (same body, `need` for `bound`), call `reserve(bound)`, build, and
    count `dispose(){tp(this)` in the dist (18 before, 0 after).
    **Round 16, second repro.** Folding `isEarHashed`'s three walk loops into one (Earcut.lil only) also makes Box3's
    `isEmpty` arrow `Dh` inline at 4 of its 8 call sites (+176 raw) and drops the unused string-zip helper
    `function Hy(a,b){...d[a[c]]=b[c]...}` (-80 raw). Giving each hit-test copy its own `int q` local (a +16 B
    change in Earcut) gives the same two flips. Base rebuilt from the clean tree is byte-identical to the committed
    dist, so the flips come from the edit.

    **Round 18, third repro (IIFE inline).** A typed-field writer class in `Primitives.lil`
    (`class Emit { Float64Array ix; int k; ... void face(float a, float b, float c) { this.k = tri(this.ix, this.k, a, b, c); } }`,
    `tri` the existing module function) emits `face` as `qt=(a,b,c,d)=>{a.a=((a,b,c,d,e)=>{a[b]=c;a[b+1|0]=d;a[b+2|0]=e;return b+3|0})(a.g,a.a,b,c,d)}`:
    `tri` is inlined as an IIFE inside `face` while its other callers (`face4` → `quad`) call it by name.
    Experiment source kept in the round-18 notes of `docs/design/geometry.md`.
    **Round 21, fourth repro, now on both binaries.** `docs/design/patches/geometry-r21-shape-writers.patch`
    (Shapes.lil: `int n = a.length;` hoisted in `fit`/`fit64`; the ShapeGeometry loop calls `put3`/`put2`).
    - Installed 19:04 binary, the `fit` hunk alone: Box3's `isEmpty` body is inlined at 4 Box3 sites again,
      +140 / +11 / +127 for the whole dist.
    - Compiler-lane 04:26 binary, both hunks: the string table's prefix-coded decoder is replaced by four plain
      split/zip decoders. 225 changed lines, almost all outside the lane, +354 / −29 / −250.
    - So one local edit moves brotli ±250 B in opposite directions on the two binaries. The global choices
      (inline-or-call for one-line bodies, string-table encoder) should not depend on unrelated function text,
      or they should be picked per objective after the rest is fixed.
