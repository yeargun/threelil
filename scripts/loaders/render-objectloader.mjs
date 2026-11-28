// Rendering evidence for the loaders slice (ObjectLoader, MaterialLoader, BufferGeometryLoader, AnimationLoader
// paths, plus FileLoader/ImageLoader/TextureLoader/LoadingManager underneath). No upstream WebGL example uses
// ObjectLoader, so this script builds the scenes itself: upstream r187 builds random seeded scenes and serializes
// them with toJSON (the JSON a user's app would ship). Each view (/upstream = r187, /threelil = mixed mode as the
// rendering suite serves it) then parses that JSON with its own ObjectLoader, renders it with its own
// WebGLRenderer, and the pixels are compared. Also loaded through the view's loaders: examples/models/json
// (lightmap.json scene with three image textures via ObjectLoader.load; the *_buffergeometry.json files via
// BufferGeometryLoader.load) and AnimationLoader.parse of clips sampled by an AnimationMixer.
//   node scripts/loaders/render-objectloader.mjs [--scenes 24] [--artifact dist/three.module.js] [--png dir] [--self-check] [--only 2,21] [--hide n]
import puppeteer from 'puppeteer-core';
import { join, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const SCENES = +opt('--scenes', 24);
const PNG = opt('--png', null);
const SELF = args.includes('--self-check'); // upstream in the third run too
const ONLY = opt('--only', null); // comma-separated scene indices
const HIDE = +opt('--hide', -1); // debugging: hide the n-th descendant (traverse order) of each parsed scene

// Runs in the page. U = upstream build (scene authoring + toJSON, same on both views), T = the view's three.
async function run(viewUrl, nScenes, png, only, hide) {
  const U = await import('/upstream/build/three.module.js');
  const T = await import(viewUrl);
  const W = 160, H = 100, out = {};
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  // Shadow maps off: SwiftShader renders shadowed scenes nondeterministically even upstream vs upstream (measured with
  // PCF and Basic shadow maps, point/spot/directional: 1-4 of 40 scenes differ between two upstream runs). Each light's
  // castShadow and shadow JSON is still compared exactly through the parsed-state hash; shadow pixels are the
  // rendering suite's webgl_shadowmap_* examples.
  renderer.shadowMap.enabled = false;
  const gl = renderer.getContext();
  const pngs = {}; let cur = '';
  const read = () => { if (png) pngs[cur] = canvas.toDataURL('image/png'); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return Array.from(p); };

  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const col = () => new U.Color(rnd(), rnd(), rnd());
  const v3 = (s) => new U.Vector3((rnd() - 0.5) * s, (rnd() - 0.5) * s, (rnd() - 0.5) * s);

  // Textures whose toJSON images are data URLs (canvas) or typed arrays (DataTexture).
  const canvasTex = () => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = `rgb(${(i * 16) & 255},${(j * 16) & 255},${((i ^ j) * 32) & 255})`; x.fillRect(i, j, 1, 1); }
    const t = new U.CanvasTexture(c); t.wrapS = t.wrapT = pick([U.RepeatWrapping, U.ClampToEdgeWrapping, U.MirroredRepeatWrapping]);
    t.repeat.set(1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2)); t.colorSpace = pick([U.SRGBColorSpace, U.NoColorSpace]);
    t.magFilter = pick([U.NearestFilter, U.LinearFilter]); t.flipY = rnd() < 0.5; return t;
  };
  const dataTex = () => {
    const d = new Uint8Array(8 * 8 * 4); for (let i = 0; i < d.length; i++) d[i] = Math.floor(rnd() * 256);
    const t = new U.DataTexture(d, 8, 8); t.needsUpdate = true; t.magFilter = U.NearestFilter; return t;
  };
  const shape = () => {
    const s = new U.Shape(); s.moveTo(0, 0); s.lineTo(0.8, 0); s.quadraticCurveTo(1, 0.5, 0.8, 1); s.lineTo(0, 1); s.lineTo(0, 0);
    const h = new U.Path(); h.absarc(0.4, 0.5, 0.2, 0, Math.PI * 2, false); s.holes.push(h); return s;
  };
  const geometry = () => pick([
    () => new U.BoxGeometry(rnd() + 0.3, rnd() + 0.3, rnd() + 0.3, 2, 2, 2),
    () => new U.SphereGeometry(rnd() * 0.6 + 0.3, 16, 12),
    () => new U.TorusKnotGeometry(0.4, 0.12, 48, 8),
    () => new U.TorusGeometry(0.5, 0.15, 8, 24),
    () => new U.CylinderGeometry(0.2, 0.5, 1, 12, 2, rnd() < 0.5),
    () => new U.ConeGeometry(0.4, 1, 10),
    () => new U.IcosahedronGeometry(0.6, Math.floor(rnd() * 3)),
    () => new U.DodecahedronGeometry(0.6), () => new U.OctahedronGeometry(0.6), () => new U.TetrahedronGeometry(0.7),
    () => new U.PlaneGeometry(1.5, 1, 3, 2), () => new U.CircleGeometry(0.6, 20), () => new U.RingGeometry(0.2, 0.6, 20),
    () => new U.LatheGeometry([new U.Vector2(0, 0), new U.Vector2(0.4, 0.2), new U.Vector2(0.3, 0.6), new U.Vector2(0.5, 0.9)], 16),
    () => new U.CapsuleGeometry(0.3, 0.6, 4, 12),
    () => new U.ShapeGeometry(shape(), 8),
    () => new U.ExtrudeGeometry(shape(), { depth: 0.3, bevelEnabled: rnd() < 0.5, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 6 }),
    () => new U.TubeGeometry(new U.CatmullRomCurve3([v3(1.5), v3(1.5), v3(1.5), v3(1.5)]), 32, 0.1, 6, false),
    () => { const g = new U.BufferGeometry(); const n = 30, p = new Float32Array(n * 9); for (let i = 0; i < p.length; i++) p[i] = (rnd() - 0.5) * 1.4;
      g.setAttribute('position', new U.BufferAttribute(p, 3)); g.computeVertexNormals(); return g; },
  ])();
  const material = (withTex) => {
    const map = withTex ? (rnd() < 0.6 ? canvasTex() : dataTex()) : null;
    const p = { color: col(), side: pick([U.FrontSide, U.DoubleSide]), transparent: rnd() < 0.2, opacity: 0.5 + rnd() * 0.5, map,
      flatShading: rnd() < 0.3, wireframe: rnd() < 0.08 };
    return pick([
      () => new U.MeshStandardMaterial({ ...p, roughness: rnd(), metalness: rnd(), emissive: col(), emissiveIntensity: rnd() * 0.3 }),
      () => new U.MeshPhysicalMaterial({ ...p, roughness: rnd(), clearcoat: rnd(), sheen: rnd(), sheenColor: col() }),
      () => new U.MeshPhongMaterial({ ...p, shininess: rnd() * 100, specular: col() }),
      () => new U.MeshLambertMaterial(p),
      () => { delete p.flatShading; return new U.MeshBasicMaterial(p); },
      () => { delete p.flatShading; return new U.MeshToonMaterial(p); },
      () => new U.MeshNormalMaterial({ side: p.side, flatShading: p.flatShading }),
      () => new U.MeshDepthMaterial(),
    ])();
  };

  const buildScene = (i) => {
    seed = 1000 + i * 7919;
    const scene = new U.Scene();
    if (rnd() < 0.6) scene.background = col();
    if (rnd() < 0.3) scene.fog = rnd() < 0.5 ? new U.Fog(col(), 2, 12) : new U.FogExp2(col(), 0.08);
    const cam = rnd() < 0.8 ? new U.PerspectiveCamera(40 + rnd() * 30, W / H, 0.1, 50) : new U.OrthographicCamera(-3, 3, 2, -2, 0.1, 50);
    cam.name = 'cam'; cam.position.set((rnd() - 0.5) * 4, 1 + rnd() * 3, 5 + rnd() * 2); cam.lookAt(0, 0, 0); scene.add(cam);
    scene.add(new U.AmbientLight(col(), 0.3 + rnd() * 0.5));
    const nl = 1 + Math.floor(rnd() * 3);
    for (let l = 0; l < nl; l++) {
      const light = pick([
        () => { const d = new U.DirectionalLight(col(), 1 + rnd() * 2); d.position.set(2, 4, 3); d.castShadow = rnd() < 0.6;
          d.shadow.mapSize.set(256, 256); d.shadow.bias = -0.001; d.shadow.camera.left = d.shadow.camera.bottom = -4; d.shadow.camera.right = d.shadow.camera.top = 4; return d; },
        () => { const p = new U.PointLight(col(), 5 + rnd() * 10, 20, 2); p.position.copy(v3(4)).setY(2); p.castShadow = rnd() < 0.4; p.shadow.mapSize.set(128, 128); return p; },
        () => { const s = new U.SpotLight(col(), 20, 20, 0.5 + rnd() * 0.4, rnd(), 2); s.position.set(-2, 4, 2); s.castShadow = rnd() < 0.5; s.shadow.mapSize.set(256, 256); return s; },
        () => new U.HemisphereLight(col(), col(), 0.5 + rnd()),
      ])();
      scene.add(light);
    }
    const ground = new U.Mesh(new U.PlaneGeometry(10, 10), new U.MeshStandardMaterial({ color: col(), roughness: 0.9 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.2; ground.receiveShadow = true; scene.add(ground);
    const parent = rnd() < 0.5 ? scene : (() => { const g = new U.Group(); g.rotation.y = rnd() * 3; g.scale.setScalar(0.8 + rnd() * 0.4); scene.add(g); return g; })();
    const n = 3 + Math.floor(rnd() * 6);
    for (let k = 0; k < n; k++) {
      const kind = rnd();
      let o;
      if (kind < 0.62) o = new U.Mesh(geometry(), material(rnd() < 0.4));
      else if (kind < 0.72) {
        o = new U.InstancedMesh(new U.BoxGeometry(0.2, 0.2, 0.2), material(false), 12);
        const m = new U.Matrix4(); for (let j = 0; j < 12; j++) { m.makeTranslation(v3(2.5)); o.setMatrixAt(j, m); if (rnd() < 0.5) o.setColorAt(j, col()); }
      } else if (kind < 0.8) {
        const g = new U.BufferGeometry(); const p = new Float32Array(60 * 3); for (let j = 0; j < p.length; j++) p[j] = (rnd() - 0.5) * 3;
        g.setAttribute('position', new U.BufferAttribute(p, 3));
        o = new U.Points(g, new U.PointsMaterial({ color: col(), size: Math.round(2 + rnd() * 4), sizeAttenuation: false }));
      } else if (kind < 0.88) {
        const g = new U.BufferGeometry().setFromPoints([v3(3), v3(3), v3(3), v3(3), v3(3)]);
        o = pick([() => new U.Line(g, new U.LineBasicMaterial({ color: col() })), () => new U.LineLoop(g, new U.LineBasicMaterial({ color: col() })),
          () => new U.LineSegments(g, new U.LineDashedMaterial({ color: col(), dashSize: 0.1, gapSize: 0.05 }))])();
        if (o.isLineSegments) o.computeLineDistances();
      } else if (kind < 0.94) {
        o = new U.Sprite(new U.SpriteMaterial({ color: col(), map: rnd() < 0.5 ? canvasTex() : null, rotation: rnd() })); o.scale.setScalar(0.5 + rnd() * 0.5);
      } else {
        o = new U.LOD(); for (let j = 0; j < 3; j++) o.addLevel(new U.Mesh(new U.IcosahedronGeometry(0.5, 2 - j), material(false)), j * 4);
      }
      o.position.copy(v3(3.5)); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.castShadow = rnd() < 0.7; o.receiveShadow = rnd() < 0.5;
      o.visible = rnd() < 0.95; o.renderOrder = Math.floor(rnd() * 3); o.frustumCulled = rnd() < 0.9;
      parent.add(o);
    }
    // One animated object: the clip is serialized with the scene (object.animations) and sampled at a fixed time.
    if (rnd() < 0.5) {
      const tgt = parent.children[parent.children.length - 1];
      tgt.name = 'animated';
      tgt.animations.push(new U.AnimationClip('move', 2, [
        new U.VectorKeyframeTrack('.position', [0, 1, 2], [0, 0, 0, 1, 1, 0, 0, 2, -1], pick([U.InterpolateLinear, U.InterpolateSmooth, U.InterpolateDiscrete])),
        new U.QuaternionKeyframeTrack('.quaternion', [0, 2], [0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2]),
      ]));
    }
    return scene;
  };

  let state = '';
  const renderJSON = async (json) => {
    const loader = new T.ObjectLoader();
    const obj = await loader.parseAsync(JSON.parse(JSON.stringify(json)));
    let cam = obj.getObjectByName('cam');
    if (!cam) { cam = new T.PerspectiveCamera(50, W / H, 0.1, 100); cam.position.set(0, 2, 6); cam.lookAt(0, 0, 0); }
    obj.traverse((o) => { if (o.animations.length) { const m = new T.AnimationMixer(o); m.clipAction(o.animations[0]).play(); m.update(0.75); } });
    obj.updateMatrixWorld(true);
    // Public state of what the loader produced: toJSON with uuids renamed by first appearance.
    const ids = new Map(); state = JSON.stringify(obj.toJSON(), (k, v) => typeof v === 'string' && /^[0-9A-F]{8}-[0-9A-F]{4}-/i.test(v) ? (ids.has(v) || ids.set(v, ids.size), 'id' + ids.get(v)) : v);
    if (hide >= 0) { let n = 0; obj.traverse((o) => { if (o !== obj && n++ === hide) o.visible = false; }); }
    renderer.render(obj, cam);
    return read();
  };

  for (let i = 0; i < nScenes; i++) {
    if (only && !only.split(',').includes(String(i))) continue;
    const built = buildScene(i); built.updateMatrixWorld(true); const json = built.toJSON();
    const key = 'scene' + String(i).padStart(2, '0'); cur = key;
    try { out[key] = await renderJSON(json); out[key + ' state'] = state.length + ':' + [...state].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7); } catch (e) { out[key] = 'throws ' + e.message; }
  }

  // ObjectLoader.load of a shipped JSON scene (FileLoader + LoadingManager + ImageLoader/TextureLoader for 3 images).
  const lm = await new T.ObjectLoader().loadAsync('/upstream/examples/models/json/lightmap/lightmap.json');
  { const cam = new T.PerspectiveCamera(40, W / H, 1, 10000); cam.position.set(700, 180, -500); cam.lookAt(0, 0, 0);
    const s = new T.Scene(); s.add(lm); s.add(new T.HemisphereLight(0xffffff, 0x444444, 2)); renderer.render(s, cam); cur = 'lightmap'; out.lightmapJSON = read();
    out.lightmapState = [lm.type, lm.children.length, (() => { let n = 0; lm.traverse((o) => { if (o.material && o.material.map) n++; }); return n; })()]; }

  // BufferGeometryLoader.load of the example models.
  for (const f of ['suzanne_buffergeometry', 'WaltHeadLo_buffergeometry', 'QRCode_buffergeometry']) {
    const g = await new T.BufferGeometryLoader().loadAsync(`/upstream/examples/models/json/${f}.json`);
    g.computeBoundingSphere(); const r = g.boundingSphere.radius, c = g.boundingSphere.center;
    const s = new T.Scene(); const m = new T.Mesh(g, g.attributes.normal ? new T.MeshNormalMaterial() : new T.MeshBasicMaterial({ color: 0x3366ff, wireframe: true }));
    m.position.copy(c).negate(); s.add(m);
    const cam = new T.PerspectiveCamera(45, W / H, r * 0.1, r * 10); cam.position.set(0, 0, r * 2.6); cam.lookAt(0, 0, 0);
    renderer.render(s, cam); cur = f; out[f] = read(); out[f + 'State'] = [g.index ? g.index.count : -1, Object.keys(g.attributes).join(), g.attributes.position.count];
  }

  // AnimationLoader.parse (the JSON array form) driving a mesh through an AnimationMixer at several times.
  { const clips = new T.AnimationLoader().parse([U.AnimationClip.toJSON(new U.AnimationClip('c', 3, [
      new U.VectorKeyframeTrack('.scale', [0, 1.5, 3], [1, 1, 1, 2, 0.5, 1, 1, 1, 1]),
      new U.ColorKeyframeTrack('.material.color', [0, 3], [1, 0, 0, 0, 0, 1]),
      new U.NumberKeyframeTrack('.rotation[y]', [0, 3], [0, 3]) ]))]);
    const s = new T.Scene(); const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial()); s.add(mesh);
    const cam = new T.PerspectiveCamera(50, W / H, 0.1, 20); cam.position.set(2, 2, 3); cam.lookAt(0, 0, 0);
    const mixer = new T.AnimationMixer(mesh); mixer.clipAction(clips[0]).play();
    for (const t of [0.4, 1.1, 0.9]) { mixer.update(t); renderer.render(s, cam); cur = 'anim' + t; out['animClip@' + t] = read(); } }

  out.glError = gl.getError();
  renderer.dispose();
  return { out, pngs };
}

