# threelil port status

Upstream: `three@0.187.0` (`mrdoob/three.js` tag `r187`), `vendor/three`.
Phase 1 = every file reachable from `src/Three.js` (what `build/three.module.js` bundles).
Regenerate with `npm run status`; statuses and evidence below are kept across runs.

Statuses: `todo` (upstream JS), `converted` (LilScript, upstream tests redirected and green),
`verified` (converted + differential tests + rendering suite).

| Phase 1 | Files | Bytes |
| --- | ---: | ---: |
| verified | 0 | 0 |
| converted | 254 | 1,189,395 |
| todo | 133 | 1,037,815 |
| total | 387 | 2,227,210 |

| Upstream file | Source bytes | Status | Evidence |
| --- | ---: | --- | --- |
| `src/Three.Core.js` | 9,936 | todo |  |
| `src/Three.Legacy.js` | 0 | todo |  |
| `src/Three.js` | 561 | todo |  |
| `src/animation/AnimationAction.js` | 19,860 | todo |  |
| `src/animation/AnimationClip.js` | 11,686 | converted | AnimationClip.tests.js green; Animation.diff.mjs (parse/toJSON/clone/trim/optimize/validate/morph sequences/findByName), JS subclass parse/clone |
| `src/animation/AnimationMixer.js` | 19,624 | todo |  |
| `src/animation/AnimationObjectGroup.js` | 10,105 | todo |  |
| `src/animation/AnimationUtils.js` | 12,715 | converted | AnimationUtils.lil; namespace-redirected; animation tests green; Animation.diff.mjs (subclip, makeClipAdditive, getKeyframeOrder, sortedArray, convertArray, flattenJSON via parse) 21,000 steps equal, static name/length |
| `src/animation/KeyframeTrack.js` | 14,947 | converted | KeyframeTrack.tests.js green; Animation.diff.mjs 21,000 steps equal (all ops, console output, typed-array types, factory identity), shape + JS subclass static toJSON |
| `src/animation/PropertyBinding.js` | 18,237 | converted | PropertyBinding.tests.js green; AnimationMixer/AnimationAction/AnimationObjectGroup tests green on it; PropertyBinding.diff.mjs 24,000 steps equal (parse/sanitize/findNode, create/bind/unbind/get/setValue over random trees incl. Composite, all binding types × versionings, console output), shape + table identity |
| `src/animation/PropertyMixer.js` | 8,069 | converted | AnimationMixer/AnimationAction tests green on it; PropertyBinding.diff.mjs (lerp/slerp/select kinds, accumulate/accumulateAdditive/apply/save/restore, buffer bit-equal) |
| `src/animation/tracks/BooleanKeyframeTrack.js` | 1,407 | converted | tracks/BooleanKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/animation/tracks/ColorKeyframeTrack.js` | 865 | converted | tracks/ColorKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/animation/tracks/NumberKeyframeTrack.js` | 873 | converted | tracks/NumberKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/animation/tracks/QuaternionKeyframeTrack.js` | 1,440 | converted | tracks/QuaternionKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/animation/tracks/StringKeyframeTrack.js` | 1,401 | converted | tracks/StringKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/animation/tracks/VectorKeyframeTrack.js` | 872 | converted | tracks/VectorKeyframeTrack.tests.js green; Animation.diff.mjs; prototype members/descriptors equal |
| `src/audio/Audio.js` | 15,238 | todo |  |
| `src/audio/AudioAnalyser.js` | 2,328 | todo |  |
| `src/audio/AudioContext.js` | 631 | converted | upstream AudioContext.tests; loaders-base.diff |
| `src/audio/AudioListener.js` | 4,904 | todo |  |
| `src/audio/PositionalAudio.js` | 6,126 | todo |  |
| `src/cameras/ArrayCamera.js` | 1,584 | todo |  |
| `src/cameras/Camera.js` | 3,459 | todo |  |
| `src/cameras/CubeCamera.js` | 7,184 | todo |  |
| `src/cameras/OrthographicCamera.js` | 5,806 | todo |  |
| `src/cameras/PerspectiveCamera.js` | 10,651 | todo |  |
| `src/cameras/StereoCamera.js` | 4,030 | todo |  |
| `src/constants.js` | 33,389 | converted | generated `src/constants.lil` (scripts/gen/constants.mjs); constants.tests.js green, 1334 upstream unit tests same list as upstream (constants.js redirected); test/differential/constants.diff.mjs: 211 exports Object.is-equal, objects plain/extensible with same key order and descriptors |
| `src/core/BufferAttribute.js` | 25,589 | converted | BufferAttribute.tests.js green; BufferAttribute.diff.mjs 28,000+2,400 steps, all typed subclasses + Float16; key order and id descriptor equal |
| `src/core/BufferGeometry.js` | 34,311 | converted | BufferGeometry.tests.js green; BufferGeometry.diff.mjs 30,000 steps prod (all attribute kinds, morphs, groups, JS subclasses); computeVertexNormals 0.18-0.39x upstream |
| `src/core/Clock.js` | 2,244 | converted | Clock.tests.js green; Clock.diff.mjs 24,000 steps (stubbed performance.now, JS subclass override of start) |
| `src/core/EventDispatcher.js` | 2,733 | converted | EventDispatcher.tests.js green, 1334 upstream same list; EventDispatcher.diff.mjs 24,000 steps (JS subclass, mixin on plain objects); shape equal |
| `src/core/GLBufferAttribute.js` | 3,965 | converted | GLBufferAttribute.tests.js green; covered in BufferAttribute.diff.mjs |
| `src/core/InstancedBufferAttribute.js` | 1,529 | converted | InstancedBufferAttribute.tests.js green; covered in BufferAttribute.diff.mjs |
| `src/core/InstancedBufferGeometry.js` | 870 | converted | InstancedBufferGeometry.tests.js green; covered in BufferGeometry.diff.mjs |
| `src/core/InstancedInterleavedBuffer.js` | 1,493 | converted | InstancedInterleavedBuffer.tests.js green; InterleavedBuffer.diff.mjs |
| `src/core/InterleavedBuffer.js` | 7,595 | converted | InterleavedBuffer.tests.js green; InterleavedBuffer.diff.mjs 24,000 steps (9 array types, caches, uuids seeded) |
| `src/core/InterleavedBufferAttribute.js` | 13,524 | converted | InterleavedBufferAttribute.tests.js green; InterleavedBuffer.diff.mjs (JS overrides of getX/setXYZ, toJSON/clone) |
| `src/core/Layers.js` | 2,259 | converted | Layers.tests.js green; Layers.diff.mjs 24,000 steps (layers 31/32/NaN/strings, direct mask writes); shape equal |
| `src/core/Object3D.js` | 41,868 | converted | Object3D.tests.js green; Object3D.diff.mjs 24,000 steps prod (JS subclasses, pivots, events, toJSON/clone/copy, prototype patching), own-key order + descriptors, statics |
| `src/core/Raycaster.js` | 8,514 | converted | Raycaster.tests.js green; Raycaster.diff.mjs 24,000 steps prod (cameras, XR controller, layers, prototype-patched raycast) |
| `src/core/RenderTarget.js` | 15,927 | todo |  |
| `src/core/RenderTarget3D.js` | 1,178 | todo |  |
| `src/core/Timer.js` | 4,022 | converted | Timer.diff.mjs 24,000 steps (stubbed performance.now, fake document visibility); deviation: bound handler .name mangled |
| `src/core/Uniform.js` | 976 | converted | Uniform.tests.js green; Uniform.diff.mjs 24,000 steps |
| `src/core/UniformsGroup.js` | 3,640 | converted | UniformsGroup.tests.js green; UniformsGroup.diff.mjs 24,000 steps (id descriptor, key order) |
| `src/extras/Controls.js` | 2,522 | todo |  |
| `src/extras/DataUtils.js` | 4,553 | converted | DataUtils.tests.js green (namespace redirect); DataUtils.diff.mjs 335,220 conversions equal; bench toHalfFloat 0.96x, fromHalfFloat 0.90x of upstream (geometry workloads) |
| `src/extras/Earcut.js` | 850 | converted | ShapeUtils.diff.mjs 6,000 random shapes (holes, self-intersections, duplicates, NaN/±0, >80 pts hashed path; every earcut function reached) faces/areas/input mutation bit-equal; upstream suite same list with ShapeUtils redirected (ShapeGeometry/ExtrudeGeometry tests run on it); SoA node pool redesign |
| `src/extras/ImageUtils.js` | 2,850 | todo |  |
| `src/extras/PMREMGenerator.js` | 21,072 | todo |  |
| `src/extras/ShapeUtils.js` | 2,312 | converted | ShapeUtils.diff.mjs 6,000 random shapes (holes, self-intersections, duplicates, NaN/±0, >80 pts hashed path; every earcut function reached) faces/areas/input mutation bit-equal; upstream suite same list with ShapeUtils redirected (ShapeGeometry/ExtrudeGeometry tests run on it); SoA node pool redesign |
| `src/extras/TextureUtils.js` | 10,486 | todo |  |
| `src/extras/core/Curve.js` | 12,458 | todo |  |
| `src/extras/core/CurvePath.js` | 5,960 | todo |  |
| `src/extras/core/Interpolations.js` | 2,417 | todo |  |
| `src/extras/core/Path.js` | 9,306 | todo |  |
| `src/extras/core/Shape.js` | 3,257 | todo |  |
| `src/extras/core/ShapePath.js` | 9,469 | todo |  |
| `src/extras/curves/ArcCurve.js` | 1,064 | todo |  |
| `src/extras/curves/CatmullRomCurve3.js` | 7,372 | todo |  |
| `src/extras/curves/CubicBezierCurve.js` | 2,830 | todo |  |
| `src/extras/curves/CubicBezierCurve3.js` | 2,373 | todo |  |
| `src/extras/curves/Curves.js` | 540 | todo |  |
| `src/extras/curves/EllipseCurve.js` | 5,540 | todo |  |
| `src/extras/curves/LineCurve.js` | 2,064 | todo |  |
| `src/extras/curves/LineCurve3.js` | 2,068 | todo |  |
| `src/extras/curves/QuadraticBezierCurve.js` | 2,546 | todo |  |
| `src/extras/curves/QuadraticBezierCurve3.js` | 2,117 | todo |  |
| `src/extras/curves/SplineCurve.js` | 2,963 | todo |  |
| `src/extras/lib/earcut.js` | 21,364 | converted | ShapeUtils.diff.mjs 6,000 random shapes (holes, self-intersections, duplicates, NaN/±0, >80 pts hashed path; every earcut function reached) faces/areas/input mutation bit-equal; upstream suite same list with ShapeUtils redirected (ShapeGeometry/ExtrudeGeometry tests run on it); SoA node pool redesign |
| `src/geometries/BoxGeometry.js` | 5,933 | todo |  |
| `src/geometries/CapsuleGeometry.js` | 5,763 | todo |  |
| `src/geometries/CircleGeometry.js` | 3,522 | todo |  |
| `src/geometries/ConeGeometry.js` | 2,296 | todo |  |
| `src/geometries/CylinderGeometry.js` | 7,603 | todo |  |
| `src/geometries/DodecahedronGeometry.js` | 2,418 | todo |  |
| `src/geometries/EdgesGeometry.js` | 4,950 | todo |  |
| `src/geometries/ExtrudeGeometry.js` | 21,582 | todo |  |
| `src/geometries/Geometries.js` | 797 | todo |  |
| `src/geometries/IcosahedronGeometry.js` | 1,955 | todo |  |
| `src/geometries/LatheGeometry.js` | 5,418 | todo |  |
| `src/geometries/OctahedronGeometry.js` | 1,691 | todo |  |
| `src/geometries/PlaneGeometry.js` | 3,142 | todo |  |
| `src/geometries/PolyhedronGeometry.js` | 7,514 | todo |  |
| `src/geometries/RingGeometry.js` | 4,123 | todo |  |
| `src/geometries/ShapeGeometry.js` | 4,882 | todo |  |
| `src/geometries/SphereGeometry.js` | 4,551 | todo |  |
| `src/geometries/TetrahedronGeometry.js` | 1,649 | todo |  |
| `src/geometries/TorusGeometry.js` | 4,173 | todo |  |
| `src/geometries/TorusKnotGeometry.js` | 5,767 | todo |  |
| `src/geometries/TubeGeometry.js` | 5,931 | todo |  |
| `src/geometries/WireframeGeometry.js` | 3,836 | todo |  |
| `src/helpers/ArrowHelper.js` | 4,457 | todo |  |
| `src/helpers/AxesHelper.js` | 2,361 | todo |  |
| `src/helpers/Box3Helper.js` | 2,009 | todo |  |
| `src/helpers/BoxHelper.js` | 3,787 | todo |  |
| `src/helpers/CameraHelper.js` | 10,406 | todo |  |
| `src/helpers/DirectionalLightHelper.js` | 3,886 | todo |  |
| `src/helpers/GridHelper.js` | 2,283 | todo |  |
| `src/helpers/HemisphereLightHelper.js` | 3,393 | todo |  |
| `src/helpers/PlaneHelper.js` | 2,527 | todo |  |
| `src/helpers/PointLightHelper.js` | 2,440 | todo |  |
| `src/helpers/PolarGridHelper.js` | 3,286 | todo |  |
| `src/helpers/SkeletonHelper.js` | 4,344 | todo |  |
| `src/helpers/SpotLightHelper.js` | 3,596 | todo |  |
| `src/lights/AmbientLight.js` | 828 | todo |  |
| `src/lights/DirectionalLight.js` | 2,837 | todo |  |
| `src/lights/DirectionalLightShadow.js` | 609 | todo |  |
| `src/lights/HemisphereLight.js` | 1,515 | todo |  |
| `src/lights/Light.js` | 1,511 | todo |  |
| `src/lights/LightProbe.js` | 1,971 | todo |  |
| `src/lights/LightShadow.js` | 9,311 | todo |  |
| `src/lights/PointLight.js` | 3,047 | todo |  |
| `src/lights/PointLightShadow.js` | 567 | todo |  |
| `src/lights/RectAreaLight.js` | 2,612 | todo |  |
| `src/lights/SpotLight.js` | 5,014 | todo |  |
| `src/lights/SpotLightShadow.js` | 1,825 | todo |  |
| `src/loaders/AnimationLoader.js` | 2,247 | converted | upstream AnimationLoader.tests; loaders-file.diff (mocked fetch: random clip JSON of all track types, parse, bad JSON, bad track, 404, console fallback) |
| `src/loaders/AudioLoader.js` | 2,571 | converted | upstream AudioLoader.tests; loaders-file.diff (mocked fetch + decodeAudioData: sync/async decode errors, HttpError, console.error fallback) |
| `src/loaders/BufferGeometryLoader.js` | 6,806 | converted | upstream BufferGeometryLoader.tests; loaders-geometry.diff (1,250 steps: random upstream toJSON of every attribute kind, legacy drawcalls/offsets, malformed JSON, round trips both ways, load via mocked fetch) |
| `src/loaders/Cache.js` | 2,194 | converted | upstream Cache.tests; loaders-base.diff (random ops, method names/arity) |
| `src/loaders/CompressedTextureLoader.js` | 4,338 | converted | upstream CompressedTextureLoader.tests; loaders-texture.diff (JS subclass parse: six face files, single-file cubemap and 2D, mipmapCount 1) |
| `src/loaders/CubeTextureLoader.js` | 3,138 | converted | upstream CubeTextureLoader.tests; loaders-texture.diff (5/6/7 faces in random arrival order, errors) |
| `src/loaders/DataTextureLoader.js` | 5,584 | converted | upstream DataTextureLoader.tests; loaders-texture.diff (JS subclass parse: every texData field present/absent, parse throw, 404, createDataTexture) |
| `src/loaders/FileLoader.js` | 7,901 | converted | upstream FileLoader.tests; loaders-base.diff (mocked fetch: progress, HttpError, status 0, JSON errors, Cache, dedup, abort) |
| `src/loaders/ImageBitmapLoader.js` | 5,745 | converted | upstream ImageBitmapLoader.tests; loaders-file.diff (mocked fetch + createImageBitmap: cached promise/bitmap, error map, abort, credentials) |
| `src/loaders/ImageLoader.js` | 3,587 | converted | upstream ImageLoader.tests; loaders-base.diff (mocked document: listeners, Cache, pending callbacks) |
| `src/loaders/Loader.js` | 6,460 | converted | upstream Loader.tests; loaders-base.diff (shape, setters, loadAsync dispatch) |
| `src/loaders/LoaderUtils.js` | 1,286 | converted | upstream LoaderUtils.tests; loaders-base.diff (20k random URLs) |
| `src/loaders/LoadingManager.js` | 7,519 | converted | upstream LoadingManager.tests; loaders-base.diff (item sequences, handlers, URL modifier, abort) |
| `src/loaders/MaterialLoader.js` | 4,560 | todo |  |
| `src/loaders/ObjectLoader.js` | 32,332 | todo |  |
| `src/loaders/TextureLoader.js` | 2,138 | converted | upstream TextureLoader.tests; loaders-texture.diff (mocked document: texture state on load/error, Cache, path/crossOrigin) |
| `src/materials/LineBasicMaterial.js` | 2,583 | converted | `src/materials/Materials.lil`; LineBasicMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/LineDashedMaterial.js` | 1,595 | converted | `src/materials/Materials.lil`; LineDashedMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/Material.js` | 43,770 | converted | `src/materials/Material.lil`; Material.tests.js green; materials.diff.mjs 21,000 steps (construct with random params + warnings, setValues, copy/clone across classes, toJSON root/meta, fromJSON, 0-crossing accessors + needsUpdate, dispose, hooks) + class shape + own-key order; typed renderer fields; base class linked to EventDispatcher (pre-fill workaround); toJSON/fromJSON key tables |
| `src/materials/Materials.js` | 1,428 | converted | index: all 18 names exported by `src/three.lil`; exports.diff.mjs |
| `src/materials/MeshBasicMaterial.js` | 7,031 | converted | `src/materials/Materials.lil`; MeshBasicMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshDepthMaterial.js` | 4,352 | converted | `src/materials/Materials.lil`; MeshDepthMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshDistanceMaterial.js` | 3,808 | converted | `src/materials/Materials.lil`; MeshDistanceMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshLambertMaterial.js` | 12,445 | converted | `src/materials/Materials.lil`; MeshLambertMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshMatcapMaterial.js` | 7,519 | converted | `src/materials/Materials.lil`; MeshMatcapMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshNormalMaterial.js` | 4,927 | converted | `src/materials/Materials.lil`; MeshNormalMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshPhongMaterial.js` | 12,940 | converted | `src/materials/Materials.lil`; MeshPhongMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshPhysicalMaterial.js` | 18,164 | converted | `src/materials/Materials.lil`; MeshPhysicalMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order; 8 version-bumping accessors, reflectivity/ior, iridescenceThicknessRange |
| `src/materials/MeshStandardMaterial.js` | 13,835 | converted | `src/materials/Materials.lil`; MeshStandardMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/MeshToonMaterial.js` | 9,742 | converted | `src/materials/Materials.lil`; MeshToonMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/PointsMaterial.js` | 3,740 | converted | `src/materials/Materials.lil`; PointsMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/RawShaderMaterial.js` | 1,031 | converted | `src/materials/ShaderMaterial.lil`; RawShaderMaterial.tests.js green; materials.diff.mjs + class shape |
| `src/materials/ShaderMaterial.js` | 12,619 | converted | `src/materials/ShaderMaterial.lil`; ShaderMaterial.tests.js green; materials.diff.mjs (uniform toJSON/fromJSON, copy via UniformsUtils) + class shape |
| `src/materials/ShadowMaterial.js` | 1,758 | converted | `src/materials/Materials.lil`; ShadowMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/materials/SpriteMaterial.js` | 3,349 | converted | `src/materials/Materials.lil`; SpriteMaterial.tests.js green; materials.diff.mjs 21,000 steps + class shape + own-key order |
| `src/math/Box2.js` | 9,518 | converted | 1334 upstream unit tests, same list as upstream (Box2.tests.js 24/24, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Box3.js` | 21,515 | converted | 1334 upstream unit tests, same list as upstream (Box3.tests.js 35/35, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Color.js` | 26,003 | converted | 1334 upstream unit tests, same list as upstream (Color.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/ColorManagement.js` | 5,042 | converted | 1334 upstream unit tests, same list as upstream (ColorManagement.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Cylindrical.js` | 2,601 | converted | 1334 upstream unit tests, same list as upstream (Cylindrical.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Euler.js` | 9,275 | converted | 1334 upstream unit tests, same list as upstream (Euler.tests.js 18/18, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Frustum.js` | 8,165 | converted | 1334 upstream unit tests, same list as upstream (Frustum.tests.js 10/10, every importer redirected); 32,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/FrustumArray.js` | 5,516 | converted | 1334 upstream unit tests, same list as upstream (no upstream test file, every importer redirected); 32,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Interpolant.js` | 6,138 | converted | 1334 upstream unit tests, same list as upstream (Interpolant.tests.js green; JS-subclass override differential, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Line3.js` | 7,928 | converted | 1334 upstream unit tests, same list as upstream (Line3.tests.js 13/13, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/MathUtils.js` | 22,261 | converted | 1334 upstream unit tests, same list as upstream (MathUtils.tests.js 18/18, every importer redirected); 24,000 differential steps bit-equal; named exports via `MathUtils` object (loader namespace shim), `getNormalizationScale` internal |
| `src/math/Matrix2.js` | 2,959 | converted | 1334 upstream unit tests, same list as upstream (no upstream test file, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Matrix3.js` | 14,247 | converted | 1334 upstream unit tests, same list as upstream (Matrix3.tests.js 20/20, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Matrix4.js` | 33,863 | converted | 1334 upstream unit tests, same list as upstream (Matrix4.tests.js 36/36, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Plane.js` | 9,836 | converted | 1334 upstream unit tests, same list as upstream (Plane.tests.js 19/19, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Quaternion.js` | 20,496 | converted | 1334 upstream unit tests, same list as upstream (Quaternion.tests.js 37/37, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Ray.js` | 17,568 | converted | 1334 upstream unit tests, same list as upstream (Ray.tests.js 18/18, every importer redirected); 32,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Sphere.js` | 8,846 | converted | 1334 upstream unit tests, same list as upstream (Sphere.tests.js 19/19, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Spherical.js` | 3,095 | converted | 1334 upstream unit tests, same list as upstream (Spherical.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/SphericalHarmonics3.js` | 7,921 | converted | 1334 upstream unit tests, same list as upstream (SphericalHarmonics3.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Triangle.js` | 15,230 | converted | 1334 upstream unit tests, same list as upstream (Triangle.tests.js 15/15, every importer redirected); 32,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Vector2.js` | 18,289 | converted | 1334 upstream unit tests, same list as upstream (Vector2.tests.js and every importer redirected); 24,000 differential steps bit-equal; prototype shape equal |
| `src/math/Vector3.js` | 28,211 | converted | 1334 upstream unit tests, same list as upstream (Vector3.tests.js 48/48, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/Vector4.js` | 22,757 | converted | 1334 upstream unit tests, same list as upstream (Vector4.tests.js 35/35, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/interpolants/BezierInterpolant.js` | 3,015 | converted | 1334 upstream unit tests, same list as upstream (BezierInterpolant.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/interpolants/CubicInterpolant.js` | 3,315 | converted | 1334 upstream unit tests, same list as upstream (CubicInterpolant.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/interpolants/DiscreteInterpolant.js` | 831 | converted | 1334 upstream unit tests, same list as upstream (DiscreteInterpolant.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/interpolants/LinearInterpolant.js` | 1,094 | converted | 1334 upstream unit tests, same list as upstream (LinearInterpolant.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/math/interpolants/QuaternionLinearInterpolant.js` | 1,138 | converted | 1334 upstream unit tests, same list as upstream (QuaternionLinearInterpolant.tests.js green, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
| `src/objects/BatchedMesh.js` | 52,251 | todo |  |
| `src/objects/Bone.js` | 612 | todo |  |
| `src/objects/Group.js` | 702 | todo |  |
| `src/objects/InstancedMesh.js` | 10,820 | todo |  |
| `src/objects/LOD.js` | 6,460 | todo |  |
| `src/objects/Line.js` | 9,020 | todo |  |
| `src/objects/LineLoop.js` | 730 | todo |  |
| `src/objects/LineSegments.js` | 1,651 | todo |  |
| `src/objects/Mesh.js` | 12,782 | todo |  |
| `src/objects/Points.js` | 6,419 | todo |  |
| `src/objects/Skeleton.js` | 8,434 | todo |  |
| `src/objects/SkinnedMesh.js` | 9,101 | todo |  |
| `src/objects/Sprite.js` | 6,787 | todo |  |
| `src/renderers/WebGL3DRenderTarget.js` | 1,166 | todo |  |
| `src/renderers/WebGLArrayRenderTarget.js` | 1,194 | todo |  |
| `src/renderers/WebGLCubeRenderTarget.js` | 4,932 | todo |  |
| `src/renderers/WebGLRenderTarget.js` | 739 | todo |  |
| `src/renderers/WebGLRenderer.js` | 113,072 | todo |  |
| `src/renderers/shaders/DFGLUTData.js` | 4,949 | converted | generated `DFGLUTData.lil` (scripts/gen/dfglut.mjs, two-pass delta code); internal (WebGLRenderer only), tested through test/shaders build: DFGLUTData.diff.mjs 512 half floats equal, texture keys/values equal, version 1, shared instance |
| `src/renderers/shaders/ShaderChunk.js` | 15,488 | converted | ShaderChunk.lil (generated: scripts/gen/shaders.mjs); differential ShaderChunk (141 keys, order, strings byte-equal to build); upstream ShaderChunk tests |
| `src/renderers/shaders/ShaderChunk/alphahash_fragment.glsl.js` | 129 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/alphahash_pars_fragment.glsl.js` | 1,816 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/alphamap_fragment.glsl.js` | 116 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/alphamap_pars_fragment.glsl.js` | 88 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/alphatest_fragment.glsl.js` | 285 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/alphatest_pars_fragment.glsl.js` | 84 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/aomap_fragment.glsl.js` | 700 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/aomap_pars_fragment.glsl.js` | 113 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/batching_pars_vertex.glsl.js` | 1,219 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/batching_vertex.glsl.js` | 132 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/begin_vertex.glsl.js` | 129 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/beginnormal_vertex.glsl.js` | 138 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/bsdfs.glsl.js` | 845 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/bumpmap_pars_fragment.glsl.js` | 1,263 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clearcoat_normal_fragment_begin.glsl.js` | 104 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clearcoat_normal_fragment_maps.glsl.js` | 262 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clearcoat_pars_fragment.glsl.js` | 299 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clipping_planes_fragment.glsl.js` | 1,762 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clipping_planes_pars_fragment.glsl.js` | 150 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clipping_planes_pars_vertex.glsl.js` | 96 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/clipping_planes_vertex.glsl.js` | 102 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/color_fragment.glsl.js` | 119 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/color_pars_fragment.glsl.js` | 116 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/color_pars_vertex.glsl.js` | 184 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/color_vertex.glsl.js` | 457 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/colorspace_fragment.glsl.js` | 82 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/colorspace_pars_fragment.glsl.js` | 525 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/common.glsl.js` | 3,640 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/default_fragment.glsl.js` | 90 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/default_vertex.glsl.js` | 121 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/defaultnormal_vertex.glsl.js` | 1,269 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/displacementmap_pars_vertex.glsl.js` | 169 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/displacementmap_vertex.glsl.js` | 205 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/dithering_fragment.glsl.js` | 107 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/dithering_pars_fragment.glsl.js` | 608 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/emissivemap_fragment.glsl.js` | 377 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/emissivemap_pars_fragment.glsl.js` | 94 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_common_pars_fragment.glsl.js` | 512 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_fragment.glsl.js` | 1,197 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_pars_fragment.glsl.js` | 345 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_pars_vertex.glsl.js` | 320 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_physical_pars_fragment.glsl.js` | 3,064 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/envmap_vertex.glsl.js` | 656 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js` | 303 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/fog_pars_fragment.glsl.js` | 218 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/fog_pars_vertex.glsl.js` | 80 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/fog_vertex.glsl.js` | 83 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/gradientmap_pars_fragment.glsl.js` | 512 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/iridescence_fragment.glsl.js` | 3,612 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/iridescence_pars_fragment.glsl.js` | 191 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lightmap_pars_fragment.glsl.js` | 122 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lightprobes_pars_fragment.glsl.js` | 3,920 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js` | 9,186 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_fragment_end.glsl.js` | 511 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_fragment_maps.glsl.js` | 1,431 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_lambert_fragment.glsl.js` | 144 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_lambert_pars_fragment.glsl.js` | 1,064 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_pars_begin.glsl.js` | 5,610 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_phong_fragment.glsl.js` | 222 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_phong_pars_fragment.glsl.js` | 1,335 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_physical_fragment.glsl.js` | 4,875 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js` | 25,605 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_toon_fragment.glsl.js` | 95 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/lights_toon_pars_fragment.glsl.js` | 1,002 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/logdepthbuf_fragment.glsl.js` | 291 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/logdepthbuf_pars_fragment.glsl.js` | 171 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/logdepthbuf_pars_vertex.glsl.js` | 133 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/logdepthbuf_vertex.glsl.js` | 178 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/map_fragment.glsl.js` | 355 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/map_pars_fragment.glsl.js` | 78 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/map_particle_fragment.glsl.js` | 381 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/map_particle_pars_fragment.glsl.js` | 292 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/metalnessmap_fragment.glsl.js` | 294 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/metalnessmap_pars_fragment.glsl.js` | 96 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/morphcolor_vertex.glsl.js` | 946 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/morphinstance_vertex.glsl.js` | 364 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/morphnormal_vertex.glsl.js` | 641 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/morphtarget_pars_vertex.glsl.js` | 678 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/morphtarget_vertex.glsl.js` | 641 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normal_fragment_begin.glsl.js` | 1,267 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js` | 768 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normal_pars_fragment.glsl.js` | 165 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normal_pars_vertex.glsl.js` | 165 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normal_vertex.glsl.js` | 365 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/normalmap_pars_fragment.glsl.js` | 971 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/opaque_fragment.glsl.js` | 206 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/packing.glsl.js` | 3,356 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/premultiplied_alpha_fragment.glsl.js` | 103 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/project_vertex.glsl.js` | 312 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/roughnessmap_fragment.glsl.js` | 294 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/roughnessmap_pars_fragment.glsl.js` | 96 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js` | 12,655 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/shadowmap_pars_vertex.glsl.js` | 1,639 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/shadowmap_vertex.glsl.js` | 2,100 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/shadowmask_pars_fragment.glsl.js` | 1,985 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/skinbase_vertex.glsl.js` | 247 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/skinning_pars_vertex.glsl.js` | 589 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js` | 400 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js` | 481 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/specularmap_fragment.glsl.js` | 221 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/specularmap_pars_fragment.glsl.js` | 94 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/tonemapping_fragment.glsl.js` | 120 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js` | 5,260 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/transmission_fragment.glsl.js` | 1,140 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/transmission_pars_fragment.glsl.js` | 7,316 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/uv_pars_fragment.glsl.js` | 1,712 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/uv_pars_vertex.glsl.js` | 2,619 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/uv_vertex.glsl.js` | 2,899 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderChunk/worldpos_vertex.glsl.js` | 439 | converted | string in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib.js` | 8,622 | converted | ShaderLib.lil; differential ShaderLib (graph vs build, 36 shader strings === build and ShaderChunk values); upstream tests same list; benchmarks/uniforms (clone own ShaderLib) |
| `src/renderers/shaders/ShaderLib/background.glsl.js` | 829 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/backgroundCube.glsl.js` | 887 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/cube.glsl.js` | 654 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/depth.glsl.js` | 2,539 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/distance.glsl.js` | 1,643 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/equirect.glsl.js` | 568 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/linedashed.glsl.js` | 1,556 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshbasic.glsl.js` | 2,720 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshlambert.glsl.js` | 3,214 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshmatcap.glsl.js` | 2,692 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshnormal.glsl.js` | 1,859 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshphong.glsl.js` | 3,320 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshphysical.glsl.js` | 5,491 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/meshtoon.glsl.js` | 2,973 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/points.glsl.js` | 1,760 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/shadow.glsl.js` | 1,245 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/sprite.glsl.js` | 1,834 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/ShaderLib/vsm.glsl.js` | 1,152 | converted | `*_vert`/`*_frag` strings in ShaderChunk.lil; differential ShaderChunk |
| `src/renderers/shaders/UniformsLib.js` | 5,011 | converted | UniformsLib.lil; differential ShaderLib (full object graph vs build: 1442 lines, keys, numbers, math values, shared/distinct identity); upstream tests same list (1331/1334) |
| `src/renderers/shaders/UniformsUtils.js` | 2,980 | converted | differential UniformsUtils (3000 random sets, clone/merge); UniformsUtils-internal (4000 cases, cloneUniformsGroups + getUnlitUniformColorSpace via test/shaders); upstream UniformsUtils tests; benchmarks/uniforms |
| `src/renderers/webgl/WebGLAnimation.js` | 826 | converted | native `src/renderers/webgl/Context.lil` (`GLAnimation`, one frame closure); `test/differential/webgl-Context` (rAF/cancel sequences on a fake context); internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLAttributes.js` | 5,087 | todo |  |
| `src/renderers/webgl/WebGLBackground.js` | 7,570 | todo |  |
| `src/renderers/webgl/WebGLBindingStates.js` | 14,037 | todo |  |
| `src/renderers/webgl/WebGLBufferRenderer.js` | 978 | converted | native `src/renderers/webgl/Context.lil` (`GLDraw` + `drawRender/drawInstances/drawMulti`, shared with the indexed renderer); `test/differential/webgl-Context` (draw call streams + info counters); internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLCapabilities.js` | 4,265 | converted | native `src/renderers/webgl/Context.lil` (`newCapabilities`, GL enum constants, the public object is the store); `test/differential/webgl-Context` (keys, values, warnings over 7 parameter sets × context variants); internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLClipping.js` | 3,372 | todo |  |
| `src/renderers/webgl/WebGLEnvironments.js` | 4,777 | todo |  |
| `src/renderers/webgl/WebGLExtensions.js` | 987 | converted | native `src/renderers/webgl/Context.lil` (`GLExtensions`, plain-object cache as upstream); `test/differential/webgl-Context` (GL call streams, warnings, returns on the fake context); internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLGeometries.js` | 4,260 | todo |  |
| `src/renderers/webgl/WebGLIndexedBufferRenderer.js` | 1,209 | converted | native `src/renderers/webgl/Context.lil` (`GLDraw` with `indexed`); `test/differential/webgl-Context`; internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLInfo.js` | 1,052 | converted | native `src/renderers/webgl/Context.lil` (`InfoRender`/`InfoMemory` typed classes as `info.render`/`info.memory`); `test/differential/webgl-Context`; internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLLights.js` | 15,540 | todo |  |
| `src/renderers/webgl/WebGLMaterials.js` | 14,600 | todo |  |
| `src/renderers/webgl/WebGLMorphtargets.js` | 4,569 | todo |  |
| `src/renderers/webgl/WebGLObjects.js` | 1,650 | todo |  |
| `src/renderers/webgl/WebGLOutput.js` | 8,907 | todo |  |
| `src/renderers/webgl/WebGLProgram.js` | 30,488 | todo |  |
| `src/renderers/webgl/WebGLPrograms.js` | 23,685 | todo |  |
| `src/renderers/webgl/WebGLProperties.js` | 639 | converted | native `src/renderers/webgl/Context.lil` (`GLProperties`, WeakMap of plain records); `test/differential/webgl-Context`; internal until WebGLRenderer lands |
| `src/renderers/webgl/WebGLRenderLists.js` | 4,559 | todo |  |
| `src/renderers/webgl/WebGLRenderStates.js` | 1,972 | todo |  |
| `src/renderers/webgl/WebGLShader.js` | 196 | todo |  |
| `src/renderers/webgl/WebGLShaderCache.js` | 1,781 | todo |  |
| `src/renderers/webgl/WebGLShadowMap.js` | 17,630 | todo |  |
| `src/renderers/webgl/WebGLState.js` | 27,216 | converted | native `src/renderers/webgl/State.lil` (typed fields + known-bitmask, typed texture units, GL enum constants `GL.lil`); `test/differential/webgl-State` (GL call streams on the recording fake context `test/webgl/fake-gl.mjs`, 400 scripts, 120,656 calls) on the internal build `test/webgl`; not in dist until WebGLRenderer lands |
| `src/renderers/webgl/WebGLTextures.js` | 72,201 | todo |  |
| `src/renderers/webgl/WebGLUniforms.js` | 22,126 | todo |  |
| `src/renderers/webgl/WebGLUniformsGroups.js` | 9,267 | todo |  |
| `src/renderers/webgl/WebGLUtils.js` | 10,058 | converted | native `src/renderers/webgl/Context.lil` (`convertFormat`: `match` over three constants, compressed families by range, ASTC names from one block table), public `WebGLUtils` in dist; `test/differential/webgl-Context` (every numeric three constant + odd inputs × 4 colour spaces × 4 extension sets), `exports` |
| `src/renderers/webxr/WebXRController.js` | 9,209 | todo |  |
| `src/renderers/webxr/WebXRDepthSensing.js` | 2,901 | todo |  |
| `src/renderers/webxr/WebXRManager.js` | 26,279 | todo |  |
| `src/scenes/Fog.js` | 1,950 | todo |  |
| `src/scenes/FogExp2.js` | 1,607 | todo |  |
| `src/scenes/Scene.js` | 4,138 | todo |  |
| `src/textures/CanvasTexture.js` | 1,417 | converted | `src/textures/CubeTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/CompressedArrayTexture.js` | 2,701 | converted | `src/textures/CompressedTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/CompressedCubeTexture.js` | 1,123 | converted | `src/textures/CompressedTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/CompressedTexture.js` | 2,607 | converted | `src/textures/CompressedTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/CubeDepthTexture.js` | 2,211 | converted | `src/textures/DepthTexture.lil`; upstream tests green; textures.diff.mjs (format check throw, copy, toJSON) + class shape |
| `src/textures/CubeTexture.js` | 2,143 | converted | `src/textures/CubeTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/Data3DTexture.js` | 3,215 | converted | `src/textures/DataTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/DataArrayTexture.js` | 3,678 | converted | `src/textures/DataTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/DataTexture.js` | 2,639 | converted | `src/textures/DataTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/DepthTexture.js` | 2,872 | converted | `src/textures/DepthTexture.lil`; upstream tests green; textures.diff.mjs (format check throw, copy, toJSON) + class shape |
| `src/textures/ExternalTexture.js` | 939 | converted | `src/textures/CubeTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/FramebufferTexture.js` | 2,604 | converted | `src/textures/CubeTexture.lil`; upstream tests green; textures.diff.mjs + class shape |
| `src/textures/HTMLTexture.js` | 1,841 | converted | `src/textures/VideoTexture.lil`; upstream tests green; textures.diff.mjs with fake video/parent elements (rVFC re-arm, cancel, onpaint) + class shape; real DOM in rendering suite |
| `src/textures/Texture.js` | 19,665 | converted | `src/textures/Texture.lil`; Texture.tests.js green; textures.diff.mjs 21,000 steps (construct all arg patterns, copy/clone across classes, toJSON, setValues + warnings, transformUv, accessors, updateMatrix, ranges, dispose) + class shape; typed renderer fields; base class linked to EventDispatcher by setPrototypeOf (pre-fill workaround) |
| `src/textures/TextureSource.js` | 5,318 | converted | `src/textures/TextureSource.lil` (+ `dom.lil`); TextureSource.tests.js green; textures.diff.mjs (getSize, toJSON root/meta, DataTexture/cube serialization, needsUpdate, Source warning); `id` last in Reflect.ownKeys (non-enumerable) |
| `src/textures/VideoFrameTexture.js` | 2,062 | converted | `src/textures/VideoTexture.lil`; upstream tests green; textures.diff.mjs with fake video/parent elements (rVFC re-arm, cancel, onpaint) + class shape; real DOM in rendering suite |
| `src/textures/VideoTexture.js` | 3,329 | converted | `src/textures/VideoTexture.lil`; upstream tests green; textures.diff.mjs with fake video/parent elements (rVFC re-arm, cancel, onpaint) + class shape; real DOM in rendering suite |
| `src/utils.js` | 12,516 | converted | 1334 upstream unit tests, same list as upstream (utils.tests.js green; setConsoleFunction routing differential, every importer redirected); 24,000 differential steps bit-equal; prototype/static shape equal |
