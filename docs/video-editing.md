# Video editing in Avante Engine (absorb-clipfarm)

clipfarm is now a part of Avante Engine: it lives whole in `vendor/clipfarm`
with its own MIT licence, Cargo workspace and build, and video editing is an
Ava skill and tool with one job path for Telegram, the Desktop OS chat, the
CLI and the API. The native clipfarm app is no longer needed to edit a video.

## Part 1 — clipfarm, whole, in its own folder

- `vendor/clipfarm/` is the complete `shycodelix/clipfarm` repository at
  commit `91c56a871d73d43f49e0bc56f81b136176e80816` (the last good commit,
  parent of the eframe bump), copied file for file with `.git` removed. Its
  `LICENSE`, `Cargo.toml`, `Cargo.lock`, crates, scripts, docs, packaging and
  `licenses/` travel inside that folder. This is the re-vendor on 2026-12-16
  (4,569 files, 54,903,237 bytes; original absorb pass was `e67ec49` with 681
  files). The later clipfarm main commit
  `8fe147a78831a6b617b9244c1bff11da50c3cb79` is broken upstream: it bumps
  eframe to 0.38.1 while `Cargo.toml` still pins egui 0.31, so `clipfarm-app`
  does not compile (`App::update` vs `App::ui` and two egui versions). This pin
  stays on the parent so `cargo build -p clipfarm-app --locked`,
  `cargo test --workspace --locked` and the `ci.yml` clipfarm job pass; no app
  port is done.
- `registry/clipfarm-vendor.json` pins the original repo and commit and lists
  the sha256 of every file; `scripts/vendor-clipfarm.mjs --check` proves the
  copy is whole. The clipfarm repo is sunsetting (Andy, 2026-12-17): no remote
  clone workflow remains and no sync or publish path points at it. The copy
  under `vendor/clipfarm/` stays whole with its licence and provenance.
- The root `Cargo.toml` excludes `vendor/clipfarm`: its workspace is not part
  of the engine workspace. The engine's `licenses.json` records the whole tree
  as MIT with `paths: ["vendor/clipfarm/"]`; `THIRD_PARTY_NOTICES.md` and
  `lib/licences.generated.js` are regenerated from it.
- The move fix: `scripts/check-licences.mjs --media` used to look only for a
  sibling `../clipfarm/docs/RESEARCH.md` and skipped in CI. Now it reads
  `vendor/clipfarm/docs/RESEARCH.md` first, so the study-only record is gated
  from the vendored folder. `scripts/test-clipfarm-vendor.mjs` proves a
  RESEARCH.md missing `neonclipping`/`supoclip` fails the gate and a complete
  one passes.
- `ci.yml`'s `clipfarm` job builds the vendored workspace and runs its existing
  tests (`cargo test --workspace --locked -- --skip
  local_pipeline_probes_plans_and_exports`, the binary resolver, `cargo build
  -p clipfarm-app`, `node scripts/sync-avante.mjs --verify`) from
  `vendor/clipfarm`. The clipfarm repo itself receives no updates or engine
  syncs.

## Part 2 — the skill, the tool and the one job path

- Skill: `video-editing` in `registry/skills.json` (+ `skills/video-editing/SKILL.md`),
  listed by `/skills`, `docs/SKILLS.md`, the Desktop OS rail and `/help`.
  Triggers: `/edit`, `/clip`, `/captions`, `/reframe`, and plain phrases
  "edit this video", "cut a clip from this", "add captions".
- Module: `packages/avante-engine-sdk/src/video-edit.js` (`./video-edit`
  export, `lib/avante/video-edit.js` shim, typed declarations).
- One job path: `handleVideoRequest(input, { queue })` is called by
  `telegramVideoUpdate` (Telegram), `desktopVideoLine` (Desktop OS chat),
  `cliVideoInvoke` / `scripts/ava-video.mjs` (CLI) and `videoApiHandler`
  (`POST /api/video` shape). Each adapter only unwraps its transport; the
  request parser, arguments, job queue, status line, progress and logs are the
  same code.
- Queue: `createVideoQueue({ runner, writeOutput, now })` gives every request
  a job id (`vid-1`), a status line, progress 0–100, logs, an output file and a
  one-line note; a failure records a plain error; `/cancel` cancels a queued
  or running job (the child process is killed at the next poll).
