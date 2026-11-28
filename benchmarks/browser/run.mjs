// Browser renderer benchmarks: benchmarks/browser/scene.html in headless Chrome (same Chrome, flags and server as
// the rendering suite), `three` = upstream r187 (shipped build) or threelil (mixed mode). Per scene the two sides
// alternate in fresh tabs; the reported number is the median over runs of each run's median frame.
//
//   node benchmarks/browser/run.mjs [scene:n ...] [--runs N] [--frames N] [--artifact path] [--json path]
import puppeteer from 'puppeteer-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { startServer } from '../../test/render/server.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const runs = Number(opt('--runs', 5)), frames = Number(opt('--frames', 120));
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const out = resolve(root, opt('--json', 'test-output/bench-browser.json'));
export const SCENES = ['meshes:1000', 'meshes:10000', 'meshes:50000', 'instancing:10000', 'skinning:100', 'shadows:300'];
// instancing:50000 and shadows:1000 spend seconds per frame in SwiftShader's rasteriser (gl.finish), which is not
// what this measures; on a real GPU run them by name.
const scenes = args.length ? args : SCENES;
const chrome = process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell');

const { server, port, redirected } = await startServer({ artifact });
const browser = await puppeteer.launch({
  executablePath: chrome, headless: 'shell',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-sandbox',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-size=320,200'],
});
const version = await browser.version();

async function once(view, kind, n) {
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('error', (e) => errors.push(`crash: ${e}`));
  await page.goto(`http://127.0.0.1:${port}/${view}/bench/scene.html?scene=${kind}&n=${n}&frames=${frames}`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__bench || null, { timeout: 600000, polling: 200 }).catch((e) => errors.push(String(e)));
  const r = await page.evaluate(() => window.__bench ?? null);
  await page.close();
  if (!r) throw new Error(`${view} ${kind}:${n}: no result ${errors.join('; ')}`);
  return r;
}
// A renderer crash under load on the shared machine loses one run; retry it once, and say so.
const retries = [];
async function measure(view, kind, n) {
  try { return await once(view, kind, n); } catch (e) { retries.push(`${view} ${kind}:${n}: ${e.message.slice(0, 200)}`); console.log(`retry: ${retries.at(-1)}`); return once(view, kind, n); }
}

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const rows = [];
try {
  for (const spec of scenes) {
    const [kind, n] = spec.split(':'); const res = { upstream: [], threelil: [] };
    for (let r = 0; r < runs; r++) for (const view of r % 2 ? ['threelil', 'upstream'] : ['upstream', 'threelil']) res[view].push(await measure(view, kind, Number(n)));
    const pick = (side, k) => med(res[side].map((x) => x[k]));
    const u = res.upstream[0], l = res.threelil[0];
    const row = {
      scene: kind, n: Number(n),
      upstream: { renderMs: pick('upstream', 'renderMs'), updateMs: pick('upstream', 'updateMs'), frameMs: pick('upstream', 'frameMs') },
      threelil: { renderMs: pick('threelil', 'renderMs'), updateMs: pick('threelil', 'updateMs'), frameMs: pick('threelil', 'frameMs') },
      isolated: u.isolated && l.isolated, drawCalls: u.calls, triangles: u.triangles, programs: u.programs,
      sameWork: u.calls === l.calls && u.triangles === l.triangles && u.programs === l.programs,
    };
    row.frameRatio = +(row.threelil.frameMs / row.upstream.frameMs).toFixed(3);
    row.renderRatio = +(row.threelil.renderMs / row.upstream.renderMs).toFixed(3);
    rows.push(row);
    console.log(`${spec.padEnd(18)} frame upstream ${row.upstream.frameMs.toFixed(3)} ms  threelil ${row.threelil.frameMs.toFixed(3)} ms  ratio ${row.frameRatio}  (render ratio ${row.renderRatio}, ${row.drawCalls} draws)${row.sameWork ? '' : '  WORK DIFFERS'}`);
  }
} finally { await browser.close(); server.close(); }
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ chrome: version, renderer: 'SwiftShader (ANGLE)', viewport: '320x200', runs, frames, warmFrames: 30, redirectedModules: redirected.size, retries, rows }, null, 1) + '\n');
