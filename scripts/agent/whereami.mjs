// Orientation for a round: branch and sync state, ledger counts, lane checkouts, compiler lock, dist size.
// Usage: node scripts/agent/whereami.mjs
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { gzipSync, brotliCompressSync } from 'node:zlib';

const root = resolve(new URL('../..', import.meta.url).pathname);
const sh = (c, cwd = root) => { try { return execSync(c, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const branch = sh('git rev-parse --abbrev-ref HEAD');
console.log(`checkout ${root} on ${branch}`);
const ab = sh('git rev-list --left-right --count HEAD...origin/main');
if (ab) { const [ahead, behind] = ab.split(/\s+/); console.log(`vs origin/main (last fetch): ${ahead} ahead, ${behind} behind`); }
const dirty = sh('git status --porcelain');
console.log(dirty ? `working tree: ${dirty.split('\n').length} changed paths` : 'working tree: clean');
console.log('recent:\n' + sh('git log --oneline -5').replace(/^/gm, '  '));

const status = readFileSync(resolve(root, 'PORT_STATUS.md'), 'utf8');
const rows = [...status.matchAll(/^\| (verified|converted|todo|total) \| (\d+) \| ([\d,]+) \|$/gm)];
console.log('ledger: ' + rows.map((m) => `${m[1]} ${m[2]} (${m[3]} B)`).join(', '));

const lanes = resolve(homedir(), 'threelil-lanes');
if (existsSync(lanes)) {
  for (const l of readdirSync(lanes)) {
    const d = resolve(lanes, l);
    const head = sh('git log --oneline -1', d), ch = sh('git status --porcelain', d);
    const ahead = sh('git rev-list --count origin/main..HEAD', d);
    console.log(`lane ${l.padEnd(10)} ${head.slice(0, 70)}${ahead && ahead !== '0' ? ` (+${ahead} unlanded)` : ''}${ch ? ` [${ch.split('\n').length} dirty]` : ''}`);
  }
}
const lock = resolve(tmpdir(), 'threelil-compiler.lock');
if (existsSync(lock)) {
  let pid = ''; try { pid = readFileSync(resolve(lock, 'pid'), 'utf8'); } catch {}
  console.log(`compiler lock held by pid ${pid || '?'} (${sh(`ps -o args= -p ${pid}`) || 'not running'})`);
} else console.log('compiler lock free');
const dist = resolve(root, 'dist/three.module.js');
if (existsSync(dist)) {
  const b = readFileSync(dist);
  console.log(`dist/three.module.js ${b.length} raw / ${gzipSync(b, { level: 9 }).length} gz / ${brotliCompressSync(b).length} br, built ${statSync(dist).mtime.toISOString()}`);
}
