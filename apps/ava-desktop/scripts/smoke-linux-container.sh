#!/usr/bin/env bash
# Runs inside a clean ubuntu:24.04 container with only the installer mounted at
# /artifact and an output folder at /out. No Node, Python, ffmpeg, WebView or
# model runtime is installed by hand. Xvfb (the virtual monitor) and Mesa's
# software GL are the only test-harness packages installed; everything else the
# app needs comes from the installer.
set -uo pipefail
ART="${ART:-/artifact}"
OUT="${OUT:-/out}"
mkdir -p "$OUT"

echo "== before =="
for t in node npm python3 ffmpeg ffprobe; do
  if command -v "$t" >/dev/null 2>&1; then echo "before: $t present at $(command -v "$t")"; else echo "before: $t absent"; fi
done

apt-get update -qq >/dev/null
# Virtual monitor + software GL: not app runtime dependencies.
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends \
  xvfb xauth libgl1-mesa-dri libegl-mesa0 >/dev/null
id tester >/dev/null 2>&1 || useradd -m -s /bin/bash tester
chmod 777 "$OUT"

INSTALLER="$(ls "$ART"/ava-desktop-linux.deb | head -1)"
SIZE="$(stat -c %s "$INSTALLER")"
echo "before: installer=$INSTALLER size_bytes=$SIZE"
BEFORE_HOME="$(find /home/tester -mindepth 1 2>/dev/null | sort)"

T0="$(date +%s%N)"
if ! DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "$INSTALLER" >"$OUT/install.log" 2>&1; then
  cat "$OUT/install.log"
  exit 1
fi
T1="$(date +%s%N)"
INSTALL_MS=$(( (T1 - T0) / 1000000 ))
echo "after: installed ava-desktop at $(command -v ava-desktop) size_bytes=$SIZE install_time_ms=$INSTALL_MS"

DATA="/home/tester/.avante/desktop"
# The runtime is private to the installer and needs neither PATH nor model weights.
if command -v whisper-cli >/dev/null 2>&1; then
  echo "smoke: unexpected system whisper-cli" >&2
  exit 1
fi
if ! su -s /bin/bash tester -c "cd /home/tester && env -u AVA_RESOURCE_DIR AVA_DATA_DIR=$DATA AVA_OFFLINE=1 ava-desktop --doctor" >"$OUT/doctor.json" 2>&1 ||
   ! grep -Fq '"key": "run:whisper-cli"' "$OUT/doctor.json" ||
   ! grep -Fq '"detail": "whisper.cpp version: ' "$OUT/doctor.json" ||
   ! grep -Fq '"path": "/usr/lib/ava-desktop/resources/bin/whisper-cli"' "$OUT/doctor.json" ||
   ! test -s /usr/lib/ava-desktop/resources/licenses/whisper.cpp.LICENSE ||
   find /usr/lib/ava-desktop/resources \( -iname '*.gguf' -o -iname 'ggml-*.bin' -o -iname 'for-tests-*.bin' \) -print -quit | grep -q .; then
  cat "$OUT/doctor.json"
  echo "smoke: installed whisper runtime, MIT notice or weight exclusion failed" >&2
  exit 1
fi
echo "smoke: installed whisper-cli verified"
# R-384: assert the installed app exposes the explicit offline export smoke
# entrypoint before running it. The old installer has no such coverage.
if ! su -s /bin/bash tester -c "cd /home/tester && env -u AVA_RESOURCE_DIR ava-desktop --help" >"$OUT/help.txt" 2>&1 ||
   ! grep -Fq -- "--smoke-export" "$OUT/help.txt"; then
  cat "$OUT/help.txt"
  echo "R-384 RED: installed export smoke entrypoint is missing" >&2
  exit 1
fi
S0="$(date +%s%N)"
set +e
su -s /bin/bash tester -c "cd /home/tester && env AVA_DATA_DIR=$DATA AVA_OFFLINE=1 LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s '-screen 0 1280x800x24' ava-desktop --smoke-chat 'hello from a clean container'" >"$OUT/smoke.log" 2>&1
SMOKE_EXIT=$?
S1="$(date +%s%N)"
SMOKE_MS=$(( (S1 - S0) / 1000000 ))
cat "$OUT/smoke.log"
FIRST_FRAME="$(grep -o 'first-frame-ms=[0-9]*' "$OUT/smoke.log" | tail -1 | cut -d= -f2)"
SMOKE_OK=0
if grep -q '^smoke: ok ' "$OUT/smoke.log" && [ "$SMOKE_EXIT" -eq 0 ]; then SMOKE_OK=1; fi

