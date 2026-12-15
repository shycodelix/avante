#!/usr/bin/env bash
# One-step install on a fresh macOS runner from the downloaded .dmg:
# attach, copy the app to /Applications, launch, send one chat message.
set -uo pipefail
ART="${1:?usage: smoke-macos.sh <artifact-dir>}"
OUT="${2:-$PWD/smoke-out}"
mkdir -p "$OUT"
DMG="$(ls "$ART"/ava-desktop-macos.dmg | head -1)"
SIZE="$(stat -f %z "$DMG")"
echo "before: installer=$DMG size_bytes=$SIZE"
for t in node ffmpeg ffprobe; do
  if command -v "$t" >/dev/null 2>&1; then echo "before: $t present at $(command -v "$t") (not used by the app)"; else echo "before: $t absent"; fi
done
MOUNT="/tmp/ava-dmg-$$"
mkdir -p "$MOUNT"
T0="$(date +%s)"
hdiutil attach -nobrowse -readonly -mountpoint "$MOUNT" "$DMG" >/dev/null
APP="/Applications/Ava Desktop.app"
rm -rf "$APP"
if [ -w /Applications ]; then
  cp -R "$MOUNT/Ava Desktop.app" "$APP"
else
  sudo cp -R "$MOUNT/Ava Desktop.app" "$APP"
fi
hdiutil detach "$MOUNT" >/dev/null 2>&1 || true
rmdir "$MOUNT" 2>/dev/null || true
T1="$(date +%s)"
INSTALL_MS=$(( (T1 - T0) * 1000 ))
echo "after: installed $APP size_bytes=$SIZE install_time_ms=$INSTALL_MS"
xattr -dr com.apple.quarantine "$APP" 2>/dev/null || true
DATA="/tmp/ava-smoke-data-$$"
BEFORE_AVANTE="$(ls -A "$HOME/.avante" 2>/dev/null | sort || true)"
S0="$(date +%s)"
set +e
env AVA_DATA_DIR="$DATA" AVA_OFFLINE=1 PATH="/usr/bin:/bin:/usr/sbin:/sbin" "$APP/Contents/MacOS/ava-desktop" --smoke-chat "hello from a clean mac" >"$OUT/smoke.log" 2>&1
SMOKE_EXIT=$?
set -e
S1="$(date +%s)"
SMOKE_MS=$(( (S1 - S0) * 1000 ))
cat "$OUT/smoke.log"
FIRST_FRAME="$(grep -o 'first-frame-ms=[0-9]*' "$OUT/smoke.log" | tail -1 | cut -d= -f2)"
AFTER_AVANTE="$(ls -A "$HOME/.avante" 2>/dev/null | sort || true)"
SMOKE_OK=0
if grep -q '^smoke: ok ' "$OUT/smoke.log" && [ "$SMOKE_EXIT" -eq 0 ]; then SMOKE_OK=1; fi
OUTSIDE=0
if [ "$BEFORE_AVANTE" != "$AFTER_AVANTE" ]; then OUTSIDE=1; fi
DATA_FILES="$(find "$DATA" -type f 2>/dev/null | wc -l | tr -d ' ')"
echo "after launch: installer_size_bytes=$SIZE install_time_ms=$INSTALL_MS first_launch_ms=${FIRST_FRAME:-0} launch_to_reply_ms=$SMOKE_MS smoke_ok=$SMOKE_OK data_files=$DATA_FILES outside_home_writes=$OUTSIDE"
cat > "$OUT/metrics.json" <<EOF
{"platform":"macos","installer":"ava-desktop-macos.dmg","installer_bytes":$SIZE,"install_ms":$INSTALL_MS,"first_frame_ms":${FIRST_FRAME:-0},"launch_to_reply_ms":$SMOKE_MS,"smoke_ok":$( [ "$SMOKE_OK" -eq 1 ] && echo true || echo false ),"data_files":$DATA_FILES,"outside_home_writes":$OUTSIDE}
EOF
if [ "$SMOKE_OK" -ne 1 ]; then exit 1; fi
