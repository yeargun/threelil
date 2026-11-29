// Upstream's WebGLOutput vs threelil's native Output.lil (test/webgl internal build), driven through a recording
// renderer double.
//
// Each case builds an output with a random buffer type, size, antialias and odd depth / stencil values (true,
// false, 1, 0, undefined), then runs a random script: setSize, setEffects (arrays of effect doubles: RenderPass
// first or not, needsDepthTexture true / 1 / false, with or without setSize / setDepthTexture, enabled and
// needsSwap true / false / undefined, effects that re-enter begin() while compositing), begin with null or a
// sized render target, end with a delta time, tone-mapping (0 … 7, 8, -1, "1", 1.5) and output colour space
// edits (registered spaces, NoColorSpace, an unregistered one that throws), hasRenderPass, isCompositing,
// dispose.
//
// Compared after every step: the return value, throws (constructor), the renderer's log (setRenderTarget with
// a snapshot of the target: identity by first appearance, size, samples, depth/stencil/resolve/store flags,
// texture type, depth texture identity / size / format / type; render with the mesh's geometry attributes,
// material type, defines, tDiffuse identity, version, depth flags, whitespace-normalised GLSL, and the camera),
// the effects' calls (render buffers by identity, delta time, setSize, setDepthTexture), dispose events, and
// the renderer's toneMapping.
import { loadWebGLInternal } from '../webgl/load.mjs';

const { WebGLOutput } = await import(process.env.UPSTREAM_MODULE ?? '../../vendor/three/src/renderers/webgl/WebGLOutput.js');
const W = await loadWebGLInternal();
const N = Number(process.env.CASES || 600);

let seed = 1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const int = (n) => Math.floor(rnd() * n);
const pick = (a) => a[int(a.length)];

const glsl = (s) => String(s).split('\n').map((l) => l.trim()).filter(Boolean).join('\n');

function makeSide(native, env) {
  const ids = new Map();
  const out = [];
  const id = (o) => {
    if (o === null || o === undefined) return String(o);
    if (!ids.has(o)) {
      ids.set(o, ids.size);
      if (typeof o.addEventListener === 'function') o.addEventListener('dispose', () => out.push('dispose ' + ids.get(o)));
    }
    return '#' + ids.get(o);
  };
  const tex = (t) => t ? `${id(t)}[${t.image?.width}x${t.image?.height} f${t.format} t${t.type}]` : String(t);
  const target = (t) => {
    if (!t || !t.isRenderTarget) return id(t);
    return `${id(t)}{${t.width}x${t.height} s${t.samples} d${t.depthBuffer} st${t.stencilBuffer} rd${t.resolveDepthBuffer} rs${t.resolveStencilBuffer} sd${t.storeMultisampledDepthBuffer} ss${t.storeMultisampledStencilBuffer} tt${t.texture.type} tex${id(t.texture)} dt${tex(t.depthTexture)} wgl${t.isWebGLRenderTarget}}`;
  };
  let output;
  const renderer = {
    toneMapping: 0,
    outputColorSpace: 'srgb',
    setRenderTarget(t) { out.push('setRT ' + target(t)); },
    render(mesh, camera) {
      const g = mesh.geometry, m = mesh.material;
      const attrs = Object.keys(g.attributes).map((k) => `${k}:${g.attributes[k].itemSize}:${Array.from(g.attributes[k].array).join(',')}`).join(' ');
      out.push(`render ${id(mesh)} ${id(g)} ${attrs} ${id(m)} ${m.type} ${m.isRawShaderMaterial} defs=${JSON.stringify(m.defines)} tD=${id(m.uniforms.tDiffuse.value)} keys=${Object.keys(m.uniforms)} v${m.version} dt${m.depthTest} dw${m.depthWrite} vs=${glsl(m.vertexShader)} fs=${glsl(m.fragmentShader)} cam ${id(camera)} ${camera.type} ${camera.left},${camera.right},${camera.top},${camera.bottom},${camera.near},${camera.far} ${Array.from(camera.projectionMatrix.elements).join(',')}`);
    }
  };
  output = native ? W.outNew(env.type, env.w, env.h, env.aa, env.depth, env.stencil) : new WebGLOutput(env.type, env.w, env.h, env.aa, env.depth, env.stencil);
  const effect = (e, i) => {
    const fx = { needsDepthTexture: e.needsDepth, enabled: e.enabled, needsSwap: e.needsSwap };
    if (e.renderPass) fx.isRenderPass = true;
    fx.render = (r, write, read, dt) => {
      out.push(`fx${i}.render ${r === renderer} w=${target(write)} r=${target(read)} dt=${dt} comp=${output.isCompositing()}`);
      if (e.reenter) out.push(`fx${i}.begin ${output.begin(renderer, null)}`);
    };
    if (e.setSize) fx.setSize = (w, h) => out.push(`fx${i}.setSize ${w}x${h}`);
    if (e.setDepth) fx.setDepthTexture = (t) => out.push(`fx${i}.setDepth ${tex(t)}`);
    return fx;
  };
  return { output, renderer, out, effect, id };
}

