// Regenerates PORT_STATUS.md: every upstream file reachable from src/Three.js (phase 1),
// its bytes, status and evidence. Statuses and evidence already in the ledger are kept.
// Also writes test/upstream-exports.json (export names per upstream file) for the test redirect.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('..', import.meta.url).pathname);
const up = join(root, 'vendor/three');
const ledger = join(root, 'PORT_STATUS.md');

function graph(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*['"](\.[^'"]+)['"]/g)) {
      stack.push(resolve(dirname(f), m[1] ?? m[2]));
    }
  }
  return [...seen].map((f) => relative(up, f)).sort();
}

const phase1 = graph(join(up, 'src/Three.js'));
const old = new Map();
if (existsSync(ledger)) {
  for (const line of readFileSync(ledger, 'utf8').split('\n')) {
    const m = line.match(/^\| `([^`]+)` \| [\d,]+ \| (\w+) \| (.*) \|$/);
    if (m) old.set(m[1], { status: m[2], evidence: m[3] });
  }
}
const exportsMap = {};
for (const f of phase1) exportsMap[f] = Object.keys(await import(pathToFileURL(join(up, f)).href)).sort();
writeFileSync(join(root, 'test/upstream-exports.json'), JSON.stringify(exportsMap, null, 1) + '\n');

const rows = phase1.map((f) => {
  const bytes = readFileSync(join(up, f)).length;
  const o = old.get(f) ?? { status: 'todo', evidence: '' };
  return { f, bytes, ...o };
});
const total = rows.reduce((a, r) => a + r.bytes, 0);
const by = (s) => rows.filter((r) => r.status === s);
const sum = (rs) => rs.reduce((a, r) => a + r.bytes, 0).toLocaleString('en-US');
const fmt = (n) => n.toLocaleString('en-US');
const out = `# threelil port status

Upstream: \`three@0.187.0\` (\`mrdoob/three.js\` tag \`r187\`), \`vendor/three\`.
Phase 1 = every file reachable from \`src/Three.js\` (what \`build/three.module.js\` bundles).
Regenerate with \`npm run status\`; statuses and evidence below are kept across runs.

Statuses: \`todo\` (upstream JS), \`converted\` (LilScript, upstream tests redirected and green),
\`verified\` (converted + differential tests + rendering suite).

| Phase 1 | Files | Bytes |
| --- | ---: | ---: |
| verified | ${by('verified').length} | ${sum(by('verified'))} |
| converted | ${by('converted').length} | ${sum(by('converted'))} |
| todo | ${by('todo').length} | ${sum(by('todo'))} |
| total | ${rows.length} | ${fmt(total)} |

| Upstream file | Source bytes | Status | Evidence |
| --- | ---: | --- | --- |
${rows.map((r) => `| \`${r.f}\` | ${fmt(r.bytes)} | ${r.status} | ${r.evidence} |`).join('\n')}
`;
writeFileSync(ledger, out);
console.log(`phase 1: ${rows.length} files, ${fmt(total)} bytes; converted ${by('converted').length}, verified ${by('verified').length}`);
