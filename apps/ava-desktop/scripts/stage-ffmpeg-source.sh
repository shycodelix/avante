#!/usr/bin/env bash
# R-445 opt-in Linux FFmpeg source stage. Not the default while the public
# distribution review is pending. It accepts only the complete verified v1
# source kit and reuses the frozen reviewed build recipe. No raw-archive
# fallback exists here.
set -Eeuo pipefail
trap 's=$?; echo "R-445 source stage failure at line $LINENO (exit $s)" >&2; exit "$s"' ERR

RES="$(readlink -f "${1:?stage resource directory}")"
WORK="$(readlink -f "${2:?stage work directory}")"
KIT="${3:-${AVA_FFMPEG_SOURCE_KIT:-}}"
[ -n "$KIT" ] || { echo "R-445: a verified source kit path is required" >&2; exit 2; }
KIT="$(readlink -f "$KIT")"
SCRIPTS="$(cd "$(dirname "$0")" && pwd)"
MANIFEST="$SCRIPTS/ffmpeg-source-manifest.json"

[ "$(uname -s)-$(uname -m)" = "Linux-x86_64" ] || { echo "R-445: Linux x86_64 only" >&2; exit 1; }
[ -d "$RES/bin" ] && [ -d "$RES/licenses" ] || { echo "R-445: stage resource directories missing" >&2; exit 1; }

# The checked-in manifest must agree with the frozen recipe before any input
# is read or any output is created.
PYTHONDONTWRITEBYTECODE=1 python3 -B - "$MANIFEST" "$SCRIPTS" <<'PY'
import hashlib
import json
from pathlib import Path
import sys

manifest = json.loads(Path(sys.argv[1]).read_text())
scripts = Path(sys.argv[2])
if manifest.get("schema") != 1 or manifest.get("public_release_ready") is not False:
    raise SystemExit("R-445: unsupported source manifest")
recipe = scripts / manifest["recipe"]["file"]
digest = hashlib.sha256(recipe.read_bytes()).hexdigest()
if digest != manifest["recipe"]["sha256"]:
    raise SystemExit(f"R-445: recipe digest mismatch: {digest}")
PY

# The published source offer (URLs, pins, licence texts and notices) must be
# complete before any output is created.
PYTHONDONTWRITEBYTECODE=1 python3 -B "$SCRIPTS/ffmpeg_source_offer.py" verify

# Verify every member of the private v1 kit before creating work output or
# extracting either source archive. The recipe repeats this gate.
PYTHONDONTWRITEBYTECODE=1 python3 -B "$SCRIPTS/ffmpeg_source_kit.py" verify "$KIT"
if [ -e "$WORK" ]; then echo "R-445: work directory already exists: $WORK" >&2; exit 1; fi
mkdir -m 700 "$WORK"
bash "$SCRIPTS/build-ffmpeg-candidate.sh" "$KIT" "$WORK"

BIN="$WORK/build/ffmpeg/ffmpeg"
[ -x "$BIN" ] || { echo "R-445: built FFmpeg binary missing" >&2; exit 1; }
install -m 755 "$BIN" "$RES/bin/ffmpeg"
install -m 644 "$KIT/ffmpeg.COPYING.GPLv2" "$RES/licenses/ffmpeg.LICENSE"
install -m 644 "$KIT/x264.COPYING" "$RES/licenses/x264.LICENSE"
install -m 644 "$MANIFEST" "$RES/licenses/ffmpeg-source-manifest.json"
install -m 644 "$SCRIPTS/ffmpeg-source-offer.json" "$RES/licenses/ffmpeg-source-offer.json"
install -m 644 "$(dirname "$SCRIPTS")/docs/FFMPEG-SOURCE-OFFER.md" "$RES/licenses/ffmpeg-source-offer.md"

# Prove the staged binary's source-bound version, static linkage and supported
# capability surface, then write a receipt next to the manifest. The binary
# digest is recorded for this build; it is not claimed to be bit-reproducible.
PYTHONDONTWRITEBYTECODE=1 python3 -B - "$MANIFEST" "$KIT" "$RES" <<'PY'
import hashlib
import json
from pathlib import Path
import subprocess
import sys

