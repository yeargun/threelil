// Audio evidence for the loaders slice (src/audio: Audio, PositionalAudio, AudioListener, AudioAnalyser,
// AudioContext; src/loaders/AudioLoader). What a user hears is the judge: each view (/upstream = r187,
// /threelil = mixed mode as the rendering suite serves it) builds the same seeded audio scenes with its own three,
// on a real WebAudio OfflineAudioContext installed with AudioContext.setContext, decodes seeded WAV files through
// its own AudioLoader, and renders the graph. The rendered samples are compared bit for bit. Each scene suspends
// the context every 0.1 s and, like an app's frame loop, moves the camera/listener and the sources, calls
// scene.updateMatrixWorld() (AudioListener/PositionalAudio ramp the listener and panner AudioParams), and applies
// random play/pause/stop/volume/rate/detune/loop/filter/cone changes; AudioAnalyser frequency data, every getter
// and the warnings are recorded at each step. performance.now is a fixed 60 fps clock so AudioListener's
// Timer-based ramp times are deterministic.
//   node scripts/loaders/render-audio.mjs [--scenes 24] [--artifact dist/three.module.js] [--self-check] [--only 3,7]
import puppeteer from 'puppeteer-core';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { startServer } from '../../test/render/server.mjs';
const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const artifact = resolve(root, opt('--artifact', 'dist/three.module.js'));
const SCENES = +opt('--scenes', 24);
const SELF = args.includes('--self-check');
const ONLY = opt('--only', null);

