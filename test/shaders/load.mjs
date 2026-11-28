// Loads the shaders lane's internal test build (test/shaders/dist), rebuilding it first when it is missing or
// older than any LilScript source of the lane.
import { existsSync, statSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const out = resolve(root, 'test/shaders/dist/shaders-internal.js');

function newestSource() {
  let t = 0;
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.lil') || p.endsWith('.toml')) t = Math.max(t, statSync(p).mtimeMs); } };
  walk(resolve(root, 'src'));
  for (const f of ['test/shaders/entry.lil', 'test/shaders/lilscript.toml']) t = Math.max(t, statSync(resolve(root, f)).mtimeMs);
  return t;
}

export async function loadShadersInternal() {
  if (!existsSync(out) || statSync(out).mtimeMs < newestSource()) {
    execFileSync(process.execPath, [resolve(root, 'scripts/build.mjs'), '--project', 'test/shaders'], { stdio: 'inherit' });
  }
  return import(out);
}
