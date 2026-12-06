# Avante Engine

Standalone extraction of the Avante Engine from `shycodelix-site`, pinned to commit `222f4e4177b4ff134b53d48bfc2c18de0cd0831c`.

The Rust core lives in `crates/avante-engine`; the browser SDK is in `packages/avante-engine-sdk`. The checked-in WebAssembly artifacts are in `public/avante/`.

## Build and test

The root Cargo workspace exposes `avante-engine` as a native Rust library and owns
its lockfile and release profile. Install Node.js and Rust, then prepare the
WebAssembly target and matching binding generator:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130
cargo test --workspace --locked
cargo check --locked -p avante-engine --target wasm32-unknown-unknown --features bindings
npm run build
npm test
```

`npm run build` compiles both the raw ABI WASM module and the wasm-bindgen module,
regenerates `public/avante/build.json`, and verifies the artifacts. `npm test` runs
the locked Rust tests, artifact/ABI checks, and the headless WASM smoke test. CI also
checks the wasm-bindgen target and runs the native query benchmark.

To repeat the collision/raycast scaling measurements locally, run:

```sh
cargo bench --locked -p avante-engine --bench queries
```

The benchmark reports median query time at 16, 128, 1,024 and 4,096 shapes per
kind (targets plus boxes for raycasts, walls for body steps), including ray misses
and body steps with and without contact. It establishes the current linear-query
baseline without selecting a broad-phase design.

The raw module is the JavaScript runtime's fallback; the bindings module and
generated glue provide the typed `Avante` class. Keep the SDK's `STATE` layout and
Rust ABI in sync.
