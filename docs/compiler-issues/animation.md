# Compiler issues met by the animation lane

## A1. Declared fields are pre-filled with `null`, changing `=== undefined` reads before assignment

```lil
export class T { JsValue f; init() { if ((this as JsValue).f === undefined) { this.f = 1; } else { this.f = 2; } } }
export constructor T;   // emitted constructor starts with `this.f=null`, so f becomes 2 (upstream JS: 1)
```

Related to issue 18 in the core list (field pre-initialisation). Workaround: leave the member undeclared and access
it through `this as JsValue` (`KeyframeTrack.createInterpolant`).

## A2. Small syntax gaps

- ~~No conditional expression `a ? b : c`~~: available since compiler d985d6ff; the slice uses it (animation round 8).
- A regex literal is not an expression; `extern JsValue RegExp; new RegExp("...")` instead.
- ~~`JsValue x; x.isArray(v)` is refused~~: the intended spelling is the JsValue intrinsic `v.isArray()`, which
  emits `Array.isArray(v)`; the slice uses it since animation round 9 (AnimationClip.findByName, flattenJSON).
- `for (JsValue k in obj)` is refused (keys must be `string`): fine, `string k` works.
- No multiple declarators in a `for` init (`for (JsValue i = a, n = b.length; ...)`: "expected `;`"); hoisted `n`.
- `int o = JS.assume(x) * stride;` is refused ("cannot infer `JS.assume` result type"); `int ai = JS.assume(x);`
  first.

## A3. `override` of a non-virtual method needs a `sealed` base with `virtual`

A JS-visible base class whose methods any subclass may replace (KeyframeTrack's `InterpolantFactoryMethod*`) cannot
be `sealed`-free and still let a LilScript subclass override a member. Workaround: install the override on the
subclass prototype with `defineMethod` (same descriptor as a class method).

Round 24: not a blocker any more. `export sealed class KeyframeTrack` + `virtual` on the base method + `override` in
QuaternionKeyframeTrack compiles (installed 02035fd0) and emits a plain class method with upstream's descriptor and
`name`; JS subclasses still override it and `getInterpolation` identity checks still work. The glue is kept only
because of the A14 search outcome below (the variant is larger as a whole build).

## A4. Prod build: declared-field pre-fill reorders an instance's own keys

```lil
export class G {
  bool isG; string uuid; JsValue _objects; int n_;
  init(JsValue... objects) { this.isG = true; this.uuid = "u"; this._objects = objects as JsValue; this.n_ = 0; }
}
export constructor G;
// --dev:  Object.keys(new G()) = isG,uuid,_objects,n_   (declaration order, as upstream)
// effort 16: _objects,n_,...,isG,uuid   (emitted: this._objects=a;this.n_=0;...nulls...;this.isG=!0;this.uuid=...)
```

The search moves the stores of the constant/call-initialised fields after the other pre-filled fields, so
`Object.keys` (observable: JSON, for-in, spread) differs from upstream and from the dev build. Seen on
AnimationObjectGroup (`isAnimationObjectGroup`, `uuid` moved last); workaround: every field undeclared, written
through `self` (cold class). Same family as A1: no pre-fill for fields the constructor assigns unconditionally
would fix both and save the null stores (8 for AnimationObjectGroup, 26 for AnimationAction).

## A5. Missing globals/members met in AnimationAction/AnimationMixer

- `Infinity` is an unknown identifier: `(1.0 / 0.0) as JsValue` instead.
- `float` has no `sign()` (`floor()`/`abs()` exist): `Math.sign` through the `MathHost` extern.
- Re-probed on 02035fd0 (round 9): `return Infinity;` → "unknown identifier `Infinity`"; `x.sign()` → "float has
  no member `sign`". Both still open.

## A6. Closed world: a class instance converted with `as JsValue` loses its methods (soundness)

Re-checked 28 Nov 22:35 on the compiler lane's binary (82a6b587 + e07d89fd, not yet installed): still open, the
closed app throws `TypeError: <x>._mixer._activateAction is not a function` the same way.
**Fixed on the compiler lane's wip binary 222fabff (29 Nov 01:16), measured 29 Nov 01:40:** the repro prints `1`
(`class Action{…play(){…}}` kept), and the closed app (`test/animation/closed`, effort 16) runs and prints
`29.99999999999996 0.7070999741554254`, the same as its JS twin `app.mjs` against upstream. Cost of the fix's shape (a
reflected class is kept whole: every method on the prototype, no property mangling, closed over bases, descendants
and fields): closed app 68,897 / 21,412 / 18,258 (02035fd0, broken) → 77,632 / 22,193 / 18,991 (+8,735 / +781 / +733,
this also includes 82a6b587 and e07d89fd). The JS twin bundled by esbuild 0.28.2 `--minify` against upstream src is
76,502 / 21,931 / 18,657, and by Vite 8.3.8 (Rolldown + Oxc, lib mode) 98,160 / 23,414 / 19,833, so the closed app now loses to
esbuild by +1,130 / +262 / +334. Visible in the output: AnimationMixer keeps `uncacheClip`, `uncacheRoot`,
`uncacheAction`, `existingAction`, `stopAllAction`, `setTime`, `getRoot` and every `_name` unmangled
(7,064 B vs 6,046 in the twin), and AnimationAction, PropertyMixer, Layers are now classes. The narrower ask: keep
and leave unmangled only the members that some JsValue access in the program names (here
`_activateAction`/`_deactivateAction`/`_isActiveAction`/`_lendControlInterpolant`/`_takeBackControlInterpolant` on
the mixer, reached through `(this._mixer as JsValue)`), the way the materials lane's free statics are handled.

