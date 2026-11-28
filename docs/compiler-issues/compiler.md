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

## Round 4, lilscript `82a6b587`

- **P0: published-class methods are no longer hoisted behind forwarding stubs.** A published class's method whose
  body other LilScript code also calls used to be a top-level function with a stub in the class,
  `dot(a){return Xy(this,a)}`, and every internal call was `Xy(v,w)`. Now the body is the prototype method itself,
  with `this`, and each internal call is a member call on its receiver, `v.dot(w)`. The compiler does this when
  every class that extends the owner is a published LilScript class, none overrides the method, and no `super.m(...)`
  reaches it. A body that a descendant overrides (for example `Object3D.updateWorldMatrix`) or that a `super` call
  reaches stays shared behind its stub, so the override and `super` keep their meaning. Inside such bodies, calls to
  de-hoisted methods are member calls too (`b.copy(c)` instead of `we(b,c)`).
  - Contract change (`docs/language-v0.1.md`): whether a LilScript call of a published method sees a JavaScript
    subclass override or a prototype patch is now **unspecified**. Inlined and static calls do not see it; member
    calls do. Code that needs the override must use `JS.invoke`, and the issue-3 workaround sites stay as they are.
  - Measured on threelil at 48f2a32 (Brotli objective, effort 16), same source:
    - Brotli 113,415 → 111,069 B (−2,346, −2.07%).
    - Gzip 137,943 → 135,368 B.
    - Raw 546,403 → 549,971 B (+3,568, because member calls spell out method names).
    - `npm test` (upstream tests and all differentials) is green.
    - Math benchmarks moved toward upstream. Vector3 add/scale/dot went from 1.135× to 0.993×; applyMatrix4/normalize
      from 1.496× to 1.222×; Box3 from 1.088× to 0.934×; Ray from 1.072× to 0.977×.
    - object3d timings were too noisy on a loaded machine to call.
    - The other ports: mobxlil is byte-identical, and playcanvaslil is −637 B Brotli.
  - Issue 4's var/let half (top-level `let` instead of `var`/`function`) is still open.

## Round 5, lilscript `e07d89fd`

- **shaders #1 fixed: strings with newlines or tabs print as template literals.** A string literal that holds a
  newline or tab prints between backticks wherever that is shorter. Inside the backticks a newline or tab is one raw
  byte instead of a two-byte escape, and the delimiter quote needs no escape. A backtick and the `{` of `${` cost one
  byte each, `\r` stays escaped, and a tie keeps `"`. Strings without a newline or tab keep the quote family's choice.
  Authored templates also print their newlines and tabs raw. No port change is needed: `ShaderChunk`/`ShaderLib`
  strings pick this up as they are.
  - Measured on threelil fb2e0de, same source (Brotli objective, effort 16): dist raw 554,512 → 546,808 (−7,704),
    gzip 138,340 → 138,058 (−282), Brotli 112,499 → 112,336 (−163). `npm test` (upstream tests and all
    differentials) is green.
  - The other ports: mobxlil is byte-identical, and playcanvaslil's two shader-processing files are 15–21 B smaller
    on gzip and Brotli.
