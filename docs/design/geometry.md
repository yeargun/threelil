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

Compiler notes met here: no `do … while` (written as `while (true) { …; if (!(c)) break; }`, bodies have no
`continue`); a module lambda value cannot be read by a function declared above it (inlined at the call).
