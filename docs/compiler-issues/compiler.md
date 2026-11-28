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

## Round 2, lilscript `02035fd0`

- **16: `super.method(...)` in a derived class.** In any method or `init` of a derived class, `super.f(a)` calls the
  base class's implementation of `f` on `this`. It looks from the direct base up the chain and does not dispatch, so
  an `override` can reach the method it replaces, including from an arrow inside the method. In JavaScript it is the
  base's shared function called with `this`, the same as an inherited call; no prototype read happens at the call
  site. A JS subclass's own `super.f` still reaches the LilScript override. As with static dispatch elsewhere (issue
  3), a JS patch of the base's prototype method is not seen. `super` works only as such a receiver: not as a value,
  a field read or a method value.
  Workaround sites: drop `JsValue _base = (X as JsValue).prototype;` and change `_base.m.call(this [as JsValue],
  args)` to `super.m(args)` in `src/core/InstancedBufferAttribute.lil` (copy, toJSON),
  `src/core/InstancedBufferGeometry.lil` (copy, toJSON) and `src/core/InstancedInterleavedBuffer.lil` (copy, clone,
  toJSON). Other `.prototype` reads (`Camera.lil:74`, `BufferGeometry.lil:54`, the animation tracks) are issue 12,
  which is still open.
  Measured: threelil at 0cdfabd7 builds byte-identical with the old and new compiler (Brotli 104,001 B). The new
  syntax changes no existing output.
