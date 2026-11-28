# threelil

Three.js (`three@0.187.0`, tag `r187`) reimplemented in LilScript. Public package = same API as `three`.

- Ledger: `PORT_STATUS.md` (every upstream file, status, evidence). Design and measured decisions: `docs/design.md`.
- Compiler: `LILSCRIPT_COMPILER=~/lilscript/target/release/lilscript`, one compiler job at a time on this Mac.
- Upstream source and tests: `vendor/three` (submodule, never edited).
- Never edit `~/lilscript/src`; compiler problems go to `docs/compiler-issues.md` with a minimal repro.
- Behaviour must match upstream exactly; size and runtime speed both have to beat the original builds.