// Runs in the page. T = the view's three.
async function run(viewUrl, nScenes, only) {
  let now = 0; performance.now = () => now; // fixed clock, advanced by the frame loop only
  const T = await import(viewUrl);
  const out = {};
  let frame = 0; // global: performance.now never goes back between scenes (Timer deltas stay 1/60 s)
  const b64 = (f32) => { const u = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const wav = (rnd, channels, rate, seconds) => { // 16-bit PCM: a few partials, an envelope and noise
    const n = Math.floor(rate * seconds), dv = new DataView(new ArrayBuffer(44 + n * channels * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + n * channels * 2, true); str(8, 'WAVEfmt '); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, channels, true); dv.setUint32(24, rate, true);
    dv.setUint32(28, rate * channels * 2, true); dv.setUint16(32, channels * 2, true); dv.setUint16(34, 16, true);
    str(36, 'data'); dv.setUint32(40, n * channels * 2, true);
    const parts = []; for (let c = 0; c < channels; c++) parts.push([0, 1, 2].map(() => [60 + rnd() * 1800, rnd()]));
    const noise = rnd() * 0.2;
    for (let i = 0; i < n; i++) for (let c = 0; c < channels; c++) {
      let v = 0; for (const [f, a] of parts[c]) v += a * Math.sin(2 * Math.PI * f * i / rate);
      v = v * 0.3 * Math.min(1, i / 200) * (1 - i / n) + noise * (rnd() - 0.5);
      dv.setInt16(44 + (i * channels + c) * 2, Math.max(-32768, Math.min(32767, Math.round(v * 32767))), true);
    }
    return URL.createObjectURL(new Blob([dv.buffer], { type: 'audio/wav' }));
  };

  for (let si = 0; si < nScenes; si++) {
    if (only && !only.split(',').map(Number).includes(si)) continue;
    let seed = 1000 + si * 7919;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const RATE = 22050, SECONDS = 1.2;
    const ctx = new OfflineAudioContext(2, Math.floor(RATE * SECONDS), RATE);
    T.AudioContext.setContext(ctx);
    const rec = []; const log = (...a) => rec.push(a.map((x) => typeof x === 'number' ? +x.toPrecision(15) : x));
    if (globalThis.__dbg) console.log('scene', si);
    log('ctx', T.AudioContext.getContext() === ctx);

    // Buffers through the view's AudioLoader (load with callbacks and loadAsync).
    const loader = new T.AudioLoader();
    const urls = [wav(rnd, 1, pick([8000, 22050, 44100]), 0.3 + rnd() * 0.5), wav(rnd, 2, pick([11025, 22050, 48000]), 0.2 + rnd() * 0.6)];
    const buffers = [await loader.loadAsync(urls[0]), await new Promise((res, rej) => loader.load(urls[1], res, undefined, rej))];
    for (const b of buffers) log('buffer', b.numberOfChannels, b.length, b.sampleRate, b.duration);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set((rnd() - 0.5) * 4, rnd(), (rnd() - 0.5) * 4); scene.add(camera);
    const listener = new T.AudioListener(); camera.add(listener);
    if (rnd() < 0.5) listener.setMasterVolume(rnd() * 1.5);
    if (rnd() < 0.3) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + rnd() * 3000; listener.setFilter(f); }
    log('listener', listener.getMasterVolume(), listener.getFilter() !== null, listener.getInput() === listener.gain);

    const filter = () => { const f = ctx.createBiquadFilter(); f.type = pick(['lowpass', 'highpass', 'bandpass', 'notch', 'peaking']);
      f.frequency.value = 100 + rnd() * 4000; f.Q.value = 0.3 + rnd() * 5; f.gain.value = (rnd() - 0.5) * 12; return f; };
    const sources = []; let ended = 0; // not compared (arrival order varies)
    const nSrc = 1 + Math.floor(rnd() * 4);
    for (let k = 0; k < nSrc; k++) {
      const positional = rnd() < 0.65;
      const a = positional ? new T.PositionalAudio(listener) : new T.Audio(listener);
      const holder = new T.Object3D(); holder.position.set((rnd() - 0.5) * 12, (rnd() - 0.5) * 3, (rnd() - 0.5) * 12);
      holder.rotation.set(rnd() * 6, rnd() * 6, 0); holder.add(a); scene.add(holder);
      if (positional) {
        // HRTF (upstream's default, recorded here) loads its database off the main thread, so its first output
        // frames vary run to run by up to 0.1 (measured upstream vs upstream): scenes use equal-power panning
        // (HRTF=0.3 in the environment keeps HRTF for that share of sources, for diagnosis).
        log('panningModel', a.panner.panningModel, a.panner.distanceModel);
        if (rnd() >= (globalThis.__hrtf ?? 0)) a.panner.panningModel = 'equalpower';
        a.setRefDistance(0.5 + rnd() * 3); a.setRolloffFactor(rnd() * 2); a.setDistanceModel(pick(['linear', 'inverse', 'exponential']));
        a.setMaxDistance(5 + rnd() * 30);
        if (rnd() < 0.5) a.setDirectionalCone(40 + rnd() * 140, 180 + rnd() * 180, rnd() * 0.5);
      }
      if (rnd() < 0.15) { // node source: no playback control
        // A looping buffer source the app starts itself (an OscillatorNode's output varies by an ulp run to run).
        const node = ctx.createBufferSource(); node.buffer = pick(buffers); node.loop = true; node.playbackRate.value = 0.5 + rnd();
        a.setNodeSource(node); node.start(0);
      } else {
        a.setBuffer(pick(buffers));
        if (rnd() < 0.5) { a.setLoop(true); if (rnd() < 0.5) { a.setLoopStart(rnd() * 0.1); a.setLoopEnd(0.1 + rnd() * 0.2); } }
        if (rnd() < 0.4) a.setPlaybackRate(0.5 + rnd() * 1.5);
        if (rnd() < 0.3) a.setDetune((rnd() - 0.5) * 1200);
        if (rnd() < 0.3) a.offset = rnd() * 0.1;
        if (rnd() < 0.2) a.duration = 0.1 + rnd() * 0.3;
        // The ended event reaches the main thread at a time that varies run to run, and upstream's onEnded flips
        // isPlaying, so a later play() would warn or not: the override keeps the scene deterministic, and the
        // prototype onEnded runs once rendering is over.
        a.onEnded = function () { ended++; };
      }
      a.setVolume(rnd() * 1.2);
      if (rnd() < 0.4) a.setFilters(rnd() < 0.5 ? [filter()] : [filter(), filter()]);
      else if (rnd() < 0.3) a.setFilter(filter());
      if (a.hasPlaybackControl && rnd() < 0.8) a.play(rnd() < 0.5 ? 0 : rnd() * 0.3);
      sources.push({ a, holder, positional });
      log('src', k, positional, a.hasPlaybackControl, a.sourceType, a.isPlaying, a.getVolume(), a.getLoop?.() ?? null,
        a.getFilters().length, positional ? [a.getRefDistance(), a.getRolloffFactor(), a.getDistanceModel(), a.getMaxDistance()] : null);
    }
    const analyser = new T.AudioAnalyser(sources[0].a, pick([32, 64, 256]));
    log('analyser', analyser.data.length, analyser.analyser.fftSize);

    const getters = ({ a, positional }, k) => log('get', k, a.isPlaying, a.getVolume(), a.getFilters().length,
      a.hasPlaybackControl ? [a.getPlaybackRate(), a.getLoop(), a.getDetune(), a.loopStart, a.loopEnd] : null,
      positional ? [a.getRefDistance(), a.getRolloffFactor(), a.getDistanceModel(), a.getMaxDistance(),
        a.panner.coneInnerAngle, a.panner.coneOuterAngle, a.panner.coneOuterGain] : null);
    const step = () => {
      if (globalThis.__dbg) console.log('step', frame, ctx.currentTime);
      frame++; now = frame * 1000 / 60;
      camera.position.x += (rnd() - 0.5) * 0.8; camera.rotation.y += (rnd() - 0.5) * 0.6;
      for (const s of sources) { s.holder.position.z += (rnd() - 0.5) * 2; s.holder.rotation.y += rnd() * 0.5; }
      scene.updateMatrixWorld();
      log('t', ctx.currentTime, listener.timeDelta, listener.matrixWorld.elements.slice(12, 15));
      const s = pick(sources), k = sources.indexOf(s), a = s.a, r = rnd();
      if (r < 0.15) log('act', k, 'play', a.play(rnd() < 0.5 ? 0 : rnd() * 0.1) === a);
      else if (r < 0.27) log('act', k, 'pause', a.pause() === a);
      else if (r < 0.35) log('act', k, 'stop', a.stop(rnd() < 0.5 ? 0 : 0.05) === a);
      else if (r < 0.45) a.setVolume(rnd());
      else if (r < 0.52 && a.hasPlaybackControl) a.setPlaybackRate(0.5 + rnd());
      else if (r < 0.58 && a.hasPlaybackControl) a.setDetune((rnd() - 0.5) * 600);
      else if (r < 0.64 && a.hasPlaybackControl) a.setLoop(!a.getLoop());
      else if (r < 0.70) a.setFilters(rnd() < 0.5 ? [] : [filter()]);
      else if (r < 0.74) { a.disconnect(); a.connect(); }
      else if (r < 0.78 && s.positional) a.setDirectionalCone(rnd() * 360, 360, rnd());
      else if (r < 0.82) listener.setMasterVolume(rnd());
      else if (r < 0.86) { if (listener.getFilter()) listener.removeFilter(); else listener.setFilter(filter()); }
      sources.forEach(getters);
      const fd = analyser.getFrequencyData(); log('fft', Array.from(fd), analyser.getAverageFrequency());
    };
    for (let t = 0.1; t < SECONDS - 0.05; t += 0.1) ctx.suspend(Math.round(t * RATE / 128) * 128 / RATE).then(() => { try { step(); } catch (e) { log('throw', String(e)); } ctx.resume(); });
    const rendered = await ctx.startRendering();
    for (const { a } of sources) if (a.hasPlaybackControl) { T.Audio.prototype.onEnded.call(a); log('onEnded', a.isPlaying); }
    out[`scene${si}`] = { samples: [b64(rendered.getChannelData(0)), b64(rendered.getChannelData(1))], rec };
    for (const u of urls) URL.revokeObjectURL(u);
  }
  return out;
}

