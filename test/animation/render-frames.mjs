// Animation pages over several frames: the rendering suite (test/render/run.mjs) freezes the clock at 0 and draws
// one frame, so a mixer only ever applies its clips at t = 0. This runs the same pages, `three` = upstream r187 vs
// threelil (same server and redirects as the suite, so every src/animation module comes from dist), with the clock
// advancing 1000/60 ms per animation frame and Math.random seeded as upstream's injection does, and compares
// screenshots after N frames (default 1, 15, 60, 150) pixel by pixel.
//
//   node test/animation/render-frames.mjs [--self-check] [--frames 1,15,60,150] [--artifact dist/three.module.js] [--out path] [names...]
//
// --self-check renders upstream twice (shows which pages are deterministic on this machine). Exit code 1 when any screenshot differs. Diff screenshots go to .tmp/render-frames/.
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { startServer } from '../render/server.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const vendor = join(root, 'vendor/three');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const frames = opt('--frames', '1,15,60,150').split(',').map(Number);
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const out = opt('--out', null);
const selfCheck = args.includes('--self-check'); if (selfCheck) args.splice(args.indexOf('--self-check'), 1);
const names = args.length ? args : [
  'webgl_animation_keyframes', 'webgl_animation_skinning_blending', 'webgl_animation_skinning_morph',
  'webgl_animation_skinning_additive_blending', 'webgl_animation_multiple', 'webgl_morphtargets_horse',
  'webgl_morphtargets', 'webgl_morphtargets_sphere', 'webgl_instancing_morph', 'webgl_animation_walk',
  'webgl_animation_skinning_ik', 'webgl_loader_collada_skinning', 'webgl_loader_gltf_animation_pointer',
  'misc_animation_groups', 'misc_animation_keys', 'webgl_loader_gltf',
  // webgl_morphtargets_face is left out: upstream differs from itself there (--self-check: KTX2 textures decoded in
  // workers arrive at different frames), and threelil's differences have the same sizes.
];
const chrome = process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const width = 400, height = 250;
const tmp = join(root, '.tmp/render-frames'); mkdirSync(tmp, { recursive: true });
const sha = (b) => createHash('sha256').update(b).digest('hex');

// Upstream's injection with a running clock: frozen at 0 while the page loads, +1000/60 per animation frame after
// the harness starts rendering, finished after window.__targetFrames frames.
let injection = readFileSync(join(vendor, 'test/e2e/deterministic-injection.js'), 'utf8');
const clockLine = 'const now = () => 0; // frameId * 16;';
const rafStart = injection.indexOf('\twindow.requestAnimationFrame = function'), rafEnd = injection.indexOf('/* Deterministic video */');
if (!injection.includes(clockLine) || rafStart < 0 || rafEnd < 0) throw new Error('deterministic-injection.js changed shape');
injection = injection.slice(0, rafStart) + `
	window.__frames = 0;
	window.requestAnimationFrame = function ( cb ) {
		if ( window._renderFinished === true ) return 0;
		const go = () => {
			if ( window._renderFinished === true ) return;
			clock += 1000 / 60; window.__frames ++;
			if ( window.__frames >= window.__targetFrames ) window._renderFinished = true;
			cb( now() );
		};
		if ( window._renderStarted === true ) setTimeout( go, 0 );
		else { const id = setInterval( () => { if ( window._renderStarted === true ) { clearInterval( id ); go(); } }, 20 ); }
		return 1;
	};

	` + injection.slice(rafEnd);
injection = injection.replace(clockLine, 'let clock = 0; const now = () => clock;');
const cleanPage = readFileSync(join(vendor, 'test/e2e/clean-page.js'), 'utf8');

const { server, port } = await startServer({ artifact, inject: injection });
const browser = await puppeteer.launch({
  executablePath: chrome, headless: 'shell', protocolTimeout: 0, defaultViewport: { width, height, deviceScaleFactor: 1 },
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-sandbox',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'],
});

async function render(view, name, n) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.evaluateOnNewDocument(`globalThis.__targetFrames = ${n};\n${injection}`);
  let drawn = 0;
  try {
    await page.goto(`http://127.0.0.1:${port}/${view}/examples/${name}.html`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.evaluate(cleanPage);
    await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 });
    await page.waitForFunction(() => window._videosReady(), { polling: 100, timeout: 10000 });
    await new Promise((r) => setTimeout(r, 300));
    drawn = await page.evaluate(() => new Promise((res) => {
      window._renderStarted = true;
      const start = performance._now();
      const loop = setInterval(() => {
        if (window._renderFinished || performance._now() - start > 60000) { clearInterval(loop); setTimeout(() => res(window.__frames), 100); }
      }, 20);
    }));
  } catch (e) { errors.push('harness: ' + e.message); }
  let png = Buffer.alloc(0);
  try { png = Buffer.from(await page.screenshot({ type: 'png' })); } catch (e) { errors.push('harness: ' + e.message); }
  await context.close().catch(() => {});
  return { png, errors: errors.filter((e) => !/ERR_ABORTED/.test(e)), drawn };
}

let comparer;
async function pixelDiff(a, b) {
  if (!comparer) { comparer = await browser.newPage(); await comparer.goto('about:blank'); }
  return comparer.evaluate(async (a, b) => {
    const load = async (s) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = new OffscreenCanvas(bm.width, bm.height); const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
    const [A, B] = [await load(a), await load(b)];
    let different = 0;
    for (let i = 0; i < A.data.length; i += 4) if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2] || A.data[i + 3] !== B.data[i + 3]) different++;
    return different;
  }, a.toString('base64'), b.toString('base64'));
}

const results = [];
let failed = 0;
for (const name of names) {
  if (!existsSync(join(vendor, 'examples', name + '.html'))) { console.log(`skip ${name}: no such example`); continue; }
  let prev = null;
  for (const n of frames) {
    const a = await render('upstream', name, n), b = await render(selfCheck ? 'upstream' : 'threelil', name, n);
    const different = a.png.length && b.png.length ? await pixelDiff(a.png, b.png) : -1;
    const moved = prev !== null && sha(a.png) !== prev;
    prev = sha(a.png);
    const ok = different === 0 && a.drawn === b.drawn && JSON.stringify(a.errors) === JSON.stringify(b.errors);
    if (!ok) { failed++; writeFileSync(join(tmp, `${name}-${n}-upstream.png`), a.png); writeFileSync(join(tmp, `${name}-${n}-threelil.png`), b.png); }
    results.push({ name, frames: n, drawn: [a.drawn, b.drawn], different, moved, errors: [a.errors.length, b.errors.length], png: prev });
    console.log(`${ok ? 'equal' : 'DIFF '} ${name.padEnd(44)} frame ${String(n).padStart(4)}  drawn ${a.drawn}/${b.drawn}  px ${different}/${width * height}${moved ? '  (image changed since last)' : ''}${b.errors.length ? '  err: ' + b.errors[0].slice(0, 120) : ''}`);
  }
}
await browser.close(); server.close();
const totals = { screenshots: results.length, equal: results.length - failed, pages: new Set(results.map((r) => r.name)).size, moving: results.filter((r) => r.moved).length };
console.log(JSON.stringify(totals));
if (out) writeFileSync(resolve(root, out), JSON.stringify({ generatedAt: new Date().toISOString(), artifact: { path: artifact.slice(root.length + 1), sha256: sha(readFileSync(artifact)) }, frames, totals, results }, null, 2) + '\n');
process.exit(failed ? 1 : 0);