const { server, port } = await startServer({ artifact });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', protocolTimeout: 0, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--force-color-profile=srgb'] });
const results = {};
// Upstream renders twice: SwiftShader is not deterministic for every shadowed scene (measured: 2-4 of 40 scenes
// differ upstream vs upstream). A render is evidence only when both upstream runs agree.
for (const [side, view] of [['upstream', 'upstream'], ['upstream2', 'upstream'], ['threelil', SELF ? 'upstream' : 'threelil']]) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const logs = []; page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  await page.goto(`http://127.0.0.1:${port}/${view}/build/three.core.js`);
  const r = await page.evaluate(`(${run})(${JSON.stringify(`/${view}/build/three.module.js`)}, ${SCENES}, ${!!PNG}, ${JSON.stringify(ONLY)}, ${HIDE})`).catch((e) => ({ out: { error: e.message }, pngs: {} }));
  results[side] = r.out;
  if (PNG) { mkdirSync(PNG, { recursive: true }); for (const [k, d] of Object.entries(r.pngs)) writeFileSync(join(PNG, `${side}-${k}.png`), Buffer.from(d.split(',')[1], 'base64')); }
  // The threelil view imports the upstream build too (scene authoring), which triggers three's duplicate-import warning.
  results[side].logs = logs.filter((l) => !/GPU stall|swiftshader|SwiftShader|Multiple instances of Three\.js/i.test(l));
  await ctx.close();
}
await browser.close(); server.close();
const [u, u2, t] = [results.upstream, results.upstream2, results.threelil];
if (u.error || u2.error || t.error) { console.log('error', u.error, '|', u2.error, '|', t.error); process.exit(1); }
const J = JSON.stringify;
let fail = 0, equalPx = 0, unstable = 0;
for (const k of Object.keys(u)) {
  const a = u[k], b = t[k], same = J(a) === J(b), stable = J(a) === J(u2[k]);
  let note = '';
  if (Array.isArray(a) && a.length > 64) {
    const distinct = new Set(); for (let i = 0; i < a.length; i += 4) distinct.add(a.slice(i, i + 4).join());
    let diff = 0; for (let i = 0; i < a.length; i += 4) if (a.slice(i, i + 4).join() !== (b || []).slice(i, i + 4).join()) diff++;
    note = `${a.length / 4} px, ${distinct.size} distinct colours, ${diff} px differ`;
    if (distinct.size < 2) { note += ' (TRIVIAL)'; fail++; }
  } else note = J(a) + (same ? '' : ' vs ' + J(b));
  const tag = !stable ? 'unstable' : same ? 'equal' : 'DIFF';
  if (!stable) unstable++; else if (!same) fail++; else if (Array.isArray(a) && a.length > 64) equalPx++;
  console.log(tag.padEnd(9) + k.padEnd(28), note + (stable ? '' : ' (upstream vs upstream differs; not counted)'));
}
console.log(`${equalPx} renders equal, ${unstable} unstable upstream, ${fail} failures`);
process.exit(fail ? 1 : 0);
