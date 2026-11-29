// Renderer performance on the real GPU (npm run bench:gpu): a visible Chrome window (no headless, no SwiftShader),
// 1280x720 CSS px at devicePixelRatio 2 with antialiasing. Two kinds of rows, both timed by the same injected probe
// (gpu-probe.js) around the page's own requestAnimationFrame loop:
//   scenes  benchmarks/browser/scene.html?gpu=1, `three` = upstream r187 (shipped build) or threelil (mixed mode),
//           served by test/render/server.mjs exactly as the headless bench does
//   apps    the eight example apps (site/examples/<id>/): three.html = the Vite-built JS twin, threelil.html = the
//           LilScript closed-world build (run npm run build:examples first)
// Per row the sides alternate in fresh tabs; every number is the median over runs of each run's median (p95 for
// the interval). Results: reports/bench-gpu.json. One GPU run at a time on this Mac.
//
//   node benchmarks/browser/run-gpu.mjs [scene:n | app:<id> ...] [--runs 5] [--warm 60] [--fps 240] [--gpu 90]
//        [--no-scenes] [--no-apps] [--artifact dist/three.module.js] [--json reports/bench-gpu.json] [--headless]
//
// --headless: same rows and probe in headless Chrome (no window, any lane may start it) for iterating on CPU frame
// time; writes reports/bench-headless.json, never published as rendering performance (shared brief).
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve, dirname, extname } from 'node:path';
import { homedir, loadavg, cpus } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from '../../test/render/server.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const headless = flag('--headless');
const runs = Number(opt('--runs', 5));
const cfg = { warm: Number(opt('--warm', 60)), fps: Number(opt('--fps', 240)), gpu: Number(opt('--gpu', 90)) };
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const out = resolve(root, opt('--json', headless ? 'reports/bench-headless.json' : 'reports/bench-gpu.json'));
const noScenes = flag('--no-scenes'), noApps = flag('--no-apps');
export const SCENES = ['meshes:1000', 'meshes:10000', 'meshes:50000', 'instancing:10000', 'instancing:50000', 'skinning:100', 'shadows:300', 'shadows:1000'];
const APPS = JSON.parse(readFileSync(join(root, 'examples/apps.json'), 'utf8')).map((a) => a.id);
const rowsWanted = args.length ? args : [...(noScenes ? [] : SCENES), ...(noApps ? [] : APPS.map((id) => `app:${id}`))];
const chrome = process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome/mac_arm-151.0.7922.47/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const width = 1280, height = 720, dpr = 2;

// The run opens a Chrome window on the owner's screen and takes focus, so it starts only when the owner asks
// (shared brief): from a terminal, or with THREELIL_GPU_RUN=1 set by the session he asked.
if (!headless && !process.stdout.isTTY && process.env.THREELIL_GPU_RUN !== '1') { console.error('bench:gpu opens a visible Chrome window on the owner\'s screen; it runs only when the owner asks (run it from a terminal, or set THREELIL_GPU_RUN=1 in the session he asked)'); process.exit(2); }
const others = (() => { try { return execFileSync('pgrep', ['-f', '^node .*run-gpu'], { encoding: 'utf8' }).split('\n').filter((p) => p && ![process.pid, process.ppid].includes(Number(p))); } catch { return []; } })();
if (others.length) { console.error(`another GPU run is active (pids ${others.join(', ')}); one at a time`); process.exit(2); }

const probe = readFileSync(join(root, 'benchmarks/browser/gpu-probe.js'), 'utf8').replace(/^\/\/.*\n/gm, '');
const injection = `(${probe.trim()})(${JSON.stringify(cfg)});`;

const { server, port, redirected } = await startServer({ artifact });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const site = createServer((req, res) => {
  const path = join(root, 'site', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(join(root, 'site')) || !existsSync(path)) { res.writeHead(404).end(); return; }
  // Cross-origin isolated (as the scene pages) so performance.now() has 5 us resolution instead of 100 us.
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }).end(readFileSync(path));
});
await new Promise((r) => site.listen(0, '127.0.0.1', r));
const sitePort = site.address().port;

