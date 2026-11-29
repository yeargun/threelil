# Core lane: performance notes

Goal: every core benchmark row at or below 1.0 (threelil / upstream). A row is fixed only when it is at or below 1.0
in three separate alternating runs. Slice: `src/core`, `src/math`, `src/objects`, `src/scenes`, `src/cameras`,
`src/lights`. Compiler-caused losses go to `docs/compiler-issues/core.md`, not into workarounds.

## How to measure

The Mac's load average is about 35, so medians from `benchmarks/run.mjs` swing by 20-40%. Use the minimum (and p25)
over many fresh child processes, the two sides alternating. This script (keep it outside the repo) runs the
official child protocol of `benchmarks/run.mjs` (300 ms warm, 25 samples of at least 5 ms, median):

```js
// node alt.mjs <suite> <workload substring> [runs] [lilArtifact]
import { execFileSync } from 'node:child_process';
const R = process.env.R ?? `${process.env.HOME}/threelil-lanes/core`;
const [suite, only, runsS, art] = process.argv.slice(2);
const runs = Number(runsS ?? 10);
const { workloads } = await import(`${R}/benchmarks/${suite}.workloads.mjs`);
const sides = { up: `${R}/vendor/three/build/three.module.js`, lil: art ?? `${R}/dist/three.module.js` };
for (const name of Object.keys(workloads).filter((n) => n.includes(only))) {
  const res = { up: [], lil: [] };
  for (let r = 0; r < runs; r++) for (const s of r % 2 ? ['lil', 'up'] : ['up', 'lil']) {
    const out = JSON.parse(execFileSync(process.execPath, [`${R}/benchmarks/run.mjs`, suite], { env: { ...process.env, BENCH_CHILD: name, BENCH_MODULE: sides[s] }, encoding: 'utf8' }));
    res[s].push(out.ms);
  }
  const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
  console.log(`${name.padEnd(32)} min ${(q(res.lil,0)/q(res.up,0)).toFixed(3)}  p25 ${(q(res.lil,.25)/q(res.up,.25)).toFixed(3)}  med ${(q(res.lil,.5)/q(res.up,.5)).toFixed(3)}`);
}
```

`node alt.mjs object3d traverse 14`, `node alt.mjs math "Vector3 add" 14`, and so on. Passing a hand-edited copy of
`dist/three.module.js` as `lilArtifact` is how a cause is proven (probe only, never committed). It does not handle
`mixed = true` suites (scene): those load both sides from upstream source plus `test/register-loader.mjs`, so use
`node benchmarks/run.mjs scene --runs 9 --only Raycast` there. Even min ratios move ±10% between runs at this load:
a row at 1.0-1.1 needs three runs before any conclusion.

## Rows (ratios at a300b3e from the brief, then what this lane measured at c5e5a25)

