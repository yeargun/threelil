// Class shape check: prototype members, static members, descriptors, arity, constructor name/length,
// instance keys. `make(C)` builds an instance (default: `new C()`).
export function shape(name, A, B, make = (C) => new C()) {
  const P = (C) => Reflect.ownKeys(C.prototype).map(String).sort().join();
  if (P(A) !== P(B)) throw new Error(`${name} prototype members differ:\n${P(A)}\n${P(B)}`);
  const S = (C) => Reflect.ownKeys(C).map(String).join();
  if (S(A) !== S(B)) throw new Error(`${name} static members differ:\n${S(A)}\n${S(B)}`);
  for (const [oa, ob, where] of [[A.prototype, B.prototype, 'prototype'], [A, B, 'static']]) {
    for (const k of Reflect.ownKeys(oa)) {
      const a = Object.getOwnPropertyDescriptor(oa, k), b = Object.getOwnPropertyDescriptor(ob, k);
      for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`${name} ${where}.${String(k)} ${f}`);
      for (const f of ['value', 'get', 'set']) {
        if ((typeof a[f]) !== (typeof b[f])) throw new Error(`${name} ${where}.${String(k)} ${f} kind`);
        if (typeof a[f] === 'function' && k !== 'prototype' && a[f].length !== b[f].length) throw new Error(`${name} ${where}.${String(k)}.${f}.length ${a[f].length} vs ${b[f].length}`);
      }
      if (typeof a.value !== 'function' && k !== 'prototype' && typeof a.value !== 'object' && !Object.is(a.value, b.value)) throw new Error(`${name} ${where}.${String(k)} value`);
    }
  }
  if (A.length !== B.length || A.name !== B.name) throw new Error(`${name} constructor shape`);
  const ka = Object.keys(make(A)).join(), kb = Object.keys(make(B)).join();
  if (ka !== kb) throw new Error(`${name} instance keys ${ka} vs ${kb}`);
}

// Captures console.warn/error/log output per side so it is compared as state.
export function captureConsole() {
  const real = { warn: console.warn, error: console.error, log: console.log };
  let sink = null;
  for (const k of Object.keys(real)) console[k] = (...a) => { if (sink) sink.push([k, ...a.map(String)].join(' ')); else real[k](...a); };
  return {
    run: (list, f) => { sink = list; try { return f(); } finally { sink = null; } },
    restore: () => Object.assign(console, real),
  };
}
