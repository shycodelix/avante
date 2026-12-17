# R-013 #37 — measure the clip pipeline (patch set 0001)

Base: `fe9c76002` (auto-build commit after the R-137 claim)
Content head: `53a694902`

Patch: `0001-pipeline-metrics.patch` (git diff --binary, 18 files, +966 / -38;
non-embedded 14 files, +775 / -22).

## What it adds

- Every clip-pipeline run records `firstCutMs` (job start to the end of the
  first cut decision `refine` step, or the end of the first rendered export when
  there is no refine step) and `renderMsPerMinute` (`renderMs / (outputSeconds
  / 60)`). `renderMs` is the export/export-all stage plus the ffmpeg audio
  cleanup pass.
- Output seconds come from the clipfarm project file
  (`projects/<id>.json`) or `ffprobe`; if neither gives a length, the value is
  `null` and the screen says `unknown (output length unknown)`, never zero.
- `createVideoHost` appends one JSON line per run to
  `~/.avante/video/metrics.jsonl` (`AVANTE_VIDEO_HOME` overrides).
- Both numbers show on the CLI (`scripts/ava-video.mjs` done/status/cancel),
  the Desktop panel (`desktopView({ videoJobs }).pipeline` and the
  `examples/ava-desktop` **Clip pipeline** card) and the Ava job/status report
  (`videoJobLine`, `handleVideoRequest.metricsLine`, API body).

## Checks

- `node --test scripts/test-video-edit.mjs scripts/test-clipfarm-sunset.mjs scripts/test-ava-parity-7-desktop.mjs` — 37/37
- `npm run typecheck` — 0
- `node scripts/build-embedded.mjs --check` — pass
- `node scripts/api-types-doc.mjs --check` — pass
- `node scripts/check-clipfarm-sunset.mjs` — pass

## Apply

```sh
git apply --binary patches/r013-037-pipeline-metrics/0001/0001-pipeline-metrics.patch
```

## Limits

No speed target and no speed claim. No real clipfarm binary, ffmpeg or ffprobe
ran in the VM; the child-process runner and CLI ran against a fake clipfarm and
project JSON. Fake-clock tests prove the arithmetic. No model preset was
changed, nothing was pushed to the retired clipfarm repo, and no
`shycodelix-site` file was touched.