- **object3d `traverse 100k` 4.378.** Round 1 (29 Nov, 1e90e2d, load average 170-180): slow again, alt min 6.77 /
  p25 9.12 / med 6.63 (12 runs). **Cause: where V8 puts the `children` arrays, not code.** Proof, all
  probe scripts in the round's scratchpad (`trav3.mjs`, `swap.mjs`, `trav4.mjs`):
  - A tree built by upstream walked with threelil's `traverse`: fast (min 0.84-1.22 ms). A tree built by threelil
    walked with upstream's `traverse`: slow (3.06-3.89 ms). The emitted `traverse` and the node shape (28 own keys,
    same order, one map for all 100k nodes, `children` PACKED_ELEMENTS, prototype fast) are identical.
  - With `--no-allocation-site-pretenuring` both sides take the same time (2.5-4.0 ms).
  - Re-allocating every node's `children` after the build (`o.children = o.children.slice()`) makes both sides
    0.63-0.87 ms.
  - `--trace-pretenuring-statistics`: upstream tenures the `children = []` and `animations = []` allocation sites
    (plus the matrix `elements` literals); threelil tenures only the matrix `elements` site (`Xe`). DebugPrint shows
    upstream's `children` arrays laid out ascending, 160 B apart; threelil's promoted by the scavenger, descending,
    624 B apart. The pair's mementos stop in threelil's build after the build loop is OSR-compiled by Turbofan
    (which inlines the constructor and allocates without mementos) before the scavenge that would tenure it;
    upstream's OSR lands just after that scavenge. A race between JIT tiers and GC timing.
  - It flips with unrelated bundle changes: no file of the core slice changed between c5e5a25 and 1e90e2d, and the
    c5e5a25 dist still runs fast in 2 of 3 processes (min 1.76-2.52) while 1e90e2d's never does (3.0-4.1).
    Upstream itself ranges 0.69-2.43 ms with this race.
  Tried and dropped: `add` without the rest array (`arguments` as upstream; no change, 3.83-4.23 ms); `children` and
  `animations` from a shared helper `() => []` (no change, 2.86-4.58 ms). A source change cannot pin V8's pretenuring
  decision, and the workload measures GC placement left over from building the tree rather than `traverse`.
  Next: hand the evidence to infra (the workload as written is a coin flip; a fair version builds the tree, then
  measures after a step that makes placement deterministic on both sides, or reports build + traverse together).
  Not a compiler issue.
  **29 Nov, afternoon: the switch found, row fixed in source.** It is not a coin flip per process, it is decided by
  the emitted `Object3D` constructor. The rebuild with lilscript 71efbd2f (4b56497) stopped inlining
  `newMatrix3()` into the constructor (`normalMatrix:{value:ea()}` instead of `new da(void 0 x9)`) and the row
  went from a tie to 3.8-4.4x in every process. Patching that one expression back in the built file restores the
  tie; `--no-maglev` makes all three builds equal; `--no-maglev-inlining` makes all three slow, upstream included.
  Reading: V8 only settles its allocation-site decisions for the node's arrays when a matrix constructor (with its
  `elements` literal) is compiled into the `Object3D` constructor itself, one call deep, as upstream's
  `new Matrix4()` / `new Matrix3()` are. Behind a helper that passes 9 or 16 arguments the constructor is two
  calls deep and is not inlined. Fix: `installTransforms` constructs `normalMatrix` with `new Matrix3(...)`
  directly (Object3D.lil); alt min 0.996-1.03 (four sets), Brotli -30 B, gzip -53 B against 4b56497. Also measured:
  all four matrices direct (same times, +131 B Brotli, not taken); helpers that pass no arguments
  (`JS.construct`: same times, +142 B Brotli, not taken).
  **Rule for this slice: keep at least one `new Matrix3/4(...)` written directly in the `Object3D` constructor,
  and re-measure `traverse 100k` and `updateMatrixWorld 100k` after any change to that constructor or to the
  compiler's inlining.** The two 100k rows pull against each other: with the node arrays left young (4b56497)
  `updateMatrixWorld 100k` is 1.03-1.04 and traverse 4x; with them tenured as upstream does, traverse ties and
  `updateMatrixWorld 100k` is 1.06-1.13 (interleaved, 16 rounds: upstream 15.6 ms, this build 16.6, 4b56497 16.3),
  while `updateMatrixWorld 10k` is 0.89. So the 100k loss is memory, not code. `--trace-pretenuring-statistics`
  on that workload: upstream tenures four sites, both threelil builds tenure three and leave one at "maybe tenure"
  (about 530 mementos against upstream's 1,066): find which literal that is; it is the next lead.
  **29 Nov, evening: that lead is closed and the rule above is replaced.** See "Matrix arrays of a big scene" and
  "Traverse without a call per leaf" below.
- **object3d `updateMatrixWorld 100k` 1.069.** alt min 1.21 / p25 1.08 / med 1.19. Split probe: the animation part
  (rotation.y setter → Quaternion.setFromEuler) about 1.1x, the matrix-world walk 1.07-1.27x. Cause of the walk:
  `updateMatrixWorld(a){return lp(this,a)}` → `lp` → `Ro` (body in `object3DUpdateMatrixWorld`, Object3D.lil:559),
  two compiler wrapper levels; inlining them by hand reaches parity (4.896 / 5.231 / 4.927 ms). Compiler issue 1.
  Dead end: restructuring the source does not help, the wrappers come from outlining, which P0 removes.
- **object3d `lookAt + getWorldPosition` 1.077.** alt min 1.072. Not investigated further; it goes through
  `updateWorldMatrix` and Matrix4/Quaternion helpers, so likely the same trampolines. Re-measure after issue 1.
- **scene `Raycast 10k-mesh scene` 1.133.** Emitted `Mesh.raycast` (Mesh.lil:337, installed with `defineMethod`)
  matches upstream's logic; its hot path calls hoisted helpers (Sphere.copy, applyMatrix4, Ray copy/applyMatrix4,
  Matrix4 invert...), all trampolined. Raycaster.intersectObjects is a recursive module function. No source-shape
  cause found. Re-measure after issue 1.