Re-checked 28 Nov 23:40 on the compiler lane's 23:16 binary: the minimal repro below still emits `{time:0}` and throws
`play is not a function`. Sent to the compiler lane session (threelil-compiler) with the repro; A6 is not in its P-list.
Not fixable in source: R8 says unsealed classes keep static dispatch, so the instance-replaced `_activateAction` /
`_deactivateAction` (upstream AnimationAction tests :80, :110) need the dynamic call the issue breaks.

Compiler 02035fd0, effort 16, closed-world app (`test/animation/closed/lilscript.toml`). R6 says `v as JsValue`
marks the nominal reflected, but the class is still dissolved into an object literal without its methods, so a
dynamic call on the converted value throws.

```lil
extern JsValue console;
class Action {
  float time;
  init() { this.time = 0.0; }
  Action play() { this.time = 1.0; return this; }
}
class Mixer {
  JsValue cache;
  init() { this.cache = JS.object(); }
  JsValue clipAction(JsValue key) {
    JsValue hit = this.cache[key];
    if (hit !== undefined) return hit;
    Action a = new Action();
    this.cache[key] = a as JsValue;
    return a as JsValue;
  }
}
Mixer m = new Mixer();
JsValue a = m.clipAction("x").play();
console.log(a.time);
```

Emitted: `let a=(a=>{let t=a.a.x;if(t!==void 0)return t;let l={time:0};a.a.x=l;return l})({a:{}}).play();...`, which gives
`TypeError: ....play is not a function`. Expected: `Action` kept as a class (or its methods kept on the object), since
it is reflected.

