#!/usr/bin/env bash
# Private candidate installed test. Legacy prior binary does the independent decoding.
set -euo pipefail
test "$(ls /sys/class/net)" = lo
for tool in ffmpeg ffprobe; do ! command -v "$tool" >/dev/null; done
dpkg -i /proof/candidate.deb
data=/home/tester/.avante/desktop/export-smoke
res=/usr/lib/ava-desktop/resources
ff="$res/bin/ffmpeg"
legacy=/proof/legacy-ffmpeg
app=/usr/bin/ava-desktop
test "$(readlink -f "$app")" = /usr/lib/ava-desktop/ava-desktop
test "$(sha256sum "$legacy" | awk '{print $1}')" = e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99
test "$(sha256sum "$ff" | awk '{print $1}')" = "$(awk 'NR==1{print $1}' /proof/binary.sha256)"
test "$(sha256sum /proof/candidate.deb | awk '{print $1}')" = "$(awk 'NR==2{print $1}' /proof/binary.sha256)"
test "$(sha256sum "$res/bundle.manifest.json" | awk '{print $1}')" = "$(awk '{print $1}' /proof/manifest.sha256)"
"$res/fcc/python/bin/python3.12" - "$res" <<'PY'
import hashlib,json,sys,pathlib
res=pathlib.Path(sys.argv[1])
manifest=json.loads((res/"bundle.manifest.json").read_text())
for name in ("bin/ffmpeg","licenses/ffmpeg.LICENSE","licenses/x264.LICENSE","licenses/ffmpeg-source-manifest.json","licenses/ffmpeg-source-offer.json","licenses/ffmpeg-source-offer.md","licenses/ffmpeg-CANDIDATE.txt"):
    [item]=[x for x in manifest["files"] if x["path"]==name]
    file=res/name
    assert not file.is_symlink()
    assert item["bytes"]==file.stat().st_size and item["sha256"]==hashlib.sha256(file.read_bytes()).hexdigest()
src=json.loads((res/"licenses/ffmpeg-source-manifest.json").read_text())
offer=json.loads((res/"licenses/ffmpeg-source-offer.json").read_text())
assert offer["schema"]==1 and offer["public_release_ready"] is False and src["public_release_ready"] is False
assert offer["offer_document_url"].startswith("https://github.com/shycodelix/avante/")
assert offer["installed_files"]==["licenses/ffmpeg.LICENSE","licenses/x264.LICENSE","licenses/ffmpeg-source-manifest.json","licenses/ffmpeg-source-offer.json","licenses/ffmpeg-source-offer.md"]
for key in ("ffmpeg","x264"):
    assert offer["sources"][key]["commit"]==src[key]["commit"]
    assert offer["sources"][key]["archive_sha256"]==src[key]["archive_sha256"]
    assert offer["sources"][key]["license_sha256"]==src[key]["license_sha256"]
    assert offer["sources"][key]["repository_url"].startswith("https://")
    assert offer["sources"][key]["license_url"].startswith("https://")
notices=(res/"THIRD_PARTY_NOTICES.md").read_text()
for token in ("ffmpeg-source-offer.json","ffmpeg-source-offer.md","FFMPEG-SOURCE-OFFER.md","GPL-2.0-or-later","LGPL-2.1-or-later","2.38"):
    assert token in notices, token
PY
test ! -e "$data"
install -d -m 700 -o tester -g tester "$data"
install -m 400 -o tester -g tester /proof/fixture.mp4 "$data/fixture.mp4"
source_sha=07c071fa8c40c396c3696539e3bc911195abad0c085b19fb020fcbe0bc9b9d52
test "$(sha256sum "$data/fixture.mp4" | awk '{print $1}')" = "$source_sha"
as_tester() {
  runuser -u tester -- env -i HOME=/home/tester PATH=/usr/bin:/bin AVA_OFFLINE=1 AVA_SMOKE_EXPORT=1 AVA_DATA_DIR="$data" "$@"
}
as_tester timeout 90s "$app" --smoke-export cancel > /tmp/r445-cancel.log 2>&1 || { cat /tmp/r445-cancel.log; exit 1; }
cat /tmp/r445-cancel.log
grep -Fx 'R-384 export smoke: active worker cancelled; no published file or stage' /tmp/r445-cancel.log
test ! -e "$data/exports/cut-2.mp4"
test -z "$(find "$data/exports/.ava-render" -name '.ava-*.part' -print -quit)"
as_tester sh -c "printf interrupted > '$data/exports/.ava-render/.ava-999.part'; printf keep > '$data/exports/.ava-render/other.part'"
as_tester timeout 90s "$app" --smoke-export complete > /tmp/r445-complete.log 2>&1 || { cat /tmp/r445-complete.log; exit 1; }
cat /tmp/r445-complete.log
grep -Fx 'R-384 export smoke: cut 2 at 3400..5600 ms; path escape and overwrite refused' /tmp/r445-complete.log
test "$(cat "$data/exports/.ava-render/other.part")" = keep
test -z "$(find "$data/exports/.ava-render" -name '.ava-*.part' -print -quit)"
test ! -e "$data/escape.mp4"
test "$(sha256sum "$data/fixture.mp4" | awk '{print $1}')" = "$source_sha"
mp4="$data/exports/cut-2.mp4"
test -s "$mp4"
test "$(find "$data/exports" -maxdepth 1 -name '*.mp4' | wc -l)" -eq 1
decode() {
  as_tester "$legacy" -v error -xerror -nostdin -protocol_whitelist file -f mov -i "$mp4" "$@"
}
decode -an -vf scale=1:1 -pix_fmt rgb24 -f rawvideo - | od -An -v -w3 -tu1 | awk 'NF != 3 || $1 >= 30 || $2 >= 30 || $3 <= 220 {bad=1} END {exit (bad || NR != 55)}'
test "$(decode -an -pix_fmt rgb24 -f rawvideo - | wc -c)" -eq $((55 * 360 * 640 * 3))
samples="$(decode -vn -ac 1 -ar 48000 -f s16le - | od -An -v -w2 -td2 | awk 'NF != 1 || $1 < -1 || $1 > 1 {bad=1} END {if (bad) exit 1; print NR}')"
test "$samples" -ge 105600
test "$samples" -le 106624
echo "R-445 actual candidate installed: $(sha256sum "$ff"), package $(sha256sum /proof/candidate.deb)"
echo "R-445 prior-binary independent decode: 55 blue frames 360x640, $samples silent AAC samples, source preserved, output $(sha256sum "$mp4"), network=none"
