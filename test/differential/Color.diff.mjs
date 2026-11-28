import { differential, assertSame } from './harness.mjs';
import { shape, captureConsole } from './class-shape.mjs';
import * as upC from '../../vendor/three/src/math/Color.js';
import * as upCM from '../../vendor/three/src/math/ColorManagement.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as upU from '../../vendor/three/src/utils.js';
import * as lil from '../../dist/three.module.js';

const UL = { C: upC.Color, CM: upCM.ColorManagement, V3: upV.Vector3, setConsoleFunction: upU.setConsoleFunction };
const LL = { C: lil.Color, CM: lil.ColorManagement, V3: lil.Vector3, setConsoleFunction: lil.setConsoleFunction };

const con = captureConsole();
const spaces = [undefined, undefined, 'srgb', 'srgb-linear', '', null];
const names = Object.keys(upC.Color.NAMES);
const styles = ['rgb(255,0,0)', 'rgba(255, 0, 0, 0.5)', 'rgba(255,0,0,1)', 'rgb(100%,50%,0%)', 'rgba(10.5%, 0%, 0%, 1)', 'rgb(  1 , 2 , 3 ,.5 )',
  'rgb(300,0,0)', 'rgb(1,2)', 'rgb(1.5,2,3)', 'rgb(100%,50,0%)', 'hsl(120,50%,50%)', 'hsla(-120, 50%, 50%, 0.3)', 'hsl(120.5,150%,50%)', 'hsl(+30,0%,100%)',
  'hsl(1,2,3)', '#ff0', '#FF0000', '#ff00', '#12345', '#abcdef', '#', 'red', 'Red', 'SkyBlue', 'unknowncolor', 'cmyk(1,2,3)', '', ' red', 'constructor', '__proto__',
  'toString', 'hasOwnProperty', 'rgb()', 'rgb(1,2,3)x', 'xrgb(1,2,3)'];
const style = (r) => r.pick([
  () => r.pick(styles), () => r.pick(names),
  () => `rgb(${r.int(400)},${r.int(400)},${r.int(400)})`, () => `rgba(${r.int(300)},${r.int(300)},${r.int(300)},${r.pick(['0.5', '1', '.25', '2'])})`,
  () => `rgb(${(r.next() * 120).toFixed(r.int(3))}%,${(r.next() * 100).toFixed(1)}%,${r.int(101)}%)`,
  () => `hsl(${((r.next() - 0.5) * 800).toFixed(r.int(3))},${(r.next() * 120).toFixed(1)}%,${(r.next() * 100).toFixed(2)}%)`,
  () => '#' + r.int(0x1000000).toString(16).padStart(6, '0'), () => '#' + r.int(0x1000).toString(16).padStart(3, '0'),
])();
const hexv = (r) => r.pick([() => r.int(0x1000000), () => r.num(), () => r.int(0x1000000) + r.next(), () => -r.int(0x1000000), () => 2 ** 32 + r.int(256), () => NaN])();
const ch = (r) => (r.next() < 0.7 ? r.next() * 1.2 - 0.1 : r.num());
const mk = (L, r) => r.pick([
  () => new L.C(), () => new L.C(ch(r), ch(r), ch(r)), () => new L.C(r.int(0x1000000)), () => new L.C(style(r)), () => new L.C(new L.C(ch(r), ch(r), ch(r))),
  () => new L.C(ch(r), ch(r)), () => new L.C(undefined, ch(r)),
])();
const mat3 = (r) => ({ elements: Array.from({ length: 9 }, () => (r.next() < 0.2 ? r.num() : r.next() * 2 - 1)) });
const attr = (r) => { const v = [ch(r), ch(r), ch(r)]; return { getX: () => v[0], getY: () => v[1], getZ: () => v[2] }; };

const ops = [];
for (const m of ['clone', 'convertSRGBToLinear', 'convertLinearToSRGB', 'getHex', 'getHexString', 'getStyle', 'toJSON', 'toArray'])
  ops.push({ name: m, run: (L, s) => s.a[m]() });
for (const m of ['getHex', 'getHexString', 'getStyle'])
  ops.push({ name: m + 'Space', run: (L, s, r) => s.a[m](r.pick(spaces)) });
for (const m of ['copy', 'copySRGBToLinear', 'copyLinearToSRGB', 'add', 'sub', 'multiply', 'equals'])
  ops.push({ name: m, run: (L, s) => s.a[m](s.b) });
