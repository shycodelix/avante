#!/usr/bin/env bash
# Stage every runtime dependency inside apps/ava-desktop/stage/resources.
# Linux and macOS. Windows uses stage.ps1.
#
# Inputs: cargo, uv (0.13.7+), python3, curl, tar, gzip, git; Linux also needs CMake and C++.
# Outputs: stage/resources/{bin,fcc,certs,fonts,icons,licenses} and
#          stage/resources/bundle.manifest.json
set -euo pipefail

PLATFORM="${1:-linux}"
if [ "$PLATFORM" != "linux" ] && [ "$PLATFORM" != "macos" ]; then
  echo "usage: stage.sh <linux|macos>" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
WORK="${RUNNER_TEMP:-/tmp}/ava-desktop-stage"
STAGE="$ROOT/stage"
RES="$STAGE/resources"
rm -rf "$STAGE" "$WORK"
mkdir -p "$RES/bin" "$RES/fcc/src" "$RES/fcc/python" "$RES/fcc/site-packages" "$RES/certs" "$RES/fonts" "$RES/icons" "$RES/licenses" "$WORK/llama" "$WORK/dl"

say() { printf 'stage[%s]: %s\n' "$PLATFORM" "$*"; }

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'; else shasum -a 256 "$1" | awk '{print $1}'; fi
}

fetch_checked() {
  local url="$1" sha="$2" dest="$3"
  say "download $(basename "$dest")"
  curl -fsSL --retry 4 --retry-delay 2 -o "$dest" "$url"
  local got
  got="$(sha256_of "$dest")"
  if [ "$got" != "$sha" ]; then
    echo "stage: sha256 mismatch for $dest: got $got want $sha" >&2
    exit 1
  fi
}

# ---------------------------------------------------------------- assets ----
cp "$ROOT/assets/fonts/dm-sans-variable.ttf" "$RES/fonts/"
cp "$ROOT/assets/fonts/silkscreen.ttf" "$RES/fonts/"
cp "$ROOT/assets/fonts/dm-sans-OFL.txt" "$RES/fonts/"
cp "$ROOT/assets/fonts/silkscreen-OFL.txt" "$RES/fonts/"
cp "$ROOT/assets/cacert.pem" "$RES/certs/cacert.pem"
cp "$ROOT/assets/ffmpeg.LICENSE" "$RES/licenses/ffmpeg.LICENSE"
cp "$ROOT/assets/llama.cpp.LICENSE" "$RES/licenses/llama.cpp.LICENSE"
cp "$ROOT/assets/PYTHON_LICENSE.txt" "$RES/licenses/PYTHON_LICENSE.txt"
cp "$ROOT/assets/cacert.LICENSE.txt" "$RES/licenses/cacert.LICENSE.txt"
cp "$REPO/vendor/free-claude-code/LICENSE" "$RES/licenses/free-claude-code.LICENSE"
cp "$ROOT/THIRD_PARTY_NOTICES.md" "$RES/THIRD_PARTY_NOTICES.md"
python3 "$ROOT/packaging/make_icons.py" --out "$RES/icons"

# ------------------------------------------------------- Rust binaries -----
say "cargo build --release (ava-desktop, ava-engine-sidecar)"
cargo build --release --manifest-path "$ROOT/Cargo.toml" -p ava-desktop -p ava-engine-sidecar
cp "$ROOT/target/release/ava-engine-sidecar" "$RES/bin/ava-engine-sidecar"
chmod +x "$RES/bin/ava-engine-sidecar"
# The app binary is copied by the packaging step, not into resources.

