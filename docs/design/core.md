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

- **object3d `traverse 100k` 4.378.** No longer slow at c5e5a25: official runner 0.835 (9 runs), alt min 0.898 /
  p25 0.728 / med 0.852. Probably fixed by something landed since a300b3e. Ruled out: heap per Object3D (1352.5 B
  upstream vs 1336.9 B threelil, same 28 keys, `elements` an Array), and by the parent before that: method shape,
  V8 map layout, deopts, empty callback. Left: two more alternating confirmations, then call it green.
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

## Next steps

1. Get a compiler binary with P0 (82a6b587) into `~/lilscript/target/release` (compiler lane / owner), rebuild
   `dist`, and re-run every row above. Most of the list should go green without a source change.
2. Then probe what is left one row at a time with a hand-edited artifact, as above.
3. Note: a full `node scripts/build.mjs` waits on the machine-wide compiler lock; while it runs it rewrites
   `dist/three.module.js`, so never benchmark during a build in the same worktree.