- CLI: `node scripts/ava-video.mjs edit <file or url> [instruction]`,
  `clip`, `captions`, `reframe`, `status [id]`, `cancel [id]`, or
  `--text "edit this video" --attach <file>`. Jobs and outputs live under
  `~/.avante/video` (`AVANTE_VIDEO_HOME` overrides). The runner resolves
  clipfarm inside Avante Engine: `vendor/clipfarm/target/release/clipfarm`
  first, then `target/debug/clipfarm`; `CLIPFARM_BIN` overrides that path.
  FFmpeg is a local tool on PATH (`CLIPFARM_FFMPEG` overrides it).
- Commands: `/edit`, `/clip <url or file> <what you want>`, `/captions`,
  `/reframe`, `/status`, `/cancel`, `/help`. A request with no file or link
  answers exactly one line: "send the video file or a link and I'll edit it."
  A finished edit returns the file plus one line of what was done.
- The Desktop OS GUI and the Telegram webhook call the same handlers through
  the site patch published in `patches/absorb-clipfarm/0001/site-video-editing.patch`.

## Part 3 — free and open-source tools, and what was left out

| category | tool | licence |
|---|---|---|
| cut and trim | ffmpeg (cut) + clipfarm refine/export | GPL-2.0-or-later external binary + MIT |
| auto-clip from long video | clipfarm ingest/analyze/export | MIT |
| silence and scene detection | clipfarm VAD + scene_cuts (ffmpeg decode) | MIT + GPL external binary |
| captions and subtitles | clipfarm captions (libass ASS/SRT) + whisper.cpp (MIT) | MIT |
| vertical reframe | clipfarm reframe + export `--aspect` | MIT |
| audio cleanup | clipfarm loudnorm + ffmpeg highpass/afftdn/loudnorm | MIT + GPL external binary |
| thumbnails | clipfarm frame (exact PNG still) | MIT |
| export presets | clipfarm export high/balanced/small, 9:16/16:9/1:1, H.264/AAC faststart | MIT |

Also used from the skills already in the repo: `video-use` (MIT), `rea-video`
(Apache-2.0), `hyperframes` (Apache-2.0, skill rules only), `whisper` (MIT).

FFmpeg is a separate executable invoked by clipfarm and the audio-cleanup
step; it is never linked into or vendored into the MIT engine build, and its
licence notice travels in `vendor/clipfarm/licenses/FFMPEG-LICENSE.md`. It is
free and open source, with no ban on commercial use or modification.

Left out, with the reason written down in `VIDEO_REJECTED`:

- **Remotion** — its licence is not free/open source for companies: teams need
  a paid company licence, so it is excluded from the build (no paid pack, no
  subscription, no paid licence).
- **supoclip** — custom noncommercial licence; it bans commercial use.
- **reelsaw**, **neonclipping** — AGPL-3.0, outside the engine's permissive
  copy list; studied for ideas only, no code copied.

## Part 4 — commands a user can run

- "edit this video" with an attached file or link (or `/edit <file|url> [instruction]`)
- `/clip <url or file> <what you want>`
- `/captions <file or link>`
- `/reframe <file or link>`
- `/status [job-id]`
- `/cancel [job-id]`
- `/help`

## Invariants and the tests that hold them

| invariant | proof |
|---|---|
| Every entry point reaches the same job path (same arguments, result, logs) | `test-video-edit.mjs`: "every entry point reaches the same job path: same request, same job, same logs" |
| A job that is cancelled never writes an output file | `test-video-edit.mjs`: queued cancel, running cancel, and a 120-round property test that checks a cancelled job wrote nothing |
| clipfarm's files and licence stay whole in their own folder | `test-clipfarm-vendor.mjs`: `verifyVendor` against the pinned manifest, tamper/extra/missing checks, separate Cargo workspace, MIT LICENSE |
| No paid or licence-barred dependency enters the build | `test-clipfarm-vendor.mjs`: package/Cargo dependency review, `licenses.json` gate, Remotion and noncommercial rejections |
| A request without a file asks for one in one line | `test-video-edit.mjs`: "a request with no file asks for one in one line" |
| A failure says plainly what went wrong | `test-video-edit.mjs`: "a failure says plainly what went wrong and writes nothing" and the child-process non-zero exit test |
| The move's licence-record fix | `test-clipfarm-vendor.mjs`: "the move fix: check-licences --media reads vendor/clipfarm/docs/RESEARCH.md" (fails before the fix, passes after) |
| No active path points at the clipfarm repo | `check-clipfarm-sunset.mjs` + `test-clipfarm-sunset.mjs`: active repo pointers, sync lists, retired workflows and vendor fetches fail; vendor copy must be whole |
| Edit, clip cut, caption and render run inside Avante Engine and Ava | `test-video-edit.mjs`: proof test drives `edit`, `clip` and `captions` through `createVideoHost` / `cliVideoInvoke` and the child-process clipfarm runner |

