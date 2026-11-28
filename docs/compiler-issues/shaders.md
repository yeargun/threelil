# Compiler issues met by the shaders lane

Status of 1, 3, 4, 6 on any binary: `node scripts/gen/check-shaders-issues.mjs [compiler …]` (builds the repros
below, exit 1 while any is open). Round 19 (28 Nov 23:40): 3, 4, 6 open on `~/lilscript` and on the compiler lane's
e07d89fd+ binary; 1 fixed only on the compiler lane's binary. Round 22 (29 Nov 00:30): unchanged on both (compiler lane 23:57); 7 filed (measure with `scripts/gen/measure-table-placement.mjs`).

## 1. Strings with newlines/tabs are emitted double-quoted; a template literal is 4.9% smaller raw (Oxc does it)

```lil
export string S = "#ifdef A\n\tx = 1;\n#endif";
```

is emitted as `"#ifdef A\n\tx = 1;\n#endif"`: two bytes per newline and tab. A template literal
(`` `#ifdef A
	x = 1;
#endif` ``) is valid for any string without `` ` ``, `${` or `\` (or with them escaped) and spells each newline and
tab as one byte. On the ShaderChunk table (141 GLSL strings, 147,485 chars, pooled by the compiler into one
`t("keys","v1~v2~…")` call): 22,644 B brotli as emitted, 22,433 B with the value list as a template literal
(−211 B, −0.93%); gzip moves the same way. Wanted: the emitter picks the shorter or better-compressing quoting
for long string literals.

Round 6 measurement (compiler 3cbdfd53, effort 16; the four public shader modules over their math deps, deps
subtracted, against upstream's glsl()-transformed src bundled by the comparison's lanes): the table is now emitted
as a plain object literal of 141 double-quoted strings. Oxc (and Rolldown) rewrite exactly these strings as
template literals with real newlines/tabs, which is why the slice loses today: threelil 166,873 / 29,269 / 24,216
(raw / gzip / brotli) vs Oxc 159,098 / 28,638 / 24,044. The same threelil output with its `\n`/`\t` strings
rewritten as template literals is 158,679 / 28,955 / 24,023 (−8,194 / −314 / −193): it then beats Oxc on raw and
brotli. In the full public bundle the gain is the same ~8.2 KB raw. No workaround in the port (a newline sigil plus a startup `replaceAll` wins only 78 B
and costs startup work).

**Fixed in lilscript e07d89fd** (compiler lane round 5), verified by this lane in round 18 with the compiler-lane
binary (`~/lilscript-lanes/threelil-compiler/target/release/lilscript`, built 22:20 from the e07d89fd tree; `~/lilscript`
main does not have it yet). The pooled ShaderChunk value list is now one template literal (147,627 B, no `\n`/`\t`
escapes, byte-identical to round 17's counterfactual rewrite). Infra breakdown, ShaderChunk vs Rolldown+Oxc:
150,380/26,692/22,377 vs 150,651/26,843/22,439 (was +7,356/+208/+185). Full dist 556,134/142,620/117,062 →
554,125/139,634/114,434. Keep this entry open until `~/lilscript` main carries e07d89fd and the committed dist is
rebuilt with it.

## 2. A second `extern` for `Array` conflicts (same as the port's issue 5 for `Math`)

`src/core/UniformsGroup.lil` declares `extern ArrayHost Array;`; declaring it again in
`src/renderers/shaders/UniformsUtils.lil` fails with "conflicting extern contracts for `Array`". Also
`x.isArray(y)` on a `JsValue` is refused ("function expects 0 to 0 arguments"), while `x["isArray"](y)` compiles.
Workaround: `JsValue _Array = Object.getPrototypeOf([] as JsValue).constructor;` and `_Array["isArray"](p)`, as
BufferAttribute does; the emitted call is `vk.isArray(b)`. The cleanup is a shared `Array` extern in `src/host.lil`
(core lane).

Round 9 (compiler d985d6ff): still a conflict when declared twice, but an extern binding **can be exported and
imported**: `extern ArrayHost Array; export { Array };` in one module and `import { Array } from "…"` in another
compiles to a bare `Array.isArray(x)` (scratch repro: two modules, `--dev`). So this needs no compiler change: the
core lane declares the `Array` extern once (host.lil or utils.lil) with `export { Array }`, UniformsGroup.lil imports
it, and every `_Array`-style workaround (BufferAttribute, BufferGeometry, Object3D, UniformsUtils, animation,
loaders, textures) imports it too. Dist today has 9 mangled `X=Object.getPrototypeOf([]).constructor` bindings
(plus animation's legitimate `ValueBufferType = Array`); a counterfactual on dist 18:29 that drops them and writes
`Array` at their 17 uses: 511,970 / 126,356 / 104,044 → 511,652 / 126,293 / 104,060 (**−318 raw / −63 gz / +16 br**).
Small, but it also removes glue the brief forbids.

Round 15 (compiler 02035fd0): for `isArray` alone no extern is needed. The zero-argument `JsValue` intrinsic
`p.isArray()` (src/primitive.rs `JsIsArray`) emits `Array.isArray(p)`; round 1's refusal was for the one-argument
spelling. UniformsUtils now uses it and drops its `_Array` binding: full dist 546,403 / 138,897 / 113,415 →
546,278 / 138,880 / 113,399 (−125 / −17 / −16). Other lanes' files whose `_Array` only serves `isArray`:
src/materials/Material.lil, src/animation/AnimationClip.lil, src/loaders/CompressedTextureLoader.lil (BufferAttribute
and AnimationUtils also use `_Array.from` / `_Array.prototype`, so they still need the shared extern).
After rebasing onto 2c9593d the same edit measures +389 / −13 / −27 against a same-tree rebuild because the size
search flips the ShaderChunk key-string encoding (materials issue 8); the code itself is smaller in both.

## 3. A nested shape value imported from another module is never pruned (closed world)

```lil
// m/nest.lil
shape E { data string v; data string w; }
shape K { data E a; data E b; }
export K lib = K{ a: E{ v: "AAAAAAAAAAAAAAAAAAAA", w: "BBBBBBBBBBBBBBBBBBBB" }, b: E{ v: "CCCCCCCCCCCCCCCCCCCC", w: "DDDDDDDDDDDDDDDDDDDD" } };
// app.lil
import { lib } from "./m/nest.lil";
extern JsValue console;
console.log(lib.b.v.length);
```

emits the whole literal, `let a={a:{v:"AAA…",w:"BBB…"},b:{v:"CCC…",w:"DDD…"}};console.log(a.b.v.length);` (compiler
d985d6ff, effort 16). The same declarations written in the entry module give `console.log(20);`, and a flat shape
imported from another module (`export C ch = C{p:"…",q:"…"}`, read `ch.q`) is pruned to the one string. With a
`JsValue` field in the inner shape the binding also keeps its name (`let lib=…`). Wanted: unread fields of nested
shape values are dropped across modules, as within the entry.

Cost: `ShaderLib` (18 `ShaderLibEntry` shapes in a `ShaderLibKeys` shape, round 7). A closed-world app reading
`ShaderLib.basic.vertexShader`/`fragmentShader` is 93,343 B raw today (all 18 entries, 32 shader strings, 39.7 KB of
GLSL kept); the same ShaderLib.lil pasted into the entry module is 54,234 B (2 strings kept): −39,109 B raw. Of the
54 KB left, ~40 KB are the math classes anchored at module level (Matrix4/Quaternion/Euler/Color, core lane).


Round 23 (29 Nov), `scripts/gen/measure-shaders-closed.mjs` app c (reads `ShaderLib.basic` only): LilScript
91,742 / 20,108 / 16,224, Terser 71,878 / 14,857 / 12,333, Oxc 187,954 / 37,429 / 31,557. All 18 entries and 36
shader strings (40,550 B of literals) stay. That is the whole loss to Terser (+19,864 / +5,251 / +3,891), because
Terser drops the unread properties of upstream's object literal.

Correction, round 24: Terser keeps all 18 entries too (34 GLSL strings, 34,863 B), because every entry's
`mergeUniforms` call is a side effect. So issue 3 is not what loses app c to Terser; that is code (Matrix4 and Euler
kept through `Vector3.lil`) plus issue 8 (the meshphysical pair printed twice). Fixing issue 3 would put app c about
30 KB of GLSL below Terser. Round-24 repros: per-entry consts gathered into the nested value, and positional `struct`s,
are not pruned either. Only a value the app imports and reads directly is.

## 4. Miscompile: an inlined call to an imported variadic binds the rest parameter to the bare argument

Compiler d985d6ff (main's `LILSCRIPT_REVISION` 3cbdfd53 too), the repo's `lilscript.toml` options, effort 16. Wrong
output, not a size issue.

```lil
// o/u.lil
extern JsValue console;
export void w(JsValue... rest) {
  JsValue p = rest as JsValue;
  console.log(p.shift(), p.length);
}
export void v(JsValue... params) {   // a spread call to w anywhere in w's module; v itself is never used
  w(...params);
}
```
```lil
// entry.lil
import { w } from "./o/u.lil";
w("x");
```

emits `(()=>{{let a="x";console.log(a.shift(),a.length)}})();`, which throws `TypeError: a.shift is not a function`.
Expected `let a=["x"]` (what the compiler emits when `v` is removed, or when `w` and its caller share a module).
The rest array is dropped only when all three hold: `w` is imported from another module, the call is inlined, and
`w`'s module has a spread call `w(...xs)`.

Where it bites: `src/utils.lil` has exactly that shape (`warnOnce(...params)` calls `warn(...params)`). Any
closed-world app in which the compiler inlines a `warn("…")`/`error("…")` call throws instead of warning. Today
it shows up once `utils.lil` stops anchoring Matrix4 (shaders round 11): `cloneUniforms` on a render-target
texture throws `e.shift is not a function` where upstream warns
`THREE.UniformsUtils: Textures of render targets cannot be cloned…`. The public `dist/three.module.js` is not
affected (exported `warn` is not inlined; checked: no inlined `"THREE."+x.shift()` copies). No workaround in
the port.

Regression guard (shaders round 12): `test/differential/UniformsUtils-closed.diff.mjs` builds the closed-world app
`test/shaders/closed` (cloneUniforms/mergeUniforms called from LilScript) and compares it with upstream, render-target
textures included. On main it passes. With round 11's `utils.lil` counterfactual applied, it fails (the app emits
`let i="THREE."+a.shift()`), so the compiler fix can be checked by running it on that counterfactual.


Round 23 (29 Nov): core's b4b2293 guards `warn`/`error` in `src/utils.lil` with `raw.isArray() ? raw : [raw]`.
Inlined calls therefore no longer throw: `test/shaders/closed` emits `t=Array.isArray(l)?l:[l]` and its
differential passes. The guard is a workaround (≈25 B per inlined call site). It is also wrong for an inlined call
that passes one array argument. No LilScript caller does that today, and JS callers go through the exported,
non-inlined `warn`. The minimal repro above still fails on both binaries (`check-shaders-issues.mjs`). When the
compiler fixes it, the guard can go.

## 5. A shared 9-argument factory gets inlined at every call site after an unrelated edit (size, closed world)

Compiler 02035fd0, root `lilscript.toml`, effort 16. Repro: `node scripts/gen/measure-shaders-slice.mjs`
(entry = ShaderChunk, UniformsLib, ShaderLib, UniformsUtils + Color/Vector2/Vector3/Matrix3/ColorManagement).
UniformsLib calls `newMatrix3()` 34 times. At b5e8b56 the output keeps one helper and emits
`{value:m()}` at each site. After changing the 11 `new Color(0xffffff|0x000000, undefined, undefined)` in
UniformsLib/ShaderLib to `new Color(1, 1, 1)` / `new Color(0, 0, 0)` (shaders round 14), the same app inlines the
helper 34 times as `new l(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)` (66 B each instead of 3):
slice 167,883 / 29,316 / 24,194 → 169,609 / 29,348 / 24,289 (raw / gz / br), although the Color edit itself saves
~200 raw. The full public `dist/three.module.js` does not flip (2 such `new` calls before and after) and gets
smaller: 539,394 / 136,643 / 111,580 → 539,241 / 136,618 / 111,507.

Expected: inlining a call whose body is larger than the call (here a 9-argument `new` with `void 0` padding,
compiler issue 7 of the core lane) is never chosen when the callee stays shared, whatever else changed in the
module. The `void 0` padding itself is core issue 7 (optional parameters without defaults).

## 6. A `bool` helper whose every caller is a condition keeps `!!` on each operand (size)

Compiler 02035fd0, effort 16. `bool isThreeObject(JsValue p) { return p.truthy() && (p.isColor.truthy() || … ); }`
(UniformsUtils.lil, 8 flags) is called only as `if (isThreeObject(x))`. The dist emits
`Io=a=>!!a&&(!!a.isColor||!!a.isMatrix3||…||!!a.isQuaternion)`: nine `!!` (18 B raw) that the callers never
observe, since each call sits in a boolean context. Oxc keeps upstream's `e&&(e.isColor||…)`. Expected: when a
non-exported `bool` function is only used in conditions (or its result only reaches `if`/`&&`/`||`/`!`), the
coercions inside its return expression are dropped. Cost here 18 B raw; the pattern (truthy flags folded into a
`bool` helper) recurs in other lanes' `isX` checks.

Round 16: two source workarounds measured (docs/design/shaders.md round 16); the direct effect is −18 B raw and
0 gzip, with Brotli inside its ±150 B noise, and the size search's path flips cost more than that (up to
+1,658 raw), so none landed. Payoff when fixed: raw only.

## 7. The pooled ShaderChunk table sits in the middle of the code, which splits gzip's 32 KB window (size, gzip)

Filed round 22 (29 Nov). Not a source-shape problem: the slice writes ShaderChunk as plain `const` data and the
compiler pools the 141 GLSL strings into one `t("keys", "v1~v2~…")` call. That call lands where ShaderChunk's
module initialises, between code. In the full dist it starts at offset 372,864 of 555,696 and spans 158,562 B. In
the slice app it starts at 36,891 and spans 150,368 B. Gzip back-references reach only 32 KB, so the code after the
table cannot match the code before it. Brotli (`lgwin` 24) reaches across, so it is barely affected.

Repro and measurement: `node scripts/gen/measure-table-placement.mjs [file.js …]`. The script moves the key and
value literals into `var $K=…,$T=…;` at the start or the end of the file, measures again, and checks that the
moved file's ShaderChunk equals upstream's.

| File (binary) | as built (raw / gz / br) | table at start | table at end |
| --- | --- | --- | --- |
| dist/three.module.js (~/lilscript 19:04) | 555,696 / 142,378 / 116,912 | +16 / −537 / +144 | +16 / −736 / +138 |
| slice app (compiler lane 23:57) | 204,263 / 42,154 / 34,796 | +16 / −329 / +38 | +16 / −408 / −76 |

With the table at the end, the slice beats Oxc on all three codecs' compressed sizes: slice 161,984+16 /
28,566 / 24,019 vs 159,098 / 28,638 / 24,044. The raw +2,902 is code that is only in the LilScript output, not
the table. On the full dist, moving the table is a codec trade-off: −736 gzip, +138 Brotli. Wanted: the emitter
places large data-only initialisers (pooled string tables) per objective. For example, it could hoist them to one
end of the output, or try both positions in the size search and keep the one that wins under the build's
objective. Brotli is the objective today, so on the dist it would keep the current position unless the search
weighs gzip too. The brief asks to win all three codecs, so the gzip number is the reason to file this.

## 8. A string read from a shared constant is printed once per reader in a kept value (size, raw and gzip)

Filed round 24 (29 Nov). Repro (effort 16, `test/shaders/closed/lilscript.toml`, `~/lilscript` 62a4d082):

```lil
// m/nest.lil
shape T { data string x; data string y; }
export T tab = T{ x: "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX", y: "YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY" };
shape E { data JsValue u; data string v; }
shape K { data E a; data E b; data E c; }
export K lib = K{ a: E{ u: object{ k: 1 }, v: tab.y }, b: E{ u: object{ k: 2 }, v: tab.x }, c: E{ u: object{ k: 3 }, v: tab.x } };
// entry.lil
import { lib } from "./m/nest.lil";
export JsValue ua() { return lib.a.u; }
export string va() { return lib.a.v; }
```

emits `b={a:{…,v:"YYY…"},b:{u:{k:2},v:"XXX…"},c:{u:{k:3},v:"XXX…"}}`: `tab.x` is printed twice. (`b` and `c`
stay unread here because of issue 3.) With two flat exported values instead of `K`, the compiler binds the
string once (`let c="XXX…"`) and both values use `c`. Wanted: a folded string constant read in more than one
place is printed once, bound to a name, when that is shorter, as it already does for flat values.

Cost: closed-world app c of `scripts/gen/measure-shaders-closed.mjs` (`ShaderLib.basic`). `ShaderLib.standard` and
`.physical` both read `ShaderChunk.meshphysical_vert`/`_frag` (1,275 + 4,340 B), and the output prints the pair
twice. Removing the second copy from the built file: −5,617 raw / −614 gzip / +26 Brotli. The copies are 38 KB
apart, beyond gzip's window. With the entries as separate exported consts (the issue 3 counterfactual), basic's own
pair is printed twice as well: once in the kept entry, once in the getter that returns it. The open-world dist is
not affected: there the pooled table holds each chunk once.

Round 26: the repro is in `scripts/gen/check-shaders-issues.mjs --issues 8`. Still open on `~/lilscript` 62a4d082
and on the compiler lane's 222fabff (the X string is printed twice).