# ------------------------------------------------------------- ffmpeg ------
ARCH="$(uname -m)"
if [ "$PLATFORM" = "linux" ]; then
  if [ "$ARCH" != "x86_64" ]; then echo "stage: linux arch $ARCH not supported by pinned ffmpeg/llama assets" >&2; exit 1; fi
  if [ -n "${AVA_FFMPEG_SOURCE_KIT:-}" ]; then
    # R-445 opt-in only: source-built candidate from a complete verified v1 kit.
    # The default installer keeps the legacy pinned binary until release review.
    say "FFmpeg from verified source kit (R-445, opt-in)"
    bash "$ROOT/scripts/stage-ffmpeg-source.sh" "$RES" "$WORK/ffmpeg-source" "$AVA_FFMPEG_SOURCE_KIT"
  else
    fetch_checked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-x64.gz" \
      "bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa" "$WORK/dl/ffmpeg.gz"
    gzip -dc "$WORK/dl/ffmpeg.gz" > "$RES/bin/ffmpeg"
    chmod +x "$RES/bin/ffmpeg"
    # R-438: verify the raw executable and archive the exact release metadata.
    if [ "$(sha256_of "$RES/bin/ffmpeg")" != "e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99" ]; then
      echo "stage: decompressed FFmpeg SHA256 mismatch" >&2
      exit 1
    fi
    fetch_checked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/linux-x64.README" \
      "72f4b1b06d419d22ace6e7cc75f06826f90737345aa0b1736158929f4aacc537" "$RES/licenses/ffmpeg-linux-x64.README"
    fetch_checked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/linux-x64.LICENSE" \
      "8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903" "$RES/licenses/ffmpeg-linux-x64.LICENSE"
  fi

  fetch_checked "https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-ubuntu-x64.tar.gz" \
    "59087e9af2e630a53bc41949c297b69a34d8c2b5aa6b60e1aa1fe11804d0a76b" "$WORK/dl/llama.tar.gz"
  tar -xzf "$WORK/dl/llama.tar.gz" -C "$WORK/llama"

  # Build the pinned offline CPU runtime. Only the executable and licence travel.
  fetch_checked "https://codeload.github.com/ggml-org/whisper.cpp/tar.gz/c331e9ca30b539cb5104150cabd654b6d6cd011c" \
    "eb9477674d4688b6ceb2681730b1ebb7967c14330e951a8dd30a925feaa11643" "$WORK/dl/whisper.tar.gz"
  mkdir -p "$WORK/whisper"
  tar -xzf "$WORK/dl/whisper.tar.gz" --strip-components=1 -C "$WORK/whisper"
  cmake -S "$WORK/whisper" -B "$WORK/whisper-build" -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF -DGGML_OPENMP=OFF -DGGML_SSE42=OFF \
    -DGGML_AVX=OFF -DGGML_AVX2=OFF -DGGML_BMI2=OFF -DGGML_FMA=OFF -DGGML_F16C=OFF \
    -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_EXAMPLES=ON -DWHISPER_BUILD_SERVER=OFF \
    -DWHISPER_COMMON_FFMPEG=OFF
  cmake --build "$WORK/whisper-build" --target whisper-cli --parallel 2
  install -m 755 "$WORK/whisper-build/bin/whisper-cli" "$RES/bin/whisper-cli"
  install -m 644 "$WORK/whisper/LICENSE" "$RES/licenses/whisper.cpp.LICENSE"
  "$RES/bin/whisper-cli" --version
else
  if [ "$ARCH" = "arm64" ]; then
    fetch_checked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-darwin-arm64.gz" \
      "8923876afa8db5585022d7860ec7e589af192f441c56793971276d450ed3bbfa" "$WORK/dl/ffmpeg.gz"
    fetch_checked "https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-macos-arm64.tar.gz" \
      "3eca6041c3a4e1a42c56136c34b88c55f5dc52028b8947f3e688548de1d7b1c9" "$WORK/dl/llama.tar.gz"
  else
    fetch_checked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-darwin-x64.gz" \
      "929b375c1182d956c51f7ac25e0b2b0411fb01f6f407aa15c9758efeb4242106" "$WORK/dl/ffmpeg.gz"
    fetch_checked "https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-macos-x64.tar.gz" \
      "3c8fd1a9910907f13bb47481499222bad2ad47d23772347cb1c16663ace83a0f" "$WORK/dl/llama.tar.gz"
  fi
  gzip -dc "$WORK/dl/ffmpeg.gz" > "$RES/bin/ffmpeg"
  chmod +x "$RES/bin/ffmpeg"
  tar -xzf "$WORK/dl/llama.tar.gz" -C "$WORK/llama"
fi

