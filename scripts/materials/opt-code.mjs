// Load-independent speed evidence (materials lane, round 10). For one benchmark workload, prints the size of
// V8's final optimized (Turbofan) code for the workload's batch loop and how many module-context loads and
// TDZ hole checks it contains, for upstream's shipped build, threelil's dist and a measurement copy of dist
// whose top-level `let` lists are rewritten to `const` runs (bindings never reassigned) and `var` (the rest),
// which is what compiler issue 4 asks the emitter to do. The copy is written to .tmp/ and never delivered.
//
//   node scripts/materials/opt-code.mjs <suite> "<workload>" [--fn <method>]
// --fn reports that method's own optimized code instead, with inlining off (V8 inlines differently per build).
//
// Timing on this shared Mac swings 0.7x-1.6x between back-to-back runs at load 100+; the optimized code does not.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as acorn from 'acorn';

const root = resolve(new URL('../..', import.meta.url).pathname);
const args = process.argv.slice(2);

if (process.env.OPT_CHILD) {
  // Child: rename the workload's batch closure to `hotLoop` so --print-opt-code-filter can find it, then run it hot.
  const [mod, suite, name] = args;
  const T = await import(mod);
  const { workloads } = await import(resolve(root, `benchmarks/${suite}.workloads.mjs`));
  const src = workloads[name].toString()
    .replace(/return \(\) => \{/, 'return function hotLoop() {')
    .replace(/^\(T\) => \(\) => \{/, '(T) => function hotLoop() {');
  const f = (0, eval)(`(${src})`)(T);
  for (let i = 0; i < 600; i++) f();
  process.exit(0);
}

const fi = args.indexOf('--fn');
const fn = fi >= 0 ? args[fi + 1] : null;
const [suite, name] = args.filter((a, i) => !a.startsWith('--') && (fi < 0 || i !== fi + 1));

function constCopy(src) {
  const s = readFileSync(src, 'utf8');
  const ast = acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
  const top = new Set();
  for (const n of ast.body) if (n.type === 'VariableDeclaration' && n.kind === 'let') for (const d of n.declarations) if (d.id.type === 'Identifier') top.add(d.id.name);
  const reassigned = new Set();
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    const id = n.type === 'AssignmentExpression' && n.left.type === 'Identifier' ? n.left.name : n.type === 'UpdateExpression' && n.argument.type === 'Identifier' ? n.argument.name : null;
    if (id && top.has(id)) reassigned.add(id); // ignores shadowing: errs toward `var`
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
  })(ast);
  let out = '', pos = 0;
  for (const n of ast.body) {
    if (n.type !== 'VariableDeclaration' || n.kind !== 'let') continue;
    out += s.slice(pos, n.start);
    const groups = [];
    for (const d of n.declarations) {
      const k = d.id.type === 'Identifier' && d.init && !reassigned.has(d.id.name) ? 'const' : 'var';
      const g = groups.at(-1);
      if (g && g.k === k) g.d.push(s.slice(d.start, d.end)); else groups.push({ k, d: [s.slice(d.start, d.end)] });
    }
    out += groups.map((g) => `${g.k} ${g.d.join(',')};`).join('');
    pos = n.end; if (s[pos] === ';') pos++;
  }
  return out + s.slice(pos);
}

mkdirSync(resolve(root, '.tmp'), { recursive: true });
const constPath = resolve(root, '.tmp/dist-const.js');
writeFileSync(constPath, constCopy(resolve(root, 'dist/three.module.js')));

const builds = { upstream: resolve(root, 'vendor/three/build/three.module.js'), threelil: resolve(root, 'dist/three.module.js'), 'threelil const': constPath };
const row = [];
for (const [label, mod] of Object.entries(builds)) {
  const flags = ['--print-opt-code', `--print-opt-code-filter=${fn ?? 'hotLoop'}`];
  if (fn) flags.push('--max-inlined-bytecode-size=0');
  const txt = execFileSync(process.execPath, [...flags, new URL(import.meta.url).pathname, mod, suite, name],
    { env: { ...process.env, OPT_CHILD: '1' }, encoding: 'utf8', maxBuffer: 1 << 28 });
  const last = txt.split('--- Optimized code ---').at(-1);
  const size = +(last.match(/Instructions \(size = (\d+)\)/)?.[1] ?? NaN);
  // ModuleContext loads and compares against the_hole (root register x26 + 440 on arm64 Node 26).
  const ctx = (last.match(/ModuleContext/g) ?? []).length;
  const hole = (last.match(/x26, #440\]/g) ?? []).length;
  row.push(`${label} ${size} B ctx ${ctx} hole ${hole}`);
}
console.log(`${name.padEnd(30)} ${row.join(' | ')}`);
