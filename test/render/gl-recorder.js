// Injected before any page script (after upstream's deterministic-injection.js). Records every WebGL call: the
// calls before the measured frame as a count + FNV-1a hash, the calls of the measured frame (the one
// requestAnimationFrame callback the deterministic injection releases) in full, and every shaderSource text.
( function () {

	if ( globalThis.__gl ) return;
	const gl = globalThis.__gl = { phase: 'setup', setup: { count: 0, hash: 0x811c9dc5 }, frame: [], frameHash: 0x811c9dc5, after: 0, shaders: [], limit: 200000 };

	const fnv = ( h, s ) => {

		for ( let i = 0; i < s.length; i ++ ) h = Math.imul( h ^ s.charCodeAt( i ), 16777619 ) >>> 0;
		return h;

	};
	const fnvBytes = ( v ) => {

		const b = new Uint8Array( v.buffer, v.byteOffset, v.byteLength );
		let h = 0x811c9dc5;
		for ( let i = 0; i < b.length; i ++ ) h = Math.imul( h ^ b[ i ], 16777619 ) >>> 0;
		return h.toString( 16 );

	};

	const ids = new WeakMap();
	const counters = {};
	const idOf = ( o ) => {

		let id = ids.get( o );
		if ( id === undefined ) {

			const t = o.constructor.name.replace( /^WebGL/, '' );
			counters[ t ] = ( counters[ t ] || 0 ) + 1;
			id = t + '#' + counters[ t ];
			ids.set( o, id );

		}
		return id;

	};

	const arg = ( v ) => {

		if ( v === null || v === undefined ) return String( v );
		const t = typeof v;
		if ( t === 'number' ) return Object.is( v, - 0 ) ? '-0' : String( v );
		if ( t === 'boolean' ) return String( v );
		if ( t === 'string' ) return v.length > 64 ? 'str(' + v.length + ')#' + fnv( 0x811c9dc5, v ).toString( 16 ) : JSON.stringify( v );
		if ( ArrayBuffer.isView( v ) ) return v.constructor.name + '(' + v.length + ')#' + fnvBytes( v );
		if ( v instanceof ArrayBuffer ) return 'ArrayBuffer(' + v.byteLength + ')#' + fnvBytes( new Uint8Array( v ) );
		if ( Array.isArray( v ) ) return '[' + v.map( arg ).join( ',' ) + ']';
		const name = v.constructor ? v.constructor.name : 'Object';
		if ( /^WebGL/.test( name ) ) return idOf( v );
		if ( 'width' in v && 'height' in v ) return name + '(' + v.width + 'x' + v.height + ')';
		return name;

	};

	const record = ( line ) => {

		if ( gl.phase === 'setup' ) {

			gl.setup.count ++;
			gl.setup.hash = fnv( gl.setup.hash, line + '\n' );

		} else if ( gl.phase === 'frame' ) {

			gl.frameHash = fnv( gl.frameHash, line + '\n' );
			if ( gl.frame.length < gl.limit ) gl.frame.push( line );
			else gl.frameTruncated = ( gl.frameTruncated || 0 ) + 1;

		} else gl.after ++;

	};

	for ( const C of [ globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext ] ) {

		if ( ! C ) continue;
		const proto = C.prototype;
		for ( const key of Object.getOwnPropertyNames( proto ) ) {

			const d = Object.getOwnPropertyDescriptor( proto, key );
			if ( typeof d.value !== 'function' || key === 'constructor' ) continue;
			const fn = d.value;
			proto[ key ] = function ( ...args ) {

				if ( key === 'shaderSource' ) gl.shaders.push( args[ 1 ] );
				record( key + '(' + args.map( arg ).join( ',' ) + ')' );
				return fn.apply( this, args );

			};

		}

	}

	if ( typeof window === 'undefined' ) return;
	const raf = window.requestAnimationFrame;
	window.requestAnimationFrame = function ( cb ) {

		return raf.call( window, function ( t ) {

			gl.phase = 'frame';
			try {

				cb( t );

			} finally {

				gl.phase = 'after';

			}

		} );

	};

}() );
