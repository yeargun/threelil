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
   **Measured 29 Nov (round 4):** a module-level `JsValue _v1z = 0.0;` written once per `Matrix4.decompose` call
   (`fe=h` in the emitted code) made `decompose` 1.09x upstream and the Audio row 1.04-1.05x, while the same value
   kept in a field of a const module object (`_carry.z = z2`) is 0.92x. Repro: a module `let` assigned inside a hot
   method versus a property of a module `const` object; the gap is the per-call cost. Wanted: the compiler hoists
   mutable module state it owns into a module object (or a `const` cell) when that is what the target engine
   writes faster. Not blocking a row (the source uses the object field).

4. **After P0 (82a6b587), `virtual` published methods still forward to outlined module functions.**
   Found in round 1 (29 Nov) with a probe compiler built from lilscript `origin/main` e07d89fd
   (`~/lilscript-lanes/core-probe`, never used for `dist`). Minimal repro (a sealed base, one override, and an
   internal `this.walk` call that the compiler devirtualizes):
   ```lil
   export sealed class Node {
     init() { (this as JsValue).v = 0.0; (this as JsValue).kids = [] as JsValue; }
     void plain(JsValue k) { JsValue self = this as JsValue; self.v = self.v + k; JsValue c = self.kids; float l = c.length; for (float i = 0.0; i < l; i += 1.0) c[i].plain(k); }
     virtual void walk(JsValue k) { JsValue self = this as JsValue; self.v = self.v + k; JsValue c = self.kids; float l = c.length; for (float i = 0.0; i < l; i += 1.0) c[i].walk(k); }
     void both(JsValue k) { this.plain(k); this.walk(k); }
   }
   export class Leaf extends Node { init() { super(); } override void walk(JsValue k) { super.walk(k); (this as JsValue).leaf = true; } }
   export constructor Node;
   export constructor Leaf;
   ```
   emits
   ```js
   class Node{...plain(a){let t=this;t.v+=a;...s[t].plain(a)}walk(t){return e(this,t)}both(a){this.plain(a);(t!==void 0&&this instanceof t?l:e)(this,a)}}
   e=(t,a)=>{t.v+=a;...s[t].walk(a)}   class Leaf extends Node{walk(t){return l(this,t)}}   l=(t,a)=>{e(t,a);t.leaf=!0}
   ```
   `plain` stays in the class (P0); `walk` is a trampoline. In threelil this is `Object3D.updateWorldMatrix`
   (`updateWorldMatrix(a,b,c=void 0){return _k(this,a,b,c)}`) and `updateMatrixWorld` (`$k`→`Ek`, two levels),
   plus every other `virtual` method of Object3D, Camera, Mesh, Light.
   Cost (probe artifact vs the same artifact with only those two methods hand-inlined, 8 alternating runs, min ratio
   to upstream): `lookAt + getWorldPosition` 1.036 → 0.938; `updateMatrixWorld 100k` 0.868 → 0.849;
   `Audio: listener + 200 PositionalAudio updateMatrixWorld` 1.043 → 1.046 (not this cause).
   Wanted: keep the virtual body in the class too (the internal devirtualized call can target the outlined copy, or
   call the method), as P0 does for plain methods.
   **Fixed for bodies only `super.m(...)` calls reach** (lilscript `71efbd2f`, 29 Nov, "Print super calls of
   published methods as JavaScript super calls"): the body is printed in its class and each call is JavaScript's own
   `super.m(a)`. threelil rebuilt with it: forwarders 34 -> 20 (`updateMatrixWorld`, `updateWorldMatrix`, `copy`,
   `toJSON`, `dispose`, `getWorldDirection`, `getVertexPosition`, `updateMatrices` are in their classes), raw
   577,491 -> 574,766, gzip 147,238 -> 147,138, Brotli 121,154 -> 121,287 (+133: those bodies now read `this.`).
   Alternating minimum against upstream: `lookAt + getWorldPosition` 1.065 -> 0.963, `updateMatrixWorld 100k`
   1.09 -> 1.00, the Audio row 1.04 -> 1.02 (within noise of a tie; not fully this cause).
   Still forwarded: a body that also has a dispatched or other static call (the repro's `both`), and a `super.m(...)`
   call from `init`.

5. **Trailing `undefined` arguments are printed (size only, no speed cost measured).** LilScript has no optional
   parameters for a published `init`, so a call that means "no arguments" writes them all, and the compiler prints
   them all:
   ```lil
   Matrix4 m = new Matrix4(_adopt, undefined, undefined, /* ...13 more */ undefined);
   ```
   emits `new be(ee,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)`
   where `new be(ee)` means the same (the callee reads its parameters by name and never reads `arguments` or
   `arguments.length`). In `dist/three.module.js` at 29 Nov evening: 322 B raw of such trailing runs of three or
   more (`newMatrix4`, `newMatrix3`, `adoptMatrix4`, the direct `new Matrix3` in `Object3D`); they repeat, so Brotli
   keeps little of it. Wanted: drop trailing literal-`undefined` arguments in `new` and calls when the callee is
   known and does not use `arguments` (the place is the omission pass, `omit_trailing` in
   `src/program/javascript.rs`, `src/program/defaults.rs`).

6. **The effort-16 search's choice of string-table encoding is unstable under small source changes (size only).**
   Same threelil source, three variants of `BufferAttribute`/`InterleavedBufferAttribute.applyMatrix4`, shared
   binary 71efbd2f, each build deterministic (rebuilt twice): origin/main 575,905 raw / 121,197 Brotli (split
   `a.split("|")` key tables); the helper removed and its loop written in both methods 575,631 raw (-274) /
   121,614 Brotli (+417), with the front-coded table decoder (`function du(a,b,c){a=a.split(c);...e=e.slice(0,+c[0])
   +c.slice(1)...}`) chosen instead; more code (six methods inlined) 576,744 / 121,390 with split tables. So the
   search picked an artifact about 300-400 B Brotli larger than one it could have produced (the encoding it used for
   the larger input). Repro: the variants are described in docs/design/core.md "Attribute matrix loops" (the
   parent of the commit that landed them has the helper form); the landed shape (loop read of `m.elements` hoisted) kept the
   split tables. Wanted: the encoding decision compared on the final codec bytes of both forms, or kept when the
   string set barely changes. Not blocking a row today.
