# Avante Engine

Standalone extraction of the Avante Engine from `shycodelix-site`, pinned to commit `222f4e4177b4ff134b53d48bfc2c18de0cd0831c`.

The Rust core lives in `crates/avante-engine`; the browser SDK is in `packages/avante-engine-sdk`. The checked-in WebAssembly artifacts are in `public/avante/`.

## Build and test

Install Node.js and Rust, then prepare the WebAssembly target and matching binding generator:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130
npm run build
npm test
```

`npm run build` compiles both the raw ABI WASM module and the wasm-bindgen module, regenerates `public/avante/build.json`, and verifies the artifacts. `npm test` runs the Rust tests, artifact/ABI checks, and the headless WASM smoke test.

The raw module is the JavaScript runtime's fallback; the bindings module and generated glue provide the typed `Avante` class. Keep the SDK's `STATE` layout and Rust ABI in sync.
