# Compiler issues met by the loaders lane

## L1. `if (v)` on a `JsValue` is refused ("expected `bool`, found `JsValue`")

R12 lists `||`, `&&`, `??` on `JsValue` with JavaScript's meaning, but a `JsValue` condition is refused:

```lil
export JsValue f(JsValue g, JsValue x) { if (g) return g(x); return x; }   // expected `bool`, found `JsValue`
```

Upstream loaders test callbacks by truthiness everywhere (`if ( onLoad ) onLoad( data )`). Workaround: `if (g as
bool)`, which emits plain `if(g)` (checked: production output, and the differential tests pass falsy non-boolean
values). Wanted: JavaScript truthiness for a `JsValue` condition, as for `!`/`&&`.
