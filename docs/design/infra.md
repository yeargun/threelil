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

## Rendering suite (round 4)

`npm run test:render` (`test/render/run.mjs`, puppeteer-core 25.18.1 driving the cached chrome-headless-shell
151.0.7922.47, `--use-angle=swiftshader`, 400x250 @1x, one browser, a fresh browser context per page). Upstream's
`test/e2e/deterministic-injection.js` (seeded `Math.random`, clocks frozen at 0, exactly one animation frame released
after network idle) and `clean-page.js` are used verbatim; `test/render/gl-recorder.js` wraps every
`WebGL(2)RenderingContext.prototype` method. `test/render/server.mjs` serves `vendor/three` twice: `/upstream/` as
shipped (`build/three.module.js`) and `/threelil/`, where `build/three.module.js` is `export * from '../src/Three.js'`
and every upstream module whose public names the build provides is a shim re-exporting them from `dist` (the rule of
`test/redirect-loader.mjs`); the rest is upstream source with the rollup `glsl()` transform. Example HTML and import
maps are untouched, so addons (`examples/jsm`) run unmodified against threelil.

Compared per example: every `shaderSource` text in order (and as a multiset), every GL call with serialised arguments
before the frame (count + FNV-1a) and in the frame (full list, first differing call reported), console/page errors,
and the screenshot pixel by pixel (decoded in the browser, no image dependency). 43 WebGL examples cover the brief's
list (materials, lights + 3 shadow maps, skinning + morph, instancing, post-processing addons, GLTF/OBJ loaders,
OrbitControls, points/lines/sprites, render targets, env maps, raycast picking).

`--self-check` renders upstream twice: 41/43 reproduce exactly; `webgl_materials_car` and `webgl_animation_keyframes`
do not (DRACO worker decode order changes the order of program compiles and draw calls), so `run.mjs` judges those
two on the program multiset + pixels + errors only (`reports/render-self-check.json` drives this). `ERR_ABORTED`
request failures on large assets appear at random on both sides and are not counted as errors.

Result at dist `cec35c2c` (87 upstream modules served from threelil, WebGLRenderer still upstream): **43/43 equal**,
0 differing pixels in all 43, programs equal in 43, frame streams equal in 42 (the other one is nondeterministic
upstream too). ~6 min for the full run. Report: `reports/render.json` (also on the site).

Data refresh at 3955cb4: converted boundary 217 files, 314 shared exports; raw 333,455 vs Oxc 313,191 (+6.5%), gzip
80,859 vs Oxc 73,342 (+10.2%), brotli 66,951 vs Oxc 60,780 (+10.2%); validation 1331/1334 for all three LilScript
artifacts and now also for all five original lanes (the Color harness gap is gone).

## Benchmarks (round 5)

One command: `npm run bench` (`benchmarks/all.mjs`) runs every Node suite (`benchmarks/*.workloads.mjs`) and the
browser renderer suite, and writes `reports/bench.json` (site section "Runtime speed"). `--only <suite>[,browser]`,
`--no-browser`, `--browser-only` write `test-output/bench-partial.json` instead, so a lane can measure its slice
without touching the published report.

- **Node** (`benchmarks/run.mjs`, existing runner from the lanes): one fresh process per workload and side, sides
  alternate, 300 ms warm-up, 25 samples of at least 5 ms, median; median over runs; both sides must return the
  same checksum. New: a suite exporting `mixed = true` runs both sides on upstream *source*
  (`vendor/three/src/Three.js`), the threelil side with `test/register-loader.mjs` (converted modules served from
  the build). Comparing mixed threelil against the shipped single-file build would mix module-boundary effects into
  the number; with source on both sides the only difference is the converted code.
- **`scene` suite** (mixed): frustum culling 10k meshes, raycast of a 1,002,528-triangle PlaneGeometry and of a 10k
  mesh scene, computeVertexNormals on a 33k-vertex TorusKnot, AnimationMixer with 1k 12-bone characters,
  ObjectLoader.parse of a 1k-object scene, Box3.setFromObject over 10k meshes, Scene.toJSON. Scenes are built
  with an LCG, never Math.random.
- **Browser** (`benchmarks/browser/scene.html` + `run.mjs`): served by the rendering-suite server under
  `/upstream/bench/` and `/threelil/bench/`, so the scene code is identical and only `three` differs. Same Chrome,
  SwiftShader. Scenes: 1k/10k/50k meshes (3 geometries, 8 MeshStandardMaterials), InstancedMesh 50k with 1k
  matrices rewritten per frame, 100 SkinnedMesh characters with their own mixers, 1k meshes with directional +
  spot PCF-soft shadows. 30 warm frames then 120 measured; per frame `update + renderer.render` timed,
  `gl.finish()` between frames outside the timing. First try without isolation gave 100 us `performance.now`
  steps (frames are 0.4–0.8 ms at 1k meshes, so ratios came out 1.0/1.25/1.2 from quantisation); the bench
  pages are now served with COOP/COEP (`crossOriginIsolated`, 5 us resolution), and the report checks it.
  `sameWork` = equal draw calls, triangles and program count on both sides.
- Closed world is not measured yet: it needs the LilScript apps in `examples/` (next infra step).

## Example apps, closed world (round 6)