AFTER_HOME="$(find /home/tester -mindepth 1 2>/dev/null | sort)"
OUTSIDE="$(comm -13 <(printf '%s\n' "$BEFORE_HOME") <(printf '%s\n' "$AFTER_HOME") | grep -v -E '^/home/tester/\.avante/desktop|^/home/tester/\.avante$' || true)"
DATA_FILES="$(find "$DATA" -type f 2>/dev/null | wc -l | tr -d ' ')"

# The bundled FCC router boots with its own CPython and answers /health.
# The dummy key is a smoke-test value only; no real provider is called.
mkdir -p /home/tester/fcc-test
chown -R tester:tester /home/tester/fcc-test
FCC_OK=0
F0="$(date +%s%N)"
su -s /bin/bash tester -c "cd /home/tester/fcc-test && env HOME=/home/tester/fcc-test PYTHONPATH=/usr/lib/ava-desktop/resources/fcc/src:/usr/lib/ava-desktop/resources/fcc/site-packages PYTHONDONTWRITEBYTECODE=1 PYTHONNOUSERSITE=1 PATH=/usr/lib/ava-desktop/resources/bin:/usr/lib/ava-desktop/resources/fcc/python/bin HOST=127.0.0.1 PORT=8082 FCC_OPEN_BROWSER=false PROXY_AUTH_ENABLED=false MESSAGING_PLATFORM=none VOICE_NOTE_ENABLED=false LOG_LEVEL=INFO MODEL=open_router/z-ai/glm-5.4 MODEL_FALLBACKS=[] OPENROUTER_API_KEY=smoke-test-key /usr/lib/ava-desktop/resources/fcc/python/bin/python3.12 /usr/lib/ava-desktop/resources/fcc/run_fcc.py > /home/tester/fcc-test/fcc.log 2>&1 & echo \$! > /home/tester/fcc-test/pid"
for _ in $(seq 1 90); do
  if su -s /bin/bash tester -c "bash -c 'exec 3<>/dev/tcp/127.0.0.1/8082 && printf \"GET /health HTTP/1.0\\r\\n\\r\\n\" >&3 && head -c 400 <&3'" 2>/dev/null | grep -q '"healthy"'; then
    FCC_OK=1
    break
  fi
  sleep 0.5
done
F1="$(date +%s%N)"
FCC_MS=$(( (F1 - F0) / 1000000 ))
if [ -f /home/tester/fcc-test/pid ]; then kill "$(cat /home/tester/fcc-test/pid)" 2>/dev/null || true; fi
if [ "$FCC_OK" -ne 1 ]; then
  echo "--- fcc log tail ---"
  tail -40 /home/tester/fcc-test/fcc.log 2>/dev/null || true
fi

OUTSIDE_COUNT=0
if [ -n "$OUTSIDE" ]; then OUTSIDE_COUNT="$(printf '%s\n' "$OUTSIDE" | wc -l | tr -d ' ')"; fi
echo "== after launch =="
echo "installer_size_bytes=$SIZE install_time_ms=$INSTALL_MS first_launch_ms=${FIRST_FRAME:-0} launch_to_reply_ms=$SMOKE_MS smoke_ok=$SMOKE_OK data_files=$DATA_FILES outside_home_writes=$OUTSIDE_COUNT fcc_boot_ok=$FCC_OK fcc_boot_ms=$FCC_MS"
cat > "$OUT/metrics.json" <<EOF
{"platform":"linux","installer":"ava-desktop-linux.deb","installer_bytes":$SIZE,"install_ms":$INSTALL_MS,"first_frame_ms":${FIRST_FRAME:-0},"launch_to_reply_ms":$SMOKE_MS,"smoke_ok":$( [ "$SMOKE_OK" -eq 1 ] && echo true || echo false ),"data_files":$DATA_FILES,"outside_home_writes":$OUTSIDE_COUNT,"fcc_boot_ok":$( [ "$FCC_OK" -eq 1 ] && echo true || echo false ),"fcc_boot_ms":$FCC_MS}
EOF
if [ "$SMOKE_OK" -ne 1 ] || [ "$OUTSIDE_COUNT" -ne 0 ] || [ "$FCC_OK" -ne 1 ]; then exit 1; fi