manifest = json.loads(Path(sys.argv[1]).read_text())
kit = Path(sys.argv[2])
res = Path(sys.argv[3])
binary = res / "bin/ffmpeg"

def run(*args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=30).stdout

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

sys.path.insert(0, str(Path(sys.argv[1]).parent))
import ffmpeg_runtime

version = run(str(binary), "-version")
first = version.splitlines()[0] if version else ""
if not first.startswith(manifest["binary"]["version_prefix"]):
    raise SystemExit(f"R-445: unexpected FFmpeg version line: {first}")
buildconf = run(str(binary), "-buildconf")
for flag in manifest["binary"]["required_buildconf"]:
    if flag not in buildconf.split():
        raise SystemExit(f"R-445: required configure flag missing: {flag}")

def listed(args, names):
    text = run(str(binary), "-hide_banner", *args)
    tokens = set(text.replace(",", " ").split())
    missing = [name for name in names if name not in tokens]
    if missing:
        raise SystemExit(f"R-445: required capability missing from {' '.join(args)}: {', '.join(missing)}")

listed(["-encoders"], manifest["binary"]["encoders"])
listed(["-demuxers"], manifest["binary"]["demuxers"])
listed(["-muxers"], manifest["binary"]["muxers"])
listed(["-filters"], manifest["binary"]["filters"])

ldd = run("ldd", str(binary))
libraries = []
for line in ldd.splitlines():
    if "not found" in line:
        raise SystemExit(f"R-445: unresolved shared library: {line.strip()}")
    fields = line.split()
    if not fields:
        continue
    if fields[0].startswith("lib") and "=>" in fields:
        name = Path(fields[2]).name if len(fields) > 2 and fields[2] != "not" else fields[0]
    elif fields[0].startswith("lib"):
        name = Path(fields[0]).name
    elif fields[0] == "/lib64/ld-linux-x86-64.so.2" or fields[0].endswith("ld-linux-x86-64.so.2"):
        name = "ld-linux-x86-64.so.2"
    else:
        continue
    libraries.append(name)
allowed = set(manifest["binary"]["allowed_shared_libraries"])
unexpected = sorted(set(libraries) - allowed)
if unexpected or any("libav" in x or "libx264" in x or "libsw" in x for x in libraries):
    raise SystemExit(f"R-445: unexpected shared libraries: {unexpected}")

try:
    glibc_floor = ffmpeg_runtime.verify_glibc(run("objdump", "-T", str(binary)), manifest["binary"]["required_glibc"])
except ValueError as exc:
    raise SystemExit(str(exc))

kit_hashes = {name: digest(kit / name) for name in (
    "ffmpeg.tar.gz", "x264.tar.gz", "ffmpeg.COPYING.GPLv2", "x264.COPYING",
    "build-recipe.sh.txt", "historical-toolchain.txt", "R445-v1.sha256")}
receipt = {
    "schema": 1,
    "candidate": "source-kit-v1",
    "public_release_ready": False,
    "distribution_review": "pending",
    "binary": {
        "path": "bin/ffmpeg",
        "bytes": binary.stat().st_size,
        "sha256": digest(binary),
        "version_line": first,
        "build_configuration": buildconf.strip(),
        "shared_libraries": sorted(set(libraries)),
        "glibc_symbol_floor": glibc_floor,
    },
    "sources": {"ffmpeg": manifest["ffmpeg"], "x264": manifest["x264"]},
    "source_offer": manifest["source_offer"],
    "recipe": manifest["recipe"],
    "kit_members_sha256": kit_hashes,
    "capabilities_checked": {
        "encoders": manifest["binary"]["encoders"],
        "demuxers": manifest["binary"]["demuxers"],
        "muxers": manifest["binary"]["muxers"],
        "filters": manifest["binary"]["filters"],
    },
    "note": "R-445 private candidate stage receipt only; not a release receipt or matching-source distribution approval.",
}
(res / "licenses/ffmpeg-source-receipt.json").write_text(json.dumps(receipt, indent=2, sort_keys=True) + "\n")
print(f"R-445 source stage: {first}")
print(f"R-445 source stage binary sha256={receipt['binary']['sha256']} bytes={receipt['binary']['bytes']}")
PY

echo "R-445 source stage complete at $RES/bin/ffmpeg"
