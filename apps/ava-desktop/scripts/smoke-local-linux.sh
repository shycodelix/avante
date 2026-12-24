#!/usr/bin/env bash
# Installed local composer proof, distinct from journal-only smoke. No model.
set -euo pipefail
OUT="${OUT:-/out}"
test "$(ls /sys/class/net)" = lo || { echo "R-439: isolated loopback namespace required"; exit 1; }
test ! -e /home/tester/local-smoke
test ! -L /home/tester/local-smoke
before="$(find /home/tester -mindepth 1 | sort)"
bin=/usr/lib/ava-desktop/resources/bin/llama-server
test -x "$bin"
if command -v llama-server >/dev/null; then echo "R-439: system runner unexpectedly present"; exit 1; fi
if find /usr/lib/ava-desktop/resources -iname '*.gguf' -print -quit | grep -q .; then echo "R-439: package unexpectedly contains model weights"; exit 1; fi
sha256sum /artifact/ava-desktop-linux.deb "$bin"
su -s /bin/bash tester -c 'cd /home/tester && env -u AVA_RESOURCE_DIR ava-desktop --help' >"$OUT/local-help.txt"
grep -Fq -- '--smoke-local-mock' "$OUT/local-help.txt" || { echo "R-439 RED: installed local composer smoke entrypoint missing"; exit 1; }
su -s /bin/bash tester -c 'cd /home/tester && env -u AVA_RESOURCE_DIR AVA_OFFLINE=1 AVA_SMOKE_LOCAL_MOCK=1 AVA_DATA_DIR=/home/tester/local-smoke ava-desktop --smoke-local-mock' >"$OUT/local-mock.log" 2>&1 || { cat "$OUT/local-mock.log"; exit 1; }
cat "$OUT/local-mock.log"
grep -Fxq 'R-439: installed protected MOCK composer passed; no real GGUF inference' "$OUT/local-mock.log"
after="$(find /home/tester -mindepth 1 | sort)"
outside="$(comm -13 <(printf '%s\n' "$before") <(printf '%s\n' "$after") | grep -vE '^/home/tester/local-smoke(/|$)' || true)"
test -z "$outside" || { echo "R-439: unexpected home writes"; exit 1; }
echo "R-439: outside-home-scope writes=0; packaged model weights=0; network=loopback only"