`examples/<id>/threelil/main.lil` + `examples/<id>/three/main.js`, eight apps (`examples/apps.json`): rotating cube,
lit scene with shadows, instanced field (10k), skinned character via GLTFLoader, particles (50k points), raycast
picking (500 cubes), render-target post effect, animation mixer (25 keyframed boxes). `npm run build:examples`
(`scripts/infra/build-examples.mjs`) compiles each LilScript app closed world (`examples/lilscript.toml`: the
package options, effort 16, no public entry) and bundles each twin with Vite 8.3.8 (Oxc minifier) twice:
- **same boundary**: classes not converted yet (WebGLRenderer, every geometry, WebGLRenderTarget) and the GLTFLoader
  addon enter the LilScript app through `import extern` from upstream `three`. The twin is bundled with exactly
  those names external: a Vite plugin resolves `three` to a module that re-exports every other name from its
  upstream source file (glsl() transform, `moduleSideEffects: false`), so both sides carry the same converted code.
  The build refuses a twin that imports a name the LilScript app neither imports nor externs, and notes externs
  whose file has become converted (switch them to the threelil module as lanes land).
- **whole**: the twin with all of `three@0.187.0` from node_modules (informational while the renderer is upstream).

Pages (`site/examples/<id>/`): `index.html` shows both side by side; both pages use one import map
(`three` → `site/examples/vendor/three.module.js`, a Vite build of upstream, `three/addons/` → the addon builds).
Sizes in `reports/examples.json` (site section "Example apps"). `npm run test:examples` (`test/examples/run.mjs`)
runs every page in headless Chrome (SwiftShader, 480x300), with the harness driving rAF at a fixed 1/60 s clock and
seeded `Math.random`, 30 frames, and compares the screenshots with the twin: `reports/examples-render.json`.

Measured 28 Nov 2026 (compiler 02035fd0, lane at 8faf4a3), bytes raw / gzip -9 / brotli 11:

| App | threelil | JS twin, same boundary | brotli delta | JS twin, whole |
| --- | --- | --- | --- | --- |
| rotating-cube | 128,860 / 39,175 / 32,014 | 121,891 / 33,450 / 26,908 | +19.0% | 525,614 / 128,440 / 105,490 |
| lit-shadows | 132,584 / 40,435 / 33,019 | 130,454 / 35,790 / 28,601 | +15.4% | 531,609 / 130,030 / 106,808 |
| instanced-field | 145,020 / 43,624 / 35,561 | 134,395 / 36,806 / 29,555 | +20.3% | 533,019 / 130,271 / 106,985 |
| skinned-gltf | 170,768 / 51,273 / 42,166 | 166,498 / 45,417 / 37,019 | +13.9% | 633,310 / 156,244 / 128,042 |
| particles | 113,884 / 34,889 / 28,634 | 110,297 / 30,254 / 24,879 | +15.1% | 527,683 / 128,939 / 106,025 |
| raycast-picking | 136,483 / 41,076 / 33,538 | 131,922 / 36,212 / 28,906 | +16.0% | 531,836 / 130,063 / 106,727 |
| render-target | 130,718 / 39,686 / 32,385 | 124,129 / 34,152 / 27,257 | +18.8% | 526,053 / 128,636 / 105,671 |
| animation-mixer | 168,173 / 51,045 / 42,066 | 166,416 / 45,444 / 37,031 | +13.6% | 549,327 / 134,800 / 110,805 |
| total | 1,126,490 / 341,203 / 279,383 | 1,086,002 / 297,525 / 240,156 | +16.3% | |

threelil loses every app on every codec (raw +1..+8%, brotli +14..+20%). The closed world is not dissolving
anything yet: a cube with four threelil classes is 128,860 B raw. Causes: every leaf module still has
`export constructor` and top-level `defineMethod`/`defineAccessor` (the brief's pure-leaf rule, measured by the
shaders lane at −88% raw when removed), and Object3D declares no typed fields, so apps reach `position`,
`rotation`, `castShadow` through `JsValue` views (`(mesh as JsValue).rotation`), which keeps every dynamic name.
The same-boundary twin is large too (121 KB for the cube) because upstream's Mesh/Material/Object3D graph pulls
BufferGeometry, Raycaster, Matrix4, Color management and EventDispatcher.

