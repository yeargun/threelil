# Fixed by the compiler lane

What the compiler lane has fixed, by issue, with the LilScript revision that carries the fix. The issue text stays in
`docs/compiler-issues.md` and `docs/compiler-issues/*.md`; this file says what is now possible and which
workarounds can go.

## Round 1, lilscript `d985d6ff`

- **11 and A2 (first item): conditional expression `c ? a : b`.** It is right-associative, binds looser than `??`
  and `||`, and is the same value as `if (c) a else b`. `v is string ? 1 : 2` and `x as T ? a : b` read as
  conditionals. As a statement, wrap assignments in parentheses: `ready ? (x = 1) : (y = 2);`. Without them,
  `c ? y = 1 : …` reads as a declaration of `y` with type `c?`. Workaround sites can go back to `?:`. The 22
  `if (…) {…} else {…}` expression sites and the block forms in the animation lane are the candidates.
- **15 (first half): unary `~`.** `~x` is the bitwise complement of an `int`, the same value as `x ^ -1`, and is
  printed as `~x`. Workaround sites: `src/core/Layers.lil:28`, `src/extras/DataUtils.lil:65` and
  `src/renderers/webgl/RenderLists.lil:384` (`x ^ -1`). The output is the same whichever spelling the source uses.
  The `Array.isArray` half of 15 is still open.

Measured on threelil at 605d321, same source, effort 16, Brotli: old 74,488 B and new 74,596 B (raw −595). The
two `~` sites save 2 B in the seed. After that, the level-12 walk rejects private-property mangling (+15 B, where
it was −63 B before) and ends on a different table and inlining path. This is the path-dependence of issue 14,
not the cost of `~`. On mobxlil the same change is −196 B Brotli. Monaco and PlayCanvas are byte-identical.
