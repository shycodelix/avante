#!/usr/bin/env bash
# Build the one-file Windows installer: apps/ava-desktop/dist/ava-desktop-windows-setup.exe
# Run from Git Bash on Windows (NSIS must be on PATH).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="0.1.0"
RES="$ROOT/stage/resources"
BIN="$ROOT/target/release/ava-desktop.exe"
if [ ! -f "$BIN" ]; then echo "package-windows: build the release binary first" >&2; exit 1; fi
if [ ! -f "$RES/bundle.manifest.json" ]; then echo "package-windows: stage resources first" >&2; exit 1; fi
mkdir -p "$ROOT/dist"
OUT="$ROOT/dist/ava-desktop-windows-setup.exe"
RES_WIN="$(cygpath -w "$RES")"
BIN_WIN="$(cygpath -w "$BIN")"
ICON_WIN="$(cygpath -w "$RES/icons/icon.ico")"
OUT_WIN="$(cygpath -w "$OUT")"
NSI_WIN="$(cygpath -w "$ROOT/packaging/windows/installer.nsi")"
makensis "/DVERSION=${VERSION}" "/DSTAGE=${RES_WIN}" "/DAPPEXE=${BIN_WIN}" "/DICON=${ICON_WIN}" "/DOUTFILE=${OUT_WIN}" "$NSI_WIN"
BYTES="$(stat -c %s "$OUT")"
echo "packaged: $OUT (${BYTES} bytes)"
echo "installer_bytes=${BYTES}" > "$ROOT/dist/windows-size.txt"
