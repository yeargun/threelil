# Geometry lane design (`src/extras` except PMREMGenerator, `src/geometries`, `src/helpers`)

Decisions with their measurements, newest first within a section.

## Leave-one-out brotli per group; brotli noise is alignment; Helpers de-factoring (round 22, dropped)

Compilers unchanged (installed 19:04 6f6a29d8da2d, compiler lane 04:26 61c5ec96fe30). No build: the
source-mapped build from round 21 (`.tmp/size-breakdown/lil`, same tree, Shapes 8,845 / Earcut 8,106 raw as
then) and Rolldown on the converted boundary.

**New measure, `scripts/agent/marginal.mjs`.** size-breakdown compresses each group alone. This one charges a
group what it adds to its own whole bundle: br(bundle) − br(bundle without the group's bytes), on both sides.
`--shifts 8` takes the mean over 8 byte offsets (see below). Result (raw / gz / br, ours − upstream):

| group | raw Δ | gz Δ | br Δ (mean of 8) |
| --- | --- | --- | --- |
| whole slice cut at once | +4,014 | +5,093 | **+3,825** |
| Shapes | +1,812 | +1,074 | +750 |
| Earcut | +1,953 | +896 | +428 |
| Radial | +327 | +472 | +384 |
| Curves | +1,632 | +609 | +343 |
| Paths | +721 | +524 | +331 |
| Helpers | −540 | +470 | +230 |
| Primitives | +929 | +139 | +206 |
| Derived | +342 | +447 | +186 |
| Profiles, Polyhedra, ShapeUtils, Curve, Controls | +1,001 | +461 | +257 |
| ImageUtils, TextureUtils, LightHelpers, DataUtils, Interpolations | −4,163 | −218 | −245 |

The single-group cuts add up to +2,870 br. The other ~955 B is text our groups share only with each other:
the generator helpers (`at`/`bt`/`ct`/`dt`/`et`/`Zs`/`_s`) and the typed-array index code (`n=n+3|0`). Brotli
pays for that vocabulary once per slice. Upstream's slice text (`.push(`, `setAttribute("position",new O(`,
`new Vector3`) repeats across its whole bundle. Radial and Helpers lose brotli at near-equal or smaller raw size
(Helpers −540 raw, +230 br). Shapes and Earcut lose because they have more bytes.

**Brotli-11 deltas on this bundle swing by ±170 B with alignment alone.** The same edit (inlining the
`zx()` material factory at its 3 Helpers sites, +58 raw) measured −45, −142, +79, +103, +100, +86, +153, −195 br
behind `/*x…*/` prefixes of 0, 1, 3, 7, 13, 29, 61 and 127 bytes. Mean +17. This is why rounds 16–21 saw
±250 B flips from sub-500 B edits. Any commit from any lane re-rolls the alignment of the published number, so
single-shot br deltas below about 200 B carry no information. Judge them by the shift mean, as `marginal.mjs
--shifts N` does.

**Tried: undo the Helpers wrappers** (dist-level simulation): put the bodies of `zx`, `Ax`, `Wx`, `Xx` (material
factories) and `Bx` (`geometry.dispose(); material.dispose()`) back at their call sites, as upstream writes
them. Single shot, one at a time: +171, +47, +50, +25 br. All five together: +463 raw / −2 gz, and the 8-shift
mean is −45 br (range −237 to +119). Dropped: brotli is inside the noise and raw goes up by 463. So the Helpers
loss isn't "factored text compresses worse". It is the denser per-byte information of the native code.

## Re-baseline on current main; Shapes `|0` edit flips both binaries the opposite way (round 21, dropped)

Compilers unchanged (installed 19:04 6f6a29d8da2d, compiler lane 04:26 61c5ec96fe30). The same-tree build of
5dc1139 matches the committed dist byte for byte (578,052 / 149,563 / 123,067).

**Slice against upstream** (`scripts/infra/size-breakdown.mjs`, installed compiler): +3,961 raw / +4,285 br,
the same as round 17. By group (raw ours vs Rolldown, mapped bytes plus the unmapped bytes after them): Earcut
8,106 vs 6,153 (+1,953), Shapes 8,845 vs 7,033 (+1,812), Curves 10,285 vs 8,653 (+1,632), Primitives +929,
Paths +575, Derived +342, Radial +327, Polyhedra +271, Profiles +149. Smaller than upstream: Helpers 6,472 vs
7,012 (−540), LightHelpers 5,055 vs 7,444 (−2,389), TextureUtils −1,228, Interpolations −354, DataUtils −126.
Shapes' own mapped functions are +511 (`perfn.mjs`). The other ~1.3 KB is unmapped syntax around them.

**`|0` density.** The generated text for Shapes.lil holds 140 `|0` in 8,654 B. Earcut has 33 in 8,037 B and
Curves none. 13 of the Shapes ones are on `.length` reads (`(a.length|0)*2|0` twice in `fit`/`fit64`). Six
come from the ShapeGeometry vertex loop (`e[(3*h|0)+1|0]`).

**The edit** (`docs/design/patches/geometry-r21-shape-writers.patch`): `int n = a.length` once in
`fit`/`fit64`, and the ShapeGeometry loop writes through Primitives' `put3`/`put2`. Whole dist, same tree:

| binary | variant | raw | gz | br |
| --- | --- | --- | --- | --- |
| installed 19:04 | `fit` only | +140 | +11 | +127 |
| installed 19:04 | `fit` + writers | −54 | 0 | +25 |
| compiler lane 04:26 | `fit` + writers | +354 | −29 | −250 |

Neither result is about Shapes:
- **Installed binary, `fit` only.** The two-line edit makes the inliner put Box3's `isEmpty` body
  (`a.max.x<a.min.x||…`) at 4 sites in Box3. This is the round-16 flip again (issue 15).
- **04:26 binary.** The string table switches encoders. One prefix-coded decoder (`fu(a,b,c)` with
  `e.slice(0,+c[0])`) becomes four plain split/zip decoders. That is where the −250 br comes from: 225 changed
  lines, almost all outside the lane.

A ±250 B swing in opposite directions on the two binaries, from an edit whose local effect is a few dozen bytes,
confirms the round-16/18 rule: source edits below about 500 B in this slice give no reproducible brotli signal.
Dropped. The `|0` count is geometry issue 4 (int coercion) and stays a compiler-lane item.

## The slice in the closed-world example apps; Box as one face loop (round 20, dropped)

Compilers unchanged (installed 19:04 6f6a29d8da2d, compiler lane 04:26 61c5ec96fe30); nothing new to re-measure,
so this round looked at the closed world, which no earlier round had measured for this slice.

**No anchoring.** In the eight closed apps (`site/examples/*/threelil.js`) only the geometry classes an app names are
present (rotating-cube: BoxGeometry only; no curves, helpers, Earcut). The Vite twins carry PlaneGeometry and
BoxGeometry in every app (the renderer's background uses them). So the leaf `export constructor` lines (issue 8)
cost nothing in the closed world for this slice.

**The generators lose there.** `scripts/agent/closed-geo.mjs`: each app's geometry classes (by type string) plus
the module helpers they reach, against the same classes in the twin, raw / gz / br (ours includes about 60 B of
false-positive helper matches):

| app | classes | ours | twin |
| --- | --- | --- | --- |
| rotating-cube, raycast-picking, animation-mixer | Box | 2,073-2,094 / 933-937 / 810-815 | 1,233 / 656 / 561 |
| lit-shadows | Plane + Box + TorusKnot | 3,995 / 1,714 / 1,488 | 3,295 / 1,255 / 1,062 |
| render-target | Plane + Box | 2,531 / 1,111 / 964 | 2,015 / 833 / 702 |
| instanced-field | Cylinder + Cone | 2,498 / 1,235 / 1,107 | 1,980 / 910 / 802 |

That is +250 to +430 B brotli per app, 10-15% of each app's closed-world brotli loss against its same-boundary twin
(+1.8 to +3.1 KB; `reports/examples.json`: 0 of 8 brotli wins). Where Box's goes: the class 835 B, `buildPlane`
313-505 B (18 parameters, six calls of 18 arguments), the shared helpers `setBuffers` 306 B (setIndex-override
check, Uint16/Uint32 scan, `Array.from` fallback; inlined as an IIFE in some apps, issue 15), `gridQuads` 183,
`adopt` 84, `upTo`/`below` 52. The class texts alone are smaller than upstream's (Plane 621 vs 781, Box 835 vs
1,233); the fixed helper block (~670 B raw) and worse compression of scalar index code make the loss.

**Tried: Box's six `buildPlane` calls as one loop over the faces** (axes and signs from the face number, the six
parameters in a `Float64Array(6)`, buildPlane inlined; patch `docs/design/patches/geometry-r20-box-loop.patch`).
Differential 3,009 cases equal, speed 0.147 (was 0.132-0.145, load 40). Open world 578,052 / 149,563 / 123,067 ->
577,844 / 149,575 / 123,062 (-208 / +12 / -5). Closed Box group 2,094 / 937 / 815 -> 1,821 / 972 / 840, lit-shadows
3,995 / 1,714 / 1,488 -> 3,969 / 1,754 / 1,511. Raw down, gzip and brotli up: the six calls with the same argument
shape compress better than the loop's selects and table writes. Dropped (same lesson as round 18's Emit writer).

**Tried (micro-benchmark only): handing `setIndex` a plain array always** (upstream's call, drops the override
check and scan, about 200 B raw from `setBuffers`): `Array.from(Float64Array)` costs 1.9 / 94 / 2,318 us for
36 / 2,880 / 60,000 indices against 0.4 / 6.3 / 160 us for the current scan + `new Uint16Array(f64)`; a manual copy
loop into `new Array(n)` is 0.5 / 14 / 183. Too slow for Sphere's default 2,880 indices; kept.

## Full speed audit of the slice (round 19)

No compiler change since round 18 (installed 19:04 sha1 6f6a29d8da2d, compiler lane 04:26 61c5ec96fe30, lilscript
origin/main e07d89fd), so no size remeasure. Instead the whole geometry suite, `node benchmarks/run.mjs geometry
--runs 3` against the committed dist (578,288 / 149,631 / 123,117), load average 22-32 on 12 cores, fresh process
per side and run: **53 rows, geomean 0.632, 51 below 1.0, 46 below 0.95.** The rows at or near 1.0:

| row | ratio (3 runs) | rerun |
| --- | --- | --- |
| AxesHelper + Box3Helper + ArrowHelper x2000 | 1.047 | 0.987 (9 runs) |
| Path getSpacedPoints(400) mixed curves | 1.002 | 0.906 (9 runs) |
| Shape glyph build + extractPoints(12) | 0.997 | |
| EllipseCurve getPoints(1000) | 0.990 | |
| triangulate 600 pts + 24 holes | 0.985 | |
| Controls new + connect x10k | 0.980 | |

