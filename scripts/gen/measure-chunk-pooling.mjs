// Shaders lane round 8: JS simulation of pooling repeated GLSL line runs of ShaderChunk into shared consts.
// node scripts/gen/measure-chunk-pooling.mjs vendor/three/build/three.module.js <minRunChars> <maxFragments>
// Prints raw / gzip -9 / brotli q11 for the table as double-quoted (dq) and template-literal (tl) strings.
import zlib from 'node:zlib';
const { ShaderChunk } = await import(new URL(process.argv[2], `file://${process.cwd()}/`).href);
const keys = Object.keys(ShaderChunk);
const vals = keys.map(k => ShaderChunk[k]);
const br = s => zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } }).length;
const gz = s => zlib.gzipSync(Buffer.from(s), { level: 9 }).length;
const q = s => JSON.stringify(s);
const tl = s => '`' + s.replace(/[`\\]|\$\{/g, m => '\\' + m) + '`';
function emit(pieces, frags, quote) {
  // pieces: per chunk array of (string | fragIndex)
  let out = '';
  frags.forEach((f, i) => { out += `var f${i}=${f.map(p => typeof p === 'number' ? 'f' + p : quote(p)).join('+')};`; });
  out += 'var T={' + keys.map((k, i) => k + ':' + pieces[i].map(p => typeof p === 'number' ? 'f' + p : quote(p)).join('+')).join(',') + '};';
  return out;
}
function measure(name, pieces, frags) {
  for (const [qn, quote] of [['dq', q], ['tl', tl]]) {
    const s = emit(pieces, frags, quote);
    console.log(name.padEnd(28), qn, s.length, gz(s), br(s));
  }
}
measure('baseline', vals.map(v => [v]), []);
// line-run pooling: split into lines (keep '\n' joins), find repeated runs of >=2 lines
const minLen = +(process.argv[3] || 40), maxFr = +(process.argv[4] || 400);
let docs = vals.map(v => v.split('\n'));
// pieces represented as arrays of tokens: string lines or {f:i}
let seqs = docs.map(lines => lines.map(l => l));
const frags = [];
for (let iter = 0; iter < maxFr; iter++) {
  const counts = new Map();
  for (const s of seqs) {
    for (let i = 0; i < s.length; i++) for (let n = 1; n <= 30 && i + n <= s.length; n++) {
      const run = s.slice(i, i + n);
      const key = JSON.stringify(run);
      const e = counts.get(key); if (e) { if (e.last !== s || e.pos <= i - n) { e.c++; e.last = s; e.pos = i; } } else counts.set(key, { c: 1, run, last: s, pos: i });
    }
  }
  let best = null, bestGain = 0;
  for (const [, e] of counts) {
    if (e.c < 2) continue;
    const len = e.run.reduce((a, t) => a + (typeof t === 'string' ? q(t).length - 2 : 3), 0) + e.run.length;
    const gain = (e.c - 1) * len - e.c * 8 - 12;
    if (len >= minLen && gain > bestGain) { bestGain = gain; best = e.run; }
  }
  if (!best) break;
  const id = frags.length; frags.push(best);
  const tok = { f: id };
  seqs = seqs.map(s => { const o = []; for (let i = 0; i < s.length;) { if (i + best.length <= s.length && JSON.stringify(s.slice(i, i + best.length)) === JSON.stringify(best)) { o.push(tok); i += best.length; } else o.push(s[i++]); } return o; });
}
// convert seq (lines/frag tokens joined by '\n') into pieces
function toPieces(seq) {
  const out = []; let buf = null;
  seq.forEach((t, i) => {
    const sep = i < seq.length - 1 ? '\n' : '';
    if (typeof t === 'string') { buf = (buf ?? '') + t + sep; }
    else { if (buf !== null) out.push(buf); out.push(t.f); buf = sep || null; }
  });
  if (buf !== null) out.push(buf);
  return out.length ? out : [''];
}
const fragPieces = frags.map(toPieces);
const pieces = seqs.map(toPieces);
// verify
const ev = new Function(emit(pieces, fragPieces, q) + 'return T;')();
for (const k of keys) if (ev[k] !== ShaderChunk[k]) throw new Error('mismatch ' + k);
measure(`pooled min${minLen} n${frags.length}`, pieces, fragPieces);
