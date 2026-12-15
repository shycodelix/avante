#!/usr/bin/env bash
# One-step install on a Windows runner from the downloaded NSIS .exe:
# silent install, run the installed app, send one chat message, print metrics.
set -uo pipefail
ART="${1:?usage: smoke-windows.sh <artifact-dir>}"
OUT="${2:-$PWD/smoke-out}"
mkdir -p "$OUT"
EXE="$(ls "$ART"/ava-desktop-windows-setup.exe | head -1)"
SIZE="$(stat -c %s "$EXE")"
echo "before: installer=$EXE size_bytes=$SIZE"
# Restrict PATH for the app launch to the OS itself so no host Node/Python/ffmpeg
# can be reached; the app resolves every runtime from its install folder.
CLEAN_PATH="/c/Windows/System32:/c/Windows"
for t in node python python3 ffmpeg; do
  if PATH="$CLEAN_PATH" command -v "$t" >/dev/null 2>&1; then echo "before: $t present under restricted PATH at $(PATH="$CLEAN_PATH" command -v "$t")"; else echo "before: $t absent under restricted PATH"; fi
done
EXE_WIN="$(cygpath -w "$EXE")"
T0="$(date +%s%3N 2>/dev/null || echo $(( $(date +%s) * 1000 )))"
# /S is the NSIS silent install. start /wait keeps the shell until it finishes.
if ! powershell.exe -NoProfile -Command "\$p = Start-Process -FilePath '$EXE_WIN' -ArgumentList '/S' -PassThru -Wait; exit \$p.ExitCode"; then echo "installer failed"; exit 1; fi
T1="$(date +%s%3N 2>/dev/null || echo $(( $(date +%s) * 1000 )))"
INSTALL_MS=$(( T1 - T0 ))
INSTDIR="$(cygpath -u "$LOCALAPPDATA")/Ava Desktop"
APP="$INSTDIR/ava-desktop.exe"
if [ ! -f "$APP" ]; then echo "app not installed at $APP"; ls -la "$INSTDIR" 2>/dev/null || true; exit 1; fi
echo "after: installed $APP size_bytes=$SIZE install_time_ms=$INSTALL_MS"
DATA_WIN="$(cygpath -w "$TEMP")\\ava-smoke-data-$$"
DATA="$(cygpath -u "$DATA_WIN")"
S0="$(date +%s%3N 2>/dev/null || echo $(( $(date +%s) * 1000 )))"
set +e
env AVA_DATA_DIR="$DATA_WIN" AVA_OFFLINE=1 PATH="$CLEAN_PATH" "$APP" --smoke-chat "hello from a clean windows runner" >"$OUT/smoke.log" 2>&1
SMOKE_EXIT=$?
S1="$(date +%s%3N 2>/dev/null || echo $(( $(date +%s) * 1000 )))"
SMOKE_MS=$(( S1 - S0 ))
cat "$OUT/smoke.log"
FIRST_FRAME="$(grep -o 'first-frame-ms=[0-9]*' "$OUT/smoke.log" | tail -1 | cut -d= -f2 | tr -d '\r')"
SMOKE_OK=0
if grep -q '^smoke: ok ' "$OUT/smoke.log" && [ "$SMOKE_EXIT" -eq 0 ]; then SMOKE_OK=1; fi
OUTSIDE=0
if [ -d "$HOME/.avante/desktop" ] && [ "$(cd "$HOME/.avante/desktop" 2>/dev/null && pwd)" != "$DATA_WIN" ]; then
  # DATA is under TEMP, not ~/.avante/desktop; any file there means a write escaped.
  if [ "$(find "$HOME/.avante/desktop" -type f 2>/dev/null | wc -l | tr -d ' ')" != "0" ]; then OUTSIDE=1; fi
fi
DATA_FILES="$(find "$DATA" -type f 2>/dev/null | wc -l | tr -d ' ')"
echo "after launch: installer_size_bytes=$SIZE install_time_ms=$INSTALL_MS first_launch_ms=${FIRST_FRAME:-0} launch_to_reply_ms=$SMOKE_MS smoke_ok=$SMOKE_OK data_files=$DATA_FILES outside_home_writes=$OUTSIDE"
cat > "$OUT/metrics.json" <<EOF
{"platform":"windows","installer":"ava-desktop-windows-setup.exe","installer_bytes":$SIZE,"install_ms":$INSTALL_MS,"first_frame_ms":${FIRST_FRAME:-0},"launch_to_reply_ms":$SMOKE_MS,"smoke_ok":$( [ "$SMOKE_OK" -eq 1 ] && echo true || echo false ),"data_files":$DATA_FILES,"outside_home_writes":$OUTSIDE}
EOF
if [ "$SMOKE_OK" -ne 1 ]; then exit 1; fi
