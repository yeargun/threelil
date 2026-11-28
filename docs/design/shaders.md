# Shaders lane: `src/renderers/shaders`

ShaderChunk, ShaderLib, UniformsLib, UniformsUtils, DFGLUTData. Decisions with their measurements, newest first.

## Round 4: UniformsUtils review, chunk-table startup, what `verified` needs

**UniformsUtils stays `JsValue`, by design.** Its inputs are user data: `material.uniforms` objects that users
build by hand, extend, and fill with their own classes (anything with `isColor`/`isTexture`… and a `clone()`),
walked with `for…in` (inherited keys count) and truthiness tests. A typed uniform struct would need a conversion
on the way in and out, which is the kind of overhead the owner's rule forbids. The emitted code is upstream's
loop, with no extra objects or calls (checked in dist: `for(let c in a){let d={};b[c]=d;…}`). This round
`JS.object()` became the R12 literal `object{}`: dist is byte-identical. `Array` is still reached as
`Object.getPrototypeOf([]).constructor` because `src/core/UniformsGroup.lil`'s `extern ArrayHost Array` is not
exported and a second extern conflicts (issue 2, core lane's cleanup).

**The temporary dist exports are gone.** dist exports only `ShaderChunk`, `UniformsLib`, `ShaderLib`,
`UniformsUtils` from this slice (same as `three`). The test redirect takes the names `three` does not export
(`cloneUniforms`, `mergeUniforms`, `cloneUniformsGroups`, `getUnlitUniformColorSpace`) from upstream's own file.
threelil's copies are tested directly instead: `UniformsUtils.diff.mjs` (clone/merge through `UniformsUtils`)
and, new this round, `UniformsUtils-internal.diff.mjs` through the `test/shaders` build: 4000 random cases of
`cloneUniformsGroups` (arrays with holes and non-clonables, array-likes, non-arrays; clone() call order, `this`,
arguments) and `getUnlitUniformColorSpace` (null/undefined/falsy targets, `isXRRenderTarget` of several types,
working colour space set on each side's own ColorManagement): results, renderer reads and error classes equal.
4 of 4 behaviour-changing mutants of the built code fail it (the fifth, `length-0`/`+=1`, is equivalent).

**Chunk table startup.** The compiler's `t("k1|…","v1~…")` split call against upstream's two shapes, the same
147,485 chars, each evaluated 400× in one process from distinct source text (`new Function`, no code cache),
median of three runs: split 1.43–1.70 ms, object literal 1.43–1.68 ms, `var` per chunk + object (upstream's
build) 1.54–1.80 ms. The split costs nothing measurable at startup (string allocation and GC dominate all three).

**What `verified` needs for this slice.** Every file is `converted` with differential tests on its public (or,
for DFGLUTData and the UniformsUtils internals, internal) results. The ledger's `verified` also needs the
rendering suite: `test/render` (infra lane, not on main yet) with WebGLRenderer converted (webgl lane), so that
pages built from threelil's ShaderChunk/ShaderLib/UniformsLib render with zero differing pixels. Nothing in the
slice blocks that; the remaining work here is to mark the rows `verified` once the suite runs on main, and
compiler issue 1 (−211 B) when the compiler lands it (still open: the current compiler emits the table
double-quoted).

## DFGLUTData (round 3)

`getDFGLUT()` is internal (not a `three` export; `WebGLRenderer` sets `dfgLUT` uniforms with it) and returns one
shared `DataTexture` (16×16, `RGFormat`, `HalfFloatType`, linear filters, clamp, no mipmaps, `name` `DFG_LUT`,
version 1), as upstream. The 512 half floats are the only real choice: the LUT is a smooth 2D function, so
`scripts/gen/dfglut.mjs` stores it as a two-pass delta code (x-delta against the same channel of the texel to the
left, then y-delta against the texel above, mod 2^16, written signed) in an `int[]`, decoded into a
`Uint16Array(512)` on the first call (two loops; Uint16Array stores wrap, so it is exact). The generator checks
the round trip.

Encodings, JS simulation of the data + decoder, brotli q11 (same values):

| Encoding | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| decimal list (esbuild's form) | 2,920 | 1,264 | 976 |
| hex list (upstream source form) | 3,559 | 1,326 | 918 |
| delta vs row above | 2,309 | 1,042 | 922 |
| delta vs same channel left | 2,231 | 1,015 | 859 |
| planar (R then G) raw | 2,973 | 1,289 | 1,009 |
| 2D predictor (left + up − upleft) | 1,916 | 895 | 785 |
| string of chars, direct / 2D delta | 1,597 / 1,745 | 1,221 / 1,025 | 993 / 887 |
| base64 of the bytes | 1,473 | 1,156 | 1,147 |
| **two-pass delta (x then y), in place** | 1,887 | 865 | **768** |

Compiled (effort 16): decimal `int[]` 1,028 B brotli, two-pass delta 765 B. In the internal build the data array
is 673 B brotli vs 967 B for esbuild's `new Uint16Array([…])`; the whole module (data, decoder, getDFGLUT) is
882 B vs upstream's minified module 1,096 B (−214 B, −19.5%). The decode runs once per process (1,024 adds).

Test: `test/differential/DFGLUTData.diff.mjs` through the shaders lane's internal build `test/shaders` (entry
exports `dfgLUT()` and the DataTexture class; rebuilt by `test/shaders/load.mjs` when stale): the 512 words equal
in a `Uint16Array`, the texture's own keys/order/values equal with `Math.random` seeded per side, version 1, same
instance on every call, threelil's DataTexture. A changed delta made it fail (checked). For the webgl lane:
`import { getDFGLUT } from "../shaders/DFGLUTData.lil"` (returns `DataTexture`).

## UniformsLib and ShaderLib (round 2)

Both are public, mutable plain objects, so they stay `JsValue` `object{...}` data built at module start exactly as
upstream: UniformsLib's literal, then ShaderLib's `mergeUniforms` calls (each entry owns its clones; `properties`
objects of the light arrays are shared by reference between UniformsLib and every ShaderLib entry, as upstream's
merge leaves them). `physical` is last in key order and merges `standard.uniforms`. The math values are threelil's
own Color/Vector2/Vector3/Matrix3. Shader strings come from the chunk table by name at module start
(`shaderChunk(name + "_vert")`), so they are the same string values as `ShaderChunk.*_vert/_frag`.

Source shape, measured as the bundle delta over the round-1 dist (effort 16, brotli q11); upstream's two files cost
1,233 B (esbuild minified, entry with vs without them, same math classes and ShaderChunk):

| Variant | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| helpers `u(v)`, `un()`, `um3()`, `uc(hex)` per file + `lib(u, vert, frag)` | 5,341 | 1,563 | 1,267 |
| helpers shared between the files, `lib(u, "name")` | 4,740 | 1,523 | 1,270 |
| shared helpers, `lib(u, ShaderChunk.x_vert, ShaderChunk.x_frag)` | 5,263 | 1,532 | 1,269 |
| inline `{ value: … }` literals, light-array helpers kept | 5,680 | 1,484 | 1,234 |
| **all inline (light arrays too), `lib(u, "name")`** | 6,009 | 1,439 | **1,218** |
| all inline, `lib` inlined as `{ uniforms, vertexShader: ShaderChunk.x_vert, … }` | 9,140 | 1,507 | 1,291 |

Brotli rewards the repeated literal text (`{value:null}`) over short helper calls, so the shipped form is the
all-inline one with only `lib()` kept: −15 B vs upstream. Remaining visible waste: `new Color(hex)` is emitted as
`new Ri(16777215,void 0,void 0)` because LilScript constructors have no optional arity (core lane's issue 7).

Test: `test/differential/ShaderLib.diff.mjs` walks UniformsLib then ShaderLib on both sides (`three`'s build and
dist), numbering each object the first time it is seen: every key in order, every number, each math object's class and
components, plain-object/array kind, extensibility, descriptors, and the shared/distinct pattern must match line
for line (1442 lines); all 36 shader strings `===` the build's and are ShaderChunk values; the math values are
threelil's classes. A changed number or an unshared `properties` object fails it (checked).

Speed (`node benchmarks/run.mjs uniforms --runs 9`, ratio threelil / upstream; shared machine): clone physical-shaped
0.83, basic-shaped 0.93, merge 0.98, clone each side's own ShaderLib.physical 0.94, ShaderLib.lambert 0.89.

## The ABI is the built strings, not the source files (round 1)

`three`'s published `build/three.module.js` minifies the GLSL of every `*.glsl.js` at build time (template literal
trimmed, comments and blank lines dropped). All 141 ShaderChunk values differ between `src` and the build
(170,915 chars in `src`, 147,485 in the build; for example `alphamap_fragment` is
`"#ifdef USE_ALPHAMAP\n\tdiffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;\n#endif"` in the build). A user of
`three` sees the build's strings, so those are what threelil ships, byte for byte. `scripts/gen/shaders.mjs` reads
them from `vendor/three/build/three.module.js` (and checks the key list against `src`), and writes
`src/renderers/shaders/ShaderChunk.lil`. The 18 `ShaderLib/*.glsl.js` files are the `*_vert`/`*_frag` keys of
ShaderChunk; ShaderLib's `vertexShader`/`fragmentShader` are those same strings (36 of 36), so nothing is stored twice.

Test: `test/differential/ShaderChunk.diff.mjs` (same 141 keys in the same order, every value `===` the build's,
plain extensible object, writable/enumerable/configurable data properties).

## Source shape of the chunk table (round 1)

Measured with the compiler at effort 16 (one scratch project per variant, the table alone), brotli q11:

| Source shape | raw | gzip | brotli |
| --- | ---: | ---: | ---: |
| `shape` with 141 `data string` fields + one literal | 158,703 | 27,173 | 22,644 |
| `object{...}` literal (`JsValue`) | 158,703 | 27,173 | 22,644 |
| 141 module `const string`s + shape literal of them | 158,703 | 27,173 | 22,644 |

The compiler emits the same code for all three: one `t("k1|k2|…","v1~v2~…")` call that splits both lists and
builds the object, so the source shape does not matter; the shape form is kept because it types internal reads
(`ShaderChunk.meshbasic_vert`). The key order is upstream's (it is the `Object.keys` order users observe), and it is
also the best order for brotli (JS simulation on the values: upstream order 21,917, sorted by name 22,027, by suffix
22,075, by length 22,149).

In the full bundle the table costs 22,515 B brotli (bundle 52,090 with it, 29,575 without). Upstream's form, the
same strings as `var name = "…"` plus the identifier object, minified: about 22,654 B (JS simulation, same codec).

The one remaining loss is escaping: the compiler writes the values as a double-quoted string, so each newline and
tab is two bytes (`\n`, `\t`). As a template literal with real newlines/tabs the same call is 22,433 B
(−211 B, −0.93%). Source-level workarounds (another newline sigil plus a startup `replaceAll`) win less (best:
`'` as sigil, −78 B) and add startup work, so none is used; filed as `docs/compiler-issues/shaders.md` 1.

## `#include` resolution (for the webgl lane)

Upstream `WebGLProgram.includeReplacer` reads `ShaderChunk[ include ]` on the live object, so user patches
(`ShaderChunk.x = …`) and added chunks count, and `onBeforeCompile` rewrites happen on the source string before
that. The module exports `shaderChunk(string name) -> JsValue` (a dynamic read of the live object, `undefined` when
missing, so the caller can throw upstream's `Can not resolve #include <name>`). Fixed reads
(`ShaderChunk.tonemapping_pars_fragment`, `ShaderChunk.colorspace_pars_fragment`) are typed shape reads.

## UniformsUtils (round 1)

Uniform definitions are user data, so `cloneUniforms`/`mergeUniforms` stay on `JsValue` and keep upstream's
`for…in` walk (inherited enumerable keys included), truthiness tests, `clone()`/`slice()` calls and the warning.
The emitted code is upstream's loop with no extra objects. `UniformsUtils.clone.name === 'cloneUniforms'` as upstream.
Temporary deviation, as for the math internals: dist also exports `cloneUniforms`, `mergeUniforms`,
`cloneUniformsGroups`, `getUnlitUniformColorSpace` (not in `three`'s list) so the test redirect can replace
`UniformsUtils.js`.

Test: `test/differential/UniformsUtils.diff.mjs`, 3000 random uniform sets (all math classes, duck-typed textures,
render-target textures, number and object arrays, arrays whose first element decides, nested objects, inherited
keys) through upstream `src` and threelil: same keys and order, numbers, cloned-vs-shared identity pattern,
warnings and errors.

Speed (`node benchmarks/run.mjs uniforms`, Node 26.13, shared machine, median of 7–11 alternating processes):

| Workload | ratio threelil / upstream |
| --- | ---: |
| clone ShaderLib.physical-shaped uniforms ×100 | 0.89–1.01 (noisy; 24 Matrix3 clones dominate) |
| clone ShaderLib.basic-shaped uniforms ×1000 | 0.56 |
| merge 4 groups ×300 | 0.71 |

## Round 5: verification through the rendering suite

`test/render` (infra lane) serves `ShaderChunk.js`, `ShaderLib.js`, `UniformsLib.js` and `UniformsUtils.js` (the
`UniformsUtils` namespace; the renderer-internal named exports stay upstream) from `dist`, so upstream's
WebGLRenderer assembles every program from threelil's chunks and libs, and addons (`LineMaterial`, `OutputPass`,
`UnrealBloomPass`, `OutlinePass`) call threelil's `UniformsUtils.merge/clone` and read its `ShaderLib`/`UniformsLib`.
(This checkout's `vendor/three` needed `git sparse-checkout add /examples` to run it.)

Run at dist `92712465` (main 605d321): programs equal (as sets) in 43/43, ordered in 42/43 (the other is
`webgl_animation_keyframes`, nondeterministic upstream too). Pixels equal in 32/43. The 11 others
(`webgl_camera`, `instancing_dynamic`, `instancing_performance`, `postprocessing`, `postprocessing_outline`,
`points_sprites`, `points_billboards`, `buffergeometry_points`, `buffergeometry_lines`, `sprites`,
`interactive_cubes`) differ in random-filled vertex data, not shaders. Bisect: dist at 3955cb4 and 3182655 equal,
14c6c4c (core: BufferGeometry.lil) differs. Upstream's `BufferGeometry.js` has a module-level
`_obj = new Object3D()` that draws a uuid (4 `Math.random()` calls) at load; the LilScript version replaces it with
scalar lookAt code, so module load draws 76 randoms instead of 80 (mixed-mode Node count) and every seeded
`Math.random` scene shifts. A scratch copy of the same dist with `for(let i=0;i<4;i++)Math.random();` prepended
makes all 11 equal (0 pixels), so the slice's files are pixel-verified: 43/43 with the random sequence restored.
For the core lane: BufferGeometry.lil has to draw the same 4 randoms at module load (one `generateUUID()` call).

Ledger: ShaderChunk (+ chunk files), ShaderLib (+ `ShaderLib/*.glsl.js`), UniformsLib and UniformsUtils are
`verified` (131 files). DFGLUTData stays `converted`: only WebGLRenderer reads it, and the suite still runs
upstream's renderer and its own `DFGLUTData.js`. It becomes verified when the webgl lane's renderer imports it and
the suite runs on that.

## Round 6: slice size against the original builds, all three codecs

Method: two scratch LilScript projects at effort 16 (entry exporting `ShaderChunk`, `UniformsLib`, `ShaderLib`,
`UniformsUtils` plus `Color`, `Vector2`, `Vector3`, `Matrix3`, `ColorManagement` as public constructors; and the
same entry without the shader modules), and the same two entries over upstream `src` with upstream's rollup
`glsl()` transform (as `scripts/infra/build-original.mjs` does), bundled by esbuild, Terser, Oxc and Rolldown.
The slice is the difference (gzip -9, brotli q11 w24). Gzip/brotli differences of a few hundred bytes are within
the noise of subtracting a shared prefix.

| Build | slice + deps (raw / gz / br) | deps | slice |
| --- | --- | --- | --- |
| esbuild | 189,682 / 38,320 / 32,329 | 29,211 / 9,168 / 7,718 | 160,471 / 29,152 / 24,611 |
| Terser | 196,429 / 37,929 / 31,795 | 29,126 / 8,973 / 7,574 | 167,303 / 28,956 / 24,221 |
| Oxc | 188,033 / 37,518 / 31,625 | 28,935 / 8,880 / 7,581 | 159,098 / 28,638 / 24,044 |
| Rolldown | 189,070 / 37,554 / 31,666 | 29,068 / 8,902 / 7,600 | 160,002 / 28,652 / 24,066 |
| LilScript | 210,266 / 43,444 / 35,820 | 43,393 / 14,175 / 11,604 | 166,873 / 29,269 / 24,216 |
| LilScript, strings as template literals | 202,072 / 43,130 / 35,627 | | 158,679 / 28,955 / 24,023 |

- The slice loses to Oxc by 7,775 raw, 631 gzip, 172 brotli (it beats esbuild and Terser on brotli). The
  shipped GLSL strings are 150,960 B as double-quoted literals vs 142,783 B in Oxc's output: Oxc turns strings
  with newlines into template literals, so `\n`/`\t` cost one byte. That is compiler issue 1, now re-measured
  (−8,194 raw / −314 gz / −193 br); with it the slice wins raw and brotli, and the remaining gzip gap (~+317) is
  within the subtraction noise. Nothing in the source shape changes the quoting (round 1), so the fix stays with the
  compiler.
- The table is no longer pooled into one `t("k|…","v~…")` split call (round 1); this compiler revision emits a
  plain object literal `{alphahash_fragment:"…",…}`. Same keys, order and values; ShaderChunk.diff still holds.
- Not this slice, for core/math: the math deps alone are 43,393 / 14,175 / 11,604 vs Oxc 28,935 / 8,880 / 7,581
  (+50% raw, +53% brotli) for `Color`, `Vector2`, `Vector3`, `Matrix3`, `ColorManagement` (the LilScript output also
  holds Matrix4 instances and Quaternion accessors at module level; not traced further here).

## Round 7: closed world, ShaderLib as typed shapes

First closed-world measurement of the slice (compiler d985d6ff, effort 16, the repo's `lilscript.toml` options, one
app per use; JS twins import upstream's glsl()-transformed `src` and are bundled with tree shaking). Raw / gzip / brotli:

| App | LilScript | Oxc | Rolldown | esbuild | Terser |
| --- | --- | --- | --- | --- | --- |
| a: `mergeUniforms` + `cloneUniforms` | 41,663 / 14,163 / 11,583 | 4,369 / 1,801 / 1,538 | 4,389 / 1,815 / 1,547 | 4,498 / 1,921 / 1,640 | 1,066 / 569 / 506 |
| a without core's anchored deps (scratch: no ColorManagement, local `warn`) | 735 / 431 / 383 | | | | |
| b: `ShaderChunk.common.length` | 2,700 / 1,024 / 936 | 150,676 / 26,857 / 22,440 | 150,676 / 26,857 / 22,440 | 151,921 / 27,377 / 23,016 | 18 / 38 / 22 |
| c: `ShaderLib.basic` shader lengths, before | 213,431 / 43,638 / 35,906 | 187,933 / 37,416 / 31,623 | 188,958 / 37,453 / 31,612 | 189,578 / 38,215 / 32,177 | 71,857 / 14,844 / 12,328 |
| c, ShaderLib as shapes (this round) | 93,343 / 20,360 / 16,465 | | | | |
| c, once compiler issue 3 is fixed (ShaderLib pasted into the entry) | 54,234 / 16,514 / 13,668 | | | | |

- **The chunk table already prunes:** a static read of one chunk keeps only that string (b: 2,700 B against
  ~150 KB for every bundler except Terser, which folds `.length` to a constant).
- **ShaderLib did not:** it was an untyped `object{}` whose entries read their strings through
  `shaderChunk(name + "_vert")`, so every entry and the whole chunk table stayed. Now `ShaderLib` is a
  `ShaderLibKeys` shape of 18 `ShaderLibEntry { uniforms; vertexShader; fragmentShader }` shapes, built with
  construction literals and static reads (`ShaderChunk.meshbasic_vert`). The unread chunks drop: c is 213,431 →
  93,343 raw (−56%), 35,906 → 16,465 brotli (−54%), now below every bundler but Terser. All 18 entries and 32
  strings still stay because nested shape values imported from another module are not pruned: compiler issue 3
  (−39 KB raw more when fixed). `shaderLib(id)` is the dynamic read for program assembly (`ShaderLib[shaderID]`,
  user-added entries), like `shaderChunk(name)`.
- A helper `lib(u, ShaderChunk.x_vert, ShaderChunk.x_frag)` returning the shape was measured and dropped: it saves
  571 B raw in the public bundle, but the call is not inlined, so the entries are not pruned even inside the entry
  module (92,721 B, 32 strings).
- **Public bundle cost**: against a clean build of main 48fbed0, 511,014 / 126,316 / 104,001 → 511,970 / 126,356 /
  104,044 (+956 raw, +40 gzip, +43 brotli); on the round's first base (8e758ff) it was +1,419 / +44 / −112, so the
  brotli sign is within the search's ±100 B. The entries are now spelled
  `{uniforms:…,vertexShader:bp.x_vert,fragmentShader:bp.x_frag}` (upstream's own form, which Oxc also emits) where
  the old helper call was `ep(so(…),"x")`. Kept for the closed world (−120 KB raw, −19 KB brotli on app c).
  ShaderLib.diff: same graph (1,442 lines, keys in order, extensibility, shader strings `===` chunk strings).
- **The rest of a's 41 KB and c's 54 KB is core/math**: importing `utils.lil` alone (for `warn`) costs 29,958 B,
  and `ColorManagement.lil` alone 40,564 B, even when nothing from them is used, because Matrix4, Quaternion,
  Euler and Color keep `export constructor` plus top-level `defineMethod`/`defineAccessor` in their leaf modules
  (the brief's "pure leaf modules" rule). The slice's own merge/clone code is 735 B.

## Round 8: shared-fragment pooling of the chunk table, measured and dropped

The one source shape round 1 did not try: factor repeated GLSL into shared strings that are concatenated at startup
(`var f0="#include <common>\n…"; T={x_vert:f0+"…"+f3,…}`). `scripts/gen/measure-chunk-pooling.mjs` simulates it in
JS on the shipped strings: greedy choice of the repeated line runs with the largest raw saving, each pooled run at
least `min` chars, output checked `===` against the build's chunks. Raw / gzip -9 / brotli q11, the table alone:

| Shape | double-quoted (current compiler) | template literals (issue 1) |
| --- | --- | --- |
| no pooling (today) | 158,849 / 27,162 / 22,651 | 150,655 / 26,845 / 22,453 |
| 4 fragments (min 500) | 154,281 / 27,557 / 22,762 | 146,329 / 27,174 / 22,531 |
| 15 fragments (min 250) | 149,544 / 27,608 / 22,885 | 141,902 / 27,272 / 22,686 |
| 42 fragments (min 120) | 142,903 / 27,904 / 23,129 | 135,619 / 27,612 / 22,920 |
| 91 fragments (min 60) | 138,374 / 28,270 / 23,508 | 131,316 / 27,958 / 23,328 |
| 198 fragments (min 30) | 135,179 / 28,908 / 24,197 | 128,442 / 28,561 / 24,018 |

Pooling buys raw bytes (up to −23,670) and costs gzip and brotli at every level (+395 / +111 for only 4
fragments, +1,746 / +1,546 at 198): the compressors already find these repeats, and the splits cut their long
matches. The slice must win all three codecs, and today it loses to Oxc by +7,775 raw / +631 gzip / +172 brotli
(round 6), so pooling would trade the raw loss for larger gzip and brotli losses. It would also add a startup
concatenation and make one chunk read keep its fragments in closed-world apps. Dropped; the table stays one
literal of whole strings, and the fix for raw stays compiler issue 1 (template literals: −8,194 raw, −314 gzip,
−193 brotli, a win on all three).

## Round 9: re-checks at compiler d985d6ff, UniformsUtils speed, the `Array` extern

- Compiler issues 1 (template literals) and 3 (nested shape pruning) are still open: dist has 3,822 escaped `\n`
  and no template-literal chunks. Issue 1 is P2 in the compiler lane's queue; issue 3 is a closed-world item there.
- The slice already follows the brief's pure-leaf-module rule: no `export constructor` or top-level prototype
  installs in `src/renderers/shaders/*.lil`; the closed-world 41 KB of the UniformsUtils app is still core/math's
  (Box2/Box3/Color/Euler/Matrix3/Matrix4/… keep `export constructor` in their leaf modules).
- Issue 2 is a port fix, not a compiler fix: an exported extern binding can be imported (details and the
  counterfactual, −318 raw / −63 gz / +16 br over the whole dist, in `docs/compiler-issues/shaders.md` 2). Left
  to the core lane, which owns UniformsGroup.lil and host.lil; UniformsUtils switches to the import when it lands.
- Speed (`node benchmarks/run.mjs uniforms --runs 9`, dist 18:29, ratio threelil / upstream, shared machine):
  clone physical-shaped ×100 0.841, basic-shaped ×1000 0.881, merge 4 groups ×300 0.958, own ShaderLib.physical
  ×100 0.902, own ShaderLib.lambert ×100 0.925. All five still faster than upstream.

## Round 10: `getUnlitUniformColorSpace` in its own module

`getUnlitUniformColorSpace` was the only reason `UniformsUtils.lil` imported `ColorManagement.lil`, and an import
of ColorManagement anchors Color/Matrix3 (core/math leaf modules with `export constructor`) in every closed-world app,
even one that only clones or merges uniforms. Upstream keeps the function in UniformsUtils.js, but it is not a
`three` export (only WebGLBackground and WebGLMaterials import it), so the file layout is ours: it now lives in
`src/renderers/shaders/UnlitColorSpace.lil`. **Webgl lane: import `getUnlitUniformColorSpace` from there.**

Measured at compiler d985d6ff, effort 16, the repo's `lilscript.toml` options (app: `cloneUniforms` +
`mergeUniforms` on a small uniform set, `console.log` of the result), raw / gzip / brotli:

| App | Before | After | Change |
| --- | --- | --- | --- |
| clone + merge, closed world | 40,220 / 13,867 / 11,415 | 29,629 / 9,818 / 7,957 | −10,591 / −4,049 / −3,458 |
| `dist/three.module.js` (public) | 520,221 / 128,505 / 105,676 | byte-identical | 0 |

(The round-7 figure for this app, 41,663 B, was on an older main.) The remaining ~29 KB is `utils.lil` (for `warn`,
which must stay: upstream's `warn` goes through `setConsoleFunction`), whose `import { Matrix4 }` anchors core/math;
the slice's own code is ~0.7 KB. Oxc's twin is 4,369 / 1,801 / 1,538, so the app still loses until core/math's
leaf modules are pure. The internal differential (`UniformsUtils-internal`) now imports the function from the new
module.

## Round 11: what `utils.lil`'s Matrix4 import costs the closed world, and a miscompile it would expose

Counterfactual on a scratch copy of `src` (main at afef994, compiler d985d6ff, effort 16, the repo's
`lilscript.toml` options): `src/utils.lil` with `import { Matrix4 }` and its only two users,
`toNormalizedProjectionMatrix` / `toReversedProjectionMatrix`, removed. Neither is used anywhere in `src`;
`three` exports them only through utils. Raw / gzip / brotli:

| App | `utils.lil` as on main | without the Matrix4 import | Oxc twin |
| --- | --- | --- | --- |
| clone + merge (round 10 app) | 30,653 / 10,043 / 8,159 | 1,190 / 639 / 576 | 4,369 / 1,801 / 1,538 |
| same, plus a render-target texture uniform | 30,987 / 10,054 / 8,168 | 1,226 / 650 / 586 | |

(Main's figure for the round-10 app grew by about 1 KB raw since round 10 (29,629), from other lanes' changes to core/math.) With
the import gone, the closed-world UniformsUtils app is 27% of Oxc's size raw and 37% brotli: the slice's own code
was never the loss. **For the core lane:** move the two projection helpers (the only Matrix4 users) out of
`utils.lil` into their own module, re-exported from `src/three.lil`. The public build keeps the same exports.

That build then exposes a miscompile (compiler issue 4): with `warn` inlined, `cloneUniforms` on a render-target
texture throws `TypeError: e.shift is not a function` instead of warning, because `warnOnce`'s `warn(...params)` in
the same module makes the inlined call bind `rest` to the bare string. Main's build is not affected (it calls
`warn` as a function), and neither is the public bundle. So the core change and the compiler fix have to land
together, or the fix first. The 1,190 B figure comes from the miscompiled output; the correct one is a few bytes
larger (the `["…"]` array literal).

## Round 12: closed-world UniformsUtils app in the test suite

The round-10/11 clone+merge app used to live in scratch directories. It is now `test/shaders/closed` (entry exports
`setConsole`, `clone`, `merge`; same `lilscript.toml` options as `test/shaders`, effort 16), built on demand by
`test/shaders/load.mjs` (`loadShadersClosed`). `test/differential/UniformsUtils-closed.diff.mjs` runs it against
upstream on the same 3000 random uniform sets as `UniformsUtils.diff.mjs` (results, key order, identity pattern,
warnings, errors) plus a render-target texture through clone and merge (two warnings, `null` values).

Compiler 02035fd0, raw / gzip / brotli:

| App build | Size | Differential |
| --- | --- | --- |
| main's `src` | 30,372 / 9,823 / 8,028 | 3000 equal (1072 warned, 1406 threw) |
| round-11 counterfactual (utils.lil without Matrix4 and the projection helpers) | 1,239 / 649 / 576 | fails: inlined `"THREE."+a.shift()` (issue 4) |

So the test covers both sides of the core change: once the compiler fixes issue 4 and core moves the projection
helpers out of utils.lil, this test confirms the warn path and `load.mjs` gives the new closed-world size.
Oxc's twin is still 4,369 / 1,801 / 1,538.

## Round 13: ShaderChunk patches through webgl's Program.lil

The webgl lane's `Program.lil` (branch `lane/webgl`, a8280d6, not on main yet) resolves `#include <x>` as
`(ShaderChunk as JsValue)[include]` on every call and reads `tonemapping_pars_fragment` /
`colorspace_pars_fragment` the same way, as upstream does. It does not use this module's `shaderChunk(name)`
helper; that is fine, both are a dynamic read of the live object.

`test/differential/ShaderChunk-program.diff.mjs` (new, harness copied from `webgl-Program.diff.mjs`) applies the
same user patch to upstream's and threelil's ShaderChunk before each program: append to a chunk, replace it, add a
new chunk included from the source, a new chunk that includes a patched one, delete an included chunk (upstream's
throw), patch the two directly-read chunks (tone mapping forced on), an onBeforeCompile-style rewrite of the
source, or nothing. Patches are undone after each case, and the test checks that every chunk is restored.

Run in a scratch worktree of a8280d6 plus the one-line export (compiler 02035fd0, effort 16): 3000 programs
equal (482 threw, the patch reached shader source in 1547, deleted-chunk throws 302). Two ways to make it fail, both
caught: patching only upstream's object (`ONLY_UP=1`), which fails at the first delete case; and a Program.lil
that caches `colorspace_pars_fragment` at module load, which fails at the first colorspace case.

On main the test skips until `test/webgl/entry.lil` has `progNew` and this export. **Webgl lane, when you land
Program.lil, add this to `test/webgl/entry.lil`:**

```
import { ShaderChunk } from "../../src/renderers/shaders/ShaderChunk.lil";
export JsValue progChunks() { return ShaderChunk as JsValue; }
```

Exporting the object keeps it observable in the internal build the same way the public `ShaderChunk` export
does in `dist`, so the test covers what users can patch.

## Round 14: slice size re-measured, white/black `Color` constants

`scripts/gen/measure-shaders-slice.mjs` (new) repeats the round-6 method as a script: the slice entry and the
deps-only entry on both sides, upstream with its rollup `glsl()` transform through esbuild, Terser and Oxc,
LilScript through the root `lilscript.toml` (effort 16, compiler 02035fd0). It also writes a measurement-only
"tl" variant (string literals with a newline as template literals, compiler issue 1) and checks that its
ShaderChunk equals upstream's build. The upstream rows match round 6 byte for byte.

| Build (slice only, raw / gz / br) | round 6 | round 14, before | round 14, Color edit |
| --- | --- | --- | --- |
| Oxc | 159,098 / 28,638 / 24,044 | 159,098 / 28,638 / 24,044 | same |
| LilScript | 166,873 / 29,269 / 24,216 | 167,883 / 29,316 / 24,194 | 169,609 / 29,348 / 24,289 |
| LilScript, tl | 158,679 / 28,955 / 24,023 | 159,689 / 28,945 / 24,120 | 161,415 / 28,980 / 24,189 |

- The compiler again emits the chunk table pooled, `wc("k1|k2|…","v1~v2~…")` (round 6 saw a plain object
  literal). Rewritten into an object literal in the same output it is larger on every codec (+174 / +92 / +181),
  so the pooled form is the better one.
- GLSL bytes, once issue 1's quoting is fixed, are even with Oxc: 147,627 B of chunk literals (the 2,740 B key
  string excluded) vs Oxc's 147,767. The rest of the gap is code. One cause in this slice is core issue 7:
  `new Color(0xffffff, undefined, undefined)` is emitted as `new Eb(16777215,void 0,void 0)`.
- Change: the 11 white and black constants in UniformsLib/ShaderLib are now `new Color(1, 1, 1)` /
  `new Color(0, 0, 0)`. The values are the same (setHex → SRGBToLinear(1) = 1 and SRGBToLinear(0) = 0 exactly,
  and ColorManagement is in its default state at module load) and construction skips setHex.
  `0x111111` (phong specular) stays as a hex constant because its linear value is not a short literal. Full public dist:
  539,394 / 136,643 / 111,580 → 539,241 / 136,618 / 111,507 (−153 / −25 / −73). In the small slice app the same
  edit makes the compiler inline `newMatrix3()` at all 34 call sites (+1,726 raw), which is filed as shaders
  compiler issue 5. Kept because the public package gets smaller; the slice app is a proxy.
- Speed after the change (`benchmarks/run.mjs uniforms --runs 9`, ratio threelil / upstream): clone physical-shaped
  0.915, basic-shaped 0.896, merge 0.890, own ShaderLib.physical 0.886, own ShaderLib.lambert 0.880.
- npm test: same pass/fail list as upstream; ShaderChunk 141 equal; ShaderLib/UniformsLib 1442 graph lines equal;
  UniformsUtils, internals and closed world equal. ShaderChunk-program now runs on main (webgl landed Program.lil
  and `progChunks`, 80288ab): 1000 patched programs, 29,814 lines identical (159 threw, patch reached the source in
  501, deleted-chunk throws 100). Dist after rebasing onto geometry round 6: 546,403 / 138,897 / 113,415.

## Round 15: `Array.isArray` through the `JsValue.isArray()` intrinsic

The slice script re-run at compiler 02035fd0 gives round 14's numbers again (LilScript slice 169,609 / 29,348 /
24,289 vs Oxc 159,098 / 28,638 / 24,044). Most of the slice app's code gap is compiler issue 5 (34 inlined
`new l(void 0 ×9)`, ~1.7 kB raw); the full dist emits `{value:p()}` at those sites. Reading the UniformsUtils output
of the full dist against Oxc's left two avoidable costs:

- `rc=Object.getPrototypeOf([]).constructor` and `rc.isArray(b)`: replaced by `property.isArray()`, the zero-argument
  `JsValue` intrinsic, which emits `Array.isArray(b)`. The host.lil `Object` import goes too. Full dist
  546,403 / 138,897 / 113,415 → 546,278 / 138,880 / 113,399 (−125 / −17 / −16). Same call as upstream
  (`Array.isArray`, looked up per call as upstream does).
- `!!` on the nine operands of `isThreeObject` (18 B raw): filed as shaders compiler issue 6; no source change
  (an `any`-returning helper would need `JsValue` `&&`/`||`, which the language does not have).
- Speed after the change (`benchmarks/run.mjs uniforms --runs 9`, threelil / upstream): 0.901 / 0.916 / 0.889 /
  0.899 / 0.904 (round 14: 0.915 / 0.896 / 0.890 / 0.886 / 0.880; run-to-run noise of ±0.02).
- npm test: upstream 1331/1334, same list; ShaderChunk 141 equal, ShaderLib/UniformsLib 1442 lines, UniformsUtils
  3000, internals 4000, closed world 3000 + warn path, ShaderChunk-program 1000 programs: all equal.
- After rebasing onto materials round 5 (2c9593d) the same edit measures 545,301 / 138,999 / 113,394 → 545,690 /
  138,986 / 113,367 (**+389 raw** / −13 / −27) against a same-tree rebuild (main's committed dist is byte-identical
  to it). With short identifiers normalized, the code still shrinks as before (the `_Array` binding and `$x.isArray`
  → `Array.isArray`), but the compiler's size search now emits the 141-key ShaderChunk key string plain
  (`"alphahash_fragment|alphahash_pars_fragment|…"`, 2,744 B) instead of prefix-delta encoded (`"0alphahash_fragment~9_pars_fragment~…"`,
  2,173 B) and packs the Color names table differently. That is materials compiler issue 8 (size search flips
  literal-table encodings on unrelated edits); kept, since gzip and brotli shrink and the source change is the
  smaller code either way.

## Round 16: isThreeObject without `!!` (compiler issue 6): measured, not landed

Tried two source shapes that drop the nine `!!` in `Io=a=>!!a&&(!!a.isColor||…)`. Neither wins gzip and Brotli,
so `UniformsUtils.lil` stays as in round 15.
- A: `JsValue isThreeObject(p) { return p && (p.isColor || …); }`, `.truthy()` at the two `if`s; emits upstream's
  `a&&(a.isColor||…)` (−18 B). Full dist: on b37acaa −129/+5/+5; on e0f7b9a −124/+55/−32; on 852ec79
  +1,658/+84/+42. Each time the size search took another path in other lanes' code; on 852ec79 it inlined the
  accessor-define helper `c` at every getter/setter site (Euler, Quaternion, …). Direct effect (main's dist with
  only the `Io` text replaced): −18/0/+62.
- B: `bool isThreeObject(p) { return (p && (p.isColor || …)).truthy(); }`; emits `!!(a&&(…))`. On 852ec79 a
  one-line diff: 550,716/140,555/114,802 → 550,702/140,559/114,828 (−14/+4/+26).
- Brotli noise on this dist: removing one `!!` (2 B) from `Io` moves Brotli by −48…+120 depending on which operand;
  changing one letter's case in a warn string +65. Gzip moves +2…+5 for the same edits (`!!a.is` repeats match
  elsewhere). Brotli deltas under ~150 B from a small edit are not a signal, and issue 6's payoff here is raw only
  (−18 B). Issue 6 stays open as a raw-size item.
- Infra size breakdown (2c9593d) for this slice vs Rolldown+Oxc: ShaderChunk +7,923/+209/+96 (issue 1 escapes),
  UniformsUtils +106/+82/+67, ShaderLib −391/+30/+41, UniformsLib −345/−27/−24; lane total 167,324/28,917/24,228
  vs 160,202/28,680/24,073.
- Speed with shape A (`benchmarks/run.mjs uniforms --runs 9`): 0.897/0.939/0.892/0.887/0.917, same as round 15.

## Round 17: re-measure on main 1b9c1e5…dfcbb22; size-breakdown attribution fix

No `src` change. Compiler still 02035fd0-era binary; the compiler lane has issue 1 (template literals for strings
with `\n`/`\t`, `js_string.rs` `template_shorter`) in progress, uncommitted and unbuilt at 22:15.
- Fresh build of main = committed dist: 559,338/143,458/117,674.
- The ShaderChunk key table is prefix-delta again (`fy("0alphahash_fragment~9_pars_fragment~…")`): the round-15
  plain-key flip (materials issue 8) is gone on this tree.
- Slice script (`scripts/gen/measure-shaders-slice.mjs`): LilScript 167,406/29,340/24,221 vs Oxc
  159,098/28,638/24,044; with template literals (issue 1 counterfactual) 159,212/28,974/24,060, i.e. after issue 1
  the slice is +114/+336/+16 vs Oxc. Issue 5 no longer reproduces in the slice app (31 `m()` sites, no inlined
  `new l(void 0×9)`). One `new Color(1118481,void 0,void 0)` (ShaderLib phong `specular`) is core issue 7 padding.
- `scripts/infra/size-breakdown.mjs` only parsed `wc("k|k|…")` tables, so the prefix-delta ShaderChunk table
  (158 KB) was carried to the preceding mapped file, `src/audio/AudioAnalyser.js` (158,331 B vs 384), and the
  shaders lane showed 8,712 B. Fixed (small, additive: decode `0key~9suffix~…` keys before the owner lookup).
  Breakdown at dfcbb22 vs Rolldown+Oxc: ShaderChunk 158,007/27,051/22,624 vs 150,651/26,843/22,439
  (+7,356/+208/+185, issue 1), ShaderLib −391/+32/+32, UniformsLib −345/−25/−27, UniformsUtils +68/+50/+43; lane
  166,719/28,882/24,249 vs 160,202/28,683/24,105. AudioAnalyser back to 324 vs 384.
- UniformsUtils' row includes carried bytes: the dist text of `Io`…`Lo` plus `Mo={clone:Jo,merge:Ko}` is 747 B
  for four functions without `getUnlitUniformColorSpace` (in UnlitColorSpace.lil). Its only known excess is
  issue 6 (`!!` ×9, 18 B).
- Speed (`benchmarks/run.mjs uniforms`, load ~12): --runs 9 0.94/1.013/0.844/0.829/0.91; --runs 15
  0.921/0.84/0.896/0.926/0.946. The 1.013 was load noise; all rows faster than upstream.

## Round 18: compiler issue 1 (template literals) measured on the compiler-lane binary

No `src` change. `~/lilscript` main (02035fd0 binary, 19:04) still lacks e07d89fd, so this round used the
compiler lane's binary (`~/lilscript-lanes/threelil-compiler/target/release/lilscript`, 22:20, tree = e07d89fd, which
also carries 82a6b587, published-method de-hoisting). Committed dist stays on the main binary.
- Slice script, same tree on both binaries (slice = slice+deps − deps):
  | | slice+deps | deps | slice |
  | --- | --- | --- | --- |
  | Oxc | 188,033 / 37,518 / 31,625 | 28,935 / 8,880 / 7,581 | 159,098 / 28,638 / 24,044 |
  | lilscript 02035fd0 | 209,982 / 43,415 / 35,611 | 42,632 / 14,075 / 11,413 | 167,350 / 29,340 / 24,198 |
  | 02035fd0 + tl rewrite | 201,788 / 43,050 / 35,457 | 42,632 / 14,075 / 11,413 | 159,156 / 28,975 / 24,044 |
  | lilscript e07d89fd | 204,730 / 42,175 / 34,770 | 43,139 / 13,276 / 10,779 | 161,591 / 28,899 / 23,991 |
  The template literal is byte-identical to the counterfactual (147,627 B, 0 escapes). The +2,942 raw over the
  counterfactual is all code outside the table: published methods moved back into class bodies (82a6b587:
  `setFromEuler`, `set`, `copy`… inlined where `return M(this,…)` shells were), more expression-statement ternaries
  printed as `if/else` (else 103 → 132, `?` 110 → 81 in slice+deps), and the 141 ShaderChunk keys plain
  (`"…|meshbasic_vert|…"`) instead of prefix-delta again (materials issue 8 flip, ~570 B). gzip/Brotli are better
  than the counterfactual (−76/−53). The slice now beats Oxc on Brotli (−53), loses raw +2,493 / gzip +261.
- One string with `"` went from single quotes to `\"` escapes (+2 B, `enhanceLogMessage` in utils.lil); a minimal
  repro (same statement shape) keeps single quotes on both binaries, so it is a size-search pick under the brotli
  objective, not filed.
- Infra size breakdown (maps build 551,649/139,976/114,840), shaders lane vs Rolldown+Oxc: **159,088 / 28,540 /
  24,004 vs 160,202 / 28,683 / 24,105 (−1,114 / −143 / −101): the lane wins all three codecs.** ShaderChunk
  150,380/26,692/22,377 vs 150,651/26,843/22,439 (−271/−151/−62); ShaderLib 4,854/1,025/950 vs 5,247/990/901
  (−393/+35/+49; its text matches upstream's shape, the one extra is core issue 7's `new Uf(1118481,void 0,void 0)`);
  UniformsLib 3,038/737/659 vs 3,385/762/686; UniformsUtils 816/440/396 vs 748/388/352 (carried bytes + issue 6).
- Full dist on e07d89fd vs the committed (02035fd0) dist of the same tree: 556,134/142,620/117,062 →
  554,125/139,634/114,434 (−2,009/−2,986/−2,628). The table saves ~8.2 KB raw; 82a6b587's method placement
  gives back ~6 KB raw across lanes while shrinking gzip/Brotli.

## Round 19: open compiler issues re-checked by script; ShaderLib residual explained

No `src` or dist change. `~/lilscript` is at 62a4d082 (site commit) with the 02035fd0-era binary (19:04): it still
lacks e07d89fd, so the committed dist keeps the double-quoted ShaderChunk table (issue 1).
- New `scripts/gen/check-shaders-issues.mjs [compiler …]`: builds the minimal repros of issues 1, 3, 4 and 6 with
  the root `lilscript.toml` options (effort 16, through the compiler lock) on each binary (default: `~/lilscript`
  and the compiler lane's worktree) and checks the emitted JS (template literal present; unread strings gone;
  the variadic repro runs and prints `x 0`; no `!!`). Exit 1 while any is open. Today:
  | issue | ~/lilscript (02035fd0 binary) | compiler lane (e07d89fd + uncommitted src, 23:16) |
  | --- | --- | --- |
  | 1 template literals | open | fixed |
  | 3 nested shape pruning | open (142 B, all four strings) | open |
  | 4 variadic miscompile | open (`TypeError: b.shift is not a function`) | open |
  | 6 `!!` in bool helper | open (3× in the repro) | open |
- ShaderLib's gzip/Brotli "loss" in the round-18 breakdown (4,854/1,025/950 vs Rolldown 5,247/990/901) is carried
  bytes: the threelil fragment ends with 63 B of the next bindings (`Hr=,Ir=class Raycaster{constructor(a,b,c=0,d){…`).
  Without them ShaderLib is 4,791/975/892, smaller than Rolldown's on every codec. Against Rolldown's text with its
  `/*@__PURE__*/` comments removed (4,659/958/873) it is +132/+17/+19, of which +52/+9/+9 is the constructor
  spellings (`new Uf(0,0,0)` ×9 for upstream's `new Color(0)`, `new Uf(1118481,void 0,void 0)` (core issue 7),
  `new M(0,0)` for `new Vector2()`); the rest is two-letter table names (`Er.`/`Fr.` vs `Q.`/`$.`, ~150 references)
  and `standard` hoisted to a binding for `physical`. `new Color(0)` in the source would emit
  `new Uf(0,void 0,void 0)` today (core issue 7), so the source stays.
- UniformsUtils' residual (816/440/396 vs 748/388/352) is the same kind: the fragment includes carried pieces of
  ShaderMaterial and the next helper (`ck=class ShaderMaterial extends Pj{constructor(a){super();let b=`,
  `Dk=(a,c,d)=>{`), plus issue 6's nine `!!`. No source shape left to try in this slice until issues 6/7 land.
- Next: when `~/lilscript` main has e07d89fd, rebuild the dist and close issue 1; run the checker after every
  compiler update.

## Round 20: re-measure on main 73e1311; ShaderChunk key encoding is the Brotli objective's pick

No `src` or dist change. Both compiler binaries are unchanged since round 19 (`~/lilscript` 62a4d082 with the
19:04 binary; compiler lane e07d89fd + dirty src, 23:16). `check-shaders-issues.mjs`: issues 1/3/4/6 open on
`~/lilscript`; on the compiler lane 1 fixed, 3/4/6 open (same evidence as round 19).
- Fresh `npm run build` of 73e1311 is byte-identical to the committed `dist/three.module.js` (555,696 B; only the
  manifest's worktree paths differ).
- Breakdown (maps build 555,556/143,321/117,378 vs Rolldown 535,720/127,063/103,692), shaders lane
  167,307/28,886/24,248 vs 160,202/28,683/24,105 (+7,105/+203/+143, all of it issue 1 per round 18).
  ShaderChunk 158,574/27,053/22,562 vs 150,651/26,843/22,439; ShaderLib 4,869/1,024/944 vs 5,247/990/901;
  UniformsLib 3,054/736/658 vs 3,385/762/686; UniformsUtils 810/431/390 vs 748/388/352.
- ShaderChunk is +567 raw over round 17 because its key table is plain again
  (`wx("alphahash_fragment|alphahash_pars_fragment|…")`, materials issue 8). Measured on the 141 keys alone:
  plain 2,738/637/576, prefix-delta (`0key~9suffix`) 2,167/643/598. Prefix-delta is −571 raw but +6 gzip / +22
  Brotli, so the size search under `priority = "size-first"` (Brotli objective) is right to pick plain keys; not a
  regression and nothing to file.
- Next unchanged: when `~/lilscript` main has e07d89fd, rebuild, size-breakdown, npm test, close issue 1. Issue 4
  blocks UniformsUtils-closed; DFGLUTData waits on WebGLRenderer.

## Round 21: slice re-measured on the newer compiler-lane binary (23:37)

No `src` or dist change. `~/lilscript` is still 62a4d082 (no e07d89fd), so the committed dist keeps the
double-quoted ShaderChunk table. The compiler-lane binary was rebuilt at 23:37 (e07d89fd + more uncommitted src).
`check-shaders-issues.mjs`: `~/lilscript` 1/3/4/6 open; compiler lane 1 fixed, 3/4/6 open (same evidence as
round 19: 142 B kept, `b.shift is not a function`, 3× `!!`).

`measure-shaders-slice.mjs` (slice = slice+deps minus deps, all three codecs), same tree (c74e325):

| Build | slice (raw / gz / br) |
| --- | --- |
| Oxc | 159,098 / 28,638 / 24,044 |
| Terser | 167,303 / 28,956 / 24,221 |
| esbuild | 160,471 / 29,152 / 24,611 |
| lilscript, ~/lilscript binary | 170,087 / 29,391 / 24,291 |
| same + template-literal rewrite (tl) | 161,893 / 29,023 / 24,133 |
| lilscript, compiler-lane 23:37 binary | **159,203 / 28,893 / 23,958** |

- Compiler-lane binary vs round 18's e07d89fd measurement (161,591/28,899/23,991): −2,388 raw, −6 gz, −33 br,
  so most of the +2,942 B code overhead noted in round 18 is gone in the lane's uncommitted work. Against Oxc it is
  +105 raw, +255 gzip, **−86 Brotli** (the objective). The `tl` column equals the plain one on that binary
  (template literals already emitted).
- On the `~/lilscript` binary the slice is +2,737 raw over round 18 (plain ShaderChunk keys, round 20, plus other
  lanes' code in the slice's deps); the `tl` counterfactual still shows issue 1 as −8,194/−368/−158.
- Remaining gzip gap (+255) is in compiler output outside the GLSL table; Brotli already wins, so nothing to file
  until the binary lands on `~/lilscript` and the full-dist breakdown can attribute it.
- Next: when `~/lilscript` main has e07d89fd (and the lane's follow-ups), rebuild dist, size-breakdown, npm test,
  close issue 1.

## Round 22: the gzip residual is the table's position, not code (compiler issue 7)

No `src` or dist change. `~/lilscript` is still 62a4d082 (19:04 binary, no e07d89fd). The compiler lane's binary
was rebuilt at 23:57. `check-shaders-issues.mjs` shows the same results as round 21: `~/lilscript` 1/3/4/6 open;
compiler lane 1 fixed, 3/4/6 open.

`measure-shaders-slice.mjs` on the compiler lane's 23:57 binary (tree 02c2770) gives a slice of
161,984 / 28,974 / 24,095, against Oxc's 159,098 / 28,638 / 24,044 (+2,886 / +336 / +51). This is worse than
the 23:37 binary's 159,203 / 28,893 / 23,958 (+2,781 / +81 / +137), so Brotli loses again on this binary. The
lilscript deps entry is 42,279 / 13,180 / 10,701 against Oxc's 28,935 / 8,880 / 7,581, which is the math
classes, not this slice.

Attribution:
- The ShaderChunk data alone (all 141 chunks, standalone): the pooled table `M("k|k|…",`v~v~…`)` measures
  150,371 / 26,685 / 22,340. Upstream's object literal of template literals measures 150,648 / 26,839 / 22,443,
  and Oxc's shape (one var per chunk plus the key object) 151,844 / 27,386 / 22,912. The table wins on every codec.
- Code with the chunk literals blanked, minus deps: lilscript 11,621 / 1,999 / 1,894; Oxc 11,613 / 2,514 / 2,299.
  The code is not the gzip loss either.
- Placement is the loss. The table sits between code, at 36,891..187,259 of 204,263 in the slice app and
  372,864..531,426 of 555,696 in the dist, so gzip's 32 KB window cannot link the code on either side.
  `scripts/gen/measure-table-placement.mjs` moves only the two literals:
  - slice app, table at the end: −408 gzip, −76 Brotli. The slice then measures 28,566 gzip and 24,019 Brotli,
    so it beats Oxc's compressed sizes.
  - full dist, table at the end: −736 gzip but +138 Brotli. At the start: −537 gzip, +144 Brotli.
  Filed as compiler issue 7 (place pooled data per objective). A port-side source change cannot move it: the
  position follows module initialisation order, and ShaderChunk has to initialise before ShaderLib reads it.
- Next: run the checker and both measure scripts at round start. When `~/lilscript` has e07d89fd, rebuild the
  dist, run the breakdown and `npm test`, and close issue 1. Issue 7 waits on the compiler lane.

## Round 23: closed-world apps re-measured after core's pure-leaf split

No `src` or dist change. Compiler binaries are the same as round 22 (`~/lilscript` 62a4d082, 19:04; compiler lane
23:57), and `check-shaders-issues.mjs` gives the same results: `~/lilscript` 1/3/4/6 open; compiler lane 1 fixed,
3/4/6 open. The slice and placement numbers of round 22 therefore stand.

What did change is core: b4b2293 (pure-leaf ABI split, `utils.lil` without Matrix4) and a guard in `utils.lil`'s
`warn`/`error`, `raw.isArray() ? raw : [raw]`. The guard keeps compiler issue 4 from throwing in inlined calls. New
script `scripts/gen/measure-shaders-closed.mjs` builds three closed-world apps with `test/shaders/closed/lilscript.toml`
(effort 16, Brotli). It measures them against JS twins on upstream `src` (glsl() transform, esbuild bundle with tree
shaking, then each minifier). The apps return the strings and objects themselves, so no minifier can fold them.
Raw / gzip / brotli:

| App | LilScript | Oxc | esbuild | Terser |
| --- | --- | --- | --- | --- |
| a: `cloneUniforms` + `mergeUniforms` + `setConsoleFunction` | 1,134 / 574 / 521 | 4,443 / 1,827 / 1,567 | 4,545 / 1,939 / 1,650 | 1,141 / 601 / 538 |
| b: `ShaderChunk.common` | 2,713 / 1,029 / 936 | 150,690 / 26,865 / 22,483 | 151,933 / 27,392 / 23,015 | 2,699 / 1,025 / 934 |
| c: `ShaderLib.basic` (uniforms + both shaders) | 91,742 / 20,108 / 16,224 | 187,954 / 37,429 / 31,557 | 189,601 / 38,227 / 32,231 | 71,878 / 14,857 / 12,333 |

- **a wins every lane and codec.** It was 30,372 / 9,823 / 8,028 in round 12, when `utils.lil` still anchored
  Matrix4. The app is `test/shaders/closed`. `UniformsUtils-closed.diff.mjs` passes on it: 3000 sequences equal
  (1072 warned, 1406 threw), and the render-target warn path is equal. The inlined warn is correct now because of
  core's guard (`t=Array.isArray(l)?l:[l]`), not because the compiler fixed issue 4.
- **b loses to Terser by 14 / 4 / 2.** That is the template-literal gap (compiler issue 1, fixed on the compiler
  lane, not yet on `~/lilscript`), plus `let common=function(){return …}` against Terser's arrow (exported
  functions print as `function`, see round 20). Oxc and esbuild keep the whole 150 KB table: they cannot drop
  unread properties of the `ShaderChunk` object literal.
- **c loses to Terser by 19,864 / 5,251 / 3,891.** That is compiler issue 3. All 18 `ShaderLib` entries stay,
  with their 36 shader strings (40,550 B of literals) and the other entries' uniforms. The app reads only `basic`.
  Terser drops the unread properties of upstream's object literal. Against Oxc, Rolldown and esbuild, c is −51%
  raw and −49% Brotli.
- Next: the same waits as round 22 (e07d89fd on `~/lilscript`; issues 3, 4 and 7 on the compiler lane). Once issue 3
  lands, re-run `measure-shaders-closed.mjs`; c should then come in below Terser.

## Round 24: app c re-attributed. The loss to Terser is code plus one duplicated string pair, not issue 3

No `src` or dist change. Binaries are the same as round 23 (`~/lilscript` 62a4d082, 19:04; compiler lane 23:57,
neither newer), so the slice, placement and closed-world numbers stand. `measure-shaders-closed.mjs` now also
prints the GLSL literals left in each output (count / bytes as printed). That column corrects round 23:

| App | LilScript | Terser | GLSL lil | GLSL Terser |
| --- | --- | --- | --- | --- |
| c: `ShaderLib.basic` | 91,742 / 20,108 / 16,224 | 71,878 / 14,857 / 12,333 | 36 / 40,478 | 34 / 34,863 |

- **Terser keeps every entry too.** Its 34 GLSL strings are all 18 entries' shaders, because each entry's
  `mergeUniforms(...)` call is a side effect it cannot drop. Round 23 said Terser drops the unread properties;
  that was wrong. Issue 3 is a chance to beat Terser by roughly 30 KB of GLSL, not the cause of the loss. Both sides
  print the strings double-quoted with `\n`, so issue 1 plays no part here either.
- **GLSL +5,615 B is one duplicated pair.** `standard` and `physical` both read `ShaderChunk.meshphysical_vert` /
  `_frag` (1,275 + 4,340 B). LilScript prints both literals twice, once in each entry; Terser and the open-world
  dist print them once. Removing the second copy from the built file: −5,617 raw / −614 gzip / +26 Brotli. Gzip
  pays because the copies are 38 KB apart, beyond its window. Filed as compiler issue 8.
- **Code +14,247 B raw** (51,228 vs 36,981 with the long strings blanked) holds the whole compressed gap. LilScript
  keeps `Matrix4` (class body 7,575 B) and `Euler` (942 B) plus their module functions; Terser's output has neither
  (no `makeRotationFromQuaternion`, no `extractRotation`). They come in through `src/math/Vector3.lil`, which imports
  `Euler`, `Matrix3` and `Matrix4` (upstream Vector3.js imports only Quaternion), because the returned uniforms
  carry `Vector3`/`Color`/`Matrix3` values to JS and every escaping method stays. This belongs to the math owner
  (core lane): a note for its digest, not a shaders change.
- Variants tried for issue 3 (`.tmp` repros, effort 16, `~/lilscript` 19:04): per-entry module consts gathered
  into the `ShaderLibKeys` value, and positional `struct`s instead of shapes, both keep every entry. Only a value
  the app imports and reads directly is pruned. ShaderLib's public `ShaderLib.basic` shape needs the nested value,
  so there is no port-side fix. The counterfactual with the 18 entries as separate exported consts, read directly,
  is 63,066 / 17,262 / 14,308 raw / gzip / brotli: below Terser on raw. It still keeps `_standard` (its
  `mergeUniforms` call stays as a side effect) and prints basic's strings twice (issue 8 again).
- Next: the same waits (e07d89fd on `~/lilscript`; issues 3, 4, 7 and 8 on the compiler lane). After issue 8,
  re-run `measure-shaders-closed.mjs`: GLSL should be 34 / 34,863, as in Terser's output.

## Round 25: what keeps Matrix4 and Euler in app c (for the core lane), measured by counterfactual

No `src` or dist change. Binaries are the same as rounds 22–24 (`~/lilscript` 62a4d082, 19:04, still without
e07d89fd; compiler lane 23:57), so the slice, placement and closed-world numbers stand. Round 24 blamed
`Vector3.lil`'s imports. That was wrong: an acorn walk of app c's output (`lil-c/dist/out.js`, each top-level
binding, long strings excluded) shows that nothing reachable from the app references `Euler` or `Matrix4`. Two
anchors in core's math files keep them:

- **Euler** (`src/math/Euler.lil:176-190`): the top-level `defineAccessor(_eProto, "x"|"y"|"z"|"order")`,
  `_onChangeCallback` and `DEFAULT_ORDER` installs. They are the only references to the class in the output. This is
  the general issue materials filed (`docs/compiler-issues/materials.md` §3, top-level prototype installs anchor a
  class). Euler's `setFromQuaternion` then reaches `newMatrix4()`.
- **Matrix4** (`src/math/Matrix4.lil:20`): the eager scratch `Matrix4 _m1 = newMatrix4();`, emitted as `ma=ka()`.
  With Euler gone it is the only reference left. The file's header comment says "lazy _m1", but `_m1` has been eager
  since f9f8512. A minimal repro of the same shape (`.tmp/shaders-issues/9`: factory, scratch declared before the
  class, read only by the class's own method) is pruned on both binaries, so this is not a general compiler gap.
  The lazy form (`JsValue _m1 = null;` and `if (_m1 === null) _m1 = newMatrix4()` in `decompose`, as Euler.lil
  already does for `_matrix`) is the port-side fix.

Cumulative counterfactuals in this worktree (reverted, effort 16, `~/lilscript` 19:04,
`node scripts/gen/measure-shaders-closed.mjs c`). App c raw / gzip / brotli:

| Step | App c | Δ vs previous |
| --- | --- | --- |
| as landed (round 24) | 91,742 / 20,108 / 16,224 | |
| + drop the 21 leaf `export constructor` lines in `src/math` (three.lil has them all) | 91,478 / 20,145 / 16,198 | −264 / +37 / −26 |
| + Euler's installs moved into `initEulerABI()` | 88,809 / 19,517 / 15,702 | −2,669 / −628 / −496 |
| + lazy `_m1` in Matrix4.lil | **79,114 / 16,254 / 13,215** | −9,695 / −3,263 / −2,487 |
| Terser (best JS) | 71,878 / 14,857 / 12,333 | |

Total −12,628 / −3,854 / −3,009. What remains versus Terser is +7,236 / +1,397 / +882. Issue 8 (the duplicated
meshphysical pair, −5,617 / −614 / +26) accounts for most of the raw part. Moving Euler's accessors is not
behaviour-neutral in a closed-world app that uses `Euler` from JS, so that step needs core's call, or the compiler
fix from materials §3. The lazy `_m1` is neutral (one null check per `decompose`). Both files belong to core: this
is a note for core, not a shaders change. `measure-shaders-closed.mjs` now takes app names (`... c`) so one app can
be re-measured alone.

## Round 26: issue 8 in the checker; slice and app c on the compiler lane's 222fabff binary

No `src` or dist change. `~/lilscript` is still 62a4d082 (19:04 binary, no e07d89fd). The compiler lane's binary is
now 222fabff (01:15, a "wip" commit on top of e07d89fd, 82a6b587 and 937dec66).

- `check-shaders-issues.mjs` gains issue 8's repro (open when the 40-character string is printed more than once) and
  `--issues 1,8` to run a subset. Results: `~/lilscript` 1/3/4/6/8 open; compiler lane 1 fixed, 3/4/6/8 open.
- Slice (`measure-shaders-slice.mjs`, compiler lane 222fabff): 161,984 / 28,974 / 24,095 vs Oxc 159,098 / 28,638 /
  24,044. This is byte-for-byte round 22's 23:57 number, and the `tl` counterfactual equals the build (no
  double-quoted multi-line string is left). The open-world loss is still issue 7 (table placement).
- App c (`measure-shaders-closed.mjs c`, compiler lane 222fabff): 89,564 / 19,174 / 15,481, against 91,742 /
  20,108 / 16,224 on `~/lilscript` 19:04 (−2,178 / −934 / −743). GLSL kept: 36 strings / 38,510 B (was 40,478 B),
  so the gain is issue 1's template literals. Terser 71,878 / 14,857 / 12,333 is still ahead. The rest of the gap
  is core's Matrix4/Euler anchors (round 25, −12,628 / −3,854 / −3,009 counterfactual) and issue 8.
- Next: the same waits. When e07d89fd reaches `~/lilscript`: rebuild the dist, run the breakdown and `npm test`,
  close issue 1. Still waiting on issues 3/4/7/8 (compiler lane), core's lazy `_m1` and the Euler installs, and
  WebGLRenderer for the DFGLUTData verify.

## Round 27: UniformsUtils speed on main 35b579f (dist 22:27, after materials' Texture rework)

- Binaries unchanged since round 26 (~/lilscript 62a4d082 19:04; compiler lane 222fabff 01:16), WebGLRenderer.js
  still `todo`, so the slice, placement and closed-world numbers of rounds 22–26 stand; not re-run.
- cloneUniforms calls `clone()` on Color/Vector/Matrix/Texture values, and other lanes reworked those since round 9,
  so the speed check was re-run: `node benchmarks/run.mjs uniforms --runs 9`, two runs, load 8.6 → 7.1,
  ratio threelil / upstream:

  | workload | run 1 | run 2 | round 9 |
  | --- | --- | --- | --- |
  | clone physical-shaped ×100 | 0.925 | 0.905 | 0.841 |
  | clone basic-shaped ×1000 | 0.903 | 0.901 | 0.881 |
  | merge 4 groups ×300 | 0.891 | 0.893 | 0.958 |
  | clone own ShaderLib.physical ×100 | 0.896 | 0.904 | 0.902 |
  | clone own ShaderLib.lambert ×100 | 0.899 | 0.929 | 0.925 |

  All five are still faster than upstream (by 7–11%). The physical clone moved from 0.84 to about 0.91. It is
  within the noise of a loaded machine and nowhere near 1.0, so there is nothing to chase.

## Round 28: nothing to re-measure

- Same binaries as round 27: ~/lilscript is at 62a4d082 (built 19:04, still without e07d89fd). The compiler lane's
  binary is from 01:16 (its newest commit, eecdf9b0 "wip a6" at 01:30, is not built yet). WebGLRenderer.js is still
  `todo` (webgl lane at 6805088). Core's `Matrix4 _m1 = newMatrix4()` (src/math/Matrix4.lil:20) and Euler's
  top-level installs (src/math/Euler.lil:176-190) are unchanged.
- Main since round 27 only has animation-lane commits (AnimationUtils), which nothing in this slice imports, so the
  rounds 22–27 numbers stand.

## Round 29: nothing to re-measure

- Checked at 01:3x on 29 Nov: ~/lilscript still 62a4d082 (binary 19:04, no e07d89fd); compiler lane binary still
  01:16 (eecdf9b0 "wip a6" unbuilt). WebGLRenderer.js `todo`. Core's eager `_m1` (src/math/Matrix4.lil:20)
  unchanged. Main's src/dist commits since round 27 are the animation lane's only, so the rounds 22–27 numbers stand.
