import { differential } from './harness.mjs';
import { captureConsole } from './class-shape.mjs';
import * as upCM from '../../vendor/three/src/math/ColorManagement.js';
import * as upC from '../../vendor/three/src/math/Color.js';
import * as upV from '../../vendor/three/src/math/Vector3.js';
import * as upM from '../../vendor/three/src/math/Matrix3.js';
import * as lil from '../../dist/three.module.js';

const UL = { CM: upCM.ColorManagement, S2L: upCM.SRGBToLinear, L2S: upCM.LinearToSRGB, C: upC.Color, V3: upV.Vector3, M3: upM.Matrix3 };
const LL = { CM: lil.ColorManagement, S2L: lil.SRGBToLinear, L2S: lil.LinearToSRGB, C: lil.Color, V3: lil.Vector3, M3: lil.Matrix3 };

// Object shape: keys in order, value kinds, method arity.
const kinds = (o) => Object.keys(o).map((k) => `${k}:${typeof o[k]}${typeof o[k] === 'function' ? o[k].length : ''}`).join();
if (kinds(UL.CM) !== kinds(LL.CM)) throw new Error(`ColorManagement keys\n${kinds(UL.CM)}\n${kinds(LL.CM)}`);
if (UL.S2L.length !== LL.S2L.length || UL.L2S.length !== LL.L2S.length) throw new Error('arity');

const con = captureConsole();
const spaces = ['srgb', 'srgb-linear', 'srgb', 'srgb-linear', '', undefined, null, 'custom', 'custom-srgb', 'display-p3'];
const mat = (L, r) => new L.M3().set(...Array.from({ length: 9 }, () => (r.next() < 0.1 ? r.num() : r.next() * 2 - 1)));
const ops = [
  { name: 'convert', run: (L, s, r) => L.CM.convert(s.c, r.pick(spaces), r.pick(spaces)) },
  { name: 'convertPlain', run: (L, s, r) => { const c = { r: r.num(), g: r.num(), b: r.num() }; return L.CM.convert(c, r.pick(['srgb', 'srgb-linear']), r.pick(['srgb', 'srgb-linear'])); } },
  { name: 'workingToColorSpace', run: (L, s, r) => L.CM.workingToColorSpace(s.c, r.pick(spaces)) },
  { name: 'colorSpaceToWorking', run: (L, s, r) => L.CM.colorSpaceToWorking(s.c, r.pick(spaces)) },
  { name: 'getPrimaries', run: (L, s, r) => L.CM.getPrimaries(r.pick(spaces)) },
  { name: 'getTransfer', run: (L, s, r) => L.CM.getTransfer(r.pick(spaces)) },
  { name: 'getToneMappingMode', run: (L, s, r) => L.CM.getToneMappingMode(r.pick(spaces)) },
  { name: 'getLuminanceCoefficients', run: (L, s, r) => (r.next() < 0.5 ? L.CM.getLuminanceCoefficients(new L.V3()) : L.CM.getLuminanceCoefficients(new L.V3(), r.pick(spaces))) },
  { name: '_getMatrix', run: (L, s, r) => L.CM._getMatrix(new L.M3(), r.pick(spaces), r.pick(spaces)) },
  { name: '_getDrawingBufferColorSpace', run: (L, s, r) => L.CM._getDrawingBufferColorSpace(r.pick(spaces)) },
  { name: '_getUnpackColorSpace', run: (L, s, r) => (r.next() < 0.5 ? L.CM._getUnpackColorSpace() : L.CM._getUnpackColorSpace(r.pick(spaces))) },
  { name: 'define', run: (L, s, r) => L.CM.define({ [r.pick(['custom', 'custom-srgb'])]: {
    primaries: r.next() < 0.3 ? L.CM.spaces.srgb.primaries : [r.next(), r.next(), r.next(), r.next(), r.next(), r.next()], whitePoint: [0.3, 0.3],
    transfer: r.pick(['linear', 'srgb', 'other']), toXYZ: mat(L, r), fromXYZ: mat(L, r), luminanceCoefficients: [r.next(), r.next(), r.next()],
    workingColorSpaceConfig: { unpackColorSpace: 'srgb' }, outputColorSpaceConfig: { drawingBufferColorSpace: 'srgb', toneMappingMode: r.pick(['extended', '', undefined]) } } }) },
  { name: 'enabled', run: (L, s, r) => { L.CM.enabled = r.pick([true, false, true, 0, undefined]); } },
  { name: 'workingColorSpace', run: (L, s, r) => { L.CM.workingColorSpace = r.pick(['srgb-linear', 'srgb-linear', 'srgb', 'custom']); } },
  { name: 'colorSetters', run: (L, s, r) => { const c = new L.C(); c.setRGB(r.num(), r.num(), r.num(), r.pick(spaces)); c.setHex(r.int(0x1000000)); return [c, c.getHex(r.pick(spaces)), c.getStyle()]; } },
  { name: 'SRGBToLinear', run: (L, s, r) => L.S2L(r.next() < 0.5 ? r.next() : r.num()) },
  { name: 'LinearToSRGB', run: (L, s, r) => L.L2S(r.next() < 0.5 ? r.next() : r.num()) },
  { name: 'newColor', run: (L, s, r) => { s.c = new L.C(r.num(), r.num(), r.num()); s.objects[0] = s.c; } },
];
for (const op of ops) { const run = op.run; op.run = (L, s, r) => con.run(s.warnings, () => run(L, s, r)); }
const n = differential({
  title: 'ColorManagement', upstream: UL, threelil: LL, ops,
  setup: (L, r) => {
    L.CM.enabled = true; L.CM.workingColorSpace = 'srgb-linear';
    const s = { c: new L.C(r.num(), r.num(), r.num()), warnings: [] };
    s.objects = [s.c, s.warnings, L.CM];
    return s;
  },
});
con.restore();
console.log(`ColorManagement: ${n} differential steps equal`);
