// Rendering suite: upstream examples in headless Chrome (SwiftShader), `three` = upstream r187 vs threelil (mixed
// mode, see server.mjs). Per example and side: final GL program sources, the GL call stream of the measured frame
// (setup calls as count + hash), console errors and a screenshot. Time and random are deterministic (upstream's own
// test/e2e/deterministic-injection.js: Math.random seeded, clocks frozen at 0, exactly one animation frame).
//
//   node test/render/run.mjs [names...] [--self-check] [--artifact path] [--out reports/render.json]
//
// --self-check renders upstream twice instead of upstream vs threelil, to show which examples are deterministic
// on this machine. Exit code 1 when any example differs. Diff screenshots go to .tmp/render/.
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, basename } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const vendor = join(root, 'vendor/three');
// Brief's coverage list: materials, lights+shadows, skinning+morph, instancing, post-processing (addons), GLTFLoader,
// OrbitControls, points/lines/sprites, render targets, environment maps.
export const EXAMPLES = [
  'webgl_geometry_cube', 'webgl_geometries', 'webgl_camera', 'webgl_multiple_views', 'webgl_clipping',
  'webgl_materials_channels', 'webgl_materials_matcap', 'webgl_materials_normalmap', 'webgl_materials_toon',
  'webgl_materials_car', 'webgl_materials_physical_transmission',
  'webgl_lights_hemisphere', 'webgl_lights_physical', 'webgl_lights_spotlight', 'webgl_lights_rectarealight',
  'webgl_shadowmap_viewer', 'webgl_shadowmap_pointlight', 'webgl_shadowmap_vsm',
  'webgl_animation_keyframes', 'webgl_animation_skinning_blending', 'webgl_animation_skinning_morph',
  'webgl_morphtargets', 'webgl_morphtargets_horse',
  'webgl_instancing_dynamic', 'webgl_instancing_raycast', 'webgl_instancing_performance',
  'webgl_postprocessing', 'webgl_postprocessing_unreal_bloom', 'webgl_postprocessing_outline',
  'webgl_loader_gltf', 'webgl_loader_obj',
  'webgl_points_sprites', 'webgl_points_billboards', 'webgl_buffergeometry_points', 'webgl_lines_fat',
  'webgl_buffergeometry_lines', 'webgl_sprites',
  'webgl_rtt', 'webgl_framebuffer_texture',
  'webgl_materials_envmaps', 'webgl_materials_envmaps_exr', 'webgl_pmrem_cubemap',
  'webgl_interactive_cubes',
];

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const selfCheck = args.includes('--self-check'); if (selfCheck) args.splice(args.indexOf('--self-check'), 1);
const strictRandom = args.includes('--strict-random'); if (strictRandom) args.splice(args.indexOf('--strict-random'), 1);
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const out = resolve(root, opt('--out', selfCheck ? 'reports/render-self-check.json' : 'reports/render.json'));
const names = args.length ? args : EXAMPLES;
const chrome = process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const width = 400, height = 250;
const tmp = join(root, '.tmp/render'); mkdirSync(tmp, { recursive: true });

const injection = readFileSync(join(vendor, 'test/e2e/deterministic-injection.js'), 'utf8') + '\n' + (strictRandom ? 'globalThis.__strictRandom = true;\n' : '')
  + readFileSync(join(root, 'test/render/random-reseed.js'), 'utf8') + '\n' + readFileSync(join(root, 'test/render/gl-recorder.js'), 'utf8');
const cleanPage = readFileSync(join(vendor, 'test/e2e/clean-page.js'), 'utf8');
const sha = (b) => createHash('sha256').update(b).digest('hex');

const { server, port, redirected, namespaced, stats } = await startServer({ artifact, inject: injection, after: 'globalThis.__reseedRandom?.();' });
const browser = await puppeteer.launch({
  executablePath: chrome, headless: 'shell', protocolTimeout: 0, defaultViewport: { width, height, deviceScaleFactor: 1 },
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-sandbox',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
});

