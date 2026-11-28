// Runs every test/differential/*.diff.mjs (upstream vs threelil, bit-exact).
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
const dir = resolve(new URL('../test/differential', import.meta.url).pathname);
for (const f of readdirSync(dir).filter((f) => f.endsWith('.diff.mjs')).sort()) {
  execFileSync(process.execPath, [join(dir, f)], { stdio: 'inherit' });
}
