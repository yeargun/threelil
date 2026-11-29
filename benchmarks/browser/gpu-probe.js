// Injected before any page script by benchmarks/browser/run-gpu.mjs (evaluateOnNewDocument), identical for both
// sides and for scenes and example apps alike: the page's own requestAnimationFrame loop is what gets measured.
//
// Per displayed frame (callbacks grouped by rAF timestamp):
//   cpuMs   time spent in the page's rAF callbacks (scene update + renderer.render, or whatever the app does)
//   gpuMs   the same callbacks plus a 1-pixel readPixels on every WebGL context the page created, which waits until
//           the GPU has finished the frame (Chrome's gl.finish returns without waiting)
//   interval rAF timestamp delta, from which displayed fps and p95 frame interval come
// Phases: `warm` frames discarded, `fps` frames without readPixels (cpuMs, fps, p95), `gpu` frames with readPixels
// (gpuMs). firstFrameMs = performance.now() (navigation start = 0) after the first callback that drew, synced with
// readPixels. Result in window.__gpu.
(cfg) => {
  const contexts = [];
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    const c = getContext.call(this, type, attrs);
    if (c && /^(webgl2?|experimental-webgl)$/.test(type) && !contexts.includes(c)) contexts.push(c);
    return c;
  };
  const px = new Uint8Array(4);
  const sync = () => { for (const gl of contexts) if (!gl.isContextLost()) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  const cpu = [], gpu = [], intervals = [];
  let frame = -1, lastTs = -1, cur = 0, firstFrameMs = null, fpsStart = 0, fpsEnd = 0;
  const total = cfg.warm + cfg.fps + cfg.gpu;
  const close = () => {
    // close the frame that just ended (index `frame`)
    if (frame >= cfg.warm && frame < cfg.warm + cfg.fps) cpu.push(cur);
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((ts) => {
    if (ts !== lastTs) {
      close();
      if (lastTs >= 0 && frame >= cfg.warm && frame < cfg.warm + cfg.fps) intervals.push(ts - lastTs);
      frame++; lastTs = ts; cur = 0;
      if (frame === cfg.warm) fpsStart = ts;
      if (frame === cfg.warm + cfg.fps) fpsEnd = ts;
    }
    const gpuPhase = frame >= cfg.warm + cfg.fps && frame < total;
    const a = performance.now();
    cb(ts);
    const b = performance.now();
    cur += b - a;
    if (firstFrameMs === null && contexts.length) { sync(); firstFrameMs = performance.now(); }
    if (gpuPhase) { sync(); gpu.push(performance.now() - a); }
    if (frame === total - 1 && !window.__gpu) {
      const gl = contexts[0];
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      window.__gpu = {
        cpu, gpu, intervals, firstFrameMs, fpsSpanMs: fpsEnd - fpsStart, fpsFrames: cfg.fps,
        gpuString: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
        canvas: gl ? `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}` : null, antialias: gl ? !!gl.getContextAttributes().antialias : null,
        dpr: devicePixelRatio, isolated: self.crossOriginIsolated, contexts: contexts.length, info: window.__sceneInfo ? window.__sceneInfo() : null,
      };
    }
  });
}
