// A recording fake WebGL2RenderingContext for Node: real enum values (test/webgl/gl-constants.json, dumped from
// Chrome), every method of WebGL2RenderingContext, each call appended to `calls` as a string with GL objects
// replaced by creation ids ("Texture#3") and arrays/typed arrays copied at call time. getParameter answers from
// `params` (overridable). Extensions come from the same dump; their methods record as "EXT_name.method".
import { readFileSync } from 'node:fs';

const dump = JSON.parse(readFileSync(new URL('./gl-constants.json', import.meta.url), 'utf8'));
export const GL = dump.constants;

const CREATES = { createBuffer: 'Buffer', createFramebuffer: 'Framebuffer', createProgram: 'Program', createQuery: 'Query', createRenderbuffer: 'Renderbuffer', createSampler: 'Sampler', createShader: 'Shader', createTexture: 'Texture', createTransformFeedback: 'TransformFeedback', createVertexArray: 'VertexArray', fenceSync: 'Sync' };

export class FakeObject { constructor(kind, id) { this.kind = kind; this.id = id; } toString() { return this.kind + '#' + this.id; } }

function fmt(v) {
	if (v === null || v === undefined) return String(v);
	if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
	if (typeof v === 'boolean') return String(v);
	if (typeof v === 'string') return JSON.stringify(v);
	if (v instanceof FakeObject) return v.toString();
	if (ArrayBuffer.isView(v)) return v.constructor.name + '[' + Array.from(v).join(',') + ']';
	if (Array.isArray(v)) return '[' + v.map(fmt).join(',') + ']';
	if (typeof v === 'object') return 'obj:' + (v.__name || v.constructor?.name || 'Object');
	return typeof v;
}

export function createFakeGL(options = {}) {
	const calls = [];
	const counters = {};
	const width = options.width ?? 300, height = options.height ?? 150;
	const params = Object.assign({
		[GL.VERSION]: dump.version,
		[GL.MAX_COMBINED_TEXTURE_IMAGE_UNITS]: 32,
		[GL.MAX_TEXTURE_IMAGE_UNITS]: 16,
		[GL.MAX_VERTEX_TEXTURE_IMAGE_UNITS]: 16,
		[GL.MAX_TEXTURE_SIZE]: 8192,
		[GL.MAX_CUBE_MAP_TEXTURE_SIZE]: 8192,
		[GL.MAX_VERTEX_ATTRIBS]: 16,
		[GL.MAX_VERTEX_UNIFORM_VECTORS]: 1024,
		[GL.MAX_VARYING_VECTORS]: 30,
		[GL.MAX_FRAGMENT_UNIFORM_VECTORS]: 1024,
		[GL.MAX_SAMPLES]: 4,
		[GL.SCISSOR_BOX]: new Int32Array([0, 0, width, height]),
		[GL.VIEWPORT]: new Int32Array([0, 0, width, height]),
	}, options.params || {});
	const record = (name, args) => { calls.push(name + '(' + Array.from(args, fmt).join(',') + ')'); };
	const make = (kind) => { counters[kind] = (counters[kind] || 0) + 1; return new FakeObject(kind, counters[kind]); };
	const gl = Object.assign(Object.create(null), GL);
	gl.canvas = { width, height, __name: 'Canvas' };
	gl.drawingBufferWidth = width;
	gl.drawingBufferHeight = height;
	const extensions = {};
	for (const m of dump.methods) {
		gl[m] = function (...args) {
			record(m, args);
			if (CREATES[m]) return make(CREATES[m]);
			if (m === 'getParameter') return params[args[0]] ?? null;
			if (m === 'getExtension') return extensions[args[0]] ?? null;
			if (m === 'getSupportedExtensions') return Object.keys(dump.extensions);
			if (m === 'getUniformBlockIndex') return String(args[1]).length % 7;
			if (m === 'getShaderPrecisionFormat') return { rangeMin: 127, rangeMax: 127, precision: 23 };
			if (m === 'getProgramParameter' || m === 'getShaderParameter') return true;
			if (m === 'getError') return 0;
			if (m === 'isContextLost') return false;
			if (m === 'getContextAttributes') return { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: false, powerPreference: 'default', desynchronized: false, xrCompatible: false };
			return undefined;
		};
	}
	for (const [name, consts] of Object.entries(dump.extensions)) {
		const ext = Object.assign(Object.create(null), consts);
		ext.__name = name;
		for (const m of options.extensionMethods?.[name] || defaultExtensionMethods[name] || []) {
			ext[m] = function (...args) { record(name + '.' + m, args); };
		}
		extensions[name] = ext;
	}
	return { gl, calls, params };
}

const defaultExtensionMethods = {
	EXT_clip_control: ['clipControlEXT'],
	WEBGL_multi_draw: ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL'],
	WEBGL_lose_context: ['loseContext', 'restoreContext'],
	OVR_multiview2: ['framebufferTextureMultiviewOVR'],
};

// upstream WebGLExtensions-shaped helper over a fake context (enough for WebGLState: `get(name)`).
export function fakeExtensions(gl) {
	return { get: (name) => gl.getExtension(name), has: (name) => gl.getExtension(name) !== null };
}
