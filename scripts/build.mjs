// Builds the public package (dist/three.module.js) with the LilScript compiler.
// `--dev` skips the candidate search (fast, for iterating); the published build is the default.
// A machine-wide lock keeps one compiler job at a time, so parallel agents can call this freely.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { compileMangled, prepareMangledBuild } from './infra/mangled-build.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const compiler = process.env.LILSCRIPT_COMPILER ?? resolve(homedir(), 'lilscript/target/release/lilscript');
const dev = process.argv.includes('--dev');
// `--project <dir>` builds another lilscript.toml (e.g. test/webgl, the webgl lane's internal test build).
const pi = process.argv.indexOf('--project');
const project = pi > 0 ? resolve(root, process.argv[pi + 1]) : root;
if (!dev && (project === root || process.argv.includes('--mangled'))) {
  const { binary } = prepareMangledBuild(root);
  const { seconds, waited } = compileMangled(project, binary, {
    entry: join(project, 'src/three.lil'), config: join(project, 'lilscript.toml'),
    directory: join(project, 'dist'), filename: 'three.module.js',
  });
  console.log(`built ${project === root ? 'dist/three.module.js' : project.slice(root.length + 1) + '/dist'} in ${seconds.toFixed(2)} s${waited > 500 ? ` (waited ${(waited / 1000).toFixed(1)} s for the compiler lock)` : ''}`);
  process.exit(0);
}
const lock = resolve(tmpdir(), 'threelil-compiler.lock');
const pause = new Int32Array(new SharedArrayBuffer(4));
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
let status = 1;
try {
  const args = ['--target', 'js-module', '--out-dir', 'dist', ...(dev ? ['--mode', 'development'] : [])];
  const r = spawnSync(compiler, args, { cwd: project, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 });
  status = r.status ?? 1;
  // Development mode warns that search-only tactics are off; everything else is shown.
  const err = (r.stderr ?? '').split('\n').filter((l) => !(dev && /^warning: javascript: `policy\.tactics/.test(l))).join('\n').trim();
  if (err) console.error(err);
} finally { rmSync(lock, { recursive: true, force: true }); }
console.log(`${status ? 'FAILED' : 'built'} ${project === root ? 'dist/three.module.js' : project.slice(root.length + 1) + '/dist'}${dev ? ' (dev)' : ''} in ${((performance.now() - t0 - waited) / 1000).toFixed(2)} s${waited > 500 ? ` (waited ${(waited / 1000).toFixed(1)} s for the compiler lock)` : ''}`);
process.exit(status);