## Pipeline metrics (R-013 #37)

Every clip-pipeline run records two real timings and one small JSON record.

- **Time to first cut (`firstCutMs`)**: from job start (`startedAt`) to the end
  of the first cut decision (`refine` step) or, when the plan has no refine
  step, to the end of the first rendered export step (`firstCutKind` is `cut`
  or `rendered`). If no cut or export step finishes, the value is `null`, not
  zero.
- **Render time per output minute (`renderMsPerMinute`)**: the sum of wall time
  in the export stage (`export` / `export-all`) and the ffmpeg audio cleanup
  pass, divided by output seconds over 60. Output seconds come from the
  clipfarm project file (`projects/<id>.json`: all clips for `export-all`, the
  first clip otherwise) or, if that file is absent, from `ffprobe` on each
  output file. If output length is unknown, the value is `null` and the screen
  says `unknown (output length unknown)`. No number is invented.
- **Record per run**: `createVideoHost` appends one JSON line per run to
  `~/.avante/video/metrics.jsonl` (`AVANTE_VIDEO_HOME` overrides the folder).
  The line carries `id`, `kind`, `status`, `at`, `startedAt`, `finishedAt`,
  `firstCutMs`, `firstCutKind`, `renderMs`, `outputSeconds`,
  `renderMsPerMinute`, `totalMs` and per-stage `{stage, category, tool, ms}`.
  Done, failed and cancelled runs each get one line, never two.
- **On screen**:
  - CLI (`scripts/ava-video.mjs`): every done result, `/status` and `/cancel`
    print `first cut: … · render: … per output minute`.
  - Desktop panel: `desktopView({ videoJobs })` returns `pipeline`
    (`pipelinePanel`) with one row per run and both numbers; the preview
    (`examples/ava-desktop/index.html`) draws the **Clip pipeline** card.
  - Ava report: `videoJobLine`, `handleVideoRequest` (`metricsLine`, `metrics`)
    and `videoApiHandler` carry the same line to Telegram, Desktop chat and the
    API.

Invariants and proofs (`scripts/test-video-edit.mjs`):

| invariant | proof |
|---|---|
| Time to first cut is measured from job start to the first cut decision or first rendered cut, never invented | fake-clock test (5000 ms cut decision) and 24-round property test over refine/no-refine plans |
| Render time per minute is exactly `renderMs / (outputSeconds / 60)`, and unknown output length stays `null` and shows `unknown`, never 0 | 24-round property test and desktop/preview test |
| One JSON metrics record per finished or cancelled run | `createVideoHost` test with done + cancelled runs reads 2 lines and unique ids |
| The real child-process path times stages and reads output length honestly, and the CLI prints both numbers | child-process test with fake clipfarm + project JSON writes metrics.jsonl and checks `scripts/ava-video.mjs edit` and `status` stdout |
| Both numbers show on the Desktop panel | `desktopView().pipeline` test plus HTML/JS preview assertions |
| EDL diff prints plain added, removed and changed lines, and equal plans print `no changes` | `test-edl.mjs`: edit-plan-v1, clipfarm project JSON, volatile-only no-op and Andy's example lines |
| Undo/redo restore the exact previous plan in bounded history, a no-op adds no step, a new edit clears redo and state survives restart | `test-edl.mjs`: 30-run property test over 12-step random plans with limit 5, edit helper/persistence test, and child-process host/CLI round trip |
| Pipeline plan changes are captured, persisted and undoable after the process exits | `test-edl.mjs`: fake clipfarm ingest + refine modifies the real project JSON, CLI `plan show/diff/undo/redo` restores it exactly |
| Plan diff and undo state show on the Desktop pipeline card | `test-edl.mjs`: `desktopView().pipeline` rows/diffLines plus preview HTML/JS assertions |

What ran for real here: the child-process runner drove a fake clipfarm
executable, the real clock timed its stages, the project JSON gave output
length, and the real CLI printed both numbers. The fake-clock tests prove the
arithmetic. This workspace has no built clipfarm binary and no real media
render, so no real video render was timed here; on a machine with clipfarm and
ffmpeg/ffprobe the same code times the real subprocesses.

## EDL diff and undo (R-013 #39)

