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