async function render(view, name) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [], warnings = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { const t = m.text().replace(/\[\.WebGL-(.+?)\] /g, ''); if (m.type() === 'error') errors.push(t); else if (m.type() === 'warn' || m.type() === 'warning') warnings.push(t); });
  page.on('requestfailed', (r) => errors.push('request failed: ' + r.url().replace(`http://127.0.0.1:${port}`, '') + ' ' + (r.failure()?.errorText ?? '')));
  await page.evaluateOnNewDocument(injection);
  const t0 = performance.now(), shims0 = stats.shims, art0 = stats.artifact;
  let timeout = false;
  try {
    await page.goto(`http://127.0.0.1:${port}/${view}/examples/${name}.html`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.evaluate(cleanPage);
    await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 });
    await page.waitForFunction(() => window._videosReady(), { polling: 100, timeout: 10000 });
    await new Promise((r) => setTimeout(r, 300));
    timeout = await page.evaluate(() => new Promise((res) => {
      window._renderStarted = true;
      const start = performance._now();
      const loop = setInterval(() => {
        if (window._renderFinished && window.__gl.phase !== 'frame') { clearInterval(loop); res(false); }
        else if (performance._now() - start > 10000) { clearInterval(loop); res(true); }
      }, 50);
    }));
  } catch (e) { errors.push('harness: ' + e.message); }
  await new Promise((r) => setTimeout(r, 100));
  const png = Buffer.from(await page.screenshot({ type: 'png' }));
  const gl = await page.evaluate(() => { const g = window.__gl; return g && { setup: g.setup, frame: g.frame, frameHash: g.frameHash.toString(16), frameTruncated: g.frameTruncated ?? 0, after: g.after, shaders: g.shaders, initRandom: globalThis.__libraryInitRandomCalls ?? null }; }).catch(() => null);
  await context.close();
  return { view, png, errors, warnings, timeout, shims: stats.shims - shims0, artifactLoads: stats.artifact - art0, seconds: (performance.now() - t0) / 1000, gl };
}

let comparer;
async function pixelDiff(a, b, name) {
  if (!comparer) { comparer = await browser.newPage(); await comparer.goto('about:blank'); }
  return comparer.evaluate(async (a, b) => {
    const load = async (s) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = new OffscreenCanvas(bm.width, bm.height); const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
    const [A, B] = [await load(a), await load(b)];
    if (A.width !== B.width || A.height !== B.height) return { different: -1, total: A.width * A.height, maxDelta: 255 };
    let different = 0, maxDelta = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      let d = 0; for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(A.data[i + k] - B.data[i + k]));
      if (d) { different++; if (d > maxDelta) maxDelta = d; }
    }
    return { different, total: A.width * A.height, maxDelta };
  }, a.toString('base64'), b.toString('base64'));
}

const summarize = (r) => ({
  seconds: +r.seconds.toFixed(2), timeout: r.timeout, shims: r.shims, artifactLoads: r.artifactLoads, errors: r.errors.slice(0, 10), warnings: r.warnings.length, png: sha(r.png),
  programs: r.gl ? r.gl.shaders.length : 0, programsHash: r.gl ? sha(r.gl.shaders.join('\0')) : null,
  setupCalls: r.gl?.setup.count ?? 0, setupHash: r.gl ? r.gl.setup.hash.toString(16) : null,
  frameCalls: r.gl ? r.gl.frame.length + r.gl.frameTruncated : 0, frameHash: r.gl?.frameHash ?? null,
  libraryInitRandomCalls: r.gl?.initRandom ?? null,
});

