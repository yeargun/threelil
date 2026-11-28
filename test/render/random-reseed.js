// Runs after upstream's deterministic-injection.js. Same seeded Math.random (same formula, same seed), plus a call
// counter and globalThis.__reseedRandom(), which build/three.module.js calls as its last statement in both views
// (server.mjs `after`). Upstream's module initialisation draws 80 Math.random values (the UUIDs of module-scope
// helpers: BufferGeometry's _object, two _mesh, a Camera, the renderer's six empty textures); threelil's draws
// none, so without the reseed every random-driven example would get a shifted stream. With it, the example's own
// code starts from the seed on both sides; the count each side drew during initialisation is still reported
// (window.__libraryInitRandomCalls). `--strict-random` in run.mjs turns the reseed off.
( function () {

	if ( globalThis.__reseedRandom ) return;
	let seed = Math.PI / 4;
	globalThis.__randomCalls = 0;
	Math.random = function () {

		globalThis.__randomCalls ++;
		const x = Math.sin( seed ++ ) * 10000;
		return x - Math.floor( x );

	};
	globalThis.__reseedRandom = function () {

		if ( globalThis.__libraryInitRandomCalls !== undefined ) return;
		globalThis.__libraryInitRandomCalls = globalThis.__randomCalls;
		if ( ! globalThis.__strictRandom ) seed = Math.PI / 4;

	};

} )();
