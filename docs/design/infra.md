# infra lane design

Original builds, comparison data, rendering suite, benchmarks, examples, site. No `src` files.

## Original builds (round 1)

`npm run build:original` (`scripts/infra/build-original.mjs`) builds upstream `three` r187 with every lane from one
source tree: `vendor/three/src` with upstream's rollup `glsl()` transform applied to `*.glsl.js` (copied verbatim from
`utils/build/rollup.config.js`: strips comments and blank lines inside `/* glsl */` templates). Console calls are kept
(behaviour), legal comments dropped, target es2022. Output: `comparison/original/<boundary>/*.mjs` (ignored, rebuilt)
and `reports/original-lanes.json` (committed: sizes, sha256, build seconds, export check per lane).

Lanes: Vite 8.3.8 (Rolldown + Oxc minifier), Rolldown 1.3.3 (`minify: true`), esbuild 0.28.2, Terser 5.51.4 over an
esbuild link (`compress.passes: 2`), oxc-minify 0.159.0 over an esbuild link (`mangle.toplevel`), and the build as
shipped. **r187 ships no minified build**: the rollup config only emits `build/three.module.js` + `build/three.core.js`
(and `three.cjs`), so the "shipped" lane is that unminified pair (sizes summed per codec, informational, excluded from
`best`). Versions: newest release at least 7 days old on 28 Nov 2026 (vite 8.4.0, rolldown 1.3.4 and oxc-minify
0.160.0 were too new).

Boundaries:
- `full`: `src/Three.js` (443 exports), the phase-1 row.
- `converted`: an entry re-exporting, from upstream sources, exactly the `three` names defined in files
  `PORT_STATUS.md` marks converted/verified. threelil's `dist/three.module.js` is compared against this while the
  port grows.

Every lane's module is imported in Node and its export list checked against the expected list (0 missing, 0 extra).

Measured 28 Nov 2026 (bytes; raw / gzip -9 / brotli -q 11):

| Lane | full | converted (44 files) |
| --- | --- | --- |
| Vite | 743,027 / 185,541 / 150,517 | 105,275 / 30,420 / 24,513 |
| Rolldown | 748,209 / 185,692 / 150,733 | 106,534 / 30,440 / 24,719 |
| esbuild | 750,080 / 191,071 / 155,657 | 106,161 / 30,650 / 24,701 |
| Terser | 756,796 / 186,215 / **150,480** | 106,458 / 30,474 / **24,421** |
| Oxc | **742,144** / **185,182** / 150,563 | **105,160** / **30,306** / 24,481 |
| shipped (unminified) | 2,133,699 / 420,158 / 314,539 | n/a |

threelil `dist/three.module.js` at 95fa052: 116,007 / 35,584 / 29,212, i.e. +10% raw, +17% gzip, +20% brotli
against the best original on the converted boundary. It also exports 282 names vs 269: 13 internals `three` does not
export (`LinearToSRGB`, `SRGBToLinear`, `ReversedDepthFuncs`, `arrayMax`, `arrayMin`, `arrayNeedsUint32`,
`createElementNS`, `getTypedArray`, `isTypedArray`, `probeAsync`, `toNormalizedProjectionMatrix`,
`toReversedProjectionMatrix`, `yieldToMain`): an ABI difference for the core lane (entry `src/three.lil`).

## Comparison data and site (round 2)

`npm run build:comparison` (`scripts/infra/build-comparison.mjs`) writes `site/comparison.json` (schemaVersion 4, the
schema of every `*lil` port, read by `~/lilscript/web/scripts/refresh-library-data.mjs`) and
`site/comparison-builds.json` (commands, receipts, validation). Steps: original lanes on the converted boundary; one
fresh compile per objective (`--objective raw|gzip|brotli --cache off --jobs 1`, `lilscript.toml` otherwise, effort
16) under the shared compiler lock (`scripts/infra/compiler-lock.mjs`, same lock file as `scripts/build.mjs`); the
upstream unit tests against every artifact (`THREELIL_ARTIFACT`), both sides. Artifacts and per-objective configs
are committed under `site/comparison-artifacts/`, hash-checked by `--verify`, `build-site` and
`test/site/site.test.mjs`. `npm run build:site` assembles `_site/` (+ `original-lanes.json`), deployed by
`.github/workflows/pages.yml` (copied from playcanvaslil).

Measured 28 Nov 2026, converted boundary (44 files, 269 shared exports, threelil 13 additional):

| Objective | LilScript (build s) | best original | delta |
| --- | --- | --- | --- |
| raw | 113,289 (10.9) | Oxc 105,160 | +7.7% |
| gzip-9 | 35,569 (7.6) | Oxc 30,306 | +17.4% |
| brotli-11 | 29,212 (12.1) | Terser 24,421 | +19.6% |

Validation: 1331/1334 passed for each objective, same list as upstream. Original artifacts: 1319/1334, 12 Color
tests differ from a harness limit, not a build defect: a file is redirected only when the artifact exports all its
names, and `ColorManagement.js` also exports `LinearToSRGB`/`SRGBToLinear`, which `three` does not, so upstream's
`ColorManagement` (separate state) stays live next to the artifact's `Color`.

Still missing for `refresh-library-data.mjs`: `site/package-build.json` with `validation.ok` (package snapshot,
`npm pack` + tests) and the published Pages site.

## Package evidence and Pages (round 3)

GitHub Pages was not enabled on `yeargun/threelil`, so the first deploy failed in `actions/configure-pages`
("Resource not accessible by integration"); enabled once with `gh api -X POST repos/yeargun/threelil/pages -f
build_type=workflow`. The site is live at https://yeargun.github.io/threelil/.

`npm run build:package` (`scripts/infra/package-build.mjs`, adapted from playcanvaslil's `package-download.mjs`)
builds `dist` with `lilscript.toml`, runs `npm test` against it and `npm pack --dry-run` of the staged package
(package.json without scripts/devDependencies, `files` = the advertised entries, README, licenses), then snapshots
the entry files into `site/package-artifacts/` and writes `site/package-build.json` (validation receipts with log
hashes in `site/package-validation/`, source and compiler hashes, source commit). `build-site` re-checks the
snapshot and log hashes, packs the snapshot into `_site/downloads/package.tgz` and writes the enriched
`_site/package-build.json` that `refresh-library-data.mjs` reads (`validation.ok`).

Why a snapshot and not `dist/` directly: every lane rebuilds and commits `dist` when it lands, so a hash check
against `dist` would fail the Pages workflow on each other lane's push. The snapshot is what was validated; it is
refreshed by rerunning `build:package` (the site shows its commit and time).

Known flake (core lane's `test/differential/BufferAttribute.diff.mjs`, about half of runs): `seq 1294 ... applyMatrix3
result.array.11: upstream 65501 vs threelil 65535`. Both are half-float NaN encodings (0xFFDD, 0xFFFF). Upstream
`toHalfFloat` writes the value to a `Float32Array` and reads the bits back; for NaN, ECMAScript's SetValueInBuffer
lets the engine choose any NaN encoding, so the payload depends on V8's tier (the sequence is reached only after
warm-up; seeds are fixed). Not a port defect; the comparison should treat every half NaN (exponent 0x1F, mantissa
non-zero) as equal. Round 3 package validation at 90ffdf9 passed on the third attempt (two runs hit this flake).

Round 3 numbers (converted boundary at 90ffdf9: 180 files incl. the ShaderChunk sources, 279 of 443 exports, 1331/1334 per objective, same list as
upstream): see `site/comparison.json`.