ops.push(
  { name: 'set', run: (L, s, r) => r.pick([() => s.a.set(s.b), () => s.a.set(hexv(r)), () => s.a.set(style(r)), () => s.a.set(ch(r), ch(r), ch(r)), () => s.a.set(null), () => s.a.set({ isColor: true, r: 1, g: 2, b: 3 }), () => s.a.set(undefined, undefined, ch(r))])() },
  { name: 'setScalar', run: (L, s, r) => s.a.setScalar(ch(r)) },
  { name: 'setHex', run: (L, s, r) => s.a.setHex(hexv(r), r.pick(spaces)) },
  { name: 'setHexDefault', run: (L, s, r) => s.a.setHex(hexv(r)) },
  { name: 'setRGB', run: (L, s, r) => s.a.setRGB(ch(r), ch(r), ch(r), r.pick(spaces)) },
  { name: 'setHSL', run: (L, s, r) => s.a.setHSL(r.next() < 0.5 ? r.next() : r.num(), ch(r), ch(r), r.pick(spaces)) },
  { name: 'setStyle', run: (L, s, r) => s.a.setStyle(style(r), r.pick(spaces)) },
  { name: 'setStyleOdd', run: (L, s, r) => s.a.setStyle(r.pick([undefined, null, 0, 5, '', [], 'rgb(1,2,3)'])) },
  { name: 'setColorName', run: (L, s, r) => s.a.setColorName(r.pick([...names, 'RED', 'nope', 'constructor', '__proto__', 'valueOf']), r.pick(spaces)) },
  { name: 'getHSL', run: (L, s, r) => s.a.getHSL({}, r.pick(spaces)) },
  { name: 'getHSLDefault', run: (L, s) => s.a.getHSL({ h: 9 }) },
  { name: 'getRGB', run: (L, s, r) => s.a.getRGB({}, r.pick(spaces)) },
  { name: 'getRGBColor', run: (L, s) => s.a.getRGB(new L.C()) },
  { name: 'offsetHSL', run: (L, s, r) => s.a.offsetHSL(ch(r), ch(r), ch(r)) },
  { name: 'addColors', run: (L, s) => s.a.addColors(s.b, s.c) },
  { name: 'addScalar', run: (L, s, r) => s.a.addScalar(ch(r)) },
  { name: 'multiplyScalar', run: (L, s, r) => s.a.multiplyScalar(r.num()) },
  { name: 'lerp', run: (L, s, r) => s.a.lerp(s.b, r.num()) },
  { name: 'lerpColors', run: (L, s, r) => s.a.lerpColors(s.b, s.c, r.next()) },
  { name: 'lerpHSL', run: (L, s, r) => s.a.lerpHSL(s.b, r.next() < 0.8 ? r.next() : r.num()) },
  { name: 'setFromVector3', run: (L, s, r) => s.a.setFromVector3(new L.V3(ch(r), ch(r), ch(r))) },
  { name: 'applyMatrix3', run: (L, s, r) => s.a.applyMatrix3(mat3(r)) },
  { name: 'equalsSelf', run: (L, s) => s.a.equals(s.a.clone()) },
  { name: 'fromArray', run: (L, s, r) => s.a.fromArray([ch(r), ch(r), ch(r), ch(r), ch(r)], r.int(3)) },
  { name: 'fromArrayDefault', run: (L, s, r) => s.a.fromArray([ch(r), ch(r), ch(r)]) },
  { name: 'toArrayOffset', run: (L, s, r) => s.a.toArray([r.num()], r.int(3)) },
  { name: 'fromBufferAttribute', run: (L, s, r) => s.a.fromBufferAttribute(attr(r), 0) },
  { name: 'iterate', run: (L, s) => [...s.a] },
  { name: 'json', run: (L, s) => JSON.stringify(s.a) },
  { name: 'enabled', run: (L, s, r) => { L.CM.enabled = r.next() < 0.7; } },
  { name: 'workingColorSpace', run: (L, s, r) => { L.CM.workingColorSpace = r.pick(['srgb-linear', 'srgb-linear', 'srgb']); } },
  { name: 'consoleFunction', run: (L, s, r) => { L.setConsoleFunction(r.next() < 0.5 ? (...a) => s.warnings.push(['fn', ...a].join(' ')) : null); } },
  { name: 'new', run: (L, s, r) => { s.c = mk(L, r); s.objects[2] = s.c; return s.c; } },
  { name: 'swap', run: (L, s) => { [s.a, s.b, s.c] = [s.b, s.c, s.a]; s.objects = [s.a, s.b, s.c, s.warnings]; } },
);
for (const op of ops) { const run = op.run; op.run = (L, s, r) => con.run(s.warnings, () => run(L, s, r)); }
const n = differential({
  title: 'Color', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    L.CM.enabled = true; L.CM.workingColorSpace = 'srgb-linear'; L.setConsoleFunction(null);
    const s = { warnings: [] };
    con.run(s.warnings, () => { s.a = mk(L, r); s.b = mk(L, r); s.c = mk(L, r); });
    s.objects = [s.a, s.b, s.c, s.warnings];
    return s;
  },
});
con.restore();
UL.setConsoleFunction(null); LL.setConsoleFunction(null);
UL.CM.enabled = LL.CM.enabled = true; UL.CM.workingColorSpace = LL.CM.workingColorSpace = 'srgb-linear';

shape('Color', upC.Color, lil.Color);
if (lil.Color.NAMES !== new lil.Color().constructor.NAMES) throw new Error('NAMES');
assertSame(upC.Color.NAMES, lil.Color.NAMES, 'Color.NAMES');
if (Object.keys(upC.Color.NAMES).join() !== Object.keys(lil.Color.NAMES).join()) throw new Error('NAMES key order');
if (Object.getPrototypeOf(lil.Color.NAMES) !== Object.prototype) throw new Error('NAMES prototype');
console.log(`Color: ${n} differential steps equal`);