const load = { start: loadavg().map((x) => +x.toFixed(2)), cores: cpus().length };
const launch = () => puppeteer.launch({
  executablePath: chrome, headless, protocolTimeout: 0, dumpio: !!process.env.GPU_DUMPIO, defaultViewport: { width, height, deviceScaleFactor: dpr },
  args: [`--window-size=${width},${height + 140}`, '--window-position=0,0', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-first-run',
    '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
});
// The visible window shares the desktop with other sessions; when Chrome goes away it is relaunched (counted).
let browser = await launch(), relaunches = 0;
const ensure = async () => { if (!browser.connected) { await browser.close().catch(() => {}); browser = await launch(); relaunches++; console.log(`relaunched Chrome (${relaunches})`); } };
const version = await browser.version();

function url(spec, side) {
  if (spec.startsWith('app:')) return `http://127.0.0.1:${sitePort}/examples/${spec.slice(4)}/${side === 'upstream' ? 'three' : 'threelil'}.html`;
  const [kind, n] = spec.split(':');
  return `http://127.0.0.1:${port}/${side}/bench/scene.html?scene=${kind}&n=${n}&gpu=1`;
}
// Under heavy load on the shared Mac a tab can be lost; a failed run is retried once and listed in the report.
const retries = [];
async function once(spec, side) {
  const first = await attempt(spec, side);
  if (first.r || first.errors.some((e) => !/^(harness|tab closed|crash|Failed to load resource)/.test(e))) return first;
  retries.push(`${spec} ${side}: ${first.errors.join(' / ').slice(0, 200)}`);
  console.log(`retry: ${retries.at(-1)}`);
  return attempt(spec, side);
}
async function attempt(spec, side) {
  let page;
  try { await ensure(); page = await browser.newPage(); } catch (e) { return { r: null, errors: ['harness: newPage ' + e.message.split('\n')[0]] }; }
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message ?? e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('error', (e) => errors.push(`crash: ${e}`)); page.on('close', () => errors.push('tab closed'));
  await page.evaluateOnNewDocument(injection);
  await page.bringToFront();
  let r = null;
  try {
    await page.goto(url(spec, side), { waitUntil: 'load', timeout: 300000 });
    await page.waitForFunction(() => window.__gpu || null, { timeout: 600000, polling: 250 });
    r = await page.evaluate(() => window.__gpu);
  } catch (e) { errors.push('harness: ' + e.message.split('\n')[0]); }
  await page.close().catch(() => {});
  return { r, errors };
}

const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const r3 = (x) => (x == null ? null : +x.toFixed(3));
function summarize(list) {
  const ok = list.filter((x) => x.r);
  if (!ok.length) return { ok: 0, errors: [...new Set(list.flatMap((x) => x.errors))].slice(0, 3), failedRuns: list.length - ok.length };
  const each = ok.map(({ r }) => ({ cpuMs: med(r.cpu), gpuMs: med(r.gpu), fps: (r.fpsFrames * 1000) / r.fpsSpanMs, p95Ms: pct(r.intervals, 0.95), intervalMs: med(r.intervals), firstFrameMs: r.firstFrameMs }));
  const m = (k) => r3(med(each.map((e) => e[k])));
  const r = ok[0].r;
  return { ok: ok.length, cpuMs: m('cpuMs'), gpuMs: m('gpuMs'), fps: m('fps'), p95Ms: m('p95Ms'), intervalMs: m('intervalMs'), firstFrameMs: m('firstFrameMs'),
    gpuString: r.gpuString, isolated: ok.every((x) => x.r.isolated), canvas: r.canvas, antialias: r.antialias, info: r.info, errors: [...new Set(list.flatMap((x) => x.errors))].slice(0, 3), failedRuns: list.length - ok.length };
}

const rows = [];
let gpuString = null;
try {
  for (const spec of rowsWanted) {
    const res = { upstream: [], threelil: [] };
    for (let i = 0; i < runs; i++) for (const side of i % 2 ? ['threelil', 'upstream'] : ['upstream', 'threelil']) res[side].push(await once(spec, side));
    const u = summarize(res.upstream), l = summarize(res.threelil);
    gpuString ??= u.gpuString ?? l.gpuString;
    const isApp = spec.startsWith('app:');
    const row = { kind: isApp ? 'app' : 'scene', id: isApp ? spec.slice(4) : spec, upstream: u, threelil: l };
    if (u.ok && l.ok) {
      row.cpuRatio = r3(l.cpuMs / u.cpuMs); row.gpuRatio = r3(l.gpuMs / u.gpuMs); row.firstFrameRatio = r3(l.firstFrameMs / u.firstFrameMs);
      if (u.info && l.info) row.sameWork = u.info.calls === l.info.calls && u.info.triangles === l.info.triangles && u.info.programs === l.info.programs;
    }
    rows.push(row);
    const f = (s) => (s.ok ? `cpu ${s.cpuMs.toFixed(3)} gpu ${s.gpuMs.toFixed(2)} ms ${s.fps.toFixed(1)} fps p95 ${s.p95Ms.toFixed(1)} first ${s.firstFrameMs.toFixed(0)}` : `FAILED ${s.errors.join(' / ').slice(0, 400)}`);
    console.log(`${spec.padEnd(22)} upstream ${f(u)} | threelil ${f(l)}${row.cpuRatio ? ` | cpu ${row.cpuRatio} gpu ${row.gpuRatio}` : ''}${row.sameWork === false ? ' WORK DIFFERS' : ''}`);
  }
} finally { await browser.close(); server.close(); site.close(); }
load.end = loadavg().map((x) => +x.toFixed(2));

const examples = existsSync(join(root, 'reports/examples.json')) ? JSON.parse(readFileSync(join(root, 'reports/examples.json'), 'utf8')) : null;
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const report = {
  generatedAt: new Date().toISOString(), sourceCommit: git('rev-parse', 'HEAD'), chrome: version, gpu: gpuString,
  headless, published: !headless, retries, relaunches, viewport: `${width}x${height} CSS px, devicePixelRatio ${dpr}`, antialias: true, runs, frames: cfg,
  machineLoad: { ...load, note: 'os.loadavg() at start and end of the run; the Mac is shared with other sessions' },
  method: 'Sides alternate in fresh tabs of one visible Chrome window. Per run: medians of cpu (rAF callbacks) and gpu-inclusive (callbacks + 1-px readPixels) frame times, displayed fps over the fps phase, p95 rAF interval, first frame (navigation start to the first synced frame); the row is the median over runs. Scenes: upstream shipped build vs threelil dist in mixed mode. Apps: Vite-built JS twin vs LilScript closed-world build.',
  scenes: { artifact: artifact.slice(root.length + 1), redirectedModules: redirected.size },
  apps: examples ? { examplesBuiltAt: examples.generatedAt, compiler: examples.compiler?.revision, vite: examples.tools?.vite } : null,
  rows,
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(report, null, 1) + '\n');
console.log(`GPU: ${gpuString}; load ${load.start.join('/')} -> ${load.end.join('/')}; wrote ${out.slice(root.length + 1)}`);