Everything else 0.13-0.96 (Box x20 0.131, Extrude rows 0.33-0.50, Edges/Wireframe 0.34-0.37, Grid 0.355).

**The helper row is a constructor benchmark of other lanes' classes.** Split per helper (scratch script, 2,000
constructions, median of 40 batches, two alternations, same load): Axes 5.0-5.8 vs 5.3-5.6 ms, Box3 4.8-8.6 vs
5.1-5.6, Arrow 10.7-10.9 vs 10.4-10.8; underneath, `new Object3D` 2.2-2.5 vs 2.2-2.3 ms per 2,000, a
LineSegments with geometry and material 4.0-4.4 vs 3.7-3.9, LineBasicMaterial 0.8 vs 0.8-1.0, MeshBasicMaterial
0.9-1.1 vs 0.9-1.0, BufferGeometry 0.6-0.7 vs 0.6-0.9, Float32BufferAttribute from a 6-array 0.29 vs 0.28. Arrow
builds three Object3Ds (itself, Line, Mesh) and two materials; its own code (setDirection, setLength, the shared
line/cone geometry) is a few percent of the row. So the row ties because Object3D/Material construction (core and
materials lanes, uuid generation included) ties, and the helper code has nothing left to take: adopting a
Float32Array for AxesHelper's two 18-float attributes would save one array copy (~2% of the Axes case, below this
machine's noise) and was not built. Box3Helper's `computeBoundingSphere()` on the fixed unit box could be a
constant (radius `Math.sqrt(3)`), but it is a public method a user can patch on `BufferGeometry.prototype`, and it
costs well under 5% of the case; kept.

Ties by construction (round 13's reading still holds): Ellipse getPoint, Controls and the glyph row emit upstream's
own code; the holes row was profiled in round 18 (same shape).

## One writer object for every generator (round 18, dropped)

Round 17 read the slice's remaining ~3.2 KB br as code structure: our generators' index arithmetic differs from
file to file, where upstream repeats the same `push` text. Test of that reading: one writer class in
Primitives.lil, `Emit` (typed fields: position/normal/uv Float32Arrays, the Float64Array index, int cursors),
with `vert(x, y, z, nx, ny, nz, u, v)`, `unit(...)` (the same vertex with the normal normalized as
`Vector3.normalize` does, the 1 / (length || 1) block four generators repeat), `face(a, b, c)`, `face4(a, b, c, d)`
and `done(self)` (setBuffers). Applied to Plane, Box, Sphere, Circle, Ring, Cylinder/Cone (caps too), Torus and
TorusKnot: every vertex is one `pt(r, ...)` call with the same mangled name in every file, no per-file cursor
arithmetic, no four-array allocation block, same values in the same store order (the reentrancy-safe form: the
writer is an object, so a user `addGroup` override that builds another geometry mid-generation sees no shared state).

Whole bundle against a same-tree build (578,652 / 149,808 / 123,241, byte-identical to the committed dist):

| variant | raw | gz | br |
| --- | --- | --- | --- |
| `new Emit(...)` at the 8 call sites | -364 | -212 | -112 |
| one factory `emit(...)` (one literal) | -353 | -142 | -22 |
| factory, issue-11 pre-fill patched out of the dist (what a compiler fix would give) | -453 | -154 | -15 |

Speed (benchmarks/run.mjs geometry, 3 runs, two alternations, ratio to upstream base -> factory variant): Plane
0.397 -> 0.454-0.472, Box 0.132 -> 0.145, Sphere 0.58-0.59 -> 0.60-0.66, Sphere default 0.55 -> 0.53-0.57, Circle x50
0.72 -> 0.80-0.88, Ring 0.56 -> 0.59-0.61, Cylinder 0.43 -> 0.44-0.53, Cone 0.55-0.57 -> 0.59, Torus 0.66-0.69 ->
0.66-0.78, TorusKnot 0.61 -> 0.64-0.66. Cursors live in the object instead of registers, and the dissolved class
allocates four dead typed arrays per geometry (compiler issue 11, third class; `face` also got `tri` inlined as an
IIFE, issue 15 third repro).

Dropped: 5-20% slower for a brotli change inside the noise (round 16: ±180 B per small edit). It also falsifies the
round-17 reading for these groups: making the call text uniform across nine generators saves raw and gzip bytes but
not brotli, which already matched the repeated `put3`/`put2` calls and allocation blocks across files. What is left
of the slice's brotli gap is not "different text per file" in the generators. The experiment is kept as
`docs/design/patches/geometry-r18-emit.patch` (`git apply` it to retry once issue 11 lands).

New scripts: `scripts/agent/sz.mjs` (raw / gzip-9 / brotli-11 of files), `scripts/agent/range.mjs` (the generated
text mapped to one .lil file in the source-mapped size-breakdown build), `scripts/agent/upmin.mjs` (Oxc-minify one
upstream file). Earcut, for scale: our mapped Earcut text is 7,969 B against 6,581 B for upstream's `earcut.js`
minified alone by Oxc; per function (perfn.mjs, mapped bytes only) the difference is +270, of which isEarHashed's
hand-inlined hit tests are +399 (measured four times as brotli-neutral or worse to remove).

Speed spot check, the one row that tied (600 pts + 24 holes, 3 s loops in fresh processes): upstream 1,105-1,338 us,
ours 1,114-1,173 us. CPU profile: our isEarHashed 35% (upstream isEarHashed + pointInTriangle* 31.7%),
earcutLinked with the inlined sortLinked 19% (upstream 4.5 + 15.7), intersectsPolygon 14% (upstream
intersectsPolygon + intersects + sign 22%), findHoleBridge 7.7% (4.6%). Same profile shape; no speed lever found.

Compiler issue 8 (pure-leaf `export constructor` only in src/three.lil) rechecked on both binaries (installed
19:04 and compiler-lane 04:26): the two-file repro still fails with "constructor re-export requires an imported
constructor value".

## What the compiler lane's P3 binary does to the slice; emitted-pattern attribution (round 17)

No source change this round; measurements only, against a fresh source-mapped build of the same tree.

**P3 (compiler lane 06d7ecff, "skip a derived constructor's field defaults that a quiet base cannot expose",
binary 29 Nov 04:26, sha1 61c5ec96fe30, branch `lane/p3-super-defaults`, not on lilscript origin/main).** Same
tree, same `lilscript.toml` with source maps (`.tmp/size-breakdown/lil` vs `.tmp/p3`): whole bundle
570,007 / 148,471 / 121,588 -> 564,934 / 144,879 / 118,728 (-5,073 / -3,592 / -2,860). Geometry lane in
`scripts/infra/size-breakdown.mjs` terms: raw +3,957 -> +3,400 and brotli +4,375 -> +4,143 against upstream
(Rolldown) 71,973 / 18,007. By file (fragments mapped to the file plus the unmapped bytes after them):
Curves.lil -383 raw / -169 br, Shapes.lil -314 / -78, Controls.lil -123 / +6, Paths.lil -53 / -15; Curve.lil
+161 and LightHelpers.lil +121 raw (method bodies moved from the shells into the class by 82a6b587, which this
binary also has: "(method shells)" drops from 11,764 to 662 raw). What P3 removes here is geometry issue 6: the
ten curves, CurvePath and Controls no longer write each field twice. What it leaves:
`Shape` keeps `this.uuid=null;this.holes=null;` before its real assignments (Path's constructor calls the
overridable `setFromPoints`, so the base isn't quiet; about 30 B), and the dissolved `Outline` / `Extruder`
object literals keep their duplicate keys (issue 11, about 200 B raw, a different lowering).

**Emitted patterns in the slice's bytes** (`scripts/agent/patterns.mjs`: every generated byte mapped to a lane
file plus the unmapped bytes that follow it, 85,715 / 28,721 / 24,893 on the installed compiler; each pattern
deleted from the text only for the count). Raw / gz / br removed, installed compiler -> P3 binary:

| pattern | issue | installed | P3 |
| --- | --- | --- | --- |
| `x\|0` on int expressions | geometry 4 | -914 / -196 / -151 | -914 / -204 / -168 |
| `=void 0` parameters and `void 0` | geometry 5, core 7 | -960 / -72 / -76 | -960 / -73 / -67 |
| comma-spilled call arguments `(f=e,...,f)` | loaders L5, animation A13 | -533 / -101 / -120 | -490 / -100 / -12 |
| `{{` `}}` around inlined bodies | (inliner) | -128 / -55 / -61 | -128 / -58 / -22 |
| `let a=this;` aliases | (inliner) | -264 / -54 / -46 | -264 / -54 / -23 |
| unary `+` on reads | (coercion at the ABI) | -157 / -89 / -80 | -157 / -84 / -74 |
| all together | | -2,912 / -567 / -492 | -2,869 / -567 / -509 |

So the slice's brotli gap on the P3 binary (+4,143) is about 0.5 KB emitted patterns, about 0.2 KB naming
(issue 14, round 15) and 0.2 KB issue 11 at most. The other ~3.2 KB br is in what the code says, not how
it's spelled: our generators are scalar index arithmetic that differs from geometry to geometry, where
upstream repeats the same `x.push(...)` / `new Vector3` / `setAttribute` text in every file and brotli charges
each repeat little. The round-14 shared writers (`put3`/`put2`/`tri`/`quad`) were the step in that
direction that measured (-359 br); the remaining shapes are Shapes/Extrude (+745 normalized), Earcut (+382)
and Primitives (+340).

**Where Curves' raw comes from.** `scripts/agent/perfn.mjs` puts the bytes mapped to Curves.lil at 8,327 vs
upstream's 8,409 for the eleven curve files (we're smaller); the group's +1,632 raw is entirely unmapped
syntax after our fragments (`scripts/agent/carried.mjs`: 1,958 B in 105 pieces, class heads, `if(b===void 0)b=`
default tests, `return this}`), of which the issue-5 default lowering and the issue-6 pre-fill were the
removable part; P3 took the pre-fill.

## Brotli is chaotic at this scale; per-function attribution (round 16)

**One hit-test loop in `isEarHashed` (dropped).** The function only returns whether some node in the two z-order
walks blocks the ear, so one loop that walks down while `z >= minZ` and then up while `z <= maxZ` visits the same
nodes as upstream's three interleaved loops and returns the same value, with one copy of the hit test instead of four.
Against a same-tree build (570,123 / 147,335 / 120,900, byte-identical to the committed dist): -589 / -38 / +75. The
Earcut hunk alone (spliced into the base dist) is -685 / -31 / +96. The rest is two non-local flips the edit caused
(compiler issue 15 again): Box3's `isEmpty` body (`Dh`) inlined at 4 sites (+176 raw), and the unused string-zip
helper dropped (-80 raw). Brotli compresses the four near-identical copies almost for free, so removing them saves
nothing. This is the fourth time this has been measured (round 13: shared function, +11 br).