A plan you cannot see the changes to cannot be trusted, so every plan change is
diffed in plain lines and kept in a bounded undo/redo history.

- **Module**: `packages/avante-engine-sdk/src/edl.js` (`./edl` export, typed
  declarations in `types/edl.d.ts`). Pure: no filesystem, clock or process.
- **Real plan shapes**: `normalizePlan` reads edit-plan-v1 (`shots[]` with
  `startS`/`endS`, `captions.cards`, `profile`, `audio`, `output`, `notes`),
  clipfarm project JSON (`clips[]` with `start`/`end`, `title`, `caption`,
  `hashtags`, `settings`) and an EDL with `cuts[]`. Volatile fields that are
  not the plan (`exports`, `qa`, `updated_at`, `stages`, `transcript`) are
  ignored when deciding if a plan changed.
- **Diff**: `diffPlans(before, after)` pairs cuts by target order (array order
  is output order) and prints `cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9`,
  `cut 4 removed`, `cut 5 added: 00:45.0-00:50.0`, `cut 1 title: … -> …`,
  `caption 1 text: … -> …`, `captions burnIn: true -> false`,
  `output.aspect: "9:16" -> "1:1"` and `no changes`. It also returns
  structured `changes`, counts and a one-line summary.
- **Undo/redo**: `createEdlHistory({ limit = 20, initial, state })` stores whole
  plan snapshots. `commit(label, plan)` and `edit(label, fn)` record a step only
  when the normalized plan changed; a no-op returns `changed: false` and adds
  no step; a new edit clears redo; the oldest step drops past `limit`.
  `undo()` and `redo()` restore the stored plan JSON exactly (deep clone), and
  `state()` / `restore()` persist across processes.
- **Pipeline capture**: `scripts/lib/video-runner.mjs` reads
  `${clipfarmHome}/projects/<id>.json` before and after each clipfarm step and
  calls `ctx.plan({ label, before, after, projectFile })` for ingest and for
  any later step whose project JSON text changed (for example refine).
- **Host and CLI**: `createVideoHost` owns the persistent history at
  `~/.avante/video/plan-history.json` (`paths.plan`), commits every `onPlan`
  event, and returns `edl` (`show`, `diff`, `undo`, `redo`, `state`). Undo and
  redo write the restored plan JSON back to the current project file. CLI:
  `node scripts/ava-video.mjs plan [show [file]] | diff [a.json] [b.json] |
  undo | redo`; done/status/cancel print the plan diff lines and
  `plan: N changes · undo: label (N steps) · redo: none`.
- **On screen**: `videoJobLine`, `handleVideoRequest` (`plan`, `planLine`,
  `planDiffLines`) and the API body carry the plan summary; Desktop
  `desktopView({ videoJobs }).pipeline` rows carry `diffLines`, `undoDepth`,
  `redoDepth`, `undoLabel`, `redoLabel` and the combined line; the
  `examples/ava-desktop` **Clip pipeline** card adds `#pipeline-diff` with the
  diff lines.

What ran for real here: all diff and undo logic ran over real edit-plan-v1
and clipfarm project JSON fixtures and over a real project file written by the
fake-clipfarm child process; the real CLI process wrote/read
`plan-history.json` and restored the project JSON on `plan undo`/`plan redo`.
No real clipfarm binary, ffmpeg or native renderer ran in this VM, so no real
refine/render changed a project here. Tests start the real runner and CLI with
a fake clipfarm executable.

There is no speed target for this pass and no speed claim is made: it adds
visibility and undo, not throughput.

## Speed

There is no speed target for this pass and no speed claim is made: this pass
adds measurement, not a faster pipeline. No before/after timing is claimed.

## Limits

- No live Telegram bot token, no live Telegram file upload and no live Desktop
  OS browser session were used here; the transports are exercised through the
  pure adapters in `test-video-edit.mjs`, and the site wiring is a patch set.
- The child-process runner is proved with a fake clipfarm binary; the real
  vendored clipfarm workspace is built and tested in `ci.yml`'s `clipfarm` job,
  not inside the node test. This workspace has no shell toolchain: `cargo`,
  `rustc`, `ffmpeg`, `ffprobe` and a built `clipfarm` binary are absent here,
  so the native clipfarm build and real FFmpeg decode/render cannot run here.
- The vendored pin is frozen. `--clone` and the remote vendor workflow are
  removed because the clipfarm repo is sunsetting; do not fetch updates from it.
  `scripts/vendor-clipfarm.mjs --check` only proves the copy that is already
  inside Avante Engine.
