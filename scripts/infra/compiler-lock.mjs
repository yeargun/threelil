// The machine-wide compiler lock shared with scripts/build.mjs ($TMPDIR/threelil-compiler.lock): one LilScript
// compiler job at a time across every worktree. withCompilerLock(fn) waits for the lock, runs fn, releases it.
import { mkdirSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

const lock = resolve(tmpdir(), 'threelil-compiler.lock');
const pause = new Int32Array(new SharedArrayBuffer(4));

export function withCompilerLock(fn) {
  const t0 = performance.now();
  for (;;) {
    try { mkdirSync(lock); writeFileSync(resolve(lock, 'pid'), String(process.pid)); break; } catch {
      let owner = 0;
      try { owner = Number(readFileSync(resolve(lock, 'pid'), 'utf8')); } catch {}
      let alive = false;
      try { if (owner) { process.kill(owner, 0); alive = true; } } catch {}
      if (owner && !alive) { rmSync(lock, { recursive: true, force: true }); continue; }
      if (!owner) { try { if (Date.now() - statSync(lock).mtimeMs > 10000) rmSync(lock, { recursive: true, force: true }); } catch {} }
      Atomics.wait(pause, 0, 0, 250);
    }
  }
  const waited = performance.now() - t0;
  try { return fn(waited); } finally { rmSync(lock, { recursive: true, force: true }); }
}
