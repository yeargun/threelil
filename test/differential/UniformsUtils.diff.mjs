// UniformsUtils: cloneUniforms/mergeUniforms/cloneUniformsGroups/getUnlitUniformColorSpace through upstream
// (src, with upstream math classes) and threelil (dist, with threelil classes) on the same random uniform sets:
// same keys and order (inherited enumerable keys included), same numbers, same identity pattern (cloned vs shared),
// same warnings, same thrown errors.
import { rng, assertSame } from './harness.mjs';
import * as UU from '../../vendor/three/src/renderers/shaders/UniformsUtils.js';
import { Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion } from '../../vendor/three/src/Three.Core.js';
import { setConsoleFunction as upSetConsole } from '../../vendor/three/src/utils.js';
import { ColorManagement as upCM } from '../../vendor/three/src/math/ColorManagement.js';
import * as lil from '../../dist/three.module.js';

const side = (U, M, setConsole, CM) => ({ U, M, CM, log: [], setConsole });
const A = side(UU, { Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion }, upSetConsole, upCM);
const B = side(lil, lil, lil.setConsoleFunction, lil.ColorManagement);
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

let count = 0, warned = 0, threw = 0, inherited = 0;
for (let s = 0; s < 3000; s++) {
  const out = [];
  for (const S of [A, B]) {
    const r = rng(s + 1);
    S.log.length = 0; tex = 0;
    const res = [];
    const u1 = uniforms(S, r), u2 = uniforms(S, r), u3 = uniforms(S, r);
    const c = run(() => S.U.cloneUniforms(u1));
    res.push(c.err ?? [c.ok, Object.keys(c.ok), shared(collect(u1), c.ok)]);
    const viaLegacy = run(() => S.U.UniformsUtils.clone(u2));
    res.push(viaLegacy.err ?? viaLegacy.ok);
    const m = run(() => S.U.mergeUniforms([u1, u2, u3]));
    res.push(m.err ?? [m.ok, Object.keys(m.ok), shared(collect(u1), m.ok)]);
    res.push(run(() => S.U.UniformsUtils.merge([u3])).ok ?? 'err');
    const groups = [{ clone() { return { g: 1 }; } }, { clone() { return { g: 2 }; } }];
    res.push(S.U.cloneUniformsGroups(groups));
    const rt = r.pick([null, { isXRRenderTarget: true, texture: { colorSpace: 'xr-space' } }, { isXRRenderTarget: 1, texture: {} }]);
    res.push(S.U.getUnlitUniformColorSpace({ getRenderTarget: () => rt, outputColorSpace: 'out-space' }));
    res.push(S.log.map((l) => l.join('|')));
    if (S === A) { warned += S.log.length > 0; threw += !!(c.err || m.err); inherited += 'inherited' in u1 && !!c.ok; }
    out.push(res);
  }
  assertSame(out[0], out[1], `seq ${s}`);
  count++;
}
// Namespace object and function shapes.
assertSame(Object.keys(UU.UniformsUtils), Object.keys(lil.UniformsUtils), 'UniformsUtils keys');
for (const k of ['clone', 'merge']) if (UU.UniformsUtils[k].length !== lil.UniformsUtils[k].length) throw new Error(`UniformsUtils.${k}.length`);
upSetConsole(null); lil.setConsoleFunction(null);
if (!warned || !threw || !inherited) throw new Error('UniformsUtils: a path was not exercised');
console.log(`UniformsUtils: ${count} random sequences equal (${warned} warned, ${threw} threw, ${inherited} with inherited keys)`);