**Making the four copies byte-identical (dropped).** Each copy reads its node through a fresh `int q = p` / `= n`, so
the emitted text of the four blocks is identical (`let a=k,b=m[a],c=n[a]...`): +16 raw for the hunk, and brotli gets
worse. The hunk alone is +16 / -7 / +176; with the same two flips it's -64 / -19 / +26. q9 gives the same sign (q11
and q9 for base / single loop / identical copies: 120,900 / 120,975 / 120,926 and 133,080 / 133,071 / 133,114; the
window size makes no difference below 1 MB).

**What this means for the method.** Whole-bundle brotli moves by up to ±180 B for an edit of 16 raw bytes, and
removing one function's bytes from the bundle gives marginals from +730 to -180 B (negative for 25 of the 59
functions in Shapes and Primitives). Function-level brotli attribution doesn't work, and so far no source edit
under about 200 B br has given a reproducible brotli win. The slice gap (+3.7 KB br) is far above this noise, so it
is real, but it is spread thinly: per-function raw attribution (`scripts/agent/perfn.mjs`, source maps, ours vs
Rolldown) puts Shapes.lil at 7,230 vs 7,033 for ExtrudeGeometry + ShapeGeometry (+197). The round-15 re-mangled
dumps put it at +1,492. The gap between those two figures is bytes with no mapping to Shapes.lil (helpers inlined
from other files, shells), so the remaining Shapes loss is not inside its own functions.

**Seen in the dump, not worth an edit:** `Number.EPSILON` written as the literal `2.220446049250313e-16` in
Shapes/Curves (8 repeats, 20 chars each, repeats compress), duplicate-key pre-fill in `newOutline` and the Extruder
literal (issue 11, measured round 15 at -2 br).

## Where the brotli loss comes from; shared vertex writers (round 14)

**Brotli share of the whole bundle.** Same attribution as `size-breakdown.mjs`, but measured as brotli(bundle) minus
brotli(bundle without the lane's bytes), so the cross-file context is counted: threelil geometry 20,718, upstream
16,668 (+4,050, raw +4,837). The lane compressed alone gives the same gap (+4,174). So the old "upstream compresses
better across files" reading was wrong: our bytes compress worse per byte (0.270 vs 0.232 br per raw byte).
Normalizing names on both sides: strings blanked +4,278, every 1-char identifier set to `v` +2,341, every 2-3-char
identifier set to `w` +3,511. Local naming accounts for about 1.9 KB of the gap and module names for about 0.8 KB
(compiler issue 14). Re-mangling the whole dist with Oxc or Terser and nothing else gives -1,453 / -1,539 br.
Groups with names normalized (brotli Δ as is -> 1-char normalized): Earcut +781 -> +382, Shapes +950 -> +745,
Primitives +405 -> +340, Derived +389 -> +273, Helpers +350 -> +268, Radial +450 -> +170, Curves +301 -> +159.
The structural losses that are left are in Shapes, Earcut and Primitives.

**Shared writers.** `put3(Float32Array, i, x, y, z)`, `put2`, `tri(Float64Array, k, a, b, c)` returning k + 3, and
`quad(ix, k, a, b, c, d)` writing upstream's faces (a, b, d) and (b, c, d) and returning k + 6, all in Primitives.lil.
They replace the indexed-store runs in Primitives, Radial and Derived. Same values, same store order. Size against a
fresh build of the same tree (571,125 / 147,735 / 121,470):

| applied to | raw | gz | br |
| --- | --- | --- | --- |
| Primitives + Radial | -125 | -148 | -297 |
| + Derived (kept) | -280 | -187 | -359 |
| + Profiles | -355 | -198 | -336 |
| Primitives + Radial + Profiles | -342 | -83 | -97 |
| + Polyhedra, Helpers (Float32 sites only) | -425 | -229 | -254 |

Brotli moves by about ±200 B with the layout. Profiles, Polyhedra and Helpers made brotli worse every time they were
added, so they keep their stores. Float64Array targets (Polyhedra `buffer`/`uv`, Shapes `ph`, TorusKnot `_curve`) and
JsValue arrays stay inline too. Speed: V8 (node 26.13) inlines `put3`/`put2`/`tri` into SphereGeometry
(`--trace-turbo-inlining`). With both builds in one process, alternating, new/old: Sphere 1.007-1.013, Sphere
default 0.991-1.011, Plane 0.996-1.014, Cylinder 0.992-1.000, Torus 0.999-1.009, Tube 1.014-1.023. With fresh processes
at load 8-14 the rows swung by ±20% (the unchanged Wireframe row read 0.96 and then 1.21). Against upstream
(`benchmarks/run.mjs`, 4 runs): Plane 0.388, Box 0.131, Sphere 0.584 / 0.549, Circle 0.745, Ring 0.537, Cylinder 0.427,
Cone 0.547, Torus 0.632, TorusKnot 0.604, Tube 0.421 / 0.513, Edges 0.441-0.473 / 0.399-0.417.

**Pure-leaf rule still blocked.** On the current compiler, dropping a leaf `export constructor` still fails with
"constructor re-export requires an imported constructor value" (compiler issue 8; two-file repro rechecked this round).

## Earcut capacity bound; what naming does and doesn't explain (round 15)

**Naming explains little of this slice.** Round 14 normalized names on both sides, which also wipes upstream's
useful variety. This round re-mangles our dist with Oxc (mangle only, toplevel, frequency-ranked) and charges every
output byte to the owner of the original byte its Oxc mapping points at, so string tables, the facade and method
shells keep their classification. Whole bundle 121,601 -> 120,152 br. Geometry slice marginal brotli gap with
upstream: +3,971 -> +3,748; raw +4,130 -> +3,226. So naming (compiler issue 14) is about 0.2 KB br here, and the rest
is structure. After the re-mangle, raw per group (ours / upstream): Earcut 8,432 / 6,153, Shapes 8,525 / 7,033,
Curves 10,138 / 9,137, Primitives 4,079 / 3,186, Paths 6,999 / 6,445. Helpers (-671), LightHelpers (-2,473) and
TextureUtils (-1,228) win. Dead object-literal pre-fill (issue 11), simulated by dropping overwritten pure keys:
14 cuts, 203 B raw bundle-wide, -2 B br on the slice.

**Earcut per function** (raw, source-map attribution, ours vs Rolldown): reserve +516 (no upstream equivalent),
isEarHashed +399, intersectsPolygon +301, earcut +285, pushTri +124, isEar +109. Everything else is at or below
upstream.

**Capacity bound.** Nodes are created for the n = len/2 vertices, 2 per hole bridge and 2 per `splitPolygon` in
`splitEarcut`. Take Φ = Σ (ring size - 2) over the live rings. A split keeps Φ (k -> k1 + k2 = k + 2), and both
rings it leaves have at least 3 nodes (`isValidDiagonal` rejects neighbours), so Φ ≥ 1 for each. Clipping an ear,
filtering a point and curing an intersection only lower Φ. The splits form a binary tree with Φ ≥ 1 per leaf, so
there are at most Φ0 - 1 ≤ n + 2h - 3 splits, and at most 3n + 6h - 6 nodes. Every triangle lowers Φ by at least 1,
so there are at most n + 2h - 2 triangles. `earcut` now reserves `3n + 6h` for both up front. The nine buffers are
allocated fresh with no copies, `createNode` lost its grow check and `pushTri` lost its grow branch. Checked
against an instrumented upstream earcut on 200,000 random, star, scribble and grid-snapped cases with up to 5 holes:
worst nodes/bound 0.362, indices/bound 0.935, never over.

**intersectsPolygon.** The four hand-written sign blocks became `sign(...)` calls on the same inline area
expressions. The hoisted coordinates stay. Fully upstream-shaped (`intersects(p, pn, a, b)` per edge) saved
-12 / -170 / -255 more but was slower on the holes row every time (1.075 / 1.079 against 1.016 / 1.034), so it was
dropped.

| variant (whole dist, vs same-tree base 570,616 / 147,515 / 121,089) | raw | gz | br |
| --- | --- | --- | --- |
| v1: bound + `reserve` kept as a function | +145 | -138 | +24 |
| v1, Earcut only (the 18 `dispose` sites swapped back) | -527 | -152 | -28 |
| v2: bound, reserve body inline in `earcut` | -376 | -161 | -21 |
| v3: v2 + upstream-shaped intersectsPolygon (slower, dropped) | -388 | -331 | -276 |
| **v4: v2 + `sign()` calls (kept)** | **-613** | **-130** | **0** |

v1 tripped a non-local compiler decision: all 18 `dispose(){tp(this)}` methods in the bundle became
`this.dispatchEvent({type:"dispose"})` (+504 / +3 / +56), and the single-call `reserve` was emitted as an IIFE.
That's compiler issue 15. Writing the body inline avoids it.

**Speed** (`benchmarks/run.mjs geometry --only triangulate --runs 5`, builds swapped into dist, alternating, load
7-48): v4 40-gon 0.732 / 0.747, hashed star 0.868 / 0.907, holes 1.009 / 0.960. v2 0.726-0.741, 0.907-0.926,
0.950-1.034. Base 0.743 / 0.744, 0.912 / 0.938, 0.992 / 0.999. The holes row is still a tie with upstream. Its
profile matches upstream function for function (isEarHashed 36% vs 30% with pointInTriangle, intersectsPolygon
21% vs about 20% with sign/area/intersects, earcutLinked with the inlined sortLinked 20% vs 22%, findHoleBridge 7% vs
5%), so there's no single hot spot to fix. Note that the in-process A/B (three builds imported into one
process) read 1.5-1.8 for holes on both old and new builds. That was an artifact; use separate processes.

**Measured and dropped.** `put3`/`put2` in ShapeGeometry's vertex loop: -37 / -10 / +30. A `do{}while` lowering,
simulated on the dist: -114 / 0 / +156 (issue 1).

## Size attribution and the last near-1.0 rows (round 13)

**The breakdown blamed Helpers for the export statement.** `scripts/infra/size-breakdown.mjs` (root build, effort 16,
source maps) gave the geometry lane +14,448 raw (86,421 vs Rolldown 71,973) and Helpers.lil +5,602. The bundle
ends in a loose piece `return this});export{...}` (9,652 B). The facade test only matched a piece that *starts* with
`export{`, so the whole statement was carried to the last mapped file, Helpers.lil. Fix (small, in `place()`): split a
loose piece at `;export{` before classifying. Threelil's facade is now 9,598 vs upstream 9,601.
Corrected geometry lane: **76,823 vs 71,973 raw (+4,850, 1.067), brotli of the lane's fragments 22,556 vs 18,007
(+4,549, 1.25)**. Groups (raw Δ / br Δ, each group compressed alone): Earcut +2,453 / +752, Shapes +1,812 / +626,
Curve.js +153 / +184, ShapeUtils +193 / +128, LightHelpers +1,059 / +102, Derived +497 / +92, Controls +235 / +75,
Paths +575 / +31; wins: Helpers -3,996 / -1,839, Curves +1,632 / -1,142, Radial +654 / -743, Polyhedra +271 / -319,
TextureUtils -1,228 / +20. The groups net to about -2.1 KB br, while the whole lane compressed together loses 4.5 KB:
upstream's generators compress better across files (the same push/setAttribute patterns in every geometry). So the
lane-level number is the one to read.

