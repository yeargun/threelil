// Loads the shaders lane's test builds (test/shaders/dist: internal modules; test/shaders/closed/dist: the
// closed-world app), rebuilding one first when it is missing or older than any LilScript source.
import { existsSync, statSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);

function newestSource(project) {
  let t = 0;
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.lil') || p.endsWith('.toml')) t = Math.max(t, statSync(p).mtimeMs); } };
  walk(resolve(root, 'src'));
  for (const f of ['entry.lil', 'lilscript.toml']) t = Math.max(t, statSync(resolve(root, project, f)).mtimeMs);
  return t;
}

async function load(project, file) {
  const out = resolve(root, project, 'dist', file);
  if (!existsSync(out) || statSync(out).mtimeMs < newestSource(project)) {
    execFileSync(process.execPath, [resolve(root, 'scripts/build.mjs'), '--project', project], { stdio: 'inherit' });
  }
  return import(out);
}
export const loadShadersInternal = () => load('test/shaders', 'shaders-internal.js');
export const loadShadersClosed = () => load('test/shaders/closed', 'shaders-closed.js');
