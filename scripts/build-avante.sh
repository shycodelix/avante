#!/usr/bin/env bash
# Build Avante Engine: the raw ABI module and the wasm-bindgen pair, then stamp
# both and prove the stamps match.
#
# Two artifacts, on purpose. The raw module has no imports and instantiates with
# an empty import object, which is why it is the fallback. The typed module needs
# generated glue, so it ships as `pkg/` beside it. The `bindings` feature is what
# keeps them apart: build without it and wasm-bindgen cannot leak in.
set -euo pipefail
cd "$(dirname "$0")/.."

# rustup installs here; a login shell would have it, a build agent might not.
export PATH="$HOME/.cargo/bin:$PATH"

CRATE=crates/avante-engine
WASM="$CRATE/target/wasm32-unknown-unknown/release/avante_engine.wasm"

command -v cargo >/dev/null 2>&1 || {
  echo "build-avante: cargo not found. Install rustup and add wasm32-unknown-unknown." >&2
  exit 1
}
command -v wasm-bindgen >/dev/null 2>&1 || {
  echo "build-avante: wasm-bindgen not found. Install it with:" >&2
  echo "  cargo install wasm-bindgen-cli --version $(grep -o 'wasm-bindgen = { version = "[0-9.]*"' "$CRATE/Cargo.toml" | grep -o '[0-9][0-9.]*')" >&2
  exit 1
}

# 1. The raw module, and its copy where the site serves it. Copy before the
#    bindings build overwrites the same target path.
cargo build --release --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown
cp "$WASM" public/avante/avante_engine.wasm

# 2. The typed module. `strip` would remove the `target_features` section that
#    wasm-bindgen reads, so it is turned off for this build only; the raw module
#    keeps its smaller stripped size.
CARGO_PROFILE_RELEASE_STRIP=false \
  cargo build --release --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown --features bindings

mkdir -p public/avante/pkg
wasm-bindgen --target web --no-typescript \
  --out-dir public/avante/pkg --out-name avante_engine "$WASM"

# 3. Stamp both, then check the stamps against the files on disk.
node scripts/stamp-avante.mjs
node scripts/check-avante.mjs