function script(n) {
  const steps = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.12) steps.push({ op: 'setSize', w: pick([1, 64, 300, 1024]), h: pick([1, 48, 200, 768]) });
    else if (u < 0.27) {
      const k = pick([0, 0, 1, 2, 3]);
      const effects = [];
      for (let j = 0; j < k; j++) effects.push({ renderPass: j === 0 && rnd() < 0.4, needsDepth: pick([true, false, false, 1, undefined]), setSize: rnd() < 0.7, setDepth: rnd() < 0.7, enabled: pick([true, true, false, undefined]), needsSwap: pick([true, false, undefined, undefined]), reenter: rnd() < 0.2 });
      steps.push({ op: 'setEffects', effects });
    } else if (u < 0.5) steps.push({ op: 'begin', target: rnd() < 0.6 ? null : { w: pick([64, 300, 1024]), h: pick([48, 200, 768]) } });
    else if (u < 0.7) steps.push({ op: 'end', dt: pick([undefined, 0.016, 1]) });
    else if (u < 0.8) steps.push({ op: 'tone', v: pick([0, 0, 1, 2, 3, 4, 5, 6, 7, 8, -1, '1', 1.5]) });
    else if (u < 0.87) steps.push({ op: 'cs', v: pick(['srgb', 'srgb', 'srgb-linear', '', 'srgb-linear', 'display-p3']) });
    else if (u < 0.93) steps.push({ op: 'query' });
    else steps.push({ op: 'dispose' });
  }
  return steps;
}

function run(side, steps) {
  const { output, renderer, out, effect } = side;
  const res = [];
  const targets = new Map();
  for (const s of steps) {
    let r = '';
    try {
      switch (s.op) {
        case 'setSize': output.setSize(s.w, s.h); break;
        case 'setEffects': output.setEffects(s.effects.map(effect)); break;
        case 'begin': {
          let t = null;
          if (s.target) {
            const key = s.target.w + 'x' + s.target.h;
            if (!targets.has(key)) targets.set(key, { width: s.target.w, height: s.target.h, name: key });
            t = targets.get(key);
          }
          r = ' -> ' + output.begin(renderer, t);
          break;
        }
        case 'end': output.end(renderer, s.dt); break;
        case 'tone': renderer.toneMapping = s.v; break;
        case 'cs': renderer.outputColorSpace = s.v; break;
        case 'query': r = ` -> ${output.hasRenderPass()} ${output.isCompositing()}`; break;
        case 'dispose': output.dispose(); break;
      }
    } catch (e) { r = ' throw ' + e.constructor.name; }
    res.push(`${s.op}${r} | ${out.splice(0).join(' ; ')} | tm=${renderer.toneMapping}`);
  }
  return res;
}

let lines = 0, renders = 0, fx = 0, throws = 0;
let master = 0x2545f491;
for (let c = 0; c < N; c++) {
  seed = master; const caseSeed = (Math.floor(rnd() * 0xffffffff) | 1) >>> 0; master = seed;
  seed = caseSeed;
  const env = { type: pick([1009, 1016, 1015]), w: pick([1, 100, 640]), h: pick([1, 80, 480]), aa: pick([true, false, 1, 0]), depth: pick([true, true, false, 1, undefined]), stencil: pick([false, false, true, 1]) };
  const steps = script(4 + int(30));
  const up = run(makeSide(false, env), steps);
  const ours = run(makeSide(true, env), steps);
  for (let i = 0; i < up.length; i++) {
    if (up[i] !== ours[i]) {
      console.log(`case ${c} step ${i} (${steps[i].op}) differs`);
      const a = up[i].split(/ \| | ; /), b = ours[i].split(/ \| | ; /);
      for (let k = 0; k < Math.max(a.length, b.length); k++) if (a[k] !== b[k]) { console.log('upstream: ' + a[k]); console.log('threelil: ' + b[k]); break; }
      process.exit(1);
    }
    lines++;
    renders += (up[i].match(/; render |\| render /g) || []).length;
    fx += (up[i].match(/fx\d\.render/g) || []).length;
    if (up[i].includes(' throw ')) throws++;
  }
}
console.log(`webgl Output: ${lines} steps identical over ${N} cases (${renders} output renders, ${fx} effect renders, ${throws} throws)`);