LLAMA_BIN="$(find "$WORK/llama" -type f -name llama-server | head -1)"
if [ -z "$LLAMA_BIN" ]; then echo "stage: llama-server not found in the archive" >&2; exit 1; fi
LLAMA_DIR="$(dirname "$LLAMA_BIN")"
cp "$LLAMA_BIN" "$RES/bin/llama-server"
chmod +x "$RES/bin/llama-server"
# Shared libraries that ship with llama-server travel with it, wherever the
# archive puts them (bin/ beside the server or a sibling lib/); -L keeps the
# SONAME filenames the server's DT_NEEDED entries ask for.
find "$WORK/llama" \( -type f -o -type l \) \( -name 'lib*.so*' -o -name '*.dylib' \) -exec cp -L {} "$RES/bin/" \;
if [ "$PLATFORM" = "macos" ]; then
  # Point llama-server and every bundled dylib at their neighbours in bin/, then
  # ad-hoc sign each Mach-O so arm64 macOS runs them (install_name_tool breaks
  # the linker's signature).
  for target in "$RES/bin"/*; do
    [ -f "$target" ] || continue
    case "$target" in *.dylib) ;; *) continue ;; esac
    install_name_tool -id "@loader_path/$(basename "$target")" "$target" 2>/dev/null || true
  done
  for target in "$RES/bin/llama-server" "$RES"/bin/*.dylib; do
    [ -f "$target" ] || continue
    otool -L "$target" 2>/dev/null | tail -n +2 | awk '{print $1}' | while read -r dep; do
      depbase="$(basename "$dep")"
      if [ -f "$RES/bin/$depbase" ] && [ "$dep" != "@loader_path/$depbase" ]; then
        install_name_tool -change "$dep" "@loader_path/$depbase" "$target" 2>/dev/null || true
      fi
    done
  done
  for exe in "$RES/bin/ava-engine-sidecar" "$RES/bin/ffmpeg" "$RES/bin/llama-server" "$RES"/bin/*.dylib; do
    [ -f "$exe" ] || continue
    codesign --force --sign - "$exe" >/dev/null 2>&1 || true
  done
fi
if [ "$PLATFORM" = "linux" ]; then
  # Bundle any non-glibc shared library llama-server needs (libgomp, etc.).
  ldd "$RES/bin/llama-server" | awk '{print $3}' | while read -r lib; do
    [ -n "$lib" ] || continue
    [ -f "$lib" ] || continue
    base="$(basename "$lib")"
    case "$base" in
      libc.so.6|libm.so.6|libdl.so.2|libpthread.so.0|librt.so.1|libresolv.so.2|ld-linux-x86-64.so.2) ;;
      *) cp -n "$lib" "$RES/bin/" || true ;;
    esac
  done
fi
chmod +x "$RES/bin/"* 2>/dev/null || true

# ---------------------------------------------------------------- FCC -------
if ! command -v uv >/dev/null 2>&1; then
  say "installing uv (build tool only; not shipped)"
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi
export UV_PYTHON_PREFERENCE=only-managed
say "uv python install 3.12"
uv python install 3.12
say "uv sync vendor/free-claude-code (frozen, no dev, no project install)"
UV_PYTHON=3.12 UV_PROJECT_ENVIRONMENT="$WORK/fcc-venv" uv sync --frozen --no-dev --no-install-project --project "$REPO/vendor/free-claude-code"

BASE_PY="$(uv python find 3.12)"
PY_PREFIX="$(dirname "$(dirname "$BASE_PY")")"
say "bundling CPython from $PY_PREFIX"
mkdir -p "$RES/fcc/python"
cp -a "$PY_PREFIX/." "$RES/fcc/python/"
SP="$(find "$WORK/fcc-venv" -type d -name site-packages | head -1)"
if [ -z "$SP" ]; then echo "stage: FCC site-packages not found" >&2; exit 1; fi
cp -a "$SP/." "$RES/fcc/site-packages/"
cp -a "$REPO/vendor/free-claude-code/src/free_claude_code" "$RES/fcc/src/free_claude_code"
cp "$ROOT/packaging/fcc/run_fcc.py" "$RES/fcc/run_fcc.py"
python3 "$ROOT/scripts/sanitize_python.py" "$RES/fcc"
# Drop static archives and caches the runtime never needs.
find "$RES/fcc" -type f \( -name '*.a' -o -name '*.pyc' -o -name '*.pyo' \) -delete
for sp_dir in "$RES"/fcc/python/lib/python3.*/site-packages; do
  [ -d "$sp_dir" ] && rm -rf "$sp_dir"
done

# Verify the bundled python exists where the manifest expects it.
if [ ! -x "$RES/fcc/python/bin/python3.12" ] && [ ! -x "$RES/fcc/python/bin/python3" ]; then
  echo "stage: bundled python not found under $RES/fcc/python/bin" >&2
  ls -la "$RES/fcc/python/bin" >&2 || true
  exit 1
fi

# --------------------------------------------------------- symlink guard ----
while IFS= read -r link; do
  target="$(python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$link")"
  case "$target" in
    "$STAGE"/*|"$STAGE") ;;
    *) echo "stage: symlink escapes the stage: $link -> $target" >&2; exit 1 ;;
  esac
done < <(find "$STAGE" -type l)

# -------------------------------------------------------------- manifest ----
python3 "$ROOT/scripts/write_manifest.py" "$RES" "$PLATFORM"
say "staged $(du -sh "$RES" | awk '{print $1}') at $RES"
