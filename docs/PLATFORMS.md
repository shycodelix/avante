# Platforms

Real setup steps, written from the code and CI. Every command below is one CI
runs; if a step cannot run on a platform, it says so instead of promising.

## Browser (web)

The SDK and packages are dependency-free ESM; a page imports them by relative
path or through a bundler alias. No build step is required.

```sh
# the starter (Core 2)
node examples/site-min/serve.mjs        # http://127.0.0.1:4320/
node examples/site-min/build.mjs        # dist/index.html for CI; package paths move up one level

# the sandbox space (Core 4)
node examples/sandbox-space/serve.mjs   # http://127.0.0.1:4310/
```

Node 22+ is all the servers need. In a browser, the WASM backends load from
`public/avante/` (raw + bindings); without them the JS mirror runs.

## Windows

```sh
cargo test --workspace --locked                      # native tests
cargo check --locked -p avante-engine --target wasm32-unknown-unknown --features bindings
npm ci && npm test                                   # node suites + smoke
```

CI: the `windows` job in `.github/workflows/ci.yml` runs Clippy with denied
warnings on every target and the workspace tests natively. A Tauri desktop
build uses the same workspace plus the shell's `src-tauri/` (see Core 3);
`@avante/app` itself needs no Windows-specific code — storage is injected.

## Linux

```sh
cargo test --workspace --locked
npm ci && npm run check                              # avante, wasm budget, orders, licences, skills, node suites, motion gate
bash scripts/build-avante.sh                         # rebuild the WASM artifacts (needs cargo + wasm-bindgen)
```

CI builds and tests here (`engine` and `build` jobs), including the
software-renderer captures at 390 and 1440, DPR 2 (`xvfb-run` + SwiftShader).

## macOS

Same commands as Linux. The WASM build is target-independent
(`wasm32-unknown-unknown`); native tests run on the host toolchain.

```sh
cargo test --workspace --locked
npm run typecheck                                    # tsc over SDK declarations, types-fixture and the typed gate scripts
```

## iOS

Compile-and-link stage only — honestly, nothing runs on a device in CI.

```sh
rustup target add aarch64-apple-ios
cargo check --locked -p avante-engine --target aarch64-apple-ios
```

The `mobile` job in CI does exactly this (check = compile; link follows from
the same object set). There is no Xcode project, no signing, and no simulator
run yet: an iOS app shell needs Andrew's Apple Developer account and a
signing identity before anything beyond compile-and-link can be verified.

## Android

Compile-and-link stage only, same honesty as iOS.

```sh
rustup target add aarch64-linux-android
cargo check --locked -p avante-engine --target aarch64-linux-android
```

No NDK project, no APK, no on-device run in CI. Needs Andrew's Android
signing keystore before a signed build can exist.

## What CI proves, by platform

| Platform | Proven in CI | Not proven |
|---|---|---|
| Browser | site-min build + sandbox captures (390/1440, DPR 2), motion gate | Real GPU frame rates |
| Windows | Clippy `-D warnings`, native cargo tests | Tauri window interaction (host-driven) |
| Linux | Full check chain, WASM build, captures on SwiftShader | — |
| macOS | cargo check/test matrix entry | Notarised build |
| iOS | Compile (`cargo check`, aarch64-apple-ios) | Link against a device SDK, run, sign (needs Andrew's account) |
| Android | Compile (`cargo check`, aarch64-linux-android) | APK, run, sign (needs Andrew's keystore) |
