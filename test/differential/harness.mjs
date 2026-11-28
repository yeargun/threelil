// Differential harness: the same random operation sequence through upstream and threelil,
// results compared bit for bit (Object.is on every number, so -0 and NaN count).
export function rng(seed) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const special = [0, -0, 1, -1, 0.5, NaN, Infinity, -Infinity, 1e-300, -1e300, 2 ** 53, Math.PI];
  return {
    next,
    int: (n) => Math.floor(next() * n),
    num: () => (next() < 0.1 ? special[Math.floor(next() * special.length)] : (next() - 0.5) * 10 ** Math.floor(next() * 6 - 2)),
    pick: (a) => a[Math.floor(next() * a.length)],
  };
}

function same(a, b, path, seen) {
  if (typeof a === 'number' || typeof b === 'number') {
    if (!Object.is(a, b)) throw new Error(`${path}: upstream ${a} vs threelil ${b}`);
    return;
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    if (a !== b && !(typeof a === 'function' && typeof b === 'function')) throw new Error(`${path}: upstream ${String(a)} vs threelil ${String(b)}`);
    return;
  }
  if (seen.has(a)) return;
  seen.add(a);
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.join() !== kb.join()) throw new Error(`${path}: keys ${ka} vs ${kb}`);
  for (const k of ka) same(a[k], b[k], `${path}.${k}`, seen);
}
export function assertSame(a, b, path = 'value') { same(a, b, path, new Set()); }

// ops: [{ name, run(lib, state, r) -> result }], where lib is { upstream module | threelil module }.
// state is created by setup(lib, r) once per sequence; the same random stream drives both sides.
export function differential({ title, upstream, threelil, setup, ops, sequences = 2000, length = 12, seed = 1 }) {
  let count = 0;
  for (let s = 0; s < sequences; s++) {
    const plan = [];
    const ra = rng(seed * 7919 + s), rb = rng(seed * 7919 + s);
    const sa = setup(upstream, ra), sb = setup(threelil, rb);
    for (let i = 0; i < length; i++) {
      const op = ops[Math.floor(ra.next() * ops.length)]; rb.next();
      plan.push(op.name);
      let ya, yb, ea, eb;
      try { ya = op.run(upstream, sa, ra); } catch (e) { ea = e; }
      try { yb = op.run(threelil, sb, rb); } catch (e) { eb = e; }
      const where = `${title} seq ${s} step ${i} (${plan.join(' ')})`;
      if (ea || eb) {
        if (!ea || !eb || ea.message !== eb.message || ea.constructor.name !== eb.constructor.name) throw new Error(`${where}: throws ${ea?.message} vs ${eb?.message}`);
      } else {
        assertSame(ya === sa.self ? '<self>' : ya, yb === sb.self ? '<self>' : yb, `${where} result`);
      }
      assertSame(sa.objects, sb.objects, `${where} state`);
      count++;
    }
  }
  return count;
}
