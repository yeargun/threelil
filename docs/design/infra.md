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
