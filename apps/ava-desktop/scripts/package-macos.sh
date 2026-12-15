#!/usr/bin/env bash
# Build the one-file macOS installer: apps/ava-desktop/dist/ava-desktop-macos.dmg
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="0.1.0"
RES="$ROOT/stage/resources"
BIN="$ROOT/target/release/ava-desktop"
if [ ! -f "$BIN" ]; then echo "package-macos: build the release binary first" >&2; exit 1; fi
if [ ! -f "$RES/bundle.manifest.json" ]; then echo "package-macos: stage resources first" >&2; exit 1; fi
DIST="$ROOT/dist"
rm -rf "$DIST/macos" "$DIST/dmg"
APPDIR="$DIST/macos/Ava Desktop.app"
mkdir -p "$APPDIR/Contents/MacOS" "$APPDIR/Contents/Resources"
cp "$BIN" "$APPDIR/Contents/MacOS/ava-desktop"
chmod 755 "$APPDIR/Contents/MacOS/ava-desktop"
cp -a "$RES/." "$APPDIR/Contents/Resources/"
cp "$ROOT/packaging/macos/Info.plist" "$APPDIR/Contents/Info.plist"
# Icon: build the iconset and let iconutil make the .icns when it is available,
# otherwise keep the PNG-chunk .icns make_icons.py already wrote.
ICONSET="$DIST/AppIcon.iconset"
mkdir -p "$ICONSET"
cp "$RES/icons/icon-16.png" "$ICONSET/icon_16x16.png"
cp "$RES/icons/icon-32.png" "$ICONSET/icon_16x16@2x.png"
cp "$RES/icons/icon-32.png" "$ICONSET/icon_32x32.png"
cp "$RES/icons/icon-64.png" "$ICONSET/icon_32x32@2x.png"
cp "$RES/icons/icon-128.png" "$ICONSET/icon_128x128.png"
cp "$RES/icons/icon-256.png" "$ICONSET/icon_128x128@2x.png"
cp "$RES/icons/icon-256.png" "$ICONSET/icon_256x256.png"
cp "$RES/icons/icon-512.png" "$ICONSET/icon_256x256@2x.png"
cp "$RES/icons/icon-512.png" "$ICONSET/icon_512x512.png"
cp "$RES/icons/icon-1024.png" "$ICONSET/icon_512x512@2x.png"
if command -v iconutil >/dev/null 2>&1 && iconutil -c icns "$ICONSET" -o "$APPDIR/Contents/Resources/AppIcon.icns" 2>/dev/null; then
  echo "icon: AppIcon.icns from iconutil"
else
  cp "$RES/icons/icon.icns" "$APPDIR/Contents/Resources/AppIcon.icns"
  echo "icon: AppIcon.icns from make_icons.py"
fi
if command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - "$APPDIR" >/dev/null 2>&1 || echo "codesign ad-hoc skipped"
fi
mkdir -p "$DIST/dmg"
cp -R "$APPDIR" "$DIST/dmg/"
ln -s /Applications "$DIST/dmg/Applications"
if ! hdiutil create -volname "Ava Desktop" -srcfolder "$DIST/dmg" -ov -format ULMO "$DIST/ava-desktop-macos.dmg" >/dev/null 2>&1; then
  hdiutil create -volname "Ava Desktop" -srcfolder "$DIST/dmg" -ov -format UDZO "$DIST/ava-desktop-macos.dmg" >/dev/null
fi
BYTES="$(stat -f %z "$DIST/ava-desktop-macos.dmg")"
echo "packaged: $DIST/ava-desktop-macos.dmg (${BYTES} bytes)"
echo "installer_bytes=${BYTES}" > "$DIST/macos-size.txt"
