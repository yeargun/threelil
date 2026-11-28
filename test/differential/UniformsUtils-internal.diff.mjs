// UniformsUtils internals that only the renderer calls (test/shaders internal build): cloneUniformsGroups
// (WebGLPrograms, ShaderMaterial.copy) and getUnlitUniformColorSpace (WebGLMaterials for unlit materials).
// Random inputs through upstream src and threelil: same results, same clone() call order, same `this`, same
// renderer reads, same error class on bad input.
import * as UU from '../../vendor/three/src/renderers/shaders/UniformsUtils.js';
import { ColorManagement as upCM } from '../../vendor/three/src/math/ColorManagement.js';
import { rng, assertSame } from './harness.mjs';
import { loadShadersInternal } from '../shaders/load.mjs';

const S = await loadShadersInternal();
const sides = {
  upstream: { groups: UU.cloneUniformsGroups, unlit: UU.getUnlitUniformColorSpace, CM: upCM },
  threelil: { groups: S.cloneGroups, unlit: S.unlitColorSpace, CM: S.colorManagement() },
};
const spaces = ['srgb', 'srgb-linear', 'display-p3', '', undefined, null, 7];
const run = (f) => { try { return { ok: f() }; } catch (e) { return { err: e?.constructor?.name ?? String(e) }; } };
const cases = 4000;
let checks = 0;
for (let seq = 0; seq < cases; seq++) {
  const out = {};
  for (const [name, side] of Object.entries(sides)) {
    const r = rng(seq * 7919 + 1);
    const log = [];
    const pick = (a) => a[Math.floor(r.next() * a.length)];
    // cloneUniformsGroups: arrays of groups whose clone() records its call; holes, non-clonables, array-likes.
    const n = Math.floor(r.next() * 6);
    const kind = r.next();
    let src;
    if (kind < 0.85) {
      src = [];
      for (let i = 0; i < n; i++) {
        const id = i;
        if (r.next() < 0.04) src.push(pick([null, undefined, {}, 3]));
        else src.push({ name: 'g' + id, clone() { log.push('clone ' + id + ' this ' + (this === src[id])); return { cloned: id, n: arguments.length }; } });
      }
    } else if (kind < 0.95) {
      src = { length: n }; for (let i = 0; i < n; i++) src[i] = { clone: () => (log.push('al ' + i), i * 2) };
    } else src = pick([null, undefined, 5, 'ab']);
    const g = run(() => side.groups(src));
    // getUnlitUniformColorSpace: renderers with/without a render target, XR flags of several types.
    const ws = pick(spaces.slice(0, 3));
    side.CM.workingColorSpace = ws;
    const tgt = r.next() < 0.3 ? null : r.next() < 0.05 ? pick([undefined, 0, false]) : {
      isXRRenderTarget: pick([true, true, false, 1, 'true', undefined]),
      texture: { colorSpace: pick(spaces) },
    };
    const renderer = {
      outputColorSpace: pick(spaces),
      getRenderTarget() { log.push('getRenderTarget ' + arguments.length + ' ' + (this === renderer)); return tgt; },
    };
    const u = run(() => side.unlit(renderer));
    out[name] = { g, u, log };
  }
  side_reset();
  assertSame(out.upstream, out.threelil, `case ${seq}`);
  checks++;
}
function side_reset() { for (const s of Object.values(sides)) s.CM.workingColorSpace = 'srgb-linear'; }
if (UU.cloneUniformsGroups.length !== S.cloneGroups.length) throw new Error('cloneUniformsGroups.length');
console.log(`UniformsUtils internals: ${checks} random cases equal (cloneUniformsGroups, getUnlitUniformColorSpace)`);
