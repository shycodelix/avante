#!/usr/bin/env bash
# Build Avante Engine: the raw ABI module and the wasm-bindgen pair, run Binaryen
# 134's wasm-opt over both, then stamp them and prove the stamps match.
#
# Two artifacts, on purpose. The raw module has no imports and instantiates with
# an empty import object, which is why it is the fallback. The typed module needs
# generated glue, so it ships as `pkg/` beside it. The `bindings` feature is what
# keeps them apart: build without it and wasm-bindgen cannot leak in.
set -euo pipefail
cd "$(dirname "$0")/.."

# rustup installs here; a login shell would have it, a build agent might not.
export PATH="$HOME/.cargo/bin:$PATH"
# Binaryen 134 from its GitHub release tarball; CI puts its bin/ on PATH.
export WASM_OPT="${WASM_OPT:-wasm-opt}"

CRATE=crates/avante-engine
WASM="target/wasm32-unknown-unknown/release/avante_engine.wasm"

# The crate's wasm-bindgen pin is the one version the glue is generated for: a
# newer CLI emits glue for a different crate version and the mismatch only shows
# as an instantiation error in a browser.
PINNED_BINDGEN="$(grep -o 'wasm-bindgen = { version = "[0-9.]*"' "$CRATE/Cargo.toml" | grep -o '[0-9][0-9.]*' | head -n1)"
BINDGEN_INSTALL="cargo install wasm-bindgen-cli --version ${PINNED_BINDGEN} --locked"

check_wasm_bindgen_version() {
  local installed
  installed="$(wasm-bindgen --version 2>/dev/null | awk '{print $2}' | head -n1)"
  if [ -z "$installed" ]; then
    echo "build-avante: wasm-bindgen version could not be read; install it with:" >&2
    echo "  $BINDGEN_INSTALL" >&2
    return 1
  fi
  if [ "$installed" != "$PINNED_BINDGEN" ]; then
    echo "build-avante: wasm-bindgen $installed does not match the pinned $PINNED_BINDGEN in $CRATE/Cargo.toml. Install it with:" >&2
    echo "  $BINDGEN_INSTALL" >&2
    return 1
  fi
}

# The version compare is its own path so the property test can exercise it with
# a fake CLI, without cargo or the wasm targets on the machine.
if [ "${1:-}" = "--check-wasm-bindgen" ]; then
  check_wasm_bindgen_version
  exit 0
fi

command -v cargo >/dev/null 2>&1 || {
  echo "build-avante: cargo not found. Install rustup and add wasm32-unknown-unknown." >&2
  exit 1
}
command -v wasm-bindgen >/dev/null 2>&1 || {
  echo "build-avante: wasm-bindgen not found. Install it with:" >&2
  echo "  $BINDGEN_INSTALL" >&2
  exit 1
}
check_wasm_bindgen_version
command -v "$WASM_OPT" >/dev/null 2>&1 || {
  echo "build-avante: wasm-opt (Binaryen 134) not found. Download binaryen-version_134.a-x86_64-linux.tar.gz from github.com/WebAssembly/binaryen/releases/tag/version_134.a and add its bin/ to PATH." >&2
  exit 1
}

# 1. The raw module, and its copy where the site serves it. Copy before the
#    bindings build overwrites the same target path.
cargo build --release --locked --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown
cp "$WASM" public/avante/avante_engine.wasm

# 2. The typed module. `strip` would remove the `target_features` section that
#    wasm-bindgen reads, so it is turned off for this build only; the raw module
#    keeps its smaller stripped size.
CARGO_PROFILE_RELEASE_STRIP=false \
  cargo build --release --locked --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown --features bindings

mkdir -p public/avante/pkg
wasm-bindgen --target web --no-typescript \
  --out-dir public/avante/pkg --out-name avante_engine "$WASM"

# 3. One Binaryen pass over both committed artifacts, with before/after bytes.
node scripts/optimize-wasm.mjs \
  "raw module=public/avante/avante_engine.wasm" \
  "bindings module=public/avante/pkg/avante_engine_bg.wasm"

# 4. Stamp both, then check the stamps against the files on disk.
node scripts/stamp-avante.mjs
node scripts/check-avante.mjs
