# Compiler issues met by the infra lane

## 1. Closed-world apps that import threelil leaf modules fail at startup: a module body runs before a class it instantiates

Compiler 02035fd0 (`~/lilscript` HEAD on 28 Nov 2026), `examples/lilscript.toml` (the package options, no public
entry), production and development alike. Repro, one command:

```sh
node scripts/infra/build-examples.mjs --only rotating-cube    # compiles examples/rotating-cube/threelil/main.lil
node test/examples/run.mjs rotating-cube                      # or: node site/examples/rotating-cube/threelil.js
```

The app imports `Scene`, `PerspectiveCamera`, `Mesh` and `MeshNormalMaterial` from their `.lil` modules. Its output
throws `ReferenceError: Cannot access '<x>' before initialization` while the modules initialize, before any app
code runs. In the development output, Matrix4's module body (`Vector3 _v1 = new Vector3();`, `src/math/Matrix4.lil:16`)
is emitted before `let <Vector3> = ...`. Reordering the app's imports only moves the error to another module:
- `Vector3` first, or the first eight imports of `src/three.lil` (Vector2 ... MathUtils): Vector3's
  `Quaternion _quaternion = new Quaternion();` (`src/math/Vector3.lil:10`) runs before Quaternion's class.
- `Quaternion` first: Euler's `Matrix4 _matrix = newMatrix4();` (`src/math/Euler.lil:9`) runs before Matrix4's class.
- `import { ... } from "../../../src/three.lil"` (the entry itself): refused with `delivery plan P1: a root
  statement is not delivered exactly once`.

Why: the math modules form one import cycle, {MathUtils, Quaternion, Euler, Matrix4, Vector3, utils}
(`MathUtils.lil` imports `Quaternion` and `utils.lil`, `utils.lil` imports `Matrix4`, `Quaternion.lil` imports
`Euler`, `Vector3` and `Matrix4`). Upstream has no such cycle: its `Quaternion.js` imports only `MathUtils.js`, and its
`MathUtils.js` and `utils.js` import nothing heavy. The top-level initializers themselves have a valid order:
Quaternion's class, then Vector3's class and `_vector`/`_quaternion`, then Matrix4's scratch values, then Euler's.
ESM depth-first post-order never produces it, whichever module of the cycle is entered first (checked by hand for
all six entry points). The public build `dist/three.module.js` does initialize in a valid order (Quaternion's
prototype at byte 23,948, Vector3's at 292,638), so the compiler can do it. It just doesn't for an application
entry.

Wanted: an application entry gets the same dependency-ordered initialization as the public entry, since the
initializers have a valid order (or the compiler reports the cycle at compile time instead of emitting code that
throws). Until then, no closed-world threelil app runs. The example apps' sizes are measured (reports/examples.json)
but their threelil pages fail at startup (reports/examples-render.json).

Re-checked in infra round 10 (29 Nov) on main 1c71be0 with both binaries, `~/lilscript` 02035fd0 and the compiler
lane's e07d89fd (the shaders lane reports issue 1 fixed there for its own repro): rotating-cube still throws
`ReferenceError: Cannot access 'ha' before initialization`, and `ha` is `class Vector3`. Matrix4's module values
(`_=new ha, ... ba=new ha(0,0,0), ca=new ha(1,1,1)`) come before `let ha=class Vector3` in the output. The cycle is
smaller now, but it is still there: `Vector3.lil` imports `Euler`, `Matrix3` and `Matrix4` for parameter types
(`applyEuler`, `applyMatrix3`, `applyMatrix4`), and `Matrix4.lil` and `Matrix3.lil` import `Vector3`. A two-module toy
of the same shape (`Vec` imports `Mat` as a type, and `Mat` has `Vec _v = new Vec(2.0)` at top level) does not
reproduce on either binary, even when both values escape to `globalThis`: the compiler turns both classes into object
literals, so nothing is left to order. The repro stays the one-command app build above.

For the core lane (not a compiler change): the cycle only exists because of the port's extra import edges. If
MathUtils, utils and Quaternion import only what upstream's versions import, the problem goes away, whatever order
the compiler picks.

## 2. Two `extern` declarations of `Math` conflict (same as shaders issue 2 for `Array`)

An app that declares `extern class MathHost { float sin(float x); } extern MathHost Math;` fails with "conflicting
extern contracts for `Math`" (src/host.lil:9) as soon as it imports a threelil module. Workaround in the examples:
the `float` methods (`x.sin()`, `x.floor()`) and `import { Math } from "src/host.lil"` for `pow`. `float` has no
`cbrt`, so the particles app uses `Math.pow(x, 1/3)` on both sides.

## 3. Source maps leave 22% of the public build without a source origin (diagnostics)

Compiler 02035fd0, root `lilscript.toml` plus `source_maps = "external"`, `sources_content = false`
(`node scripts/infra/size-breakdown.mjs` builds it in `.tmp/size-breakdown/lil`). Of 545,760 output bytes, 237,004 sit in
mapping segments with no source: 2 string tables (161,290 B: ShaderChunk, Color names), the export statement
(9,067 B), and 4,296 small pieces (66,647 B) of ordinary code. Those are statement heads (`if(`, `for(let a=0;`,
`return `), class headers (`oi=class DiscreteInterpolant extends li{constructor(a,b,c,d){super(a,b,c,d)}`), the
enum constant block (`va=0,wa=1,…`, 1,535 B) and forwarding methods (`set(a,…){return r(this,a,…)}`). Rolldown leaves
964 B of the same kind on upstream's side. Wanted: every emitted node keeps the origin of the declaration or
statement it came from (string tables: the `.lil` literal). The size breakdown attributes these pieces with
heuristics until then (docs/design/infra.md, round 8). No size cost. It affects debugging and per-file attribution.

## 4. A closed-world app with a foreign addon cannot import a converted geometry: "a foreign module must evaluate after a source initializer"

Compiler 02035fd0 (round 9). `examples/skinned-gltf/threelil/main.lil` imports upstream's GLTFLoader addon with
`import extern { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"` plus threelil modules (Scene, Mesh,
AnimationMixer, materials, lights). It compiles. Replacing `import extern { PlaneGeometry } from "three"` with
`import { PlaneGeometry } from "../../../src/geometries/Primitives.lil"` is refused:

```
compiler (javascript): a foreign module must evaluate after a source initializer; single-file static imports cannot
preserve that order: use split/preserve-modules, or embed the host module
```

The same switch in apps without an addon (lit-shadows, render-target: PlaneGeometry; five apps: BoxGeometry,
ConeGeometry) compiles. Upstream's semantics need no particular order here: the addon only imports `three`, which
the app resolves to upstream through its import map. Wanted: hoist the foreign import above the source
initializers when the foreign module cannot observe them (it imports nothing from this program), or say which
initializer forces the order. Repro: apply the switch above, then `node scripts/infra/build-examples.mjs --only skinned-gltf`.
