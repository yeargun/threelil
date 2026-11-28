// Rendering evidence for the two texture classes no upstream WebGL example constructs: VideoFrameTexture (WebCodecs
// VideoFrame upload, setFrame, clone) and ExternalTexture (a WebGLTexture made outside three, 2D and 2D-array
// samplers). The same script runs against upstream r187 (/upstream/build) and threelil in mixed mode
// (/threelil/build, as the rendering suite serves it); pixels of every step must be equal and non-trivial.
//   node scripts/materials/render-external.mjs [--artifact dist/three.module.js]
import puppeteer from 'puppeteer-core';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2); const ai = args.indexOf('--artifact');
const artifact = resolve(root, ai < 0 ? 'dist/three.module.js' : args[ai + 1]);

async function scene(url) {
  const T = await import(url);
  const W = 48, H = 32, out = {};
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const gl = renderer.getContext();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2); camera.position.z = 1;
  const read = () => { const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return Array.from(p); };
  const plane = (mat) => { const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat)); return s; };
  const src = document.createElement('canvas'); src.width = 16; src.height = 8;
  const c2 = src.getContext('2d');
  const paint = (k) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { c2.fillStyle = `rgb(${(x * 16 + k * 40) & 255},${(y * 32 + k * 70) & 255},${(x * y * 5 + k * 90) & 255})`; c2.fillRect(x, y, 1, 1); } };

  // VideoFrameTexture: two frames through setFrame, then a clone of the texture on a second material.
  const vft = new T.VideoFrameTexture(); vft.colorSpace = T.SRGBColorSpace; vft.minFilter = T.NearestFilter; vft.magFilter = T.NearestFilter;
  out.vftInit = [vft.isVideoFrameTexture, vft.isVideoTexture, vft.generateMipmaps, vft.version, typeof vft.image];
  const mat = new T.MeshBasicMaterial({ map: vft }); const s1 = plane(mat);
  paint(0); let f0 = new VideoFrame(src, { timestamp: 0 }); vft.setFrame(f0);
  out.vftAfterSet = [vft.version, vft.image === f0];
  renderer.render(s1, camera); out.vft0 = read();
  paint(1); const f1 = new VideoFrame(src, { timestamp: 1 }); vft.setFrame(f1); vft.update();
  renderer.render(s1, camera); out.vft1 = read(); f0.close();
  const vc = vft.clone(); out.vftClone = [vc.isVideoFrameTexture, vc.image === f1, vc.minFilter, vc.colorSpace, vc.constructor === T.VideoFrameTexture];
  vc.needsUpdate = true; renderer.render(plane(new T.MeshBasicMaterial({ map: vc })), camera); out.vftClonePx = read();

  // ExternalTexture over a 2D texture made with raw GL.
  const data = new Uint8Array(4 * 4 * 4); for (let i = 0; i < data.length; i++) data[i] = (i * 37 + 11) & 255;
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  renderer.resetState();
  const ext = new T.ExternalTexture(tex);
  out.extInit = [ext.isExternalTexture, ext.sourceTexture === tex, ext.version, ext.image === null || ext.image === undefined ? 'none' : typeof ext.image];
  renderer.render(plane(new T.MeshBasicMaterial({ map: ext })), camera); out.ext2d = read();
  const ec = ext.clone(); out.extClone = [ec.isExternalTexture, ec.sourceTexture === tex];
  renderer.render(plane(new T.MeshBasicMaterial({ map: ec })), camera); out.ext2dClone = read();
  ext.sourceTexture = null; renderer.render(plane(new T.MeshBasicMaterial({ map: ext, color: 0x808080 })), camera); out.extNull = read();

  // ExternalTexture over a 2D-array texture, sampled by a ShaderMaterial (setTexture2DArray path).
  const arr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
  const ad = new Uint8Array(2 * 2 * 3 * 4); for (let i = 0; i < ad.length; i++) ad[i] = (i * 53 + 7) & 255;
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 2, 2, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, ad);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  renderer.resetState();
  const extA = new T.ExternalTexture(arr);
  const sm = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { t: { value: extA }, layer: { value: 2 } },
    vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp sampler2DArray; uniform sampler2DArray t; uniform int layer; in vec2 vUv; out vec4 o; void main() { o = texture(t, vec3(vUv, float(layer))); }' });
  // A uniform's sampler type comes from the shader, so three binds this through setTexture2DArray.
  renderer.render(plane(sm), camera); out.extArr = read();
  out.glError = gl.getError();
  renderer.dispose();
  return out;
}

const { server, port } = await startServer({ artifact });
const browser = await puppeteer.launch({ executablePath: join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const results = {};
for (const view of ['upstream', 'threelil']) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const logs = []; page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  await page.goto(`http://127.0.0.1:${port}/${view}/build/three.core.js`);
  results[view] = await page.evaluate(`(${scene})(${JSON.stringify(`/${view}/build/three.module.js`)})`).catch((e) => ({ error: e.message }));
  results[view].logs = logs.filter((l) => !/GPU stall|swiftshader|SwiftShader/i.test(l));
  await ctx.close();
}
await browser.close(); server.close();
const [u, t] = [results.upstream, results.threelil];
if (u.error || t.error) { console.log('error', u.error, t.error); process.exit(1); }
let fail = 0;
for (const k of Object.keys(u)) {
  const a = u[k], b = t[k], same = JSON.stringify(a) === JSON.stringify(b);
  let note = '';
  if (Array.isArray(a) && a.length > 64) {
    const distinct = new Set(); for (let i = 0; i < a.length; i += 4) distinct.add(a.slice(i, i + 4).join());
    let diff = 0; for (let i = 0; i < a.length; i += 4) if (a.slice(i, i + 4).join() !== (b || []).slice(i, i + 4).join()) diff++;
    note = `${a.length / 4} px, ${distinct.size} distinct colours, ${diff} px differ`;
  } else note = JSON.stringify(a) + (same ? '' : ' vs ' + JSON.stringify(b));
  if (!same) fail++;
  console.log((same ? 'equal ' : 'DIFF  ') + k.padEnd(12), note);
}
const changed = JSON.stringify(u.vft0) !== JSON.stringify(u.vft1) && JSON.stringify(u.ext2d) !== JSON.stringify(u.extNull);
console.log(changed ? 'setFrame and sourceTexture changes reach the pixels' : 'FAIL: frames did not change'); if (!changed) fail++;
process.exit(fail ? 1 : 0);
