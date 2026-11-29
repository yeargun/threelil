// Microtask tick at which each async ObjectLoader path settles, upstream vs threelil (docs/design/loaders.md, round 19).
//   node scripts/loaders/async-ticks.mjs [path/to/three.module.js]   (default dist/three.module.js)
globalThis.HTMLImageElement = class HTMLImageElement {};
const U = await import('../../vendor/three/build/three.module.js');
const L = await import(process.argv[2] ? new URL(process.argv[2], 'file://' + process.cwd() + '/').href : '../../dist/three.module.js');
async function count(fn) {
  let n = 0, stop = false, out;
  const p = (async () => { try { out = ['ok', await fn()]; } catch (e) { out = ['err', e.message]; } })();
  // each counter step is one microtask
  const step = () => { if (!stop) { n++; Promise.resolve().then(step); } };
  Promise.resolve().then(step);
  await p; stop = true;
  return [n, out[0], typeof out[1] === 'object' ? out[1]?.constructor?.name ?? 'obj' : String(out[1]).slice(0, 60)];
}
function scene(T) {
  const s = new T.Scene();
  const t = new T.DataTexture(new Uint8Array(16), 2, 2); t.needsUpdate = true;
  const cube = new T.CubeTexture([0,1,2,3,4,5].map(() => new T.DataTexture(new Uint8Array(4), 1, 1)));
  s.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map: t, envMap: cube })));
  return s.toJSON();
}
async function run(T) {
  const res = [];
  const img = new HTMLImageElement();
  T.ImageLoader.prototype.loadAsync = function () { return Promise.resolve(img); };
  T.FileLoader.prototype.loadAsync = function (url) {
    if (url.includes('bad')) return Promise.resolve('{nope');
    if (url.includes('geo')) return Promise.resolve(JSON.stringify({ metadata: { type: 'Geometry' } }));
    if (url.includes('rej')) return Promise.reject(new Error('net'));
    return Promise.resolve(JSON.stringify(scene(U)));
  };
  const json = scene(U);
  const urlJson = JSON.parse(JSON.stringify(json)); urlJson.images = [{ uuid: 'u1', url: 'a.png' }, { uuid: 'u2', url: ['a.png', 'b.png', 'data:x'] }];
  for (const [name, fn] of [
    ['parseAsync data', () => new T.ObjectLoader().parseAsync(json)],
    ['parseAsync url', () => new T.ObjectLoader().parseAsync(urlJson)],
    ['parseAsync empty', () => new T.ObjectLoader().parseAsync({ object: { type: 'Group', uuid: 'g' } })],
    ['parseAsync throw', () => new T.ObjectLoader().parseAsync({ object: { type: 'Mesh', uuid: 'm', geometry: 'x' }, images: 5 })],
    ['parseImagesAsync', () => new T.ObjectLoader().parseImagesAsync(urlJson.images)],
    ['parseImagesAsync bad', () => new T.ObjectLoader().parseImagesAsync([{ uuid: 'z', url: [null] }])],
    ['loadAsync ok', () => new T.ObjectLoader().loadAsync('s.json')],
    ['loadAsync bad', () => new T.ObjectLoader().loadAsync('bad.json')],
    ['loadAsync geo', () => new T.ObjectLoader().loadAsync('geo.json')],
    ['loadAsync rej', () => new T.ObjectLoader().loadAsync('rej.json')],
  ]) res.push([name, ...(await count(fn))]);
  return res;
}
const a = await run(U), b = await run(L);
let same = 0;
for (let i = 0; i < a.length; i++) { const eq = JSON.stringify(a[i]) === JSON.stringify(b[i]); same += eq; console.log(eq ? 'same' : 'DIFF', JSON.stringify(a[i]), eq ? '' : JSON.stringify(b[i])); }
console.log(`${same}/${a.length} equal`);