**Small causes measured and closed:**
- `|0`: Earcut emits 37 (74 raw / 24 br), Shapes 140 (280 raw / 64 br). Not where the loss is.
- Shared hit test in isEarHashed, measured on a patched copy of the dist (the four copies replaced by one 13-argument
  arrow): -448 raw, -10 gz, +11 br. The copies compress almost for free. Third time measured (rounds 1, 9, 13); dropped.
- V8 inlining through module `let` arrows (old issue 3/4 premise): on node 26.13 `--trace-turbo-inlining` over a
  2000-point hashed triangulation shows `equals`, `signedArea`, `removeNode`, `zOrder` and `pushTri` inlined into
  their callers, and a toy `let f = () =>` call inlines too. The old slowdowns of outlined helpers were budget/shape,
  not the binding kind.

**Speed, re-benched at load 7-12 (two passes, threelil/upstream):** CatmullRom spaced 0.71/0.74, Frenet 0.64/0.67,
Circle x50 0.74/0.75, Cubic 0.86/0.87, Line 0.88/0.86, Spline 0.97/0.93, Path mixed 0.90/0.91; ties:
ShapePath.toShapes 0.985/1.042 (standalone 30k calls: 88.6 vs 99.7 us, 0.89; profile: getPoints and toShapes on both
sides, generateUUID 9-11%), EllipseCurve getPoints 1.113/0.988, Shape glyph 1.023/0.989, Controls 1.008/1.005,
area/isClockWise 1.001/1.006. For Ellipse, Controls and area the emitted JS is upstream's own code (same getPoint
body, same constructor/connect, same shoelace loop), so those are ties by construction. None of these rows loses
in both passes.

## Rendering evidence (round 12)

`scripts/geometry/render-geometry.mjs` (headless Chrome, SwiftShader, 160x100): each view (/upstream = r187,
/threelil = mixed mode from `test/render/server.mjs`) builds the same seeded cases with its own `three` and renders
them with its own WebGLRenderer, so the generators and helpers under test are the view's. Upstream renders twice and
a render counts only when both runs agree. Cases: 22 geometry kinds x 4 seeded parameter sets (all 21 classes of
the Geometries.js barrel, plus Extrude along a CatmullRom path, ShapePath.toShapes in both windings and a
Float16BufferAttribute built through DataUtils), each drawn four ways (MeshNormalMaterial; checker texture with one
material per group; lit Standard, random flat shading; Wireframe+Edges line segments of it); the 2D and 3D curves
and a mixed Path through getPoints/getSpacedPoints as Line/LineLoop+Points; all 13 helpers in 3 seeded scenes x 2
camera views (BoxHelper.update/setFromObject, Arrow setDirection/setLength/setColor near +-y, Camera
ortho/perspective with setColors/update, light helpers with moved targets and own/light colours, Skeleton on a
random bone tree); TextureUtils.cover/contain/fill at three aspects and ImageUtils.sRGBToLinear on textured planes.
Result: **488 renders, 488 equal, 0 unstable, 0 trivial** (every render has 2+ colours). A mutant artifact (ArrowHelper
default head length `0.2 * length` -> `0.25`) gives 6 DIFF renders, so the threelil view really runs threelil's
classes.

Rendering suite (`test/render/run.mjs`) on the same dist: 17 upstream examples that use the slice, all equal
(programs, setup and frame GL calls, pixels): webgl_helpers, webgl_geometry_shapes, _extrude_shapes,
_extrude_splines, _text, _text_shapes, _convex (AxesHelper), webgl_shadowmesh (ArrowHelper),
webgl_clipping_intersection and _stencil (PlaneHelper), misc_animation_keys, webgl_lights_hemisphere,
webgl_camera, webgl_lights_spotlight, webgl_shadowmap_viewer, webgl_animation_skinning_blending, webgl_geometries.
(_text_shapes and _clipping_intersection stop at the first frame on both sides.) Six of them run OrbitControls, an
unmodified addon subclass of threelil's Controls. With this every file of the slice is `verified`.

## ShapeGeometry allocations (round 12)

ShapeGeometry() x200 was the slice's last speed loss (1.13 at the start of the round; the core constructors it
calls now cost the same as upstream's: BufferGeometry 0.276 vs 0.268 us, Float32BufferAttribute 0.123 vs 0.125).
The rest was allocations: four zero-length starting buffers that `fit()` replaced at once, and per shape an
`Outline` whose dissolved literal allocates five dead typed arrays before the five live ones (compiler issue 11;
plain-JS probe of that literal 237-292 ns vs 122-149 ns without the dead half). Now the starting buffers are two
shared zero-length module arrays (read only; `trim` copies a zero-length result, so no geometry holds them), and
ShapeGeometry reuses one module `Outline` (`_shared`, regrown when a shape needs more). That is safe because the
outline is read completely before the next user-overridable call (`addGroup`, the next `extractPoints`).
ExtrudeGeometry keeps a fresh Outline per shape, since a user UVGenerator or extrudePath runs while it is alive.
`Outline.init(total, count)` allocates its own arrays, so there is one `new Outline` site. A default ShapeGeometry
now allocates 4 typed arrays in this file instead of about 19.
Speed (prod, threelil/upstream, load ~15-20, alternating processes): ShapeGeometry() x200 0.91, 0.92, 0.90, 0.97,
0.96; star 200 + 6 holes 0.80-0.84; Extrude unchanged (0.38-0.55).
Size on the rebased tree (fresh main build = committed dist, 571,194 / 147,555 / 121,234): both changes together
-69 raw / +180 gz / +236 br. The shared buffers alone are -68 / +22 / -44 and the shared Outline alone +157 / +53 / +52.
They don't add up, so most of the combined gz/br figure is the bundle's compression shifting. Inlining the
`newOutline` wrapper is worse (+222 / +137 / +76). Kept both changes for the speed.

## Shape, Extrude (round 8)

