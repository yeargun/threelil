// Runs every example app (site/examples/<id>/) in headless Chrome, the JS twin (three.html) and the LilScript build
// (threelil.html), with deterministic time and random: requestAnimationFrame is driven by the harness at a fixed
// 1/60 s step, performance.now/Date.now return the frame time, Math.random is seeded. After the page settles
// (network idle, so the GLTF model is loaded) it runs the same number of frames on both sides and compares console
// errors and screenshots pixel by pixel.
//
//   node test/examples/run.mjs [id ...] [--frames 30]  -> reports/examples-render.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, join, extname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const frames = Number(opt('--frames', '30'));
const apps = JSON.parse(readFileSync(join(root, 'examples/apps.json'), 'utf8')).map((a) => a.id);
const names = args.length ? args : apps;
const chrome = process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const width = 480, height = 300;
const out = join(root, 'test-output/examples'); mkdirSync(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const server = createServer((req, res) => {
  const path = join(root, 'site', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(join(root, 'site')) || !existsSync(path)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const injection = `(() => {
  let seed = 1;
  Math.random = () => { const x = Math.sin(seed++) * 10000; return x - Math.floor(x); };
  let now = 0;
  performance.now = () => now; Date.now = () => now;
  let queue = [];
  window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const q = queue; queue = []; for (const cb of q) cb(now); } return queue.length; };
})();`;

const browser = await puppeteer.launch({
  executablePath: chrome, headless: 'shell', protocolTimeout: 0, defaultViewport: { width, height, deviceScaleFactor: 1 },
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-sandbox', '--force-color-profile=srgb'],
});

async function run(id, side) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push('request failed: ' + r.url()));
  await page.evaluateOnNewDocument(injection);
  let pending = 0;
  try {
    await page.goto(`http://127.0.0.1:${port}/examples/${id}/${side}.html`, { waitUntil: 'networkidle0', timeout: 60000 });
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 60000 });
    pending = await page.evaluate((n) => window.__step(n), frames);
    await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
  } catch (e) { errors.push('harness: ' + e.message); }
  const png = Buffer.from(await page.screenshot({ type: 'png' }));
  writeFileSync(join(out, `${id}.${side}.png`), png);
  await context.close();
  return { errors, png, looping: pending > 0 };
}

const comparer = await browser.newPage();
async function diff(a, b) {
  return comparer.evaluate(async (a, b) => {
    const load = async (s) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = new OffscreenCanvas(bm.width, bm.height); const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
    const [A, B] = [await load(a), await load(b)];
    let different = 0, lit = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(A.data[i + k] - B.data[i + k]));
      if (d) different++;
      if (A.data[i] !== A.data[0] || A.data[i + 1] !== A.data[1] || A.data[i + 2] !== A.data[2]) lit++;
    }
    return { different, total: A.width * A.height, nonBackground: lit };
  }, a.toString('base64'), b.toString('base64'));
}

const results = [];
for (const id of names) {
  const three = await run(id, 'three');
  const lil = await run(id, 'threelil');
  const d = await diff(three.png, lil.png);
  const row = { id, frames, threeErrors: three.errors, threelilErrors: lil.errors, looping: three.looping && lil.looping,
    differentPixels: d.different, totalPixels: d.total, nonBackgroundPixels: d.nonBackground,
    equal: d.different === 0 && !three.errors.length && !lil.errors.length && three.looping && lil.looping && d.nonBackground > 0 };
  results.push(row);
  console.log(`${row.equal ? 'equal ' : 'DIFFER'} ${id}: ${d.different} differing of ${d.total} px (${d.nonBackground} drawn), errors three ${three.errors.length} threelil ${lil.errors.length}${row.looping ? '' : ', loop stopped'}`);
  for (const e of [...three.errors.map((e) => 'three: ' + e), ...lil.errors.map((e) => 'threelil: ' + e)].slice(0, 5)) console.log('   ', e.slice(0, 300));
}
await browser.close();
server.close();
const report = { generatedAt: new Date().toISOString(), chrome: 'chrome-headless-shell 151 (SwiftShader)', viewport: `${width}x${height}`, frames,
  equal: results.filter((r) => r.equal).length, total: results.length, results };
if (names.length === apps.length) writeFileSync(join(root, 'reports/examples-render.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`${report.equal}/${report.total} apps render the same frame on both sides`);
process.exitCode = report.equal === report.total ? 0 : 1;
