// Builds the public package (dist/three.module.js) with the LilScript compiler.
// `--dev` skips the candidate search (fast, for iterating); the published build is the default.
// A machine-wide lock keeps one compiler job at a time, so parallel agents can call this freely.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { parse } from 'acorn';

const root = resolve(new URL('..', import.meta.url).pathname);
const compiler = process.env.LILSCRIPT_COMPILER ?? resolve(homedir(), 'lilscript/target/release/lilscript');
const dev = process.argv.includes('--dev');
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
  const r = spawnSync(compiler, args, { cwd: root, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 });
  status = r.status ?? 1;
  // Development mode warns that search-only tactics are off; everything else is shown.
  const err = (r.stderr ?? '').split('\n').filter((l) => !(dev && /^warning: javascript: `policy\.tactics/.test(l))).join('\n').trim();
  if (err) console.error(err);
} finally { rmSync(lock, { recursive: true, force: true }); }
// Stopgap for compiler issue 4 (docs/compiler-issues.md): top-level `let` lists -> `var`. Same bytes; V8 calls
// module helpers through `var` bindings faster (Vector3.applyMatrix4/normalize 1.70 -> 1.03 vs upstream, round 3).
// Safe because nothing in the module reads a binding before its initializer runs (no TDZ is relied on).
let rewritten = 0;
if (!status) {
  const out = resolve(root, 'dist/three.module.js');
  let code = readFileSync(out, 'utf8');
  const starts = [];
  for (const n of parse(code, { ecmaVersion: 'latest', sourceType: 'module' }).body) {
    const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (d?.type === 'VariableDeclaration' && d.kind === 'let') starts.push(d.start);
  }
  for (const p of starts.reverse()) code = code.slice(0, p) + 'var' + code.slice(p + 3);
  writeFileSync(out, code);
  rewritten = starts.length;
}
console.log(`${status ? 'FAILED' : 'built'} dist/three.module.js${dev ? ' (dev)' : ''}${rewritten ? ` (${rewritten} top-level let -> var)` : ''} in ${((performance.now() - t0 - waited) / 1000).toFixed(2)} s${waited > 500 ? ` (waited ${(waited / 1000).toFixed(1)} s for the compiler lock)` : ''}`);
process.exit(status);