**None of the LilScript builds runs**: each throws `Cannot access '<x>' before initialization` while its modules
initialize (Matrix4's `_v1 = new Vector3()` before Vector3's class, or Vector3's `new Quaternion()` before
Quaternion's, depending on import order). The public `dist` orders the same modules correctly. Filed as
`docs/compiler-issues/infra.md` issue 1, with the core-lane side: the math import cycle exists only in the port.
The JS twins render all eight scenes (0 errors). The render check is 0/8 until that is fixed.
Not measured yet: closed-world runtime speed (needs the LilScript builds to run).

## LilScript-native variation of the comparison row (round 7)

The other ports publish `variations.native` in `site/comparison.json` beside the drop-in row, and
`~/lilscript/web/scripts/refresh-library-data.mjs` and `landing-cards.mjs` show it as "LilScript-native
(closed-world)". It uses the same shape here as in cnlil/mobxlil: `site/comparison-artifacts/lilscript-native-entry.lil`
imports every boundary export from `src/three.lil` and exports one `JsValue` array holding them, so the 408 JS export
names and the named-export facade go away. Everything else is `lilscript.toml` (effort 16, properties mangled), with
one compile per objective and caches off. Importing from the package entry starts the graph at `src/three.lil`, so
these builds initialize in the public order and are not hit by issue 1 (the TDZ cycle that breaks the example apps).
`build-comparison.mjs` also loads every native artifact in Node and checks that it returns 408 defined values and
that `new Vector3(1,2,3).length() === Math.sqrt(14)`. Upstream unit tests can't run against it because it has no
named exports.

Measured 28 Nov 2026 on 096fa18 (331 converted files, 408 of 443 exports), compiler 02035fd0, bytes:

| Objective | Original best | Drop-in threelil | Native threelil |
| --- | --- | --- | --- |
| raw | 530,616 (Oxc) | 535,470 (+0.9%) | 526,387 (−0.8%) |
| gzip-9 | 126,827 (Oxc) | 136,599 (+7.7%) | 133,779 (+5.5%) |
| brotli-11 | 103,310 (Oxc) | 111,547 (+8.0%) | 109,326 (+5.8%) |

Dropping the export facade saves only ~2% (9 KB raw, 2.2 KB brotli). The compressed loss comes from the library
code itself (glue, kept names, transliterated shapes), not from the ABI line. On the original side, Vite (Rolldown +
Oxc) is 531,242 / 127,107 / 103,523, and Oxc alone is the smallest on every codec.

## Size by lane and by file (round 8)

The brief asks the infra lane for a per-lane/per-file size breakdown, so each lane can see where its bytes go
without building its own slice entry. `node scripts/infra/size-breakdown.mjs` → `reports/size-breakdown.json`, site
section "Where the bytes go".

Method: attribute every output byte to a source file through source maps, on both sides of the same converted
boundary.
- threelil: the root `lilscript.toml` (effort 16, entry `src/three.lil`) plus `source_maps = "external"`,
  `sources_content = false`, built in `.tmp/size-breakdown/lil`. Map bytes enter the objective, so this build can
  differ from `dist`. Measured, it doesn't by much: 545,760 / 139,303 / 113,944 against 545,301 / 138,999 / 113,394.
- upstream: Rolldown (Oxc minifier) with a map on `.tmp/original-src/converted-entry.js`, 535,654 / 127,237 /
  103,474. It is within 1% of the best lane (Oxc raw 530,787, gzip 126,773; Vite brotli 103,360).
- A segment runs until the next one, across line breaks. Upstream's multi-line GLSL template strings need this:
  counting only same-line columns left 140 KB of upstream unattributed.
- Segments the compiler emits without a source: string tables (`x=f("k1|k2|…","v1~v2~…")`) go to the one `.lil`
  file that has their first keys as words. That is 161,290 B in 2 pieces, the ShaderChunk GLSL and Color's
  names. The export statement goes to `(export facade)`, 9,067 B. upstream has the same 9,069 B unmapped. Pieces that
  contain forwarding method shells go to `(method shells)`, 11,220 B. The rest (4,168 pieces, 55,648 B: `if(`,
  `for(let a=0;`, class headers, enum constants) goes to the preceding mapped file. Upstream has only 964 B of that
  kind.
- Lanes follow the brief's ownership table by upstream path (math, utils and constants count as core). Raw bytes
  add up to both files exactly (site test). Gzip/Brotli per lane compress that lane's fragments alone. That makes
  the two sides comparable, but the per-lane figures don't add up to the whole file.
- threelil merges some upstream files (Materials.lil, Curves.lil, Radial.lil, Paths.lil, Primitives.lil…), so per-file
  rows show `x vs 0` / `0 vs y` pairs. The lane rows are the fair comparison.

Measured 28 Nov 2026 on 2c9593d (boundary 415 exports), compiler 02035fd0. Ratio is threelil / upstream with each lane
compressed alone:

| Lane | Files | threelil raw / br | upstream raw / br | ratio raw / gz / br |
| --- | --- | --- | --- | --- |
| core | 84 | 187,123 / 47,575 | 184,486 / 39,640 | 1.014 / 1.223 / 1.200 |
| shaders | 7 | 167,324 / 24,228 | 160,202 / 24,073 | 1.044 / 1.008 / 1.006 |
| geometry | 49 | 48,516 / 13,889 | 54,458 / 14,483 | 0.891 / 0.970 / 0.959 |
| materials | 37 | 47,622 / 8,815 | 50,170 / 8,007 | 0.949 / 1.102 / 1.101 |
| loaders | 21 | 37,787 / 10,386 | 37,312 / 9,087 | 1.013 / 1.135 / 1.143 |
| animation | 14 | 34,762 / 9,377 | 35,064 / 8,652 | 0.991 / 1.092 / 1.084 |
| webgl | 2 | 2,323 / 726 | 4,683 / 803 | 0.496 / 0.874 / 0.904 |
| (method shells) | | 11,220 / 2,398 | 0 | |
| (export facade) | | 9,067 / 2,632 | 9,069 / 2,762 | |

Cross-check: the animation lane's own slice measurement (`test/animation/size`, own bytes vs Oxc) gives 1.081 under
Brotli; this gives 1.084.

Reading:
- Raw is level or smaller in every lane, and geometry wins on every codec. The loss is in compressibility: core
  +7.9 KB brotli, loaders +1.3 KB, materials +0.8 KB, animation +0.7 KB. Core carries most of it.
- Forwarding methods (`m(a){return f(this,a)}`, animation's compiler issue A7) across the whole library: 279 of them,
  9,804 B raw in `dist`.
- Largest per-file raw losses where the files pair up: AnimationMixer +5,072, BufferGeometry +2,777, BufferAttribute
  +1,411, MathUtils +766, the texture subclasses (DataTexture, CubeTexture, VideoTexture, CompressedTexture,
  DepthTexture: +400..+840 each), ShaderChunk table +7,923 raw but +146 br.

Comparison data refreshed the same round (2c9593d, 415 of 443 exports, compiler 02035fd0). Drop-in raw 541,698 vs Oxc
530,787 (+2.1%), gzip 138,934 vs Oxc 126,773 (+9.6%), brotli 113,394 vs Vite 103,360 (+9.7%). Native 532,461 /
136,128 / 111,162 (+0.3 / +7.4 / +7.5%). Round 7 measured +0.9 / +7.7 / +8.0% on 408 exports, so the loss grew as
loaders, animation and geometry landed. Upstream tests 1331/1334 on all 3 LilScript and 5 original artifacts.

## Rendering suite re-run, library-init random (round 9)

First re-run since round 4, at e0f7b9a (dist `68ee17d9`, 193 upstream modules now served from threelil, up from
87): 32 of 43 equal. All 11 failures were examples whose scene comes from `Math.random` (webgl_camera,
instancing_dynamic/performance, postprocessing(+outline), points_sprites/billboards, buffergeometry_points/lines,
sprites, interactive_cubes): the first differing GL call is a `bufferData` of positions or a colour uniform.
Cause: upstream's module initialisation draws 80 `Math.random` values (4 per UUID: BufferGeometry's `_object`, two
module-level `_mesh`, a `Camera`, the renderer's six empty textures with their `Source`s); threelil's public build
draws 0 in Node and 52 in the browser's mixed mode. Per constructor the count is identical (4 per Object3D, Mesh,
BufferGeometry, Material). Upstream's injection seeds `Math.random` before any script, so the example drew from a
shifted stream. Nothing a user sees depends on this: in a real page `Math.random` is not seeded, and a module that
seeds it after `import 'three'` runs after three's initialisation on both sides. The scratch objects are internals
(brief: object identity of internal helpers is not fixed).

Harness change: `test/render/random-reseed.js` (after the upstream injection) keeps the same generator and seed, counts
calls, and restarts from the seed when `build/three.module.js` finishes evaluating (both views; `server.mjs` `after`).
The count each side drew during initialisation is in every row (`libraryInitRandomCalls`, 80 / 52 in all 43).
`--strict-random` turns the reseed off and shows the 11 differences again.

Result: **43/43 equal, 0 differing pixels in all 43**; programs equal in 42, frame streams equal in 41 (the two
outside are the DRACO examples, nondeterministic upstream too: `webgl_materials_car`, `webgl_animation_keyframes`).

Example apps re-measured the same round (compiler 02035fd0). Externs switched to threelil modules where the file is
converted: BoxGeometry (5 apps), ConeGeometry, PlaneGeometry (lit-shadows, render-target), TorusKnotGeometry.
skinned-gltf keeps PlaneGeometry as an extern: with the GLTFLoader addon the compiler refuses the switch
(`docs/compiler-issues/infra.md` issue 4). `clipAction` is now `AnimationAction?` (animation lane), so the apps
narrow it before `play()` (`?.` method calls are not supported yet). The stale-extern check in build-examples looked
names up in barrel files first (`src/geometries/Geometries.js`, todo) and missed PlaneGeometry/TorusKnotGeometry; a
file named after the export now wins.

| App | threelil | JS twin, same boundary | brotli delta |
| --- | --- | --- | --- |
| rotating-cube | 128,640 / 40,218 / 32,411 | 123,104 / 33,947 / 27,379 | +18.4% |
| lit-shadows | 134,496 / 42,150 / 34,034 | 133,696 / 36,885 / 29,443 | +15.6% |
| instanced-field | 147,018 / 44,967 / 36,230 | 136,357 / 37,508 / 30,135 | +20.2% |
| skinned-gltf | 167,310 / 50,326 / 41,393 | 166,498 / 45,417 / 37,019 | +11.8% |
| particles | 112,552 / 34,733 / 28,423 | 110,297 / 30,254 / 24,879 | +14.2% |
| raycast-picking | 135,785 / 42,030 / 33,959 | 133,136 / 36,719 / 29,394 | +15.5% |
| render-target | 131,467 / 40,913 / 32,941 | 126,107 / 34,826 / 27,885 | +18.1% |
| animation-mixer | 166,471 / 51,511 / 41,890 | 167,638 / 45,938 / 37,368 | +12.1% |
| total | 1,123,739 / 346,848 / 281,281 | 1,096,833 / 301,494 / 243,502 | +15.5% |

Raw wins 1 of 8 (animation-mixer), gzip and brotli 0 of 8. Round 6: brotli +16.3% on the old boundary. Render check
still 0/8: every threelil app throws `Cannot access '<x>' before initialization` (issue 1; the math import cycle is
still in src/math). The 8 JS twins render.

Benchmarks re-run the same round (`npm run bench`, e0f7b9a, Node 26.13, other lanes compiling on the machine): Node
147 workloads (round 5: 91), 88 faster, geometric mean ratio 0.838, all checksums equal; browser 3 of 6 scenes
faster, geometric mean frame ratio 1.01 (meshes 1k 0.994, 10k 1.03, instancing 10k 1.04, skinning 100 0.977,
shadows 300 1.029). Largest losses: Object3D `traverse 100k` 3.01 (round 5: 2.76), BufferAttribute construct+clone
1.78, BufferGeometryLoader.parse 2k 1.59, normalized Int16 get/set 1.51, Float16 applyMatrix4 1.45, MeshStandardMaterial
clone 1.42, AnimationMixer 1k skinned characters 1.41 (round 5: 0.956). Up more than 0.15 since round 5: AnimationMixer
1k characters, Matrix4 compose/decompose (1.01 → 1.31), Frustum cull 10k (1.20 → 1.40), Box3 expandByPoint/applyMatrix4
(0.99 → 1.21), AnimationUtils.subclip, mixer core 1k PropertyMixers, Vector3 fromBufferAttribute, lookAt +
getWorldPosition, clone basic uniforms. Some of that may be noise from the shared machine; a lane confirms with
`npm run bench -- --only <suite> --no-browser`.

## Comparison and size breakdown re-measured (round 10)

At origin/main 3793be0 (418 of 443 exports; the first run at 1c71be0 differed by under 0.1%), compiler base 3cbdfd53, effort 16, raw / gzip / Brotli. All 8 artifacts (3 LilScript,
5 original) pass 1331/1334 upstream tests.

| Build | raw | gzip | Brotli |
| --- | --- | --- | --- |
| best original (Oxc for all three) | 530,850 | 126,603 | 103,275 |
| Vite (Rolldown + Oxc) | 531,476 | 126,883 | 103,295 |
| threelil drop-in, per-codec compile | 550,932 (+3.8%) | 142,385 (+12.5%) | 116,981 (+13.3%) |
| threelil native, same boundary | 541,609 (+2.0%) | 139,288 (+10.0%) | 114,597 (+11.0%) |

Round 8 (415 exports): drop-in +2.1 / +9.6 / +9.7%. The size breakdown shows where the extra comes from:

| Lane | r8 threelil / upstream br | r10 threelil / upstream br | r10 ratio raw / gz / br |
| --- | --- | --- | --- |
| geometry (49 → 51 files) | 13,889 / 14,483 | 18,032 / 14,472 | 1.141 / 1.262 / 1.246 |
| core | 47,575 / 39,640 | 46,836 / 39,717 | 0.986 / 1.194 / 1.179 |
| loaders | 10,386 / 9,087 | 10,538 / 9,080 | 1.030 / 1.154 / 1.161 |
| materials | 8,815 / 8,007 | 8,735 / 8,000 | 0.960 / 1.094 / 1.092 |
| animation | 9,377 / 8,652 | 9,360 / 8,651 | 0.984 / 1.087 / 1.082 |
| shaders | 24,228 / 24,073 | 24,243 / 24,105 | 1.041 / 1.007 / 1.006 |
| webgl | 726 / 803 | 726 / 803 | 0.496 / 0.872 / 0.904 |

Geometry accounts for the change: +4,143 B Brotli on the threelil side, and the upstream side did not move. The new
bytes are `src/geometries/Shapes.lil` (3,146 B br: ShapeGeometry and ExtrudeGeometry, geometry round 8) and
`Derived.lil` (1,988 B br: Edges, Wireframe and Tube, geometry round 7). The upstream side already counted those
classes at round 8, because upstream's ObjectLoader imports the whole `Geometries.js` barrel. So the geometry ratio
moved from 0.959 to 1.246 on Brotli: threelil added the code for these five classes, and the upstream total stayed
where it was. The geometry lane can check these two files with its own slice comparison. Core is 739 B smaller than at round 8.

Compiler issue 1 was checked again on both binaries (`~/lilscript` 3cbdfd53 and the compiler lane's e07d89fd); see
`docs/compiler-issues/infra.md`. The example apps still fail at startup, so closed-world speed is still not measured.

## GPU renderer benchmark, `npm run bench:gpu` (round 11)

The shared brief (29 Nov) puts every published renderer number on the real GPU in a visible Chrome window. The
prototype it names (`~/eddocu-work/threelil/gpu-bench/`) was not on disk, so the runner is new:

- `benchmarks/browser/run-gpu.mjs`: Chrome for Testing 151 with `headless: false` and no SwiftShader flags, viewport
  1280×720 CSS px at devicePixelRatio 2. It reuses the rendering suite's server for scenes and a static server on
  `site/` for the apps. Each row alternates upstream and threelil in fresh tabs, 5 runs per side by default. It
  writes `reports/bench-gpu.json` with the GPU string, Chrome version, commit, `os.loadavg()` at start and end, retries
  and Chrome relaunches.
- `benchmarks/browser/gpu-probe.js` is injected before any page script on both sides. It wraps
  `requestAnimationFrame`, so the page's own loop is what gets measured, for scenes and apps alike. Callbacks are
  grouped per frame by rAF timestamp. Phases: 60 warm frames; then 240 frames without sync (CPU ms = callback
  time, displayed fps, p95 and median rAF interval); then 90 frames with a 1-pixel `readPixels` on every WebGL
  context the page made (GPU-inclusive ms). First frame is navigation start to the first frame synced with
  `readPixels`. Per row: the median over runs of each run's median.
- Scenes: `scene.html?gpu=1` builds the same scenes as the headless bench, but full-window, at devicePixelRatio, with
  antialias, on `renderer.setAnimationLoop`. Default list: meshes 1k/10k/50k, instancing 10k/50k, skinning 100,
  shadows 300/1000. The headless mode of `scene.html` is unchanged.
- Apps: `site/examples/<id>/three.js` is now the Vite-built twin (`full` in `reports/examples.json`: three and the
  addons bundled, Oxc-minified), not the twin's source through the import map. So the site, `test:examples` and
  `bench:gpu` all run the build the closed-world size rows compare. Before the rebase all eight twins rendered with
  no errors and all eight threelil apps still threw the issue-1 TDZ (0/8). After rebasing on the core fix for the
  Matrix4 closed-world TDZ cycle, `test:examples` gives 8/8 identical frames, threelil vs Vite twin. Sizes on the
  core lane's rebuilt apps (raw/gz/br): threelil 1,046,095 / 317,336 / 262,646 vs twin on the same boundary
  1,096,833 / 301,494 / 243,502. Wins: raw 8/8, gzip 0/8, Brotli 0/8 (Brotli +7.9%; round 9 was +15.5%).
- Site: section `#bench-gpu` ("Rendering on the GPU") shows the last run with date, commit, load and retries, or a
  note that none is published yet. The headless SwiftShader scene table is no longer shown in `#bench`. Those
  timings stay in `reports/bench.json` for lanes to iterate on and are not published as performance.

Smoke runs this round, 1–3 runs per side, not published (shared machine, load average 11–70 on 12 cores):
meshes:1000 upstream CPU 0.98–1.27 ms, GPU-inclusive 3.8–4.1 ms; threelil 1.07–1.34 / 4.2–4.6 ms (ratio 1.03–1.17).
Apps rotating-cube and lit-shadows, upstream twin: CPU 0.10 / 0.20 ms, GPU 1.10 / 1.80 ms, first frame 78 / 316 ms.
GPU string: "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)".

The full run was started twice during this round. Each time the visible window was closed under it after a few
runs; the brief, updated during the round, explains why: the window took focus on the owner's screen. The runner
now refuses to start without a TTY unless `THREELIL_GPU_RUN=1` is set, so unattended lane rounds cannot start it.
It runs only when the owner asks. No `reports/bench-gpu.json` is committed until then.

## Re-measured on 2d399e4, headless app timing (round 12)

At origin/main 2d399e4 (421 of 443 exports), compiler base 3cbdfd53, effort 16, raw / gzip / Brotli. All 8 artifacts
pass 1331/1334 upstream tests.

| Build | raw | gzip | Brotli |
| --- | --- | --- | --- |
| best original (Oxc for all three) | 533,955 | 127,318 | 103,949 |
| Vite (Rolldown + Oxc) | 534,743 | 127,618 | 103,978 |
| threelil drop-in, per-codec compile | 553,116 (+3.6%) | 143,191 (+12.5%) | 117,568 (+13.1%) |
| threelil native, same boundary | 543,723 (+1.8%) | 140,239 (+10.1%) | 115,281 (+10.9%) |

Round 10 (418 exports): drop-in +3.8 / +12.5 / +13.3%, native +2.0 / +10.0 / +11.0%. So the ratios barely moved.

Size breakdown (Brotli threelil / upstream, ratio raw / gz / br): core 46,818 / 39,723 (1.179 br, +7,095 B, the
largest absolute loss), geometry 19,069 / 15,057 (1.266; 53 files, r10 1.246), loaders 10,447 / 9,072 (1.152),
animation 9,411 / 8,652 (1.088), materials 8,572 / 8,003 (1.071, r10 1.092), shaders 24,202 / 24,068 (1.006),
webgl 728 / 804. A new unattributed row, "(method shells)", is 11,638 raw / 2,511 br: 133 compiler-emitted
pieces without a source origin. They are counted apart from the lanes because the compiler gives them no origin.
The committed `reports/size-breakdown.json` is the geometry lane's regeneration at d515d4f (after the helpers
landed and its fix that counts the export statement in the facade, fad5fa0): geometry 22,556 / 18,007 br
(1.067 / 1.264 / 1.253), core 46,782 / 39,730, webgl 1,399 / 1,497, method shells 11,711 raw / 2,521 br.

Rendering suite: 43/43 equal, 0 px in all 43; programs equal 42, frames 41 (the two DRACO examples, as before).

`npm run bench:headless` (`run-gpu.mjs --headless`) runs the bench:gpu rows and probe in headless Chrome for
Testing, with no window, so any lane can start it. It writes `reports/bench-headless.json` (`published: false`),
and that report is never shown on the site. On this Mac, new-headless Chrome still renders through ANGLE Metal on
the M3 Pro, not SwiftShader, so a lane can time the closed-world apps (Vite twin vs LilScript build) on the real
GPU path. Smoke run, 1 run per side, load ~8: meshes:1000 CPU 0.97 vs 0.99 ms; rotating-cube and lit-shadows
0.10 vs 0.10 ms CPU, GPU-inclusive 1.30 / 1.20 and 1.60 / 1.60 ms. Also fixed: the report's `gpu` field was being
overwritten by the frame-count config (`...cfg`). The config now goes under `frames`.

Bench (`npm run bench`, load 20–48, shared machine): Node 164 workloads, 113 faster, geomean 0.802 (round 9: 147, 88,
0.838), checksums equal. Worst: traverse 100k 2.82 (r9 3.01), tracks construct + validate 1.20, Vector3
add/scale/dot 1.14, ShapeGeometry() x200 1.12, AnimationMixer 1k characters 1.12 (r9 1.41). Headless SwiftShader
scenes 5/6 faster, geomean 0.982 (unpublished, iteration only).

## Examples rebuilt, closed-world app timing (round 13)

`npm run build:examples` on af1af3b (compiler ~/lilscript 62a4d082, effort 16), raw / gzip / Brotli, all 8 apps:
threelil 1,070,145 / 323,614 / 267,425 vs the JS twin on the same boundary 1,107,841 / 304,405 / 245,852 (wins raw
8/8, gzip 0, Brotli 0; Brotli +8.8%, r11 +7.9%). `test:examples` 8/8 equal frames, 0 px.

- render-target now imports the converted `src/renderers/WebGLRenderTarget.lil` instead of `import extern` from
  upstream. Its build went 117,318 / 36,048 / 29,765 to 135,036 / 40,245 / 33,101 and its twin's same boundary
  126,107 / 34,826 / 27,885 to 137,115 / 37,737 / 30,235: RenderTarget and Texture are counted on both sides
  now, and the threelil side grew by 17.7 KB raw against 11.0 KB on the twin. The cube, array and 3D targets are
  not in the bundle (their `isWebGL*RenderTarget` flags are absent), even though the leaf has `export constructor`.
- skinned-gltf: switching PlaneGeometry to the converted module still fails with compiler issue 4 ("a foreign module
  must evaluate after a source initializer"), so it keeps the extern.

Headless app timing (`bench:headless`, apps only, 5 runs per side, load 13 rising to 93 at the end, not published).
The app pages are now served cross-origin isolated (COOP/COEP, as the scene pages already were), so
`performance.now()` resolves 5 us instead of 100 us. Before this, every small app read 0.10 ms on both sides. The
report records `isolated` per side. CPU ms per frame upstream / threelil: rotating-cube 0.065 / 0.070,
lit-shadows 0.110 / 0.135, instanced-field 0.680 / 0.705, skinned-gltf 0.240 / 0.230, particles 0.055 / 0.045,
raycast-picking 0.720 / 0.730, render-target 0.095 / 0.100, animation-mixer 0.335 / 0.345. Geomeans: CPU 1.021
(2 of 8 faster), GPU-inclusive 0.979 (6 of 8 faster), first frame 1.074. Both sides still render through
upstream's WebGLRenderer (todo), so most of the CPU frame is the same code. lit-shadows (1.23) is the one gap larger
than the 5 us step plus noise, and it is the row to profile once WebGLRenderer lands.

## Re-measured on 4206a8d (round 14)

At origin/main 4206a8d (webgl round 14's native WebGLOutput/WebGLBackground in; 440 of 443 exports, r12 421),
compiler base 3cbdfd53 (`LILSCRIPT_REVISION`), effort 16. All 8 artifacts pass 1331/1334 upstream tests.
devDependency pins are each still the newest release at least 7 days old (vite 8.3.8, rolldown 1.3.3, esbuild
0.28.2, terser 5.51.4, oxc-minify 0.159.0, puppeteer-core 25.18.1), so nothing was bumped.

| Build | raw | gzip | Brotli |
| --- | --- | --- | --- |
| best original (Oxc raw/gzip, Vite Brotli) | 550,682 | 131,913 | 107,243 |
| Vite (Rolldown + Oxc) | 551,477 | 132,214 | 107,243 |
| threelil drop-in, per-codec compile | 566,009 (+2.8%) | 147,570 (+11.9%) | 121,090 (+12.9%) |
| threelil native, same boundary | 556,435 (+1.0%) | 144,385 (+9.5%) | 118,784 (+10.8%) |

Round 12: drop-in +3.6 / +12.5 / +13.1%, native +1.8 / +10.1 / +10.9%. The raw gap halved; Brotli is about the same.

Size breakdown (Brotli threelil / upstream; ratio raw / gz / br): core 46,843 / 39,730 (0.986 / 1.195 / 1.179,
+7,113 B, still the largest loss), geometry 22,472 / 18,007 (1.059 / 1.260 / 1.248, +4,465), loaders 10,463 / 9,090
(1.151), animation 9,378 / 8,651 (1.084), materials 8,582 / 8,013 (1.071), shaders 24,213 / 24,050 (1.007),
webgl 1,397 / 1,497 (0.933). The "(method shells)" row has not changed: 11,711 raw / 2,517 br, 134 pieces. Compared with
r12, every lane is within ±85 B Brotli. Geometry's merged files (Shapes, Radial, Curves, Paths, Helpers) show as
"vs 0" per file because their upstream bytes are attributed to the original file names. The lane totals are the
numbers to read.

## Render suite and Node bench re-run on a300b3e (round 15)

At origin/main a300b3e (geometry round 15, loaders r18 in), committed dist.

`test:render`: 43 examples, pixels equal 43/43 (0 px). Programs equal 40 (r12 42), frame call streams 41
(the two DRACO pages, as before). The three new program differences (webgl_loader_gltf,
webgl_materials_envmaps_exr, webgl_materials_physical_transmission) are all the same shader: PMREMGenerator's
equirect-to-cube vertex program, which the webgl lane's conversion emits with the template-literal indentation
stripped (2209 → 2166 chars, same statements). PMREMGenerator's GLSL is internal, not a ShaderChunk/ShaderLib
string, so the brief allows the difference; it is a diagnostic only. physical_transmission still times out on
both sides before its first frame (as in r12), so its pixel equality covers the load screen only.

`bench` (Node, load 6 → 45 during the run, rising while other lanes built): 173 workloads (r12 164),
121 faster, geomean 0.804 (r12 0.802), checksums equal. Slower than 1.10: traverse 100k 4.38 (r12 2.82;
`Object3D.traverse` unchanged since r12, takes `JsValue` callback and recurses through `children[i].traverse`,
core lane), Vector3 add/scale/dot 1.16, Raycast 10k-mesh scene 1.13, Vector3 fromBufferAttribute 1.11.
Headless browser scenes (SwiftShader-free ANGLE Metal, not published as rendering performance): 1/6 faster,
geomean 1.014 (r12 5/6, 0.982); every scene is within 4% and the run overlapped load 40+, so this is noise
until a quiet re-run; both sides still render through upstream WebGLRenderer.

## Re-measured on 5dc1139, closed-world apps by lane (round 16)

At origin/main 5dc1139 (webgl r15 PMREMGenerator and loaders r20 in; 441 of 443 exports), committed dist, installed
compiler (`~/lilscript/target/release/lilscript`, built 28 Nov 19:04), effort 16.

`build:comparison`, all 8 artifacts pass 1331/1334:

| Build | raw | gzip | Brotli |
| --- | --- | --- | --- |
| best original (Oxc on all three) | 561,790 | 135,595 | 109,933 |
| Vite (Rolldown + Oxc) | 562,589 | 135,889 | 110,080 |
| threelil drop-in, per-codec compile | 573,657 (+2.1%) | 149,522 (+10.3%) | 123,067 (+11.9%) |
| threelil native, same boundary | 563,929 (+0.4%) | 146,581 (+8.1%) | 120,650 (+9.7%) |

r14 (4206a8d): drop-in +2.8 / +11.9 / +12.9%, native +1.0 / +9.5 / +10.8%. Oxc is now the best lane on Brotli too.
Size breakdown, Brotli threelil / upstream: core 46,799 / 39,798 (1.176), geometry 22,351 / 18,066 (1.237), loaders
10,239 / 9,087 (1.127), animation 9,376 / 8,651 (1.084), materials 8,578 / 8,029 (1.068), shaders 24,257 / 24,081
(1.007), webgl 3,907 / 4,467 (0.875; PMREMGenerator is in the boundary now). (method shells) 11,764 raw / 2,521 br.

`build:examples` totals threelil 1,067,849 / 323,504 / 267,331 vs the same-boundary twin 1,107,841 / 304,405 /
245,852: wins raw 8/8, gzip 0, Brotli 0 (Brotli +8.7%; r13 +8.8%). `test:examples` 8/8 equal frames, 0 px.
skinned-gltf still externs PlaneGeometry (issue 4).

**Where the app bytes go.** New `node scripts/infra/build-examples.mjs --maps [--only id]` rebuilds both sides with
source maps (threelil: examples/lilscript.toml plus `source_maps = "external"`; twin: the same-boundary Vite build
with `sourcemap`) and attributes every byte to its source file, then to a lane, or to the app's own source "(app)";
`reports/examples-breakdown.json`. Site and reports/examples.json are not touched. The attribution code now lives
in `scripts/infra/sourcemap-attr.mjs`, shared with size-breakdown (its report is byte-identical after the move).
Brotli Δ threelil − twin per group, installed compiler (groups compressed alone, so they don't add up to the whole):

| app | whole | method shells | materials | geometry | core | (app) | animation | webgl |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| rotating-cube | 1946 | 1229 | 887 | 594 | 75 | 19 | 0 | 0 |
| lit-shadows | 3130 | 1342 | 722 | 792 | 1188 | 21 | 0 | 0 |
| instanced-field | 2738 | 1291 | 999 | 469 | 780 | 17 | 0 | 0 |
| skinned-gltf | 2600 | 1504 | 843 | 429 | 1124 | 89 | -295 | 0 |
| particles | 2356 | 1242 | 1034 | 426 | 490 | 12 | 0 | 0 |
| raycast-picking | 3185 | 1358 | 852 | 613 | 1243 | 35 | 0 | 0 |
| render-target | 2883 | 1268 | 1110 | 390 | 828 | 2 | 0 | 25 |
| animation-mixer | 2778 | 1516 | 743 | 591 | 1234 | 51 | -283 | 0 |

- The apps' own code is a tie (2–89 B). The loss is library code: method shells, materials, geometry, core.
- Method shells are the forwarding methods A7 removes (compiler issue 5). The installed binary predates A7, so each
  app keeps 100–127 of them (569–777 B Brotli in place). With the compiler-lane binary 36d9992e (A7 in, built 06:16),
  totals are 1,069,300 / 313,114 / 258,246: Brotli gap +4.9%, gzip +2.8%, raw still wins 8/8. Every app drops
  1.1–1.4 KB Brotli. With that binary the remaining groups are materials +731 to +1,104, geometry +403 to +793,
  core −72 to +966, shells 139–167 per app.
- DataUtils' half-float tables are in every app (990 raw / 425 Brotli) though nothing reads them (compiler issue 6,
  repro filed). Upstream's twin drops them through `/*@__PURE__*/`.
- Per-file rows mislead wherever threelil merges upstream files (Materials.lil, Primitives.lil): the twin books those
  bytes under the original names. Read the lane rows.