const { server, port } = await startServer({ artifact });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/puppeteer/chrome-headless-shell/mac_arm-151.0.7922.47/chrome-headless-shell-mac-arm64/chrome-headless-shell'),
  headless: 'shell', protocolTimeout: 0, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const results = {}, logsBy = {};
// Upstream runs four times. WebAudio itself is not bit-reproducible run to run once several sources feed one node
// (measured: 1-2 ulp, max 6e-8, in about 3 of 10 scenes upstream vs upstream; the summing order of a node's inputs
// varies), so a scene's samples pass when threelil equals one upstream run exactly, or when its distance to the
// nearest upstream run is no larger than upstream's own noise: that scene's upstream-vs-upstream distance, or, for a
// scene with several sources, the largest summing-order (below 1e-6) distance of any scene in this run. Rarely (1 of
// 60 scenes) the upstream runs differ by up to 2e-2 (a graph change landing a render quantum later); such a scene
// is allowed only its own distance. A scene with one source and agreeing upstream runs must match exactly. Main-thread records (getters, timeDelta, matrices,
// warnings) must be equal exactly; AudioAnalyser bytes are derived from the samples and get the same noise rule.
const UP = ['upstream', 'upstream2', 'upstream3', 'upstream4'];
for (const [side, view] of [...UP.map((s) => [s, 'upstream']), ['threelil', SELF ? 'upstream' : 'threelil']]) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  const logs = []; page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  if (process.env.DEBUG_AUDIO) await page.evaluateOnNewDocument('globalThis.__dbg = true');
  if (process.env.HRTF) await page.evaluateOnNewDocument(`globalThis.__hrtf = ${+process.env.HRTF}`);
  await page.goto(`http://127.0.0.1:${port}/${view}/build/three.core.js`);
  if (process.env.DEBUG_AUDIO) page.on('console', (m) => console.error(side, m.text()));
  results[side] = await page.evaluate(`(${run})(${JSON.stringify(`/${view}/build/three.module.js`)}, ${SCENES}, ${JSON.stringify(ONLY)})`).catch((e) => ({ error: e.message }));
  logsBy[side] = logs;
  await ctx.close();
}
await browser.close(); server.close();
for (const s of [...UP, 'threelil']) if (results[s].error) { console.log('error', s, results[s].error); process.exit(1); }
const J = JSON.stringify;
const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const chans = (r) => r.samples.map(f32);
const fft = (r) => r.rec.filter((x) => x[0] === 'fft').map((x) => x[1]).flat();
const plain = (r) => J(r.rec.map((x) => x[0] === 'fft' ? ['fft'] : x));
const dist = (a, b) => { let m = 0, n = 0; for (let c = 0; c < a.length; c++) for (let i = 0; i < a[c].length; i++) {
  const d = Math.abs(a[c][i] - b[c][i]); if (d > 0 || (a[c][i] !== a[c][i]) !== (b[c][i] !== b[c][i])) { n++; m = Math.max(m, d || Infinity); } } return [m, n]; };
