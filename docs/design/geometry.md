# Geometry lane design (`src/extras` except PMREMGenerator, `src/geometries`, `src/helpers`)

Decisions with their measurements, newest first within a section.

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
  Capacity is reserved once per call (vertices + 2 per hole + 16; splits can still grow it) and reused across
  calls, so steady-state triangulation allocates only the output arrays.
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

## DataUtils (round 1, core's port, made fast here)

The public statics `toHalfFloat`/`fromHalfFloat` are closures built by factory functions that take the lookup
tables as parameters. Before this they read the tables as module bindings, which V8 reads through checked context
slots (issue 4). A let→var probe on the dist showed that this was the whole loss. Ratios: toHalfFloat went from
1.35-1.6 to 0.96, fromHalfFloat from 3.6-5.2 to 0.90. `MathUtils.clamp` is written inline. The typed module
functions stay for BufferAttribute.lil.

Compiler notes met here: no `do … while` (written as `while (true) { …; if (!(c)) break; }`, bodies have no
`continue`); a module lambda value cannot be read by a function declared above it (inlined at the call).
