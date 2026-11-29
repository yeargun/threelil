// Leave-one-out brotli cost of each geometry-lane group, in context: br(whole bundle) - br(bundle with the group's
// bytes cut out), threelil and upstream (Rolldown + Oxc on the converted boundary) side by side. Unlike
// size-breakdown's per-group numbers (each group compressed alone), this charges a group only for what the rest of
// its own bundle doesn't already predict. Uses the existing source-mapped build (.tmp/size-breakdown/lil, made by
// scripts/infra/size-breakdown.mjs) and .tmp/original-src/converted-entry.js; runs no compiler.
//   node scripts/agent/marginal.mjs [--shifts N] [--json out.json]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { SourceMapConsumer } from 'source-map-js';

const root = resolve(new URL('../..', import.meta.url).pathname);
const lilJs = join(root, '.tmp/size-breakdown/lil/dist/three.module.js');
const tree = join(root, '.tmp/original-src');

// Upstream file -> group (the threelil .lil file that holds it).
const G = {};
const put = (g, ...fs) => fs.forEach((f) => (G[f] = g));
put('Earcut', 'src/extras/Earcut.js', 'src/extras/lib/earcut.js');
for (const n of ['ShapeUtils', 'DataUtils', 'ImageUtils', 'TextureUtils', 'Controls']) put(n, `src/extras/${n}.js`);
put('Curve', 'src/extras/core/Curve.js');
put('Interpolations', 'src/extras/core/Interpolations.js');
put('Paths', ...['CurvePath', 'Path', 'Shape', 'ShapePath'].map((n) => `src/extras/core/${n}.js`));
put('Curves', ...['ArcCurve', 'CatmullRomCurve3', 'CubicBezierCurve', 'CubicBezierCurve3', 'Curves', 'EllipseCurve', 'LineCurve',
  'LineCurve3', 'QuadraticBezierCurve', 'QuadraticBezierCurve3', 'SplineCurve'].map((n) => `src/extras/curves/${n}.js`));
const geo = (g, ...ns) => put(g, ...ns.map((n) => `src/geometries/${n}Geometry.js`));
geo('Primitives', 'Box', 'Plane', 'Sphere');
geo('Radial', 'Circle', 'Cone', 'Cylinder', 'Ring', 'Torus', 'TorusKnot');
geo('Polyhedra', 'Polyhedron', 'Dodecahedron', 'Icosahedron', 'Octahedron', 'Tetrahedron');
geo('Profiles', 'Capsule', 'Lathe');
geo('Shapes', 'Shape', 'Extrude');
geo('Derived', 'Edges', 'Tube', 'Wireframe');
put('Primitives', 'src/geometries/Geometries.js');
put('Helpers', ...['Arrow', 'Axes', 'Box3', 'Box', 'Grid', 'Plane', 'PolarGrid', 'Skeleton'].map((n) => `src/helpers/${n}Helper.js`));
put('LightHelpers', ...['Camera', 'DirectionalLight', 'HemisphereLight', 'PointLight', 'SpotLight'].map((n) => `src/helpers/${n}Helper.js`));
// threelil: the .lil file name is the group (src/extras/statics.lil and others outside the slice return null).
const lilGroup = (f) => { const m = /^src\/(?:extras|geometries|helpers)\/(?:core\/|curves\/)?(\w+)\.js$/.exec(f); return m && m[1] !== 'PMREMGenerator' && m[1] !== 'statics' ? m[1] : null; };

// Ordered pieces [owner, text]; a segment runs to the next one; sourceless segments are loose (owner decided later).
function pieces({ code, map, dir }, normalize) {
  const lines = code.split('\n'), out = [], byLine = lines.map(() => []);
  const c = new SourceMapConsumer(typeof map === 'string' ? JSON.parse(map) : map);
  c.eachMapping((m) => { if (m.generatedLine <= lines.length) byLine[m.generatedLine - 1].push(m); }, null, SourceMapConsumer.GENERATED_ORDER);
  let cur = { owner: '(unmapped)', text: '' }, last = null;
  const flush = () => { if (cur.text) out.push(cur); };
  lines.forEach((line, i) => {
    const segs = byLine[i].sort((a, b) => a.generatedColumn - b.generatedColumn);
    cur.text += line.slice(0, segs.length ? segs[0].generatedColumn : line.length);
    segs.forEach((m, j) => {
      const end = j + 1 < segs.length ? segs[j + 1].generatedColumn : line.length;
      const owner = m.source ? (last = normalize(m.source, dir)) : null;
      if (owner !== cur.owner || owner === null) { flush(); cur = { owner, prev: last, text: '' }; }
      cur.text += line.slice(m.generatedColumn, end);
    });
    if (i < lines.length - 1) cur.text += '\n';
  });
  flush();
  return out;
}
const lilSources = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name);
  if (e.isDirectory()) walk(f); else if (f.endsWith('.lil')) lilSources.push([relative(root, f).replace(/\.lil$/, '.js'), readFileSync(f, 'utf8')]); } })(join(root, 'src'));
