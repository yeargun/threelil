# Compiler issues met by the core lane

Measured on node 26.13.0 with the load average near 35. Numbers are the minimum over 12-14 fresh child processes, the
two sides alternating (see `docs/design/core.md`, "How to measure").

1. **Published methods still forward to outlined module functions in the `~/lilscript` release binary.**
   The fix exists (compiler lane P0, lilscript `82a6b587`, `docs/compiler-issues/compiler.md` Round 4), but
   `~/lilscript/target/release/lilscript` (built 28 Nov 19:04, `~/lilscript` HEAD 62a4d082) predates it, so
   `dist/three.module.js` at c5e5a25 still has, for plain source like
   `Vector3 add(Vector3 v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }`:
   ```js
   add(a){return Tf(this,a)}      // Tf=(a,b)=>{a.x+=b.x;a.y+=b.y;a.z+=b.z;return a}
   updateMatrixWorld(a){return lp(this,a)}   // lp=(a,b)=>{Ro(a,b)}, Ro holds the body: two levels
   ```
   Cost, same workload, three artifacts (upstream / dist / dist with only those wrappers inlined by hand, probe only):
   - `Vector3 add/scale/dot`: 0.064 / 0.075 / 0.063 ms (dist 1.17x, inlined 0.98x).
   - `updateMatrixWorld 100k` inner part: 4.896 / 5.231 / 4.927 ms (dist 1.07x, inlined 1.006x).
   - `Vector3 applyQuaternion`: 0.055 / 0.061 / 0.059 ms (inlining recovers about a third; see issue 2 for the rest).
   Fix: rebuild the release binary from a lilscript revision that has 82a6b587, then rebuild `dist`. No source change.

2. **Accessors installed with `defineAccessor` (`Object.defineProperty`) read slower than class `get x()`.**
   Quaternion `x/y/z/w` and Euler `x/y/z/order` are installed at init with plain functions. In the same probe as
   above, `applyQuaternion` reading `q._x` instead of `q.x` gives 0.055 ms (parity) against 0.059 ms through the
   accessor (about 7%). Reading `_x` in the source is not acceptable: it breaks plain-object quaternion arguments.
   Repro: `class Q { constructor(){ this._x = 1 } }` + `Object.defineProperty(Q.prototype, 'x', { get(){ return this._x } })`
   vs `class Q { get x(){ return this._x } }`; a hot loop reading `q.x` 1e6 times is the measured gap.
   Wanted: the compiler emits published accessors as class `get`/`set` members.

3. **Issue 4 (module bindings in one `let` list) is the likely rest of the hot-helper cost.** Not re-measured
   separately by this lane; geometry issue 3 records that node 26.13 now inlines small helpers, so treat it as
   unproven for core until a probe isolates it.
