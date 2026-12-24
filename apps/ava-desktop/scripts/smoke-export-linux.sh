#!/usr/bin/env bash
# Run only after a successful clean .deb install, in --network none.
# The fixture contains original colored frames and silence (no audio content).
set -euo pipefail
OUT="${OUT:-/out}"
DATA=/home/tester/.avante/desktop/export-smoke
FF=/usr/lib/ava-desktop/resources/bin/ffmpeg
APP=/usr/bin/ava-desktop
mkdir -p "$OUT"
if [ "$(ls /sys/class/net)" != lo ]; then
  echo "R-384: export smoke requires an isolated network namespace" >&2
  exit 1
fi
for t in ffmpeg ffprobe; do
  if command -v "$t" >/dev/null 2>&1; then
    echo "R-384: unexpected system $t" >&2
    exit 1
  fi
done
test "$(readlink -f "$APP")" = /usr/lib/ava-desktop/ava-desktop
test -x "$FF"
test ! -e "$DATA"
install -d -m 700 -o tester -g tester "$DATA"
as_tester() {
  runuser -u tester -- env -i HOME=/home/tester PATH=/usr/bin:/bin \
    AVA_OFFLINE=1 AVA_SMOKE_EXPORT=1 AVA_DATA_DIR="$DATA" "$@"
}
# A longer source permits observing a live staged encode before cancellation.
# Only its inner 3.4..5.6 s is blue; both edges are red, 25 fps.
as_tester "$FF" -v error -xerror -nostdin \
  -f lavfi -i "color=red:s=640x640:r=25:d=12,drawbox=color=blue:t=fill:enable='gte(t,3.4)*lt(t,5.6)'" \
  -f lavfi -i 'anullsrc=r=48000:cl=mono' -t 12 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -n "$DATA/fixture.mp4"
SOURCE_SHA="$(sha256sum "$DATA/fixture.mp4" | cut -d' ' -f1)"
as_tester timeout 90s "$APP" --smoke-export cancel >"$OUT/export-cancel.log" 2>&1 || {
  cat "$OUT/export-cancel.log"; exit 1;
}
cat "$OUT/export-cancel.log"
grep -Fxq "R-384 export smoke: active worker cancelled; no published file or stage" "$OUT/export-cancel.log"
test ! -e "$DATA/exports/cut-2.mp4"
test -z "$(find "$DATA/exports/.ava-render" -name '.ava-*.part' -print -quit)"
# This is a new installed app process. A stale private stage is independently
# injected; the real export lock must clean it but leave unrelated files alone.
as_tester sh -c "printf interrupted > '$DATA/exports/.ava-render/.ava-999.part'; printf keep > '$DATA/exports/.ava-render/other.part'"
as_tester timeout 90s "$APP" --smoke-export complete >"$OUT/export-complete.log" 2>&1 || {
  cat "$OUT/export-complete.log"; exit 1;
}
cat "$OUT/export-complete.log"
grep -Fxq "R-384 export smoke: cut 2 at 3400..5600 ms; path escape and overwrite refused" "$OUT/export-complete.log"
test "$(cat "$DATA/exports/.ava-render/other.part")" = keep
test -z "$(find "$DATA/exports/.ava-render" -name '.ava-*.part' -print -quit)"
test ! -e "$DATA/escape.mp4"
test "$(sha256sum "$DATA/fixture.mp4" | cut -d' ' -f1)" = "$SOURCE_SHA"
MP4="$DATA/exports/cut-2.mp4"
test -s "$MP4"
test "$(find "$DATA/exports" -maxdepth 1 -name '*.mp4' | wc -l)" -eq 1
# Independently decode the actual installed result with the same bundled
# binary but separate commands. A 1x1 average per frame proves selection, and
# full raw byte count proves the expected centered 9:16 crop and 55 frames.
decode() {
  as_tester "$FF" -v error -xerror -nostdin -protocol_whitelist file -f mov -i "$MP4" "$@"
}
decode -an -vf scale=1:1 -pix_fmt rgb24 -f rawvideo - | od -An -v -w3 -tu1 >"$OUT/export-frames.txt"
awk 'NF != 3 || $1 >= 30 || $2 >= 30 || $3 <= 220 {bad=1} END {exit (bad || NR != 55)}' "$OUT/export-frames.txt"
VIDEO_BYTES="$(decode -an -pix_fmt rgb24 -f rawvideo - | wc -c)"
test "$VIDEO_BYTES" -eq $((55 * 360 * 640 * 3))
# The AAC stream contains only silence; verify decode count and no audible
# material. No raw audio is saved or delivered.
SAMPLES="$(decode -vn -ac 1 -ar 48000 -f s16le - | od -An -v -w2 -td2 | awk 'NF != 1 || $1 < -1 || $1 > 1 {bad=1} END {if (bad) exit 1; print NR}')"
test "$SAMPLES" -ge 105600
test "$SAMPLES" -le 106624
echo "R-384 installed export verified: 55 blue frames 360x640, $SAMPLES silent AAC samples, source sha256=$SOURCE_SHA, output sha256=$(sha256sum "$MP4" | cut -d' ' -f1), network=none"
printf '{"video_frames":55,"width":360,"height":640,"silent_audio_samples":%s,"source_unchanged":true,"network_none":true,"cancel_restart":true,"overwrite_escape_refused":true}\n' "$SAMPLES" >"$OUT/export-metrics.json"
