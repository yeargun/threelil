// Rendering comparison for upstream examples whose pictures depend on Math.random, with the random sequences aligned.
// The rendering suite seeds Math.random (upstream's deterministic-injection.js), but upstream's build draws 80
// numbers at import (20 module-level uuids: 4 Object3D, materials, textures) and threelil's build draws none (its
// module scratch objects are created lazily), so every later draw of an example is shifted and randomly placed
// objects move. Here the same seeded generator restarts at the first draw whose stack contains the example page,
// so both sides hand the example the same numbers; the rest is the suite's flow (same injection, one frame,
// screenshot). Prints differing pixels per example.
//   node scripts/loaders/render-aligned.mjs webgl_loader_imagebitmap webgl_geometry_text [--self-check]
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const self = args.includes('--self-check');
const names = args.filter((a) => !a.startsWith('--'));
const injection = readFileSync(join(root, 'vendor/three/test/e2e/deterministic-injection.js'), 'utf8');
const cleanPage = readFileSync(join(root, 'vendor/three/test/e2e/clean-page.js'), 'utf8');
const align = `{ let seed = Math.PI / 4, aligned = false; const seeded = Math.random;
  Math.random = function () {
    if (!aligned && /\\.html/.test(new Error().stack)) { aligned = true; seed = Math.PI / 4; }
    if (!aligned) return seeded();
    const x = Math.sin(seed++) * 10000; return x - Math.floor(x);
  }; }`;
const { server, port } = await startServer({ artifact: join(root, 'dist/three.module.js'), inject: injection });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', protocolTimeout: 0, defaultViewport: { width: 400, height: 250, deviceScaleFactor: 1 },
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-sandbox',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb'] });
async function shot(view, name) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (/GPU stall/.test(m.text())) return; if (m.type() === 'error' || m.type() === 'warn' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  await page.evaluateOnNewDocument(injection); await page.evaluateOnNewDocument(align);
  await page.goto(`http://127.0.0.1:${port}/${view}/examples/${name}.html`, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.evaluate(cleanPage);
  await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 });
  await new Promise((r) => setTimeout(r, 300));
  // Same 10 s limit as the suite: examples that render without requestAnimationFrame never set _renderFinished.
  await page.evaluate(() => new Promise((res) => { window._renderStarted = true; const t0 = performance._now(); const i = setInterval(() => { if (window._renderFinished || performance._now() - t0 > 10000) { clearInterval(i); res(); } }, 50); }));
  await new Promise((r) => setTimeout(r, 200));
  const png = await page.screenshot({ type: 'png', encoding: 'base64' });
  await ctx.close();
  return { png, errors };
}
let fail = 0;
for (const name of names) {
  const a = await shot('upstream', name), b = await shot(self ? 'upstream' : 'threelil', name);
  const page = await browser.newPage();
  const diff = await page.evaluate(async (x, y) => {
    const px = async (d) => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode(); const c = new OffscreenCanvas(im.width, im.height); const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
    const [p, q] = [await px(x), await px(y)]; let n = 0; const colours = new Set();
    for (let i = 0; i < p.length; i += 4) { colours.add(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++; }
    return [n, p.length / 4, colours.size];
  }, a.png, b.png);
  await page.close();
  const same = diff[0] === 0 && JSON.stringify(a.errors) === JSON.stringify(b.errors);
  if (!same) fail++;
  console.log((same ? 'equal ' : 'DIFF  ') + name.padEnd(36), `px ${diff[0]}/${diff[1]}, ${diff[2]} colours, png ${createHash('sha256').update(a.png).digest('hex').slice(0, 8)}`,
    JSON.stringify(a.errors) === JSON.stringify(b.errors) ? '' : `console ${JSON.stringify(a.errors)} vs ${JSON.stringify(b.errors)}`);
}
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
