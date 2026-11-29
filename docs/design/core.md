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
