// UniformsUtils in the closed world: test/shaders/closed is a LilScript app that calls cloneUniforms/mergeUniforms
// directly, so the compiler is free to inline utils.lil's warn path (it does not on the public bundle). Same random
// uniform sets as UniformsUtils.diff.mjs, render-target textures included: same results, identity pattern, warnings
// and errors as upstream. Guards compiler issue 4 (an inlined variadic losing its rest array: warn("x") threw
// TypeError instead of warning). Both sides use upstream's math classes; the app only sees JsValues.
import { rng, assertSame } from './harness.mjs';
import * as UU from '../../vendor/three/src/renderers/shaders/UniformsUtils.js';
import { Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion } from '../../vendor/three/src/Three.Core.js';
import { setConsoleFunction as upSetConsole } from '../../vendor/three/src/utils.js';
import { loadShadersClosed } from '../shaders/load.mjs';

const C = await loadShadersClosed();
const M = { Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion };
const A = { U: { cloneUniforms: UU.cloneUniforms, mergeUniforms: UU.mergeUniforms }, M, log: [], setConsole: upSetConsole };
const B = { U: { cloneUniforms: C.clone, mergeUniforms: C.merge }, M, log: [], setConsole: C.setConsole };
for (const S of [A, B]) S.setConsole((level, ...args) => S.log.push([level, ...args]));

let tex = 0;
function value(S, r, depth = 0) {
  const M = S.M, x = r.int(16);
  switch (x) {
    case 0: return r.num();
    case 1: return r.pick([true, false, null, undefined, '', 'str', 0]);
    case 2: return new M.Color(r.num(), r.num(), r.num());
    case 3: return new M.Vector2(r.num(), r.num());
    case 4: return new M.Vector3(r.num(), r.num(), r.num());
    case 5: return new M.Vector4(r.num(), r.num(), r.num(), r.num());
    case 6: return new M.Matrix3().set(...Array.from({ length: 9 }, () => r.num()));
    case 7: return new M.Matrix4().set(...Array.from({ length: 16 }, () => r.num()));
    case 8: return new M.Quaternion(r.num(), r.num(), r.num(), r.num());
    case 9: { const id = tex++; return { isTexture: true, id, clone() { return { isTexture: true, id, cloned: true }; } }; }
    case 10: return { isTexture: true, isRenderTargetTexture: true, clone() { throw new Error('no'); } };
    case 11: return Array.from({ length: r.int(4) }, () => r.num());
    case 12: return Array.from({ length: 1 + r.int(3) }, () => new M.Vector3(r.num(), r.num(), r.num()));
    case 13: return depth < 1 ? { nested: value(S, r, depth + 1) } : r.num();
    case 14: return [new M.Color(r.num(), 0, 0), r.num()]; // first element decides: clone() on a number throws
    default: return { isColor: r.next() < 0.5 ? 0 : 1, clone() { return 'cloned-duck'; } };
  }
}
function uniforms(S, r) {
  const proto = r.next() < 0.2 ? { inherited: { value: 1 } } : Object.prototype;
  const u = Object.create(proto);
  const n = r.int(6);
  for (let i = 0; i < n; i++) {
    const def = r.next() < 0.1 ? Object.create({ inheritedProp: r.num() }) : {};
    const m = 1 + r.int(3);
    for (let j = 0; j < m; j++) def[r.pick(['value', 'properties', 'needsUpdate', 'x'])] = value(S, r);
    u[r.pick(['a', 'b', 'c', 'diffuse', 'map', '0', '1'])] = def;
  }
  return u;
}
// Identity pattern: which leaves of the result are the very same objects as in the source.
function shared(src, out, seen = new Set()) {
  const res = [];
  const walk = (o, path) => { if (o && typeof o === 'object' && !seen.has(o)) { seen.add(o); for (const k in o) { const v = o[k]; if (v && typeof v === 'object') res.push([path + '.' + k, src.has(v)]); walk(v, path + '.' + k); } } };
  walk(out, '');
  return res;
}
function collect(o, set = new Set()) { if (o && typeof o === 'object' && !set.has(o)) { set.add(o); for (const k in o) collect(o[k], set); } return set; }
// V8's TypeError text quotes the call site's source (`property[i].clone is not a function`), so only the class is
// compared for TypeErrors.
const run = (f) => { try { return { ok: f() }; } catch (e) { return { err: e instanceof TypeError ? 'TypeError' : e.constructor.name + ': ' + e.message }; } };

let count = 0, warned = 0, threw = 0;
for (let s = 0; s < 3000; s++) {
  const out = [];
  for (const S of [A, B]) {
    const r = rng(s + 1);
    S.log.length = 0; tex = 0;
    const res = [];
    const u1 = uniforms(S, r), u2 = uniforms(S, r), u3 = uniforms(S, r);
    const c = run(() => S.U.cloneUniforms(u1));
    res.push(c.err ?? [c.ok, Object.keys(c.ok), shared(collect(u1), c.ok)]);
    const m = run(() => S.U.mergeUniforms([u1, u2, u3]));
    res.push(m.err ?? [m.ok, Object.keys(m.ok), shared(collect(u1), m.ok)]);
    res.push(S.log.map((l) => l.join('|')));
    if (S === A) { warned += S.log.length > 0; threw += !!(c.err || m.err); }
    out.push(res);
  }
  assertSame(out[0], out[1], `seq ${s}`);
  count++;
}
// The warn path on its own: a render-target texture through clone and merge warns twice and keeps null.
for (const S of [A, B]) {
  S.log.length = 0;
  const rt = { isTexture: true, isRenderTargetTexture: true, clone() { throw new Error('no'); } };
  S.res = [S.U.cloneUniforms({ map: { value: rt } }), S.U.mergeUniforms([{ map: { value: rt } }]), S.log.map((l) => l.join('|'))];
}
assertSame(A.res, B.res, 'render-target warn path');
if (B.res[2].length !== 2) throw new Error('UniformsUtils closed: render-target texture did not warn twice');
upSetConsole(null); C.setConsole(null);
if (!warned || !threw) throw new Error('UniformsUtils closed: a path was not exercised');
console.log(`UniformsUtils closed world: ${count} random sequences equal (${warned} warned, ${threw} threw), render-target warn path equal`);
