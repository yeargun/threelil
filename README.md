# threelil

[Three.js](https://threejs.org) r187 (`three@0.187.0`) reimplemented in [LilScript](https://lilscript.eddocu.com).
The public package has the same API as `three`; LilScript apps compiled together with threelil get a
closed-world build.

Work in progress: see [PORT_STATUS.md](PORT_STATUS.md) for every upstream file and its evidence, and
[docs/design.md](docs/design.md) for the design and measurements.

```sh
git submodule update --init      # vendor/three = mrdoob/three.js r187
npm ci
npm run build                    # LILSCRIPT_COMPILER=/path/to/lilscript (default ~/lilscript/target/release/lilscript)
npm test                         # upstream unit tests (unchanged) + differential tests
```

License: MIT. Three.js is © 2010-2026 three.js authors (MIT, `LICENSE.three`).
