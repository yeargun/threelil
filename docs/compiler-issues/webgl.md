# Compiler issues found by the webgl lane

Compiler: `~/lilscript/target/release/lilscript` at the revision in `LILSCRIPT_REVISION`.

## W1. `new Int32Array(f64.buffer)` refused: `.buffer` is typed `ArrayBuffer | SharedArrayBuffer`

```lilscript
Float64Array f = new Float64Array(1);
Int32Array i = new Int32Array(f.buffer);
// error: `Int32Array` expects an `int`, `ArrayBuffer`, or `SharedArrayBuffer`, found `ArrayBuffer | SharedArrayBuffer`
```

The constructor accepts each member of the union but not the union. Workaround: allocate the `ArrayBuffer`
first and build both views on it (`src/renderers/webgl/RenderLists.lil`, `_zBuffer`).

## W2. No typed `sort()` on typed arrays

`Float64Array.prototype.sort()` (numeric, no comparator) is the fastest sort the platform has; the render-list
key sort uses it through `(keys.subarray(0, n) as JsValue).sort()`. A typed intrinsic would let the compiler
know it is pure on the receiver and drop the `JsValue` crossing. No measured cost today.

## W3. A helper called from one site in a hot loop is emitted as an IIFE inside a conditional

`after(l, reverse, a, b)` (`RenderLists.lil`) is emitted as
`b?((a,b,c)=>{...})(a,c,d):((a,b,c)=>{...})(a,c,d)`: a closure literal per call in the merge sort's inner
loop. V8 usually inlines it, but the shape depends on that. Not measured separately (the merge sort is the
fallback path now).