- **math `Vector3 add/scale/dot` 1.157.** Cause proven: trampolines (0.064 / 0.075 / inlined 0.063 ms). Compiler
  issue 1; the compiler lane measured P0 at 1.135 → 0.993 on this row.
- **math `Vector3 applyQuaternion` 1.063.** Two causes: trampoline (inlining: 0.061 → 0.059) and Quaternion getters
  installed with `defineAccessor` (reading `_x`: 0.055 = parity). Compiler issues 1 and 2. Dead end: reading
  `q._x` in source breaks plain-object quaternion arguments.
- **math `Quaternion slerp/multiply` 1.04, `Matrix4 invert/determinant` 1.022, `Euler <-> Quaternion/Matrix4`
  1.019.** At c5e5a25 (14 alternating runs): slerp min 0.755 / med 0.928; invert min 1.013 / p25 0.642 / med 0.728;
  Euler min 1.033 / p25 0.701 / med 1.185. Inside the noise; the emitted bodies (`compose`, `multiplyMatrices`,
  `copy`, `setFromEuler`) are equivalent to upstream. One real difference: `setFromEuler` maps the order string to an
  int through `parseEulerOrder` (EulerOrder.lil) before the switch; cheap, not shown to cost anything.
- **bufferattribute `Vector3 fromBufferAttribute` 1.11, `Float16 applyMatrix4` 1.033; interleaved `IBA
  applyMatrix4` 1.04.** Not reached. The bufferattribute baseline at c5e5a25 (BA getX/getY/getZ min 1.065, Float16
  get/set min 1.364 / med 0.949) was cut off before these rows. Float16 goes through DataUtils half-float tables
  (geometry issue 3: module `let` typed-array reads were 3.7x slower; worth a probe).

Other rows of the same math baseline that read above 1.0 on min and should be watched (all inside the noise on
p25 or med): Vector3 applyMatrix4/normalize 1.216, Matrix4 multiply 1.055, Matrix3 getNormalMatrix 1.131,
LinearInterpolant evaluate 1.096, BA applyNormalMatrix 1.445 (p25 0.774).

## Matrix arrays of a big scene (29 Nov, evening)

Rows: scene `Frustum cull 10k meshes` (published 1.154), object3d `updateMatrixWorld 100k` (1.056), and part of
`Raycast 10k-mesh scene`.

**Cause: an engine lottery, not slower code.** These workloads read the `elements` array of every node's matrices.
They run in one of two modes, and the mode is decided while the scene is built: either V8's allocation-site
pretenuring settles on "tenure" for the Matrix4 `elements` literal (the arrays are then allocated in old space, in
build order, next to each other), or it does not (the arrays are promoted by the scavenger, scattered). In the same
mode the original and threelil take the same time. `corr.mjs` (scratch script: one fresh process per round, the
workload under `--trace-pretenuring-statistics`, time split by whether the site reached "tenure"), 16 rounds each:

| Build | tenured | time when tenured (min / p25 / med, ms) | time when not |
| --- | ---: | --- | --- |
| upstream | 10 of 16 | 0.296 / 0.327 / 0.340 | 0.358 / 0.363 / 0.372 |
| threelil ed21546 | 6 of 16 | 0.321 / 0.323 / 0.345 | 0.343 / 0.353 / 0.375 |
| threelil, this change | 16 of 16 | 0.288 / 0.310 / 0.322 | never |