const selfReport = join(root, 'reports/render-self-check.json');
const nondeterministic = new Set(!selfCheck && existsSync(selfReport) ? JSON.parse(readFileSync(selfReport, 'utf8')).results.filter((r) => !(r.programsEqual && r.setupEqual && r.frameEqual && r.pixelsEqual)).map((r) => r.name) : []);
const results = [];
for (const name of names) {
  if (!existsSync(join(vendor, 'examples', name + '.html'))) { console.log(`skip ${name}: no such example`); continue; }
  const a = await render('upstream', name);
  const b = await render(selfCheck ? 'upstream' : 'threelil', name);
  const [sa, sb] = [summarize(a), summarize(b)];
  const px = await pixelDiff(a.png, b.png, name);
  const shadersA = a.gl?.shaders ?? [], shadersB = b.gl?.shaders ?? [];
  let firstShaderDiff = null;
  for (let i = 0; i < Math.max(shadersA.length, shadersB.length); i++) if (shadersA[i] !== shadersB[i]) { firstShaderDiff = i; break; }
  const fa = a.gl?.frame ?? [], fb = b.gl?.frame ?? [];
  let firstCallDiff = null;
  for (let i = 0; i < Math.max(fa.length, fb.length); i++) if (fa[i] !== fb[i]) { firstCallDiff = { index: i, upstream: fa[i] ?? null, other: fb[i] ?? null }; break; }
  const row = {
    name, upstream: sa, [selfCheck ? 'upstream2' : 'threelil']: sb,
    programsEqual: sa.programsHash === sb.programsHash, firstShaderDiff,
    programSetEqual: sha([...shadersA].sort().join('\0')) === sha([...shadersB].sort().join('\0')),
    setupEqual: sa.setupHash === sb.setupHash && sa.setupCalls === sb.setupCalls,
    frameEqual: sa.frameHash === sb.frameHash && sa.frameCalls === sb.frameCalls, firstCallDiff,
    pixels: px, pixelsEqual: px.different === 0,
    rendered: sa.frameCalls > 0 && !sa.errors.length,
  };
  // Examples whose upstream run is not reproducible (reports/render-self-check.json: worker decode order changes the
  // order of program compiles and draw calls) are judged on the program set and the pixels only.
  const realErrors = (r) => JSON.stringify(r.errors.filter((e) => !/^request failed: .* net::ERR_ABORTED$/.test(e)));
  row.errorsEqual = realErrors(sa) === realErrors(sb);
  row.deterministic = !nondeterministic.has(name);
  row.equal = row.deterministic
    ? row.errorsEqual && row.programsEqual && row.setupEqual && row.frameEqual && row.pixelsEqual
    : row.errorsEqual && row.programSetEqual && row.pixelsEqual;
  if (!row.pixelsEqual) { writeFileSync(join(tmp, `${name}-upstream.png`), a.png); writeFileSync(join(tmp, `${name}-${selfCheck ? 'upstream2' : 'threelil'}.png`), b.png); }
  if (firstShaderDiff !== null) { writeFileSync(join(tmp, `${name}-shader-upstream.glsl`), shadersA[firstShaderDiff] ?? ''); writeFileSync(join(tmp, `${name}-shader-other.glsl`), shadersB[firstShaderDiff] ?? ''); }
  results.push(row);
  const flags = ['programs', 'setup', 'frame', 'pixels'].map((k) => (row[k + 'Equal'] ? k : k.toUpperCase() + '≠')).join(' ');
  console.log(`${row.equal ? 'equal' : 'DIFF '}${row.deterministic ? ' ' : '~'}${name.padEnd(40)} ${flags}  px ${px.different}/${px.total}  calls ${sa.frameCalls}/${sb.frameCalls}  ${sa.seconds}s+${sb.seconds}s${sb.errors.length ? '  err: ' + sb.errors[0].slice(0, 160) : ''}`);
}
await browser.close(); server.close();

const report = {
  schemaVersion: 1, mode: selfCheck ? 'self-check' : 'upstream-vs-threelil', generatedAt: new Date().toISOString(),
  chrome: basename(resolve(chrome, '../..')), renderer: 'SwiftShader (ANGLE)', viewport: `${width}x${height}@1x`,
  artifact: selfCheck ? null : { path: artifact.slice(root.length + 1), sha256: sha(readFileSync(artifact)), redirectedModules: redirected.size + namespaced.size },
  determinism: 'vendor/three/test/e2e/deterministic-injection.js (seeded Math.random, clocks frozen at 0, one animation frame)' + (strictRandom ? '; strict random: no reseed' : '; Math.random reseeded after three initialises (test/render/random-reseed.js)'),
  strictRandom,
  totals: { examples: results.length, equal: results.filter((r) => r.equal).length, deterministic: results.filter((r) => r.deterministic).length, rendered: results.filter((r) => r.rendered).length,
    programsEqual: results.filter((r) => r.programsEqual).length, frameEqual: results.filter((r) => r.frameEqual).length, pixelsEqual: results.filter((r) => r.pixelsEqual).length },
  results,
};
mkdirSync(join(root, 'reports'), { recursive: true });
writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report.totals));
process.exit(report.totals.equal === report.totals.examples ? 0 : 1);
