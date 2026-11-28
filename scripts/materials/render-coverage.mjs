// Which material/texture classes each upstream example constructs on the threelil side: the artifact with an `isX`
// setter counter on every material/texture prototype. Used for the ledger's rendering-suite evidence.
//   node scripts/materials/render-coverage.mjs [--artifact dist/three.module.js] <example names...>
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..'), vendor = join(root, 'vendor/three');
const args = process.argv.slice(2); const ai = args.indexOf('--artifact');
const artifact = resolve(root, ai < 0 ? 'dist/three.module.js' : args.splice(ai, 2)[1]);
mkdirSync(join(root, '.tmp'), { recursive: true });
const names = ['Material','LineBasicMaterial','LineDashedMaterial','PointsMaterial','SpriteMaterial','ShadowMaterial','MeshBasicMaterial','MeshDepthMaterial','MeshDistanceMaterial','MeshLambertMaterial','MeshMatcapMaterial','MeshNormalMaterial','MeshPhongMaterial','MeshToonMaterial','MeshStandardMaterial','MeshPhysicalMaterial','ShaderMaterial','RawShaderMaterial','Texture','DataTexture','Data3DTexture','DataArrayTexture','CompressedTexture','CompressedArrayTexture','CompressedCubeTexture','CubeTexture','CanvasTexture','FramebufferTexture','ExternalTexture','DepthTexture','CubeDepthTexture','VideoTexture','VideoFrameTexture','HTMLTexture','Source'];
const src = readFileSync(artifact, 'utf8') + `
import * as __s from './three.module.js';
for (const n of ${JSON.stringify(names)}) { const f = 'is' + n;
  Object.defineProperty(__s[n].prototype, f, { configurable: true, get() { return undefined; },
    set(v) { const m = (globalThis.__made ||= {}); m[n] = (m[n] || 0) + 1; Object.defineProperty(this, f, { value: v, writable: true, enumerable: true, configurable: true }); } }); }
`;
writeFileSync(join(root, '.tmp/instr.js'), src);
const injection = readFileSync(join(vendor, 'test/e2e/deterministic-injection.js'), 'utf8');
const { server, port } = await startServer({ artifact: join(root, '.tmp/instr.js'), inject: injection });
const browser = await puppeteer.launch({ executablePath: join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', defaultViewport: { width: 400, height: 250 }, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const out = {};
for (const ex of args) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.evaluateOnNewDocument(injection);
  try {
    await page.goto(`http://127.0.0.1:${port}/threelil/examples/${ex}.html`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 });
    await page.evaluate(() => { window._renderStarted = true; });
    await new Promise((r) => setTimeout(r, 1500));
    out[ex] = await page.evaluate(() => globalThis.__made || {});
  } catch (e) { out[ex] = { error: e.message }; }
  await ctx.close();
}
await browser.close(); server.close();
writeFileSync(join(root, '.tmp/render-coverage.json'), JSON.stringify(out, null, 1));
const by = {}; for (const [ex, m] of Object.entries(out)) for (const n of Object.keys(m)) (by[n] ||= []).push(ex);
for (const n of names) console.log(n.padEnd(24), (by[n] || []).length, (by[n] || []).slice(0, 3).join(' '));