Through `new Matrix4()` (upstream) or `newMatrix4()` (threelil before) the decision is a timing race: mementos are
only written by unoptimized code, and after the "maybe tenure" deopt the site needs 100 more of them before the
build loop is optimized again. Upstream wins that race more often than threelil's helper did, and the published
ratio is a median of fresh processes, so the majority mode of each side decided the row.

**Fix: the three 4x4 arrays are literals written in the `Object3D` constructor itself** and handed to
`adoptMatrix4(elements)` (Matrix4.lil), which constructs a Matrix4 without an array of its own (`init` returns
early on a private token) and stores the given one. A literal in the big constructor gets mementos in every GC
window and tenures in every process. All array literals of the constructor that are pretenured land in one
old-space block per node, in order (children, animations, three matrix headers: 160 B; a small-integer literal is
a 32 B header over a shared copy-on-write store until its first write).

Measured, interleaved rounds against upstream and ed21546 in the same run, load average 13-26 (min / p25 / med
ratio to upstream):

| Row | ed21546 | this change |
| --- | --- | --- |
| Frustum cull 10k meshes (14 rounds) | 1.086 / 1.081 / 1.073 | 0.948 / 0.937 / 0.916 |
| Raycast 10k-mesh scene (14) | 1.097 / 1.213 / 1.164 | 1.035 / 1.027 / 0.984 |
| updateMatrixWorld 100k (12, quieter run) | 1.121 / 1.178 / 1.110 | 1.011 / 0.997 / 0.961 |
| updateMatrixWorld 100k (14 and 20, busy) | 1.133 / 0.917 / 0.899, 1.011 / 1.112 / 1.243 | 1.030 / 0.852 / 0.857, 1.044 / 1.002 / 1.069 |
| updateMatrixWorld 10k (12, quieter run) | 1.000 / 1.007 / 1.010 | 0.992 / 0.994 / 1.038 |
| construct 10k (14) | 1.006 / 0.988 / 0.995 | 1.000 / 0.983 / 1.025 |
| add/remove churn (14) | 0.923 / 1.143 / 1.251 | 0.981 / 0.910 / 1.004 |
| lookAt + getWorldPosition (14) | 0.959 / 0.946 / 1.465 | 0.966 / 0.934 / 1.164 |

Size: +219 B raw, +161 gzip, +75 Brotli against ed21546 (both changes of this evening together).

**Rules for this slice:**
- The three `adoptMatrix4([...])` literals stay in the `Object3D` constructor body. Not in `installTransforms`, not
  in a shared helper, not back to `new Matrix4()` / `newMatrix4()`.
- `normalMatrix` stays a direct `new Matrix3(...)` in `installTransforms`.
- After any change to that constructor or a compiler update: `corr.mjs`-style check that the cull workload tenures
  in every process, and `traverse 100k` interleaved, before pushing.

Tried and dropped (scratch builds, never committed):
- **N4**: `new Matrix4(...)` written directly in the constructor, as upstream. Back to the lottery.
- **HELP**: the literal inside a small shared helper called from the constructor. Lottery.
- **The Matrix3 array adopted the same way** (four literals in the constructor, 192 B block): cull and update
  fine, `traverse 100k` 1.26-1.6x. With only the 4x4 arrays adopted: 1.1-1.2 before the cheaper walk below.
  Traverse time followed the size of that per-node block in every build, upstream included (upstream lands on 64,
  96, 160 or 192 B by its own lottery), but re-making the child lists 32 to 608 B apart in a controlled test
  (`pad.mjs`) changed nothing, so spacing alone is not the mechanism; it is not pinned down.
- `children` elements kind (small-integer kind on leaves in some harnesses): does not explain traverse time.

Not the compiler's doing, except that the 16-argument helper `newMatrix4()` made the race a little worse than a
direct `new`. One size-only compiler wish came out of it: `docs/compiler-issues/core.md` issue 5.

## Traverse without a call per leaf (29 Nov, evening)

