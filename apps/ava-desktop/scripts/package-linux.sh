#!/usr/bin/env bash
# Build the one-file Linux installer: apps/ava-desktop/dist/ava-desktop-linux.deb
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="0.1.0"
ARCH="$(dpkg --print-architecture)"
RES="$ROOT/stage/resources"
BIN="$ROOT/target/release/ava-desktop"
if [ ! -f "$BIN" ]; then echo "package-linux: build the release binary first" >&2; exit 1; fi
if [ ! -f "$RES/bundle.manifest.json" ]; then echo "package-linux: stage resources first" >&2; exit 1; fi
rm -rf "$ROOT/dist/deb"
PKG="$ROOT/dist/deb/ava-desktop_${VERSION}_${ARCH}"
mkdir -p "$PKG/DEBIAN" "$PKG/usr/lib/ava-desktop/resources" "$PKG/usr/bin" \
  "$PKG/usr/share/applications" "$PKG/usr/share/icons/hicolor/256x256/apps" \
  "$PKG/usr/share/doc/ava-desktop"
cp "$BIN" "$PKG/usr/lib/ava-desktop/ava-desktop"
chmod 755 "$PKG/usr/lib/ava-desktop/ava-desktop"
cp -a "$RES/." "$PKG/usr/lib/ava-desktop/resources/"
ln -s ../lib/ava-desktop/ava-desktop "$PKG/usr/bin/ava-desktop"
cp "$ROOT/packaging/linux/ava-desktop.desktop" "$PKG/usr/share/applications/ava-desktop.desktop"
cp "$RES/icons/icon-256.png" "$PKG/usr/share/icons/hicolor/256x256/apps/ava-desktop.png"
cp "$ROOT/THIRD_PARTY_NOTICES.md" "$PKG/usr/share/doc/ava-desktop/THIRD_PARTY_NOTICES.md"
INSTALLED_KB="$(du -sk "$PKG" | awk '{print $1}')"
cat > "$PKG/DEBIAN/control" <<EOF
Package: ava-desktop
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: ${ARCH}
Maintainer: shycodelix <avanteesports@gmail.com>
Installed-Size: ${INSTALLED_KB}
Depends: libc6 (>= 2.34), libgcc-s1, libstdc++6, libx11-6, libxcb1, libxcursor1, libxrandr2, libxi6, libxext6, libxrender1, libxfixes3, libxinerama1, libxkbcommon0, libxkbcommon-x11-0, libgl1, libegl1, libwayland-client0
Homepage: https://github.com/shycodelix/avante
Description: Ava for the desktop (everything bundled)
 One endless thread with memory, sessions and bots, model picker with use hints,
 watchers and schedules, connected apps and settings. The installer carries the
 Avante engine sidecar, the FCC router with its own CPython, static ffmpeg,
 llama-server, whisper-cli, TLS roots and fonts; the UI is pure Rust with no webview.
EOF
cat > "$PKG/DEBIAN/copyright" <<EOF
Format: https://www.debian.org/doc/packaging-manuals/copyright-format/1.0/
Upstream-Name: avante
Source: https://github.com/shycodelix/avante
Comment: MIT for this app; bundled components and their licences are listed in
 THIRD_PARTY_NOTICES.md and resources/licenses/.
EOF
dpkg-deb --build --root-owner-group "$PKG" "$ROOT/dist/ava-desktop-linux.deb" >/dev/null
BYTES="$(stat -c %s "$ROOT/dist/ava-desktop-linux.deb" 2>/dev/null || stat -f %z "$ROOT/dist/ava-desktop-linux.deb")"
echo "packaged: $ROOT/dist/ava-desktop-linux.deb (${BYTES} bytes, arch ${ARCH})"
echo "installer_bytes=${BYTES}" > "$ROOT/dist/linux-size.txt"
