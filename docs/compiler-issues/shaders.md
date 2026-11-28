# Compiler issues met by the shaders lane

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

## 2. A second `extern` for `Array` conflicts (same as the port's issue 5 for `Math`)

`src/core/UniformsGroup.lil` declares `extern ArrayHost Array;`; declaring it again in
`src/renderers/shaders/UniformsUtils.lil` fails with "conflicting extern contracts for `Array`". Also
`x.isArray(y)` on a `JsValue` is refused ("function expects 0 to 0 arguments"), while `x["isArray"](y)` compiles.
Workaround: `JsValue _Array = Object.getPrototypeOf([] as JsValue).constructor;` and `_Array["isArray"](p)`, as
BufferAttribute does; the emitted call is `vk.isArray(b)`. The cleanup is a shared `Array` extern in `src/host.lil`
(core lane).
