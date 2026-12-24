#!/usr/bin/env bash
# R-438: capture from the exact installed .deb, after R384 in the same
# network-disabled container. Never fetch a source or invoke a provider here.
set -euo pipefail
if [ "$(ls /sys/class/net)" != lo ]; then
  echo "R-438: installed provenance requires --network none" >&2
  exit 1
fi
PY=/usr/lib/ava-desktop/resources/fcc/python/bin/python3.12
test -x "$PY"
as_tester() {
  runuser -u tester -- env -i HOME=/home/tester PATH=/usr/bin:/bin \
    PYTHONDONTWRITEBYTECODE=1 PYTHONNOUSERSITE=1 "$PY" /scripts/ffmpeg_linux_provenance.py "$@"
}
as_tester /artifact/ava-desktop-linux.deb /out
# Receipt production is successful, but source readiness must fail closed.
# Distinguish the intentional hold (3) from a malformed/missing receipt (2).
set +e
as_tester --require-source-ready /out/ffmpeg-provenance.json
status=$?
set -e
if [ "$status" -ne 3 ]; then
  echo "R-438: expected explicit unresolved-source hold; got exit $status" >&2
  exit 1
fi