`traverse` / `traverseVisible` call the callback on `this`, then hand the child list to `walkChildren` /
`walkVisibleChildren` (Object3D.lil). A child whose `traverse` is `Object3D.prototype.traverse` is visited in the
loop: callback first, then its `children` read after the callback (as upstream's method reads them), recursing only
when the list is not empty. A child with any other `traverse` (subclass or instance override) gets that method
called, so overriding still works as upstream. Most nodes of a scene are leaves, so most method calls are gone.

`traverse 100k`, interleaved, ratio to upstream (min / p25 / med): ed21546 1.034 / 0.932 / 1.209 and
1.054 / 1.154 / 1.158; this change 1.002 / 0.971 / 1.039 and 0.983 / 1.036 / 0.997 (14 and 20 rounds, load 13-26).
On a hand-patched build in a quieter hour the same walk read 0.905 / 0.849 / 0.813 (12 rounds), and 0.816 / 0.746
/ 0.753 on the old constructor. It pays for what the 4x4 change costs this row (1.1-1.2 without it).

## Attribute matrix loops (29 Nov, round 3)

Rows: bufferattribute `Float16 applyMatrix4` (published 1.038), interleaved `IBA applyMatrix4` (1.06 in this
round's interleaved runs, 0.999 published), and `BA applyMatrix4` (0.97).

**Cause: one call level more than upstream.** All three classes called a shared module helper
`attrApplyMatrix4(self, count, m)` that ran the loop and called `self.getX/getY/getZ/setXYZ`. Upstream's loop is in
the method itself. With the helper the Float16 path is method -> helper -> `getX` -> `fromHalfFloat`. Probe
(hand-edited builds, 16 interleaved rounds, min ratio to upstream): the loop pasted into the IBA method 1.043 ->
0.976; the same in `BufferAttribute.applyMatrix4` gives Float16 1.033 -> 0.961 and BA 0.970 -> 0.963.

**Fix:** `applyMatrix4` has its own loop in `BufferAttribute` and `InterleavedBufferAttribute`, and reads
`m.elements` once before the loop (upstream reads it per vertex through `Vector3.applyMatrix4`; same results).
`getX`/`setXYZ` are still called on `this`, so subclass and instance overrides behave as upstream (Float16 relies on
it). `applyNormalMatrix` and `transformDirection` keep the shared helpers: their rows win already (0.80, 0.98).

Three interleaved runs of 14 rounds (up / origin-main build / this change), min ratio to upstream:

| Row | origin/main | this change |
| --- | --- | --- |
| IBA applyMatrix4 | 0.970, 1.061, 1.059 | 0.862, 0.933, 0.928 |
| Float16 applyMatrix4 | 0.967, 1.011, 1.024 | 0.871, 0.925, 0.910 |
| BA applyMatrix4 | 0.959, 0.965, 0.952 | 0.901, 0.905, 0.897 |

Size: raw +0 B (575,905 both), Brotli +69 B (121,197 -> 121,266).

Dead ends: a direct-array fast path (no `getX`/`setXYZ` calls) halves the IBA time (0.49) but skips user overrides;
it would need a prototype-identity guard as in `walkChildren`, not taken. Inlining all six bulk methods (normal
matrix and direction too): +193 B Brotli for rows that already win. Inlining only `applyMatrix4` without the hoist:
raw -274 B but Brotli +417 B, because the effort search switched the string tables to the front-coded form
(compiler issue 6).

## Decompose without a scratch vector (29 Nov, round 4)

Rows: loaders `Audio: listener + 200 PositionalAudio updateMatrixWorld` (published 1.013, 1.02-1.035 in this
round's interleaved runs) and math `Matrix4 compose/decompose` (1.004-1.009). Split probe of the Audio row
(`split.mjs`, scratch: decompose, applyQuaternion, a 200-child walk and Timer update/getDelta, 10 fresh processes
each, min ratio): only `decompose` lost (1.016); the forwarder `updateMatrixWorld(a){Dk(this,a)}` hand-inlined
changed nothing (1.036 -> 1.023, noise).

**Cause:** `Matrix4.decompose` took its column lengths through a lazily made `_v1` Vector3
(`if(fe===null)fe=new pe;...e.set(...).length()`, lazy because Vector3 and Matrix4 import each other).
**Fix:** the three lengths as scalar `sqrt` sums (same terms, same order as `Vector3.length`). To stay exact for a
matrix with missing entries (`Matrix4.set` with fewer than 16 arguments; the differential suite has it), `z` is
carried on as upstream's `Vector3.set(x, y, undefined)` keeps `_v1.z`, in a field of a const object `_carry`.

Three interleaved runs, min ratio to upstream (origin/main build -> this change):

| Row | origin/main | this change |
| --- | --- | --- |
| Audio: listener + 200 PositionalAudio (14 rounds) | 1.032, 1.014, 1.011 | 0.986, 0.954, 1.006 |
| Matrix4 compose/decompose (14 rounds) | 1.006, 1.009, 1.004 | 0.976, 0.976, 0.956 |
| decompose alone (split, 10) | 0.998-1.017 | 0.922 |

Size: raw -180 B (575,905 -> 575,725), gzip +120, Brotli +77 (121,266 -> 121,343).

Dead end: the carried `z` in a module `let` (`_v1z = z2` per call) made decompose 1.09 and the Audio row
1.04-1.05, worse than before; the object field costs nothing measurable. See compiler issue 3.

## Round 1 (29 Nov): the rows with a P0 compiler

Shared binary still 28 Nov 19:04 (`~/lilscript` 62a4d082, 82a6b587 not an ancestor). Probe compiler built from
lilscript `origin/main` e07d89fd in `~/lilscript-lanes/core-probe` (`cargo build --release --bins`), threelil built
with it into the scratchpad only (572,237 B raw vs 577,060 for the committed dist). 8 alternating fresh-process runs
per row, min / p25 ratio to upstream, load average 23-40 (one row: the mixed scene suite, `run.mjs` medians):

| Row | committed dist | probe (P0) |
| --- | ---: | ---: |
| Vector3 add/scale/dot | 1.157 / 1.155 | 1.003 / 1.004 |
| Vector3 applyQuaternion | 1.112 / 1.108 | 0.998 / 0.993 |
| Vector3 fromBufferAttribute | 1.106 / 1.107 | 1.009 / 1.003 |
| Texture updateMatrix | 1.091 / 1.090 | 0.998 / 0.999 |
| updateMatrixWorld 100k | 1.055 / 1.107 | 0.996 / 1.026 (second set 0.868 / 0.825) |
| lookAt + getWorldPosition | 1.090 / 1.104 | 1.069 / 1.069 (second set 1.036 / 1.040) |
| Audio listener + 200 PositionalAudio | 1.092 / 1.069 | 1.075 / 1.060 (second set 1.043 / 0.995) |
| Raycast 10k-mesh scene (run.mjs median, 9 runs, x2) | 1.308, 1.200 | 1.193, 1.197 |
| traverse 100k | 3.991 / 3.006 | 3.346 / 2.811 (GC placement, see above) |

So P0 alone fixes add/scale/dot, applyQuaternion, fromBufferAttribute, Texture updateMatrix and
updateMatrixWorld 100k (Texture updateMatrix: `setUvTransform` and `Texture.updateMatrix` emit the same logic as
upstream; the loss was the trampoline only). Left after P0:
- `lookAt + getWorldPosition`: virtual methods are still trampolined (compiler issue 4); hand-inlining
  `updateWorldMatrix` and `updateMatrixWorld` gives 0.938.
- Audio: emitted `AudioListener`/`PositionalAudio.updateMatrixWorld` match upstream (call `Ek` directly, same
  decompose / applyQuaternion / ramps); 1.04-1.07 min, p25 0.995-1.06: needs more runs before looking for a cause.
- Raycast 10k-mesh scene: 1.19 with P0. Next row to investigate (mixed suite: `THREELIL_ARTIFACT=<copy>
  node benchmarks/run.mjs scene --runs 9 --only Raycast` measures a probe artifact).

## Next steps

1. Get a compiler binary with P0 (82a6b587) into `~/lilscript/target/release` (compiler lane / owner), rebuild
   `dist`, and re-run every row above. Most of the list should go green without a source change.
2. Then probe what is left one row at a time with a hand-edited artifact, as above.
3. Note: a full `node scripts/build.mjs` waits on the machine-wide compiler lock; while it runs it rewrites
   `dist/three.module.js`, so never benchmark during a build in the same worktree.