const word = (src, w) => new RegExp(`(^|[^\\w$])${w.replace(/[$]/g, '\\$')}([^\\w$]|$)`).test(src);
// Same placement rules as size-breakdown: string tables to the .lil file holding their keys, the rest to the
// preceding mapped file.
function tableOwner(frag) {
  const t = /^[,;]?[\w$]+=[\w$]+\("([^"\\]{2,200})/.exec(frag);
  let keys = t?.[1].split('|').slice(0, 3);
  if (t && !t[1].includes('|') && /^\d/.test(t[1])) {
    let prev = '';
    keys = t[1].split('~').slice(0, 3).map((k) => { const m = /^(\d+)(.*)$/.exec(k); return prev = m ? prev.slice(0, +m[1]) + m[2] : k; });
  }
  keys = keys?.filter((k) => /^[\w$]+$/.test(k));
  const owner = keys?.length ? lilSources.filter(([, src]) => keys.every((k) => word(src, k))) : [];
  return owner.length === 1 ? owner[0][0] : null;
}
const resolveLoose = (ps, table) => ps.map((p) => p.owner !== null ? p : { owner: (table && tableOwner(p.text)) || p.prev || '(unmapped)', text: p.text });

const br1 = (s) => brotliCompressSync(Buffer.from(s), { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: s.length } }).length;
// --shifts N: Brotli as the mean over N byte offsets (a `/*x…*/` prefix of 0, 1, 3, 7, … bytes). A single-shot
// brotli-11 delta on this bundle swings by about ±170 B with the alignment alone (round 22: one edit measured
// -195 … +153 across 8 offsets), so per-group numbers below ~200 B need the mean.
const si = process.argv.indexOf('--shifts'), shifts = si > 0 ? +process.argv[si + 1] : 1;
const pads = [0, 1, 3, 7, 13, 29, 61, 127, 251, 509].slice(0, shifts);
const br = (s) => Math.round(pads.reduce((a, p) => a + br1((p ? '/*' + 'x'.repeat(p) + '*/' : '') + s), 0) / pads.length);
const gz = (s) => gzipSync(Buffer.from(s), { level: 9 }).length;

const lil = { code: readFileSync(lilJs, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, ''), map: JSON.parse(readFileSync(lilJs + '.map', 'utf8')), dir: join(root, '.tmp/size-breakdown/lil/dist') };
const { rolldown } = await import('rolldown');
const bundle = await rolldown({ input: join(tree, 'converted-entry.js'), logLevel: 'silent' });
const { output } = await bundle.generate({ format: 'es', minify: true, codeSplitting: false, sourcemap: true });
const up = { code: output[0].code.replace(/\n?\/\/# sourceMappingURL=.*\s*$/, ''), map: output[0].map, dir: tree };

const lilP = resolveLoose(pieces(lil, (p) => relative(root, resolve(root, 'src', p)).replace(/\.lil$/, '.js')), true).map((p) => ({ g: lilGroup(p.owner), text: p.text }));
const upP = resolveLoose(pieces(up, (p) => { const i = p.indexOf('original-src/'); return p.slice(i + 13); }), false).map((p) => ({ g: G[p.owner] ?? null, text: p.text }));

function measure(ps) {
  const all = ps.map((p) => p.text).join('');
  const base = { raw: all.length, gz: gz(all), br: br(all) };
  const groups = [...new Set(ps.map((p) => p.g).filter(Boolean))];
  const cut = (keep) => { const s = ps.filter(keep).map((p) => p.text).join(''); return { raw: base.raw - s.length, gz: base.gz - gz(s), br: base.br - br(s) }; };
  const res = { base, slice: cut((p) => !p.g) };
  for (const g of groups) res[g] = cut((p) => p.g !== g);
  return res;
}
const L = measure(lilP), U = measure(upP);
const rows = Object.keys({ ...L, ...U }).filter((k) => k !== 'base');
const n = (v, w = 7) => String(v ?? '-').padStart(w);
console.log(`bundles: threelil ${L.base.raw}/${L.base.gz}/${L.base.br}, upstream ${U.base.raw}/${U.base.gz}/${U.base.br}`);
console.log('group           marginal raw (ours  up   d) |  gz (ours  up   d) |  br (ours  up   d)');
const out = {};
for (const k of rows.sort((a, b) => ((L[b]?.br ?? 0) - (U[b]?.br ?? 0)) - ((L[a]?.br ?? 0) - (U[a]?.br ?? 0)))) {
  const l = L[k] ?? {}, u = U[k] ?? {};
  out[k] = { threelil: l, upstream: u };
  console.log(`${k.padEnd(15)} ${n(l.raw)} ${n(u.raw)} ${n(l.raw - u.raw, 6)} | ${n(l.gz, 6)} ${n(u.gz, 6)} ${n(l.gz - u.gz, 6)} | ${n(l.br, 6)} ${n(u.br, 6)} ${n(l.br - u.br, 6)}`);
}
const sumG = (S) => rows.filter((k) => k !== 'slice').reduce((a, k) => a + (S[k]?.br ?? 0), 0);
console.log(`sum of group marginals br: ours ${sumG(L)}, upstream ${sumG(U)} (slice as one: ${L.slice.br} / ${U.slice.br})`);
const j = process.argv.indexOf('--json');
if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify({ bundles: { threelil: L.base, upstream: U.base }, groups: out }, null, 1));