Cost in the port: the closed-world animation app (`test/animation/closed/app.lil`, one Object3D, a position+quaternion
clip, `clipAction(...).play()`, 60 `update`s) cannot run. With `clipAction`/`existingAction` typed `AnimationAction?`
(round 5) the app gets past `play()` and then fails at `(this._mixer as JsValue)._activateAction(this)`: action→mixer
calls stay dynamic on purpose (upstream's tests replace `mixer._activateAction` on the instance), and the mixer is
dissolved the same way. Every `as JsValue` of a class instance in the slice (PropertyBinding, PropertyMixer,
AnimationAction, AnimationMixer) is exposed to this.

## A7. ~~Public method + devirtualized internal call = forwarding method plus a module function (size)~~

Fixed by the compiler lane in 82a6b587 ("Keep published methods in the class when LilScript code also calls
them"). Measured 28 Nov 22:35 with that lane's binary (82a6b587 + e07d89fd) against the installed 02035fd0, same
source (38f63db), effort 16: forwarding methods `m(..){return f(this,..)}` in the slice 87 → 0. Slice raw/gz/br
71,187/22,001/18,542 → 71,991/21,242/17,857 (+804/−759/−685); closed app 72,732/22,404/18,915 → 72,454/21,635/18,340
(−278/−769/−575). Slice own code vs Oxc 1.038/0.998/0.991 (was 1.015/1.072/1.071): first win on gzip and brotli.
Raw grows because bodies now read `this.x` and call `this._m(a)` instead of `e.x` / `f(this,a)`.
Runtime, round 11 (28 Nov 23:00, load 18–27, so noisy): whole public dist −4,646 / −2,995 / −2,468 with this
binary. In a head-to-head of the two dists (15 alternating pairs, run twice with the order swapped),
`AnimationMixer.update` (1k actions) is +4% / +8% slower and track construction +7% / +5%. Other workloads flip
sign between passes. Cause: internal calls to private helpers (`_setEndings`, `_bindAction`, `_updateWeight`, ...) are now
prototype calls `this._m()` instead of module functions. Still at or under upstream (update 0.877). Ask: recheck on a
quiet machine; if it holds, keep the static call for hot private methods with no dynamic override point.
Round 12 (28 Nov 23:30): not reproduced. The same source with the hot AnimationAction helpers written as module
functions measured within ±8% either way over four passes (sign flips, load 10–52), and the whole dist on 82a6b587+ grew
+446 / +77 / +234 with them. Runtime ask withdrawn; nothing open on A7.
Original report:

Compiler 02035fd0 (binary of 28 Nov 19:04), effort 16, brotli objective, public module build.

```lil
export class Action {
  float time;
  float weight;
  init() { this.time = 0.0; this.weight = 1.0; }
  Action fadeIn(float d) { this.weight = this.weight * d; this.time = this.time + d; return this; }
  float update(float dt) { this.time = this.time + dt * this.weight; return this.time; }
}
export class Mixer {
  Action a;
  init() { this.a = new Action(); }
  float update(float dt) { return this.a.update(dt); }
}
export constructor Action;
export constructor Mixer;
```

Emitted: `class Action{...update(a){return c(this,a)}},c=(a,b)=>(a.time+=b*a.weight,a.time),b=class Mixer{...update(a){return c(this.a,a)}}`.
A public method that is also called from typed code is split into a module function plus a forwarding method. Upstream
JS has only the method, and `this.a.update(a)` at the one call site is shorter. A size-first build should pick
the smaller form per method: keep the body in the method when the static call sites are few or cold, or inline the
body at the only call site.

Cost in the slice (test/animation/size, round 6): 32 forwarding methods `m(..){return f(this,..)}`, 1,186 B raw, plus
about 15 B of arrow header each (≈1.7 KB raw in all). That is most of the slice's remaining own-code gap against
Oxc (+1,089 raw / +891 gzip / +692 brotli). AnimationAction alone has 14 of them (`_update`, `_updateWeight`,
`_updateTime`, `_scheduleFading`, `stop`/`reset`, `fadeIn`, `stopFading`, `warp`, ...). The rest of the gap is the
declared-field pre-fill (A1/A4, 32 `this.x=null;` stores, 713 B raw).

## A8. Closed world: prototype data on a class nobody constructs keeps the class (size, low priority)

```lil
export class Unused { init() {} }
export constructor Unused;
JsValue proto = (Unused as JsValue).prototype;
proto.ValueTypeName = "color";   // the class and this store stay in a closed app that never names Unused
```

The track subclasses install `ValueTypeName` / buffer types / default interpolation on their prototypes at top level
(upstream's prototype data, read dynamically by PropertyMixer, KeyframeTrack and user subclasses). A closed app that
uses only Vector and Quaternion tracks still carries Boolean/Color/Number/String classes. Measured round 14
(test/animation/closed, 02035fd0, effort 16): moving those four installs out of top level drops the four classes,
−972 raw, +51 gzip, +5 brotli. Raw only, so low priority. The ask: a store into the prototype of a class that is never
constructed, extended or published in the closed program is dead, and so is the class.

## A9. A static that reads `this` can only be spelled `JS.method*`, which emits a constructible `function`

`defineMethod(Ctor, "parse", JS.method1((JsValue self, JsValue json) => …))` emits `function(a){…this…}`. Upstream's
`static parse(json)` is a method: `"prototype" in AnimationClip.parse` is false, and `new AnimationClip.parse()` throws.
In the threelil dist it is true and does not throw (AnimationClip `parse`, `CreateFromMorphTargetSequence`,
`CreateClipsFromMorphTargetSequences`, `KeyframeTrack.toJSON`, the PropertyBinding statics). It is reflection only
and no upstream test sees it. The ask: a spelling for a `this`-receiving static, such as `static` members on an
exported class, or `JS.method*` emitting a method shorthand (`{m(a){…}}.m`) when the name is installed anyway.

## A10. A `this` escape in a constructor pre-fills every declared field, even the ones already assigned (size)

```lil
class M {
  JsValue _root; JsValue _a; int _n; JsValue stats; int _k; float time;
  init(JsValue root) { this._root = root; this._a = JS.array(); this._n = 0; M s = this;
    this.stats = JS.object("total", (() => s._a.length) as JsValue); this._k = 0; this.time = 0.0; }
}
export constructor M;
// effort 16: constructor(t){this._root=t;this._a=null;this._n=0;this.stats=null;this._k=0;this.time=0;
//            this._a=[];this._n=0;let s=this;this.stats={total:…};this._k=0;this.time=0}
```

Measured 29 Nov on 222fabff, effort 16. With no escape (AnimationAction: 26 fields, all assigned before any call),
nothing is pre-filled. Any escape before the last field store pre-fills all of them: a method call, a module
function taking `this`, or a closure capturing `this`. Fields stored before the escape are pre-filled and stored
again. AnimationMixer's constructor calls `_initMemoryManager()` after `_root`, so the public dist carries 13
pre-fill stores (`this._root=null;…this.timeScale=0;`, ~230 B raw) per mixer. The ask: pre-fill only the fields
that are not yet assigned on every path at the first escape. Same family as A1/A4 and core issue 18.
Writing the mixer's memory-manager body inline in `init` would not avoid it, because the `stats` getters capture
`this`.

**Update, round 22 (02035fd0, effort 16, test/animation/size):** the mixer's trigger is not the escape. With
`_initMemoryManager` written inline and every field stored before the first escape, the 13 pre-fill stores stay.
They also stay with the stats closures and the `__THREE_DEVTOOLS__` probe both removed, which leaves
`super(); this._root = root; …stores…` with nothing escaping. So the pre-fill comes from the `super()` call to
`EventDispatcher` (its `init() {}` is empty, and its methods read `_listeners` through `this as JsValue`), or from the
mixer being hosted. Interpolant subclasses also call `super(…)` and get no pre-fill, but there the base class
stores declared fields. Note also that the pre-fill allocates: `this._bindings=[]` (the `PropertyMixer[]` field) is
pre-filled with a fresh array that is replaced right after. The ask is the same: no pre-fill store for a field that
every path assigns before any read.

## A11. A never-assigned module `JsValue` folds to `null`, but the branch on it stays (size, closed world)

```lil
extern JsValue console;
JsValue handler = null;
export void setHandler(JsValue fn) { handler = fn; }   // not selected by the app, so never called
void warn(JsValue msg) {
  if (handler.truthy()) { handler("warn", msg); } else { console.warn(msg); }
}
warn("a"); warn("b");
// effort 16, 02035fd0 and 5040088a alike:
// (()=>{let a=a=>{null?null("warn",a):console.warn(a)};a("a");a("b");})();
```

The compiler proves the global is always `null` (it substitutes the literal) but keeps `null ? null(...) : ...`
instead of folding the test to the else arm. In threelil this is `src/utils.lil`'s `_setConsoleFunction`: every closed
build that does not call `setConsoleFunction` carries `if(null)null("warn",i,...a);else{...}` in `warn`, `error`
and `log` (~25 B raw each; 2 sites in test/animation/size). The public dist is unaffected (the setter is exported).
Ask: fold a condition whose value is a known constant after substitution (`null`, `undefined`, `0`, `""` falsy;
literals truthy) and drop the dead arm.

## A12. `Record<T>`: no `delete`, and every read keeps `?? null` even when only compared with `null` (size)

```lil
class Entry { int n; init() { this.n = 0; } }
Record<Entry> byKey = record {};
void drop(string k) { delete byKey[k]; }            // error: `delete` takes a `JsValue`'s property, found `Record<Entry>`
bool has(string k) { Entry? e = byKey[k]; return e != null; }
// effort 16 (02035fd0), from test/animation/size with the mixer's uuid maps as records:
//   r=n[t]??null;if(r!=null){...}       let r=(i[e]??null).actionByRoot[t]??null;if(r!=null)
```

Seen 29 Nov while typing AnimationMixer's `_actionsByClip` / `_bindingsByRootAndName` as `Record<ClipActions>` /
`Record<Record<PropertyMixer>>` (upstream's plain uuid-keyed objects, same key order as a null-prototype record).
1. `delete record[key]` is refused; the only spelling is `delete (record as JsValue)[key]`, which hands the record to
   JS. Upstream deletes entries in `_removeInactiveAction`, `_removeInactiveBinding` and `uncacheClip` (5 sites).
2. A record read lowers to `r[k]??null` at all 16 sites, including the ones whose value only feeds `!= null` (where
   `undefined != null` already gives the same answer) and the `for (k in r)` loop body (the key is present).
   ~7 B per read.
3. An empty record literal is `{__proto__:null}` (15 B), where upstream has `{}`. Only uuid/track-name keys go in
   here, never `__proto__`, but the compiler cannot know that.
Cost: the typed version was +254 / +69 / +57 on the slice (47,272 / 14,320 / 12,701 vs 47,018 / 14,251 / 12,644)
and +88 gzip / +104 brotli on the closed app (5040088a), so the maps stay `JsValue` objects. Ask: `delete` on a
record entry; drop `?? null` where the read only reaches `== null` / `!= null` or the key is known present.

## A13. A method call on a typed array element keeps a comma temporary for its arguments (size)

```lil
// AnimationMixer.update with `_actions` typed as AnimationAction[] (was JsValue + JS.assume):
for (int i = 0; i != nActions; i++) actions[i]._update(time, deltaTime, timeDirection, accuIndex);
// closed app, 5040088a effort 16:
//   for(let g=0;g!=d;g=g+1|0){let h,d=c[g];(h=a,d)._update(e,h,b,f)}
// with `AnimationAction action = JS.assume(actions[i]); action._update(...)` it was:
//   for(let g=0;g!=d;g=g+1|0)c[g]._update(e,a,b,f)
```

The receiver and the first argument are spilled into a block with a comma expression that does nothing (`h=a`
then `h` is passed; `d=c[g]` then `(…,d)`). +17 B in the hot loop, and the block shadows the loop bound `d`. Ask:
don't spill a pure receiver or argument read when nothing between the read and the call can change them.

## A14. Effort-16 search flips whether a small shared helper is inlined, for unrelated source edits (size)

Same tree, same binary, one edit inside AnimationMixer (variant B, round 19: `_actions` typed). The slice changes
by +318 / +51 / +25, but the typed code itself moves only ±70 B. The rest comes from the search inlining `defineGetter`
(`(t,k,g)=>Object.defineProperty(t,k,{get:g,enumerable:!0,configurable:!0})`, 154 B, 9 calls) into
`_initMemoryManager` (+336) and the AnimationObjectGroup constructor (+168). It does the same thing in the closed app
(`_initMemoryManager` +330, also `Object3D.constructor` +345, `Matrix4.clone` +115, outside the edit). Ask: score
the inline candidate against the codec objective (brotli is worse here, 12,669 vs 12,644), or offer a
`noinline` pin for module helpers. Until then a small source change can't be judged by its own bytes: the
whole-build number moves by a few hundred bytes from the search alone.

Round 24 data point (same tree, same binary 02035fd0, effort 16): replacing QuaternionKeyframeTrack's `JS.method1` +
`defineProperty(name)` + `defineMethod` glue (206 B in the slice output) by a sealed/virtual/override class method
(95 B) saves ~111 B where the code changed, but the search keeps a different naming start for the whole file
(base: `e,t,a,i` params; variant: `a,b,c,d`) and the build ends larger: slice 46,780/14,220/12,605 →
46,995/14,357/12,646, public dist 570,473/147,499/121,090 → 570,751/147,494/121,147. The objective is brotli, so the
search scored the variant's best candidate at +41 / +57 B over the baseline's. Ask, as above: a source edit that
shrinks the code should not lose the naming start that won before it (try the previous winner's naming on the
new tree before settling).

## A15. A hosted (not published) class gets forwarding methods again: the A7 shape comes back (size, closed world)

Compiler lane binary 05356028 + uncommitted wip (the `bound` flag in `from_source.rs`/`javascript_methods.rs`; built
29 Nov 02:47), effort 16, measured 29 Nov 03:00. The A6 fix holds: the closed app (`test/animation/closed`) runs and
prints `29.99999999999996 0.7070999741554254`, the same as its JS twin. But a class that is hosted (its instances
reach JavaScript through `as JsValue`) and not published now keeps each method that LilScript also calls statically as
a one-line prototype forwarder to a module function, the shape A7 removed for published classes:

```js
_lendBinding(a){return mc(this,a)}_takeBackBinding(a){return nc(this,a)}_isActiveAction(a){return ec(this,a)}
```

34 forwarders, 1,250 B raw: AnimationMixer 16 (638 B: `_bindAction`, `_deactivateAction`, `_initMemoryManager`,
`_isActiveAction`, `_add/_removeInactiveAction`, `_removeInactiveBindingsForAction`, `_lend/_takeBackAction`,
`_add/_removeInactiveBinding`, `_lend/_takeBackBinding`, `clipAction`, `existingAction`, `update`), AnimationAction 13
(434 B: `play`, `reset`, `fadeIn/Out`, `stopFading`, `warp`, `stopWarping`, `_update*`, `_setEndings`,
`_scheduleFading`), PropertyMixer 5 (178 B). Field and method names stay unmangled, as before.

| closed app, raw / gzip -9 / brotli 11 | |
| --- | --- |
| 5040088a (round 18 source) | 77,090 / 22,069 / 18,997 |
| 05356028 + wip, same source | 75,814 / 22,286 / 19,165 |
| same output with the 34 forwarders cut out (by hand, not runnable) | 74,564 / 21,955 / 18,934 |
| JS twin, esbuild 0.28.2 `--minify` | 76,502 / 21,931 / 18,657 |

So the forwarders cost +331 gzip / +231 brotli and turn the binary's raw win (−1,276) into a compressed loss
(+217 / +168 against 5040088a). Expected: one body per method. Keep it on the prototype when JavaScript can call it,
and call it there as `this.m(...)`/`x.m(...)` from LilScript (what 82a6b587 does for published classes). Only the five
mixer methods the slice calls through `(this._mixer as JsValue)` need to be reachable dynamically at all (A6's
narrower ask). Repro shape: A6's repro plus a second, statically called method on `Action`.

Round 25 (compiler-lane wip binary 29 Nov 03:55, sha1 48290434dc1f): the closed app is 75,734 / 22,227 / 19,091 and runs,
but it still has the same 34 forwarders (1,250 B raw). The wip keeps LilScript's own calls bound to the method bodies,
and that is still done by emitting a forwarder per method, so this app does not change. Still open.

Round 29 (compiler-lane binary 29 Nov 04:15, sha1 e49fe88e6b4e, branch `lane/p3-super-defaults` = e07d89fd plus
uncommitted P3 in `src/js/initializers.rs`): this branch does not contain the A6 fix (05356028 is not an ancestor of
e07d89fd), so the closed app throws `TypeError: <x>._mixer._activateAction is not a function` again, as on the
installed 02035fd0. Its output is 69,548 / 20,789 / 17,793 (not runnable, so not a size result). If P3 lands without
05356028, A6 is open again on the landed compiler.

Round 30 (compiler-lane binary 29 Nov 04:21, sha1 ab13baab3cdb, same branch plus the base-created-field fix): closed
app byte-identical to 04:15 and throws the same way. The compiler lane (round 8) confirms that A6's fix (05356028
plus wip) was never on origin/main. It is waiting for the owner to decide on its size growth (motion +30 KB, monaco
+12 KB Brotli). The closed app ran only on unlanded wip binaries, so A6 stays open on every landed compiler.
