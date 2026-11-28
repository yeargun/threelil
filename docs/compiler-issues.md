# Compiler issues and gaps met by threelil

Compiler: `~/lilscript` at the revision in `LILSCRIPT_REVISION`. Each entry: minimal repro, what the
port does instead.

## 1. Published classes: no accessors, static blocks, symbol-keyed or computed members

Three's public classes use `get`/`set` accessors (`Vector2.width`), `static { this.prototype.isX = true }`,
`*[Symbol.iterator]()`, and static fields (`Object3D.DEFAULT_UP`). LilScript classes have fields,
`init` and methods only.

```lil
export class V { float x; init(float x = 0.0) { this.x = x; } }
export constructor V;
// wanted: get width() { return this.x; }   static { this.prototype.isV = true; }
```

Workaround: install them at module start with `Object.defineProperty` through `JS.object` and
`JS.method0/1` (`src/host.lil`). Cost: one `defineProperty` call per member at startup and anonymous
accessor functions (upstream's are named `get width`).

## 2. `JS.set` takes only string keys

`JS.set(proto, JS.get(Symbol, "iterator"), fn)` is refused (`expected string, found JsValue`).
Workaround: `Object.defineProperty(proto, key, {value, writable: true, configurable: true})`, which is
also the exact descriptor of a class-body method.

## 3. Static dispatch bypasses JS overrides of published-class methods

```lil
class Node { init() {} int raycast(int a) { return a + 1; } }
export constructor Node;
export int callRay(Node n, int a) { return n.raycast(a); }   // emitted: callRay=(a,b)=>b+1|0
```

A JS `class N2 extends Node { raycast() { return 99 } }` is ignored by `callRay`. Static binding is the
language's contract, but for a *published* class the prototype is public ABI that JS can override or
patch. Wanted: a declaration (e.g. `open` method) meaning "dispatch through the prototype". Workaround:
`JS.invoke(n, "raycast", a)` plus `JS.assume` on the result at override points (docs/design.md,
Dispatch rule).
