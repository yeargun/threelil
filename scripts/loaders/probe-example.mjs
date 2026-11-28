// Debug probe: load one upstream example in both views (same deterministic injection as the rendering suite) and
// print every console message and failed request in order, to see why an example renders differently.
//   node scripts/loaders/probe-example.mjs webgl_loader_imagebitmap
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const name = process.argv[2];
const injection = readFileSync(join(root, 'vendor/three/test/e2e/deterministic-injection.js'), 'utf8');
const { server, port } = await startServer({ artifact: join(root, 'dist/three.module.js'), inject: injection });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
for (const view of ['upstream', 'threelil']) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const log = [];
  page.on('console', (m) => log.push(m.type() + ': ' + m.text().slice(0, 200)));
  page.on('pageerror', (e) => log.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => log.push('requestfailed: ' + r.url().replace(/^.*?\/examples\//, '') + ' ' + r.failure()?.errorText));
  page.on('requestfinished', (r) => { if (!/\.js$/.test(r.url())) log.push('request: ' + r.url().replace(/^.*?\/examples\//, '')); });
  await page.evaluateOnNewDocument(injection);
  // Who draws random numbers, in order: the example's line that called Math.random (callback order of loaders).
  await page.evaluateOnNewDocument(`{ const r = Math.random; let n = 0; Math.random = function () { const st = new Error().stack.split('\\n').filter((l) => l.includes('.html')).map((l) => l.replace(/^.*\\.html[^:]*:/, '').replace(/\\)$/, '')); if (st.length) console.debug('random#' + (n++) + ' ' + st.join(' < ')); return r(); }; }`);
  await page.goto(`http://127.0.0.1:${port}/${view}/examples/${name}.html`, { waitUntil: 'networkidle0' });
  await page.waitForNetworkIdle({ idleTime: 1500 });
  console.log(`== ${view}\n` + log.join('\n'));
  await ctx.close();
}
await browser.close(); server.close();
