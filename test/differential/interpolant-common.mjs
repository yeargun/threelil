// Shared pieces of the Interpolant differential tests: random keyframe tracks, evaluate sweeps and
// the prototype/static shape check.
export function track(r, { stride = 1 + r.int(4), quaternion = false } = {}) {
  if (quaternion) stride = 4 * (1 + r.int(2));
  const n = r.next() < 0.1 ? 1 : 2 + r.int(8);
  const times = [];
  let t = r.next() < 0.2 ? 0 : (r.next() - 0.5) * 10;
  for (let i = 0; i < n; i++) { times.push(t); t += r.next() < 0.1 ? 0 : r.next() * 3; }
  const values = [];
  for (let i = 0; i < n * stride; i++) values.push(r.next() < 0.05 ? r.num() : (r.next() - 0.5) * 4);
  if (quaternion) for (let i = 0; i < values.length; i += 4) { const l = Math.hypot(values[i], values[i + 1], values[i + 2], values[i + 3]) || 1; for (let k = 0; k < 4; k++) values[i + k] /= l; }
  const kind = r.int(3);
  const pp = kind === 0 ? times : new Float32Array(times);
  const sv = kind === 2 ? values : new Float32Array(values);
  const result = r.next() < 0.1 ? null : r.next() < 0.5 ? undefined : (r.next() < 0.5 ? new Float32Array(stride) : new Array(stride).fill(0));
  return { pp, sv, stride, result, times };
}

export function sampleTime(r, times) {
  const lo = times[0], hi = times[times.length - 1];
  const u = r.next();
  if (u < 0.1) return times[r.int(times.length)];
  if (u < 0.15) return lo - r.next() * 5;
  if (u < 0.2) return hi + r.next() * 5;
  if (u < 0.22) return r.pick([NaN, Infinity, -Infinity, -0]);
  return lo + (hi - lo + 1) * r.next() - 0.5;
}

// The common op set on `s.i` (the interpolant).
export function commonOps() {
  return [
    { name: 'evaluate', run: (L, s, r) => s.i.evaluate(sampleTime(r, s.times)) },
    { name: 'evaluateSweep', run: (L, s, r) => { const out = []; const n = 1 + r.int(12); for (let k = 0; k < n; k++) out.push(Array.from(s.i.evaluate(sampleTime(r, s.times)))); return out; } },
    { name: 'evaluateMonotone', run: (L, s, r) => { const out = []; const a = s.times[0] - 1, b = s.times[s.times.length - 1] + 1; const step = (b - a) / (2 + r.int(20)); const back = r.next() < 0.3; for (let t = back ? b : a; back ? t >= a : t <= b; t += back ? -step : step) out.push(Array.from(s.i.evaluate(t))); return out; } },
    { name: 'cachedIndex', run: (L, s, r) => { s.i._cachedIndex = r.int(s.times.length + 3); return s.i.evaluate(sampleTime(r, s.times)); } },
    { name: 'copySampleValue_', run: (L, s, r) => s.i.copySampleValue_(r.int(s.times.length)) },
    { name: 'getSettings_', run: (L, s) => s.i.getSettings_() },
    { name: 'settings', run: (L, s, r) => { s.i.settings = r.next() < 0.3 ? null : { endingStart: r.pick([2400, 2401, 2402, 0, '2401']), endingEnd: r.pick([2400, 2401, 2402, undefined]) }; } },
  ];
}

export function shape(name, A, B) {
  const P = (C) => Reflect.ownKeys(C.prototype).map(String).sort().join();
  if (P(A) !== P(B)) throw new Error(`${name} prototype members differ:\n${P(A)}\n${P(B)}`);
  const S = (C) => Reflect.ownKeys(C).map(String).sort().join();
  if (S(A) !== S(B)) throw new Error(`${name} static members differ:\n${S(A)}\n${S(B)}`);
  for (const [oa, ob, where] of [[A.prototype, B.prototype, 'prototype'], [A, B, 'static']]) {
    for (const k of Reflect.ownKeys(oa)) {
      const a = Object.getOwnPropertyDescriptor(oa, k), b = Object.getOwnPropertyDescriptor(ob, k);
      for (const f of ['writable', 'enumerable', 'configurable']) if (a[f] !== b[f]) throw new Error(`${name} ${where}.${String(k)} ${f}`);
      for (const f of ['value', 'get', 'set']) {
        if ((typeof a[f]) !== (typeof b[f])) throw new Error(`${name} ${where}.${String(k)} ${f} kind`);
        if (typeof a[f] === 'function' && k !== 'prototype' && a[f].length !== b[f].length) throw new Error(`${name} ${where}.${String(k)}.${f}.length ${a[f].length} vs ${b[f].length}`);
      }
      if (where === 'static' && typeof a.value !== 'function' && k !== 'prototype' && !Object.is(a.value, b.value)) throw new Error(`${name}.${String(k)} value`);
    }
  }
  if (A.length !== B.length || A.name !== B.name) throw new Error(`${name} constructor shape ${A.length}/${A.name} vs ${B.length}/${B.name}`);
  if (Object.getPrototypeOf(A).name !== Object.getPrototypeOf(B).name) throw new Error(`${name} base class`);
}