const pairs = (xs, f) => { let m = 0; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) m = Math.max(m, f(xs[i], xs[j])); return m; };
const nSources = (r) => r.rec.filter((x) => x[0] === 'src').length;
let globalNoise = 0, globalFNoise = 0;
for (const k of Object.keys(results.upstream)) { const ups = UP.map((s) => results[s][k]); if (nSources(ups[0]) < 2) continue;
  const n = pairs(ups.map(chans), (a, b) => dist(a, b)[0]); if (n < 1e-6) globalNoise = Math.max(globalNoise, n); globalFNoise = Math.max(globalFNoise, pairs(ups.map((r) => [fft(r)]), (a, b) => dist(a, b)[0])); }
let fail = 0, exact = 0, noisy = 0, recFail = 0, totalSamples = 0, recSteps = 0, maxNoise = 0;
for (const k of Object.keys(results.upstream)) {
  const ups = UP.map((s) => results[s][k]), t = results.threelil[k];
  const us = ups.map(chans), ts = chans(t), uf = ups.map((r) => [fft(r)]), tf = [fft(t)];
  const multi = nSources(ups[0]) > 1, own = pairs(us, (a, b) => dist(a, b)[0]);
  const noise = Math.max(own, multi ? globalNoise : 0), fnoise = Math.max(pairs(uf, (a, b) => dist(a, b)[0]), multi ? globalFNoise : 0);
  const near = us.map((u) => dist(u, ts)).sort((a, b) => a[0] - b[0])[0], fnear = Math.min(...uf.map((u) => dist(u, tf)[0]));
  const recStable = ups.every((r) => plain(r) === plain(ups[0])), recSame = plain(t) === plain(ups[0]);
  let energy = 0, n = 0; for (const c of us[0]) for (const x of c) { energy += x * x; n++; }
  const silent = energy === 0, ok = near[0] <= noise && fnear <= fnoise && recSame && recStable && !silent;
  if (!recStable) recFail++;
  const tag = !ok ? 'DIFF' : near[0] === 0 && fnear === 0 ? 'exact' : 'in-noise';
  if (!ok) fail++; else { if (tag === 'exact') exact++; else noisy++; totalSamples += n; recSteps += t.rec.length; maxNoise = Math.max(maxNoise, near[0]); }
  let firstRec = ''; if (!recSame) { const a = JSON.parse(plain(ups[0])), b = JSON.parse(plain(t)); const i = a.findIndex((r, j) => J(r) !== J(b[j])); firstRec = ` first record differing #${i}: ${J(a[i])} vs ${J(b[i])}`; }
  if (process.env.DEBUG_AUDIO) for (const r of t.rec) if (/throw|src|listener|buffer|analyser/.test(r[0])) console.log(k, J(r));
  console.log(tag.padEnd(9) + k.padEnd(9), `${n} samples, rms ${Math.sqrt(energy / n).toFixed(4)}; to nearest upstream run ${near[1]} differ (max ${near[0].toExponential(2)}), upstream noise here ${own.toExponential(2)}, allowed ${noise.toExponential(2)}; fft max ${fnear} (noise ${fnoise}); ${t.rec.length} records${recSame ? '' : ' DIFFER' + firstRec}${recStable ? '' : ' (upstream records unstable)'}${silent ? ' (SILENT)' : ''}`);
}
const strip = (l) => l.filter((x) => !/Multiple instances of Three\.js/.test(x));
const logsSame = J(strip(logsBy.upstream)) === J(strip(logsBy.threelil));
if (!logsSame) { fail++; console.log('console differs:\n  upstream:', strip(logsBy.upstream).slice(0, 8), '\n  threelil:', strip(logsBy.threelil).slice(0, 8)); }
console.log(`${exact} scenes bit-identical, ${noisy} within upstream's own run-to-run noise (threelil max ${maxNoise.toExponential(2)}, upstream noise ${globalNoise.toExponential(2)}), ${fail} failures; ${totalSamples} samples, ${recSteps} records; console ${logsSame ? 'equal' : 'DIFFERS'} (${strip(logsBy.upstream).length} lines)`);
process.exit(fail ? 1 : 0);