**Outlines** (`src/geometries/Shapes.lil`): upstream keeps each outline as Vector2 arrays (reversed, spliced by
Extrude's `mergeOverlappingPoints`, concatenated, cloned per bevel layer by `scalePt2`), triangulates through
`ShapeUtils.triangulateShape` (another copy into earcut's input, faces returned as arrays) and pushes Extrude's
layers into a `placeholder` JS array, then every emitted vertex and uv into JS arrays (three or four Vector2s per
face from the UV generator). Here `extractPoints` is read once into an `Outline` (two Float64Arrays, outer contour
then holes, start/length per contour); area/winding, reversal, merging (splice = shift within the contour),
bevel directions (`bevelVec`, scalar `getBevelVec`) and earcut's input are scalar code on it; the placeholder is a
Float64Array and default world uvs are computed inline into the Float32 outputs (sized from the triangle and wall
counts, so a single shape allocates each attribute once). Extrude's working state lives in an internal `Extruder`
object, not on the geometry (no extra own keys).

Quirks kept, all covered by the differential: triangulation drops a duplicated end point only from the outlines
it is given, so without bevel the side walls (and their layer offsets) use the shortened lengths while the vertex
layers keep the full ones, exactly as upstream (with bevel the contracted copies are shortened, not the outline);
lookups past the placeholder (fractional steps or bevel segments) give NaN positions and uv components of 0
(upstream's `new Vector2(undefined)`) or NaN (`1 - undefined`); a contour of one point is merged away; defaults
(the default Shape and its uuid) are parameter-default calls so they run before `super()` as upstream's do.
A user `UVGenerator` gets upstream's arguments: the geometry (with the groups added so far) and a plain array of
every vertex value emitted so far (`undefined` past the placeholder), built only when a generator is given.
Deviation: Extrude's numeric options are read with ToNumber, so a string `steps`/`depth`/`bevelOffset` that
upstream would concatenate in `steps + bevelSegments * 2`, `depth + z` or `... + bevelOffset` differs (the raw
`steps` still goes to `getSpacedPoints`/`computeFrenetFrames`).

**Tests.** `geometries-shapes.diff.mjs`: 3,002 cases bit-equal (155 throwing), random outlines from
lineTo/quadratic/bezier/splineThru/absarc/absellipse in both windings, holes in both windings, explicit closing
points, exact and sub-threshold repeats, degenerate (empty, 1-2 points, spikes), 1e-6/1e6 scales, single shapes
and arrays; Extrude options with 0/fractional/negative/NaN steps, depth, bevel values and segments, truthy/falsy
`bevelEnabled`, `extrudePath` on each side's curves (closed CatmullRom included), a recording `UVGenerator`;
clone/copy/toJSON/fromJSON, JS subclasses (setIndex/setAttribute/addGroup/computeVertexNormals), statics.
With both classes converted the Geometries.js barrel is fully LilScript, so threelil's ObjectLoader is now
redirected in the upstream tests; its `builtinGeometry` table lists all 21 barrel classes (with only Box/Plane/
Sphere listed, 13 "Standard geometry tests" died in the JSON round trip).

**Speed** (prod, ratio threelil/upstream, lower is better; machine load ~19): ShapeGeometry(star 200 + 6 holes)
0.85, ExtrudeGeometry(heart, bevel 8, steps 4) 0.38, ExtrudeGeometry() x20 0.61, ExtrudeGeometry(star 40 along
CatmullRom, 100 steps) 0.40. **Loss:** ShapeGeometry() x200 1.92, all in core's constructors (BufferGeometry
0.66 vs 0.28 us, Uint16BufferAttribute 0.34 vs 0.12, Float32BufferAttribute 0.40 vs 0.13; this file's own work
~0.2 vs ~0.3 us): a core-lane item.

**Size** (delta of the two exports, prod vs esbuild --minify of upstream's files; raw/gzip/brotli): threelil
6,750 / 2,865 / 2,485, upstream 7,348 / 2,675 / 2,272. Raw wins by 598 B; gzip loses by 190 B and brotli by
213 B, mostly compiler issue 11 (dissolved Outline/Extruder literals write every key twice) and issue 4 (`|0`).

## Edges, Wireframe, Tube (round 7)

**Edges and Wireframe** (`src/geometries/Derived.lil`): upstream builds strings for every edge (Wireframe: two
12-coordinate strings `${x},${y},${z}-${x},${y},${z}` per edge visit into a Set; Edges: three vertex hashes per
triangle plus two joined edge strings per edge into a Map of `{index0, index1, normal}` objects). Here every
vertex is looked up once per attribute index: `corner` reads getX/getY/getZ through the attribute (any attribute
class), interns the vertex hash string (Wireframe: `String()` of the raw values, so `undefined` from an
out-of-range index stays distinct from NaN; Edges: of `Math.round(v * 1e4)`) to an integer id, and caches id and
coordinates per integer in-range index (fractional, NaN or out-of-range indices are read every time, as upstream
does). Two hash strings are equal exactly when the ids are, so an edge is the number `id0 * 2^26 + id1` (ordered for
Edges, min/max for Wireframe's two-sided Set): no edge strings, no per-edge objects. Edges keeps its slots (the
two attribute indices and the face normal) in three JS arrays in upstream's Map insertion order, `-1` stands for
upstream's `null` (matched) entry, so the remaining unmatched edges come out in upstream's order, re-read at their
attribute indices. Emitted coordinates are always those of the attribute index upstream reads at that point (two
indices with the same hash can differ, e.g. `0` and `-0`, or below Edges' rounding). Output: one Float32Array grown
by doubling, sliced once at the end (upstream's JS array + Float32Array copy). Limit: ids below 2^26 (67M distinct
vertices; the position array would be > 800 MB).

**Tube**: Primitives' pattern. Vertex rows: `ceil(tubularSegments)` segments + the last row (open: the path's
end, closed: a copy of segment 0 with its own frame read); uv rows `floor(ts) + 1` (they differ for a fractional
count, as upstream's arrays do). The path stays a dynamic object: `computeFrenetFrames(tubularSegments, closed)`
gets the raw arguments, `getPointAt(u, P)` the previous result as target, and the frame vectors and `P` are read
once per row only when the radial loop runs (upstream throws the same `reading 'x'` TypeError for a fractional
segment count). The index row stride is upstream's `radialSegments + 1` evaluated on the raw value, so a string
`radialSegments` concatenates as upstream does (`"2.5" + 1` = 2.51): no deviation. `fromJSON` resolves
`data.path.type` in a plain object of the ten curve classes built at ABI init (an unknown type throws a TypeError
as upstream, with a different message for prototype keys such as `"constructor"`).

**Tests.** `geometries-derived.diff.mjs`: 2,403 cases bit-equal (82 throwing), built-in sources (indexed,
non-indexed, groups) and random soups (exact, -0 and sub-1e-4 repeats, NaN/Infinity/1e21 coordinates,
out-of-range indices, index counts not a multiple of 3, groups past the end), threshold angles 0/90/180/NaN/'45',
Tube on each side's CatmullRom/Bezier/line curves, the default path and a JS `Curve` subclass, string/fractional/
NaN/negative segments, `closed` variants; clone/copy/toJSON/fromJSON, JS subclasses, statics. Upstream suite same
list with all three files redirected.

**Speed** (prod, load 20-36, noisy): Edges(TorusKnot 256x32) 0.40, Edges(Box) x50 0.45, Wireframe(Sphere
128x64) 0.29, Wireframe(non-indexed Icosahedron(1, 8)) 0.69, Tube(CatmullRom, 256, 16) 0.36, Tube() default x20 0.53.

**Size: LOSS.** Bundle delta of the three exports (prod, with vs without): +4,757 raw / +1,760 gzip / +1,423
brotli; esbuild --minify on upstream's three files as the delta over BufferGeometry, Float32BufferAttribute,
Vector2/3, Triangle and the curves: 4,228 / 1,468 / 1,259 (+529 / +292 / +164). The vertex cache (`corner`, ~600 B
raw) is what buys the speed. 60 `|0` on typed-array offsets (~170 raw, compiler issue 4): float offsets are not an
option, typed-array indices must be `int`. The curve lookup as an if-chain cost 58 raw / 105 br more than the object.

## Lathe, Capsule, Polyhedron, Tetrahedron, Octahedron, Icosahedron, Dodecahedron (round 6)

**Lathe and Capsule** (`src/geometries/Profiles.lil`): Primitives' pattern, one preallocated typed array per
attribute. Lathe's meridian normals are two Float64Arrays (x, y; upstream's `initNormals` z is never read), the
three cases (first, middle, last) share one normalize; the first point does not add the zero previous normal
(that would turn a `-0` into `0`), `normal.z = dy * 0` is kept for the length (NaN for infinite `dy`). The profile
is read through `points[j]` in both loops like upstream, so missing points throw the same TypeError. The default
profile is built in the body (an object default in the parameter list made the compiler move all four defaults
into the body, +60 B). Lathe sets its attributes in upstream's order (position, uv, normal): Primitives'
`setBuffers` is split into `setIndexOf` + `adopt`. Capsule follows upstream's three profile sections and pole uv
offsets in scalar form.

**Polyhedron** (`src/geometries/Polyhedra.lil`): no nested arrays, no Vector3 clones. The triangle count per face
depends on `detail` only (`sum over i < cols of ceil(2 (cols - i) - 1)`), so the vertex buffer is one Float64Array
sized up front. Each emitted corner is computed where upstream pushes it, with upstream's two lerps
(`a.lerp(c, i / cols)` then `.lerp(b.lerp(c, i / cols), j / rows)`, `v[cols][0]` the first lerp alone), from the
face's corners kept in a module `Float64Array(9)`. A first version kept upstream's per-face grid in a scratch
array: computing corners at emission removed the grid fill and its array, 6,740 -> 6,305 B raw for the seven
classes' code (brotli 2,377 -> 2,217) at the same speed (Icosahedron(1,16) 0.57 -> 0.58). The radius pass writes
the double buffer (the uv passes read it) and the Float32 position/normal arrays in one go; centroids are
`(a + b + c) * (1 / 3)` (divideScalar), azimuth/inclination and both uv fixes in upstream's order on doubles.
`computeVertexNormals` / `normalizeNormals` go through `this` (`detail === 0` strict).

Upstream quirks kept, all covered by the differential: `a.clone()`/`b.clone()` turn an `undefined` coordinate into
0 (Vector3 constructor defaults) while corner c stays undefined (NaN); a string `detail` concatenates
(`"1" + 1` = 11 columns) and never hits the `i === cols` special case; a fractional `detail` makes upstream read
missing grid entries and throw `TypeError: Cannot read properties of undefined (reading 'x')` (or `(reading 'k')`
for a missing row) at the first face: `corner` checks the same bounds and throws the same message.
**Known deviation:** numeric strings inside the `vertices` array concatenate in upstream's lerp (`this.x += ...`);
here they are numbers. The differential uses numbers there (strings elsewhere).

**Tests.** `geometries-polyhedra.diff.mjs`: 3,521 cases (191 throwing) bit-equal across the seven classes, class
shapes, clone/copy/JSON round trips, JS subclasses, statics; upstream suite same list with all seven files redirected.

**Speed** (prod, load 8-10): Lathe(32 points, 256) 0.41, Capsule(1,2,32,128,8) 0.61, Capsule default x20 0.86,
Icosahedron(1,0) x50 0.78 (mostly core's computeVertexNormals, same code both sides), Icosahedron(1,16) 0.58,
Dodecahedron(2,3) 0.48.

**Size: near parity.** Bundle delta of the seven exports (prod, with vs without): +6,678 raw / +2,247 gzip / +1,890
brotli; upstream's seven files through esbuild --minify as the delta over BufferGeometry + Float32BufferAttribute +
Vector2/3: 6,556 / 2,246 / 1,870 (+122 / +1 / +20). The classes' own code is 6,305 raw; the rest is export and
`fromJSON` glue and mangling shifts elsewhere in the bundle (the with/without delta moves by ~250 raw between
builds of the same source). About 190 raw / 40 compressed of the code are `|0` on typed-array offsets the
compiler could prove in range (same item as Earcut's).

## Circle, Ring, Cylinder, Cone, Torus, TorusKnot (round 5)

**Native shape** (`src/geometries/Radial.lil`): Primitives' pattern. Counts come from upstream's loop bounds
through two shared helpers in Primitives.lil, `upTo(n)` (iterations of `k <= n`: `floor(n) + 1`, none for
negative/NaN) and `below(n)` (`k < n`: `ceil(n)`). Circle and Ring do not floor their segment counts upstream
(`Math.max(3, segments)`), so a fractional count runs `floor + 1` vertex columns but `ceil` index columns, and
Ring's indices become fractional (`j * (thetaSegments + 1)`): they stay doubles in the Float64Array and the
index attribute truncates them exactly as it truncates upstream's plain array. Circle/Ring uvs read the double
vertex value (upstream reads its JS `vertices` array back, not float32). Cylinder: torso rows drop their first
triangle at the top row when `radiusTop <= 0` and their second at the bottom row when `radiusBottom <= 0`, so the
torso index count is `3 * radialSegments * (2 * heightSegments - dropped rows)`; caps exist when
`openEnded === false` (strict, as upstream) and the cap radius is > 0; one `cylinderCap` function writes both
caps from a known vertex start, the group start is the running index count (upstream's `groupStart` equals it).
Cone is a real subclass (`super(0, radius, ...)`, its own `parameters`), inheriting Cylinder's `copy`, with its
own static `fromJSON`. TorusKnot's two curve points go through a module `Float64Array(6)` (upstream's P1/P2
Vector3s) and the T/N/B basis, cross products and normalizations are scalar locals in upstream's component
order. Vector3 `normalize` everywhere is `x * (1 / (len || 1))`. `copy` is now `super.copy(source)` (compiler
issue 16 fixed) in all nine geometries; `parameters` are `object{...}` literals.

**Uint16/Uint32 by scan.** Round 4 computed the largest index ahead (per geometry, ~350 B). `setBuffers` now
scans the Float64Array from the end for a value >= 65535 like upstream's `arrayNeedsUint32`, for all nine
geometries: no per-geometry max logic, and it stays right for Cylinder's dropped triangles and Ring's fractional
indices. Cost: one pass over the indices in the Uint16 case (upstream makes the same pass over its JS array).

**Known deviation** (as Sphere): parameters that upstream combines with `+` concatenate when they are strings:
Circle/Ring/Torus `thetaStart`, Cylinder/Cone `thetaStart` and `radiusTop` (torso radius `... + radiusTop`), Ring
`innerRadius` (the running radius), Torus `radius`. Here every parameter is ToNumber'd once. TorusKnot has none.

**Evidence.** `test/differential/geometries-radial.diff.mjs`: class shapes (Cone's prototype chain and inherited
statics included), 4,800 random constructions (sizes with 0/-0/NaN/±Infinity/null/'2'/1e300 where no `+` reads
them, segments 0/0.5/2.9/-1/NaN/null/'3'/'1.5'/'x', openEnded false/true/undefined/0/null/'x', angles with
NaN/±PI/2PI, partial argument lists, 48 cases over 65,535 vertices or indices so the index is Uint32), each
followed by clone, toJSON + fromJSON, bounds/normals/rotateX with console, or copy into another class; every
attribute bit for bit; JS subclasses logging setIndex/setAttribute/addGroup. Primitives differential unchanged
(3,009 cases) on the shared scan.

**No attribute copy.** Core's `Float32BufferAttribute(array)` copies (as upstream's does). Our arrays are fresh
and unshared, so `adopt` builds the attribute over an empty array and then sets upstream's `array` and
`count = array.length / itemSize`: same public state, one allocation and copy fewer per attribute (Circle x50
1.14 -> 1.04, Plane 0.43 -> 0.39). The index stays a Float64Array converted by the Uint16/Uint32 attribute
(Ring needs doubles for a JS subclass's `setIndex`, which gets upstream's plain array).

**Speed** (prod effort 16, load 6-8): Circle(1, 64) x50 1.03 (9 runs), Ring(0.5, 1, 128, 32) 0.55, Cylinder(1,
0.5, 2, 128, 64) 0.43, default Cone x20 0.73, Torus(1, 0.4, 64, 256) 0.65, TorusKnot(1, 0.4, 512, 32) 0.61.
Primitives after the scan + adopt: Plane 0.39 (was 0.33 with the precomputed max), Box x20 0.15, Sphere 0.58,
default Sphere x20 0.58. Circle's remaining loss is core's code: profiled over 400k small circles,
`BufferGeometry`'s constructor takes 211 ms vs upstream's 42 ms (+55 ms generateUUID), about 7% of a small
geometry; the circle body itself is 745 vs 663 ms and the four attribute constructors 640 vs 588 ms.

**Size: loss on raw, small on brotli.** Bundle delta of the six classes (prod, with vs without their exports):
+8,617 raw / +2,103 gzip / +1,604 brotli; upstream through esbuild (delta over BufferGeometry + BufferAttribute +
Vector2/3): 6,146 / 1,602 / 1,313. Of the raw delta, the classes are 5,380 B, cylinderCap/curvePoint and
statics ~1.3 KB, and ~1.4 KB is a compiler choice outside the geometry files (geometry compiler issue 10: Matrix3
construction sites spelled with nine `void 0`). Inside the classes: `|0` on offsets (issue 4), `+x` ToNumber on
every parameter (~2 B each), 17-char 2*PI literals in seven defaults (upstream `Math.PI*2`). Primitives after the
scan + adopt: +3,941 / +1,447 / +1,232 (round 4: 3,923 / 1,463 / 1,267; esbuild 3,308 / 1,124 / 953).

## PlaneGeometry, BoxGeometry, SphereGeometry (round 4)

**Public surface.** Public classes users build, subclass and serialise: constructor defaults and `length` 0,
`type`, `parameters` (the raw arguments, same key order), `copy` (BufferGeometry's copy read from the prototype at
call time, then `Object.assign({}, source.parameters)`), static `fromJSON` (name, `length` 1). Every call upstream
makes on `this` while building (`setIndex`, `setAttribute`, `addGroup` on the box sides) goes through the
instance, in upstream's order, so a JS subclass or a patched `BufferGeometry.prototype` sees each call.

**Native shape** (`src/geometries/Primitives.lil`, one module). Upstream pushes into four JS arrays, then
`setIndex(array)` scans the indices for one >= 65535 and `Float32BufferAttribute(array)` copies each array into a
typed array. Here the vertex and index counts follow from the parameters (upstream's own loop bounds: none for a
side <= 0 or NaN, Sphere's first/last row skip their top/bottom triangles unless `thetaStart > 0` /
`thetaEnd < PI`), so each attribute is one preallocated `Float32Array` written in upstream's vertex order with
upstream's float expressions (same float32 bits), and the indices go into a `Float64Array` of exact integers. The
Uint16/Uint32 choice came from the largest index, known in advance (Box: the last vertex of the last side that
has faces); since round 5 it is a scan, see above. When `setIndex` is not BufferGeometry's own, it receives upstream's plain array (`Array.from`). Loop
counters and index values stay floats as upstream's (NaN and fractional segment counts behave the same), only the
typed-array write offsets are ints stepping by 3/2/6 (typed-array subscripts must be `int`; fewer `|0`). The box
sides share one `buildPlane` with component offsets 0..2 instead of upstream's `vector[u]` string keys, and the
quads one `gridQuads` (c = b + 1, d = a + 1). Sphere's normal is upstream's `normalize()`: `x * (1 / (len || 1))`.
`parameters` is set through `this as JsValue` rather than declared, which avoids compiler issue 6's null pre-fill
(66 B). The `fromJSON` statics are installed by `initPrimitivesABI()`, called from `src/three.lil` only; the
`defineStatic` helper is one shared module (`src/extras/statics.lil`, also used by ShapeUtils and DataUtils:
-81 raw on the bundle).

**Known deviation.** Numeric parameters are converted once with ToNumber. Upstream's arithmetic does the same
for every Plane/Box parameter, but SphereGeometry adds `thetaStart + v * thetaLength` and
`phiStart + u * phiLength` with `+`, so a *string* angle concatenates upstream (and `thetaStart === 0` is false for
`"0"`). Numbers, `undefined` and `null` behave identically; the differential covers strings for segments and sizes.

**Evidence.** `test/differential/geometries-primitives.diff.mjs`: class shapes; 3,000 random constructions
(sizes with 0/-0/NaN/±Infinity/null/'2'/1e300, segments 0/0.5/2.9/-1/NaN/null/'3'/'x', angles with NaN/±PI/2PI,
partial argument lists, 18 cases over 65,535 vertices so the index is Uint32), each followed by clone, toJSON +
fromJSON, computeBoundingSphere + computeVertexNormals + rotateX (console output compared), or copy into another
geometry class; every attribute array compared element by element with `Object.is`, its classes, itemSize,
count, normalized, usage, version; index; groups; parameters; drawRange; instance keys. Plus plain-JS subclasses
logging setIndex/setAttribute/addGroup with their arguments. Upstream geometries+extras suites 210/210 with the
three files redirected; full suite 1331/1334, same list.

**Speed** (prod effort 16, load average 10-14): PlaneGeometry(1, 1, 200, 200) 0.33, BoxGeometry(10x10x10
segments) x20 0.15, SphereGeometry(1, 128, 64) 0.53, default SphereGeometry x20 0.56. The remaining time is
mostly the attribute constructors copying each typed array (core's Float32BufferAttribute always copies) and
Sphere's cos/sin/sqrt.

**Size: loss.** Bundle delta (same tree with and without the three exports, prod): +3,923 raw / +1,463 gzip /
+1,267 brotli. Upstream through esbuild, bundled with BufferGeometry/BufferAttribute and measured as the delta
the three files add: 3,303 / 1,129 / 948. The module's own code is about 3.5 KB plus 306 B of static installs
(upstream's in-class `static fromJSON` is about the same). Where the rest goes: the count precomputation and
largest-index logic (~350 B, the price of preallocation, which is what makes it 2-7x faster), the
`setIndex`-overridden fallback (~60 B), `,void 0` for the attribute constructors' `normalized` (6 x 7 B, core's
signature has no default), `|0` on offsets (~50 B, geometry issue 4), and full-precision PI literals in Sphere's
defaults (~60 B raw, `Math.PI` upstream). Bundle deltas move by a few hundred raw bytes between prod builds of
the same source (the round's first build measured +3,598 raw for a slightly larger module).

## CurvePath, Path, Shape, ShapePath (round 3)

**Public surface.** All four are public classes users build, subclass and serialise (FontLoader/SVGLoader and
ExtrudeGeometry/ShapeGeometry consume them). Kept: class names, constructor `length` (Path/Shape take `points`
with no default, so 1), prototype members and their `length`, instance key order, `type` strings, JSON shapes,
the warning text, and every call upstream makes on user-visible values: curves in `curves` are called through
the value (`getPoint`, `getLength`, `getPoints`, `equals`, `clone`, `toJSON`), `setFromPoints` and
`absellipse` call `moveTo`/`lineTo` through the instance (a JS subclass overriding `lineTo` sees every call,
checked in the differential), ShapePath forwards to `currentPath` dynamically. `fromJSON` looks the curve type up
in a module object of the ten curve constructors (upstream's `import * as Curves`).

**Native shape** (`src/extras/core/Paths.lil`, one module):

- Path drawing commands build the curves directly (`new LineCurve(new Vector2(cp.x, cp.y), new Vector2(x, y))`
  where upstream does `currentPoint.clone()`); `currentPoint` is a typed Vector2.
- `absellipse` constructs EllipseCurve through the constructor value, so `undefined` arguments (`absarc(x, y, r)`)
  take EllipseCurve's defaults as upstream.
- Curve's `getPoints`/`getSpacedPoints`/`getLength`/`updateArcLengths` became `virtual` so CurvePath overrides
  them. Their `divisions` default is `undefined` resolved in the body (5 for Curve, 12/40 for CurvePath): an
  override must keep the base default, and `length` stays 0 as upstream.
- `ShapePath.toShapes`: upstream builds one entry object per sub-path with a Box2, a Vector2 interior point, a
  container reference and a string role, then a `Map` from entry to Shape. Here: bounding boxes and interior
  points in `Float64Array`s, winding/container index in `Int32Array`, exclude/role (0 none, 1 outer, 2 hole) in
  `Uint8Array`, shapes per entry in an index array. The area sort keeps `Array.prototype.sort` with upstream's
  comparator on an index array (same comparator results, same TimSort order, NaN areas included); the ray
  intercepts keep their JS sort too. Box2 isEmpty/getCenter/containsBox are written out on the scalars.

**Known deviation.** A CurvePath that mixes 2D and 3D curves closes with a `LineCurve` holding a Vector3 (upstream
picks the class from the start point). The 2D curves' fields are typed Vector2, so its `toJSON` writes two
coordinates where upstream writes three. Mixed-dimension paths are invalid input; the differential keeps each
random CurvePath to one dimension.

**Evidence.** Upstream CurvePath/Path/Shape/ShapePath tests and the extras+geometries suites green (210/210)
with the four files redirected. `test/differential/Paths.diff.mjs`: 2,500 sequences x 14 ops over random
CurvePath/Path/Shape (every drawing command, arcs/ellipses with partial argument lists, setFromPoints,
closePath including its throw on an empty path, all arc-length queries with and without targets, autoClose,
holes, extractPoints, clone/copy/JSON round trips) and 2,500 x 8 over ShapePath (nested/overlapping/touching
rectangles, quadratic circles, concave C shapes whose box centre is outside, random scribbles, bezier lobes;
both fill rules plus unsupported/falsy ones): 55,000 operations, results and state equal with `Object.is`,
console output equal, Math.random reseeded per op so Shape uuids match. V8 coverage of upstream's four files over
the run: every block reached except one unreachable `continue`. Plus class shapes and a plain-JS Path subclass
with a user Curve inside.

**Speed** (prod effort 16, load average 25-30 on 12 cores, so about ±0.1): ShapePath.toShapes 120 nested
sub-paths 0.80-0.93 (one run 1.13), Path getSpacedPoints(400) over mixed curves 0.91-0.93, Shape glyph build +
extractPoints(12) 0.99-1.05. The glyph split: building 20 shapes 18.6 vs 18.1 us, extractPoints 78.3 vs 76.2 us;
both are dominated by curve construction and `getPoints`, at parity within noise.

**Size.** Bundle delta (same tree built with and without the four exports, Curve's virtual change included):
+7,744 raw / +2,233 gzip / +1,689 brotli. Upstream's four files through esbuild --minify: 7,215 / 2,338 / 2,160.
Gzip wins by 105 B, brotli by 471 B; raw loses 529 B, of which about 110 B is the derived-constructor pre-fill
(`this.curves=null;this.autoClose=null;...`, compiler issue 6) and about 210 B the curve-constructor table
that upstream gets free from its namespace import.

## Curve + the ten curves + Interpolations (round 2)

**Public surface.** `Curve` is a base class users subclass (`class MyCurve extends Curve { getPoint(t, target) }`)
and upstream's own CurvePath/Path/Shape extend; the ten curves are public classes with public fields
(`v0..v3`, `points`, `aX`...). Kept: class names, `isX` instance flags, instance key order, every prototype
member with its `length`, `type` strings, JSON shapes, warnings. Inside Curve every call to one of its public
methods (`getPoint`, `getPointAt`, `getLengths`, `getUtoTmapping`, `getTangent`, `getTangentAt`) goes through the
prototype, so overrides are honoured exactly as upstream's `this.m()`.

**Native shape** (`src/extras/core/Curve.lil`, `src/extras/curves/Curves.lil`, one module for the ten classes):

- `getPoint` computes coordinates on scalars. With a caller's target it writes them with one `target.set(...)`
  where upstream does; LineCurve keeps upstream's `copy/sub/multiplyScalar/add` chain on a caller's target (a
  target of another class sees those calls). **Without a target** (the `getPoints`/`getLengths` path) the point
  is built directly as `new Vector2/3(x, y[, z])`: upstream's default target is a fresh vector nobody else sees.
  That took LineCurve getPoints from 1.11-1.16 to 0.96 and Bezier3 from 0.97 to 0.87: threelil's Vector2/3
  methods forward to outlined module functions (`copy(a){return ig(this,a)}`), and V8 doesn't inline through those
  module bindings (issue 4), so a four-call chain on a threelil Vector2 ran 4.9 us vs 0.77 us per 1000 upstream.
- `super.copy/toJSON/fromJSON` are Curve's bodies as module functions called statically (`curveCopy`...).
- `getPoint` (no parameters upstream) and `getTangent` (two, where LineCurve's has one and a default) are
  installed on Curve.prototype, so each curve declares its own with upstream's parameter list. A class
  `override` must keep the overridden method's defaults (compiler rule), which would change a `length`.
- CatmullRomCurve3: upstream's three `CubicPoly` closures become one module `Float64Array(12)` of coefficients,
  kept between calls (a getPoint with an unknown `curveType` evaluates the previous call's polynomials, as
  upstream). Points are read in upstream's order (extrapolated ends go through module scratch Vector3s, distances
  through the points' own `distanceToSquared`), so a missing point throws at the same property, or doesn't throw.
- SplineCurve writes `CatmullRom` out with `t2`/`t3` shared by both axes (same floats): 1.04-1.15 to 0.95-0.97.
- `aClockwise`, `closed`, `curveType` stay `JsValue`: upstream tests them with `=== true`, truthiness and `===`.

**Evidence.** Upstream curve tests green with all eleven files redirected (upstream CurvePath/Path/Shape then
subclass threelil's Curve from plain JS). `test/differential/Curves.diff.mjs`: 3,000 sequences x 14 ops = 42,000
random operations over all ten classes (special numbers, NaN parameters, partial constructor argument lists,
closed/open, all four curveTypes, with and without targets), every result and the curve state compared with
`Object.is`; 146 throw on both sides with the same message. Plus class shapes, two plain-JS subclasses (getPoint
and getLengths overridden) through every base method, Curve's not-implemented warning, arc-length cache identity.
Test-generator note: upstream EllipseCurve never returns for angles like ±1e300 (its `while` wraps by 2π).

**Speed** (prod effort 16, loaded machine, threelil/upstream): CatmullRom getSpacedPoints(500) 0.74-0.80,
computeFrenetFrames(200, closed) 0.65-0.73, CubicBezier3 getPoints(2000)+getLength 0.87-0.97, Ellipse
getPoints(1000) 0.99-1.02, LineCurve getPoints(1000) 0.96, Spline getSpacedPoints(500) 0.95-0.97.

**Size.** Bundle delta +13,977 raw / +3,464 gzip / +2,774 brotli. Upstream Curve + curves through esbuild
--minify: 12,342 / 3,233 / 2,876. So brotli (the objective) wins by about 100 B, and raw/gzip lose 1.6 KB / 231 B.
725 B raw of that is the derived-constructor pre-fill (`this.isLineCurve=!1;this.v1=null;...` before the real
writes, materials issue 1), about 260 B is the lowering of `= new Vector2()` defaults to
`b=void 0){if(b===void 0)b=new Mf;` (docs/compiler-issues/geometry.md 5), and the rest is the no-target fast paths.

## Earcut + ShapeUtils (round 1)

**Public surface.** `three` exports `ShapeUtils` only; `Earcut` (`src/extras/Earcut.js`) and the vendored
mapbox/earcut 3.0.2 (`src/extras/lib/earcut.js`) are internal, called only by `ShapeUtils.triangulateShape`
(itself called by ShapeGeometry, ExtrudeGeometry and addons). So Earcut is redesigned freely; ShapeUtils keeps
upstream's class, statics (`area`, `isClockWise`, `triangulateShape` with their `name`/`length`) and its
observable effects: `removeDupEndPts` calls each point's `equals` dynamically and `pop()`s the input arrays,
`holes.forEach` is called on the holes value, results are fresh JS arrays of 3-element JS arrays.

**Native shape** (`src/extras/Earcut.lil`):

- Nodes are int ids into module struct-of-arrays buffers (`Int32Array` i/prev/next/prevZ/nextZ/z,
  `Float64Array` x/y, `Uint8Array` steiner), `-1` is null. Upstream allocates one 9-field object per node.
  Capacity is reserved once per call and reused across calls, so steady-state triangulation allocates only the
  output arrays. Round 15: the reservation is a proven bound (3n + 6h nodes and indices), so nothing ever grows.
- Specialised to `dim = 2` (the only caller).
- Input: ShapeUtils writes `x, y` of contour and holes straight into Earcut's `Float64Array` input; hole
  starts into an `Int32Array`. Upstream builds a JS `vertices` array, earcut copies it into node objects.
- Output: triangles go into a reused `Int32Array`; ShapeUtils builds `[a, b, c]` faces from it directly
  (upstream: JS triangle array, then `slice(i, i + 3)` per face).
- Hole ordering keeps `Array.prototype.sort` with upstream's comparator (on a JS array of node ids, only when
  there are 2+ holes): the comparator can return NaN (vertical-edge slopes), and only the same sort algorithm
  guarantees the same order for inconsistent comparisons.
- Truthiness tests upstream does on numbers (`invSize ? ...`, `area(...) || area(...)`) are spelled as
  "neither 0 nor NaN"; `Math.min(a, b, c)` as `a.min(b).min(c)` (same result for NaN and ±0).
- Empty hole: upstream throws `TypeError: Cannot read properties of undefined (reading 'next')`; same throw.

Known deviation: a coordinate that is `undefined` (point without `x`) is NaN in the Float64Array, so two such
points are not `equals` while upstream's `undefined === undefined` is true. Points always carry numbers in
three; not worth a per-coordinate JsValue path.

**Evidence.** `test/differential/ShapeUtils.diff.mjs`: 6,000 random shapes (convex/star/jittered/grid-snapped
rings, 3 to 460 points so both the plain and the z-order hashed path run, 1-6 holes, holes sharing leftmost
points, self-intersecting scribbles, duplicate and closing points, NaN/±0/Infinity coordinates, single-point
(steiner) holes, plain `{x, y, equals}` objects as well as Vector2), faces/areas/isClockWise and the mutated
inputs compared with `Object.is`. V8 coverage of upstream earcut over the run: every function reached
(`sectorContainsSector` 180×, `splitEarcut` 5,743×, `cureLocalIntersections` 6,316×, `indexCurve` 2,953×).
Upstream unit suite: same pass list, with `src/extras/ShapeUtils.js` redirected (upstream ShapeGeometry and
ExtrudeGeometry tests run on threelil's ShapeUtils).

**Speed** (`node benchmarks/run.mjs geometry`, prod effort 16, threelil time / upstream time, machine noise
about ±0.1): 40-gon x100 0.72-0.76, 2000-pt star (hashed path) 0.91-1.0, 600 pts + 24 holes 0.89-0.99,
area/isClockWise 0.97-0.99 (1.08-1.12 after the round-1 rebase, measured while other lanes were compiling; the code is upstream's loop, still open). Path to get there: the first plain SoA port ran at 1.16 / 1.58 / 1.44. The point test in
`isEar`/`isEarHashed` (pointInTriangleExceptFirst + area) is written out inline in each loop, and so are
`sign`/`area` in `intersectsPolygon` and `equals` in `findHoleBridge`. That brought it to 0.75 / 1.03 / 0.87 and
then to the current numbers. V8 does not inline calls through the module-level `let` bindings (compiler issue 4).
Rejected: an interleaved AoS layout (float stride 2, int stride 8) made the holes case 1.30.

**Size, still a loss.** The dist grows by +9.7 KB raw / +3.1 KB brotli over main. Upstream ShapeUtils+earcut,
esbuild-minified, is 6.6 KB raw / 2.5 KB brotli. Earcut's emitted declarators add up to 7.6 KB raw. The biggest are
isEarHashed (1.3 KB, three inlined hit tests), earcutLinked 0.96, earcut+eliminateHoles 0.87, findHoleBridge 0.6,
intersectsPolygon 0.58, reserve 0.54 (nine array copies). The causes are `|0` on every int expression, the inline
copies made for speed, and the reserve copies. Tried: a shared grow helper in `reserve`, which saved 200 B raw but
cost +18 B brotli (the repeated lines compress well), so it was reverted. Next to try: float indices where `|0` is
not needed, and one shared hit test if speed allows.

**Round 9: one shared hit test, measured and rejected.** isEarHashed's four copies of the point-in-ear test can
become one. The test is pure and the result is a boolean, so a single loop that picks the next node (p/n pairs
while both are in z range, then the rest of p, then the rest of n) visits upstream's nodes in the same order.
isEar can share the prologue too. Variants, size (raw / gz / br of the whole dist, all including the DataUtils
change) and hashed-star ratio over three alternations (base = the four copies as before):
- base: 559,076 / 142,679 / 117,571, hashed 0.81-0.92, holes 0.81-0.94.
- one loop, one test, merged with isEar: 558,003 / 142,452 / 117,474 (-1,073 raw / -97 br), hashed 1.11-1.12.
- merged prologue, pair loop with two copies, one merged tail loop: 558,654 / 142,510 / 117,561, hashed 0.93-1.07.
- merged prologue, upstream's four copies: 558,837 / 142,481 / 117,500, hashed 0.91-1.02.
- hit test as a module function (5 calls): 558,216 / 142,470 / 117,606, hashed 1.20-1.35. V8 does not inline
  it (issue 4).
Every variant is slower than base on the hashed and holes paths. The best brotli saving is 97 B, and it costs
about 25% on hashed. Kept the four copies. The remaining Earcut size loss is the `|0` coercions (issue 4) and
the reserve copies; typed-array indices must be `int`, so float indices are not an option.

## DataUtils (round 1, core's port, made fast here)

The public statics `toHalfFloat`/`fromHalfFloat` are closures built by factory functions that take the lookup
tables as parameters. Before this they read the tables as module bindings, which V8 reads through checked context
slots (issue 4). A let→var probe on the dist showed that this was the whole loss. Ratios: toHalfFloat went from
1.35-1.6 to 0.96, fromHalfFloat from 3.6-5.2 to 0.90. `MathUtils.clamp` is written inline. The typed module
functions stay for BufferAttribute.lil.

**Round 9: one table holder.** The typed module functions that `Float16BufferAttribute` calls still read the
tables as module bindings, so `Float16 get/set` ran 1.46x and `Float16 applyMatrix4` 1.67x upstream while the
statics were fast. Now the factories return `func(float)->float`, and the module exports
`toHalfFloat`/`fromHalfFloat` are those closures; the statics install the same two function values. There is one
body per direction, and both callers get the fast closure loads. A JS probe of the three shapes (direct module
bindings, closure over parameters, one holder object in a module binding) gave 0.101 / 0.055 / 0.094 ms per
30k conversions. After (prod, threelil/upstream): Float16 get/set 1.00, Float16 applyMatrix4 0.90,
toHalf/fromHalf 0.88, toHalfFloat x10k 0.97, fromHalfFloat x10k 0.87. Size, same tree: -262 raw / -45 gz /
-103 br. `export constructor DataUtils` stays in the leaf as well as in `three.lil`: without it the entry's
re-export fails ("constructor re-export requires an imported constructor value", compiler issue 8).

Compiler notes met here: no `do … while` (written as `while (true) { …; if (!(c)) break; }`, bodies have no
`continue`); a module lambda value cannot be read by a function declared above it (inlined at the call).

## Controls, ImageUtils, TextureUtils (round 10)

`src/extras/Controls.lil`, `ImageUtils.lil`, `TextureUtils.lil`; statics installed by `init<Name>ABI()` from
`src/three.lil`. The three constructors keep their leaf `export constructor` (issue 8).

- **Controls**: typed fields in upstream's own-key order. `connect` calls `disconnect` through the prototype,
  because addon controls (OrbitControls...) subclass it in plain JS and override it. The derived-class pre-fill
  (`this.object=null;...this.touches=null`, issue 6) costs about 110 B raw.
- **ImageUtils**: the DOM edge as JS values with upstream's `typeof` guards. `isDefaultImage` comes from
  `textures/dom.lil`. TextureSource now imports this `getDataURL`; the private copy in `dom.lil` (whose comment
  asked for this switch) is gone. That saved -332 raw / -204 gz / +14 br. `sRGBToLinear` tests the array type
  once per call (upstream tests it per element; the type cannot change inside the loop).
- **TextureUtils**: `getTextureTypeByteLength`'s `{ byteLength, components }` object becomes one packed int from
  a `match`. The format switch becomes range tests plus a 14-entry ASTC block table. The arithmetic keeps
  upstream's operation order, so results are bit-equal, including for non-integer and string sizes. Prod
  codegen turns `==` on `int` parameters into JS `==`, which matched `'1009'` and `[1009]` where upstream's
  `switch` throws. Each parameter is now checked with `typeof … === "number"` first. Without that check the
  public error behaviour differed, and the differential test caught it in the prod build only. `contain` and
  `cover` share one body (`fit`, with the branch condition XOR a flag): -115 raw / +5 gz / -50 br.

**Size**, same tree (prod; delta over the round-9 dist): +2,835 raw / +1,012 gz / +729 br. Upstream's three
files through esbuild --minify, as the delta over EventDispatcher + Texture + utils + ColorManagement +
constants: 3,282 / 740 / 647. Raw wins by 447 B. gzip loses 272 B and brotli 82 B: the pre-fill (issue 6), the
unmerged `match` arms (`d==1009?9:d==1010?9:…`, one comparison per value), and the static installs.
Re-measured after rebasing onto d0f7d6f (a fresh build of that main is byte-identical to its committed dist,
555,332 / 142,343 / 116,881): +2,493 raw / +1,042 gz / +1,131 br. Raw still wins, by 789 B. gzip loses 302 B and
brotli 484 B. On the old tree the same source cost +729 br, so about 400 B of brotli moves with the rest of the
bundle (mangled names and layout shift), not with this code. Next: find where in the bundle that brotli
delta lands.

**Speed** (prod, threelil/upstream): getByteLength all formats x1k 0.56-0.59, contain/cover/fill x10k 0.90
(1.11 before `fit`; the first run was noisy), sRGBToLinear 256x256 bytes+float 0.80-0.95, Controls new+connect
x10k 0.98-1.03 (noise).

**Tests**: `test/differential/extras-utils.diff.mjs`, 12,021 cases equal, plus class shapes and static
name/length.

## Round 11: the 13 helpers (`src/helpers/Helpers.lil`, `src/helpers/LightHelpers.lil`)

- **Construction order.** Upstream builds the geometry and the material before `super(...)`. Here module
  functions passed as `super` arguments do the same, so BufferGeometry, attribute and material uuids (Math.random)
  come out in upstream's order. LilScript needs `super(...)` first, so SkeletonHelper's bone list and
  CameraHelper's `pointMap` come back through a module variable (compiler issue 13).
- **Typed buffers.** Grid, polar grid, skeleton, spot cone and camera frustum each fill one preallocated
  Float32Array per attribute, sized from the loop bounds (`upTo`/`below` from Primitives), and the attribute
  adopts it. Box3Helper and BoxHelper share one generated 24-entry edge index and one corner writer: corner v
  takes min or max per axis by bit, `(v+1)&2`, `v&2` and `v>=4`.
- **SkeletonHelper.updateMatrixWorld** computes only the translation column of `inverse(root) * bone`, using
  `multiplyMatrices`' own formulas, instead of the 16-entry product followed by `setFromMatrixPosition`. It gives
  the same bits for the three values that are read. 0.54× upstream.
- **CameraHelper.** The public `pointMap` keeps upstream's keys, order and index arrays. It is built from one
  string of the 50 line ends. `update()` runs the 21 `setPoint` calls from tables: names, x/y, and a far-plane
  bitmask. `unproject` against upstream's never-updated scratch Camera is two `applyMatrix4` calls (projection
  inverse, then identity), done on two scratch Matrix4s with no Camera built. The identity pass stays because
  it changes -0 and infinities. The position attribute is looked up once per update, not once per point
  (internal call order). Splitting the names string on every update cost 1.08×; an array literal brings it to
  0.98, and the hoisted lookup to 0.68–0.79.
- **Overrides.** `BoxHelper.copy` must have arity 2 and run Line's copy, which Line installs on its prototype.
  It goes on the prototype in `initHelpersABI()`. ArrowHelper.copy, dispose and updateMatrixWorld are plain
  overrides. AxesHelper.setColors resets its scratch Color to white per call, because upstream uses a fresh
  `new Color()`: an `undefined` color keeps white or the previous axis's color, as upstream does.

**Size** (prod; delta over main's committed dist 557,819 / 143,243 / 117,659): +11,692 raw / +3,550 gz / +3,036
br. Upstream's 13 files through esbuild --minify, as the delta over every other export of the dist:
14,567 / 3,700 / 2,681. Raw wins by 2,875 B, gzip by 150 B, brotli loses 355 B (about the ~400 B brotli shift
of the rest of the bundle seen in round 10; `|0` on int offsets, issue 4; `new Color(x, void 0, void 0)`,
issue 7). Factoring the dispose pairs, the colour-fill loops and the shared light-helper header took the first
build from +14,580 / +3,624 / +3,100 to the numbers above.

**Speed** (prod, threelil/upstream, machine loaded): GridHelper(100,100) 0.37, PolarGridHelper 0.55, Axes +
Box3 + Arrow new 1.00, SkeletonHelper 64 bones update 0.54, CameraHelper update 0.68–0.98, BoxHelper update
0.61, light helpers new+update 0.96.

**Tests**: `test/differential/helpers.diff.mjs`, 3,013 cases equal (33 throwing alike), dev and prod, plus
class shapes for all 13 and JS subclasses that override the methods the helpers call on `this`.

## Round 23: `shapeArea` carries the previous point (speed row fix)

The gate's slice speed rows above 1.0 in `reports/bench.json` (a300b3e) were ShapePath.toShapes 1.045, Shape
glyph build 1.028, triangulate with 24 holes 1.018, ShapeUtils.area/isClockWise 1.008. The load average was
33–212 this round, so these rows were re-measured as the minimum of CPU time (`process.cpuUsage`, 15 batches)
in alternating fresh processes. toShapes is 0.90 (87.2 vs 97.3 µs) and getPoints ties: the 1.045 was load
noise. The area loop was the same as upstream's: four indexed reads `contour[p]`/`contour[q]` per point.

`shapeArea` now holds `p` as the point itself (`contour[n - 1]` read once and only dereferenced when n > 0),
which leaves one indexed read per point, with the same products in the same order and the same bits. Plain-JS
prototype: 1.18 vs 1.59 µs per 1,000-point contour. Bench workload (1,000 pts × 50, CPU min, upstream /
before / after): 144.3 / 130.1 / 117.2 µs, so 0.90 → 0.81. toShapes, ShapeGeometry and ExtrudeGeometry call it
too.

**Size**: same tree (6613208) −2,447 raw / −79 gz / −61 br single-shot, all of it whole-bundle encoder and
inlining flips (issue 15). The function itself is ~10 B longer, and the 8-shift br mean is +4. On c8bb33b vs the
committed dist: +2 / −3 / +33 single-shot, 8-shift br mean −13 (−129 … +220). Neutral.

**Tests**: ShapeUtils differential adds odd contours (empty, a missing point that throws, array-likes with a
fractional or NaN length, −0): results and error messages equal. 6,000 shapes equal. Upstream: same pass/fail
list.
