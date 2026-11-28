# Shaders lane: `src/renderers/shaders`

ShaderChunk, ShaderLib, UniformsLib, UniformsUtils, DFGLUTData. Decisions with their measurements, newest first.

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
