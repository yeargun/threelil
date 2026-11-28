# Compiler issues met by the geometry lane

1. **No `do … while`.** `do { x(); } while (c);` gives "expected `}`". Workaround: `while (true) { x(); if (!(c)) break; }`.
2. **A module lambda value can't be read by a function declared above it.**
   `int f() { return g(1); }  JsValue g = ((int a) => a) as JsValue;` gives "cannot read g before its declaration",
   even though it would only be read at call time. Workaround: write the lambda at the use site.
3. **Issue 4 also hits small helpers and table reads.** On earcut, V8 doesn't inline `sign(x)` or `equals(a,b)`
   called through module `let` bindings: 1.58x→0.91x on the hashed path once inlined by hand. DataUtils.fromHalfFloat
   reading 3 module `Uint32Array` tables ran 3.7x slower than with the same tables as closure parameters.
4. **`|0` on every int expression costs size.** It's the main reason the earcut port is about 15% larger than
   esbuild's output of upstream (7.6 KB vs 6.6 KB raw). Int sums that can't overflow (indices < 2^31) don't need it.
5. **An object default parameter is lowered to `= void 0` plus a test.** `JsValue f(JsValue o = new V()) {...}`
   becomes `f(a=void 0){if(a===void 0)a=new V;...}` where `f(a=new V){...}` is the same JS (the default runs only
   on `undefined`, and `length` is the same). Literal defaults stay (`getPoints(a=5)`). About 26 B raw per
   method, 10 constructors/methods in the curves (≈260 B). Same for constructors (`constructor(a=void 0,b){if(a===void 0)a=new Mf;if(b===void 0)b=new Mf;`, where `constructor(a=new Mf,b=new Mf)` keeps `length` 0).
6. **Derived-class pre-fill (materials issue 1) costs 725 B raw on the ten curve classes.** Every subclass
   constructor writes each declared field twice (`super();this.isEllipseCurve=!1;this.aX=0;...;this.isEllipseCurve=!0;this.aX=a;...`).
   The fields are assigned in declaration order right after `super()` (Curve's init reads no fields), so the
   pre-fill can't be observed. It's the biggest part of the curves' raw-size loss (+1.6 KB vs esbuild).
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
