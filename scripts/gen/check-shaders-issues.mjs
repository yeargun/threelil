// Re-checks the shaders lane's open compiler issues (docs/compiler-issues/shaders.md) on one or more compiler
// binaries: builds each minimal repro with the root lilscript.toml options (effort 16) through scripts/build.mjs
// (compiler lock), then tests the emitted JS. Prints one line per issue and binary: `fixed` or `open` + evidence.
//   node scripts/gen/check-shaders-issues.mjs [--issues 1,8] [compiler ...]
// Default binaries: ~/lilscript (what the port builds with) and the compiler lane's worktree if it exists.
// Issue 5 needs the slice app (scripts/gen/measure-shaders-slice.mjs); issue 2 is a port-side cleanup.
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('../..', import.meta.url).pathname);
const out = join(root, '.tmp/shaders-issues');
const binArgs = () => process.argv.slice(2).filter((a, i, all) => a !== '--issues' && all[i - 1] !== '--issues');
const bins = binArgs().length ? binArgs().map((b) => resolve(b)) : [
  join(homedir(), 'lilscript/target/release/lilscript'),
  join(homedir(), 'lilscript-lanes/threelil-compiler/target/release/lilscript'),
].filter(existsSync);

const toml = (entry) => readFileSync(join(root, 'lilscript.toml'), 'utf8').replace(/^public = "src\/three\.lil"$/m, `public = "${entry}"`);
const repros = {
  1: { title: 'strings with \\n/\\t emitted double-quoted',
    files: { 'app.lil': 'export string S = "#ifdef A\\n\\tx = 1;\\n#endif";\n' },
    check: (js) => /`#ifdef A\n\tx = 1;\n#endif`/.test(js) ? null : 'no template literal: ' + (/"#ifdef[^"]*"/.exec(js)?.[0] ?? js.slice(0, 80)) },
  3: { title: 'nested shape value imported from another module not pruned',
    files: {
      'm/nest.lil': 'shape E { data string v; data string w; }\nshape K { data E a; data E b; }\nexport K lib = K{ a: E{ v: "AAAAAAAAAAAAAAAAAAAA", w: "BBBBBBBBBBBBBBBBBBBB" }, b: E{ v: "CCCCCCCCCCCCCCCCCCCC", w: "DDDDDDDDDDDDDDDDDDDD" } };\n',
      'app.lil': 'import { lib } from "./m/nest.lil";\nextern JsValue console;\nconsole.log(lib.b.v.length);\n' },
    check: (js) => /AAAA|BBBB|DDDD/.test(js) ? `unread strings kept (${js.length} B)` : null },
  4: { title: 'inlined imported variadic binds rest to the bare argument (miscompile)',
    files: {
      'o/u.lil': 'extern JsValue console;\nexport void w(JsValue... rest) {\n  JsValue p = rest as JsValue;\n  console.log(p.shift(), p.length);\n}\nexport void v(JsValue... params) {\n  w(...params);\n}\n',
      'app.lil': 'import { w } from "./o/u.lil";\nw("x");\n' },
    check: (js, file) => { const r = spawnSync(process.execPath, [file], { encoding: 'utf8' });
      return r.status === 0 && r.stdout.trim() === 'x 0' ? null : 'throws: ' + (/TypeError[^\n]*/.exec(r.stderr)?.[0] ?? r.stdout.trim()); } },
  6: { title: '`bool` helper used only in conditions keeps `!!`',
    files: { 'app.lil': 'extern JsValue console;\nbool f(JsValue p) { return p.truthy() && (p.isColor.truthy() || p.isVector3.truthy()); }\nexport void g(JsValue a) {\n  if (f(a)) { console.log(1); }\n  if (f(a.b)) { console.log(2); }\n}\n' },
    check: (js) => js.includes('!!') ? `${js.split('!!').length - 1}× !!` : null },
  8: { title: 'string read from a shared constant printed once per reader in a kept value',
    files: {
      'm/nest.lil': 'shape T { data string x; data string y; }\nexport T tab = T{ x: "' + 'X'.repeat(40) + '", y: "' + 'Y'.repeat(40) + '" };\n'
        + 'shape E { data JsValue u; data string v; }\nshape K { data E a; data E b; data E c; }\n'
        + 'export K lib = K{ a: E{ u: object{ k: 1 }, v: tab.y }, b: E{ u: object{ k: 2 }, v: tab.x }, c: E{ u: object{ k: 3 }, v: tab.x } };\n',
      'app.lil': 'import { lib } from "./m/nest.lil";\nexport JsValue ua() { return lib.a.u; }\nexport string va() { return lib.a.v; }\n' },
    // Fixed when the 40-X string is printed at most once (0 if issue 3's pruning drops lib.b/lib.c).
    check: (js) => { const n = js.split('X'.repeat(40)).length - 1; return n > 1 ? `X string printed ${n}×` : null; } },
};
// --issues 1,8 limits the run to those repros; other arguments are compiler binaries.
const only = (() => { const i = process.argv.indexOf('--issues'); if (i < 0) return null;
  const v = process.argv.splice(i, 2)[1]; return new Set(v.split(',')); })();
if (only) for (const k of Object.keys(repros)) if (!only.has(k)) delete repros[k];

const rev = (bin) => { const r = spawnSync('git', ['-C', resolve(dirname(bin), '../..'), 'log', '-1', '--format=%h %cd', '--date=format:%H:%M'], { encoding: 'utf8' });
  const dirty = spawnSync('git', ['-C', resolve(dirname(bin), '../..'), 'status', '--short', '--', 'src'], { encoding: 'utf8' }).stdout.trim();
  return (r.stdout.trim() || '?') + (dirty ? ' +dirty src' : ''); };
let open = 0;
for (const bin of bins) {
  console.log(`${bin} (${rev(bin)})`);
  for (const [n, r] of Object.entries(repros)) {
    const dir = join(out, `${n}`);
    for (const [f, s] of Object.entries(r.files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); }
    writeFileSync(join(dir, 'lilscript.toml'), toml('app.lil'));
    const b = spawnSync(process.execPath, ['scripts/build.mjs', '--project', dir], { cwd: root, encoding: 'utf8', env: { ...process.env, LILSCRIPT_COMPILER: bin } });
    const js = b.status === 0 ? readdirSync(join(dir, 'dist')).filter((f) => f.endsWith('.js')).map((f) => join(dir, 'dist', f))[0] : null;
    const why = js ? r.check(readFileSync(js, 'utf8'), js) : 'build failed: ' + (b.stderr || b.stdout).trim().split('\n').pop();
    if (why) open++;
    console.log(`  issue ${n} ${why ? 'open ' : 'fixed'}  ${r.title}${why ? ' — ' + why : ''}`);
  }
}
process.exitCode = open ? 1 : 0;
