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

### Installer cutover

Avante Engine's **Clipfarm installer verification** workflow builds the vendored
desktop app and CLI from the locked workspace. It exercises Linux x64/ARM64,
Windows x64, and macOS Apple silicon/Intel and uploads short-lived unsigned test
installers. It does not attach downloads to a public release or update package
managers. The vendored tree is verified independently before packaging, and the
staged binaries go through the existing strict hash and resolver checks.

The archive head differs from the 4,569-file pin only in `Cargo.toml` and
`Cargo.lock` (the incompatible dependency bump noted above). The intended
source baseline is byte-identical to Avante's vendored tree. Keep existing
downloads and the archive available until each replacement installer is verified
on its platform, release signing is decided, and any active package-manager
or download links point at the tested successor. GitHub release binaries and
issue history are not part of the source vendor manifest.

## Exact cuts, follow-ups and checked files (R-667)

Plain words reach the shared contract, and a time somebody names is the time
they get. Until this change "Cut 00:18 to 00:42" came back as a 30-second
highlight marked done.

```
node scripts/ava-video.mjs say "Cut 00:18 to 00:42, clean up the audio and add readable captions." --attach talk.mp4 --attach talk.srt
node scripts/ava-video.mjs say "Make cut 1 slightly shorter and export that version."
node scripts/ava-video.mjs say "Create a square and horizontal alternate from the selected cut."
node scripts/ava-video.mjs say "remove dead air, plan only" --attach talk.mp4 > plan.json
node scripts/ava-video.mjs render plan.json
node scripts/ava-video.mjs edits show        # or undo, redo
```

How it fits together:

- `video-direction.js` reads the sentence: times, counts, shapes, captions,
  sound, and which earlier edit it means. Details nobody gave stay empty.
- `video-cut-plan.js` turns that into a cut plan bound to the source file's hash,
  duration, frame rate, shape and media facts. Times sit on frame boundaries; the
  frame at the end time is not included.
- `scripts/lib/video-cut-runner.mjs` renders it. Clipfarm's own export writes
  the final file. Joined parts, noise reduction and captions are prepared first
  as a near-lossless master. Clipfarm only takes 2 to 60 seconds and three
  shapes, so other lengths and unusual shapes are delivered by FFmpeg directly.
- Each file is then opened, counted and decoded from start to finish. Size,
  frame count, length, sound and fast start must match the plan, and the caption
  band must differ from the bare source, or the job fails and delivers nothing.
- The source is hashed before and after. Its duration, frame rate, shape and
  media facts are compared with the plan before any job runs, so an invented or
  mismatched source is refused. It is opened for reading only.
- Phone footage that skips frames is rendered at a steady rate, in sync with its
  sound. Recordings without an index (`.ts`, `.mpg`) are first copied into one
  inside the job's work folder.
- A follow-up belongs to the version it was asked about. If the edit changed
  while it waited, it is refused instead of undoing the newer change.
- Only the person at this computer can name a file on it. For anybody else the
  host must pass `createVideoHost({ inbox })`, the folder it saves their uploads
  to. No host does yet, so Telegram and API requests are refused, slash commands
  included.
- Versions live in `~/.avante/video/edits.json`. A follow-up changes only the
  last edit by the same person: Telegram chat and sender, the API host's
  `owner`, or this computer. Finished files are never replaced.

One video job runs at a time in a home folder. A second command waits for the
first; `status` never waits. `cancel` works from another window. If Ava is closed
or crashes during a render, nothing is delivered, the next command marks that job
as interrupted, and `retry` runs it again. It is never re-run unasked, and nothing
stays running in the background.

Drafts come in two kinds. "Show me the plan first" and "plan only" may read the
video, so the plan has real times. "Do not process yet", "don't start yet" and
"hold off" may not: no tool runs, and the answer is an outline from the words
plus a list of what still has to be checked.

What you turn down stays out: "do not make a vertical copy", "don't add
captions", "do not clean up the audio". If the words ask for something and
refuse it too, Ava asks one question and does nothing. Refusing noise reduction
does not make the sound bit-identical: it is still encoded and levelled.

The words are read by rules, in English, and rules miss things. On 200 sentences
written before the reader had seen them it got 145 right, against 123 for the one
it replaced. It asks when it meets a verb it does not know. Misspellings
("captoins") and remarks that never name a wish ("vertical makes it look cheap")
still slip through, so read the plan or the "captions / shape / sound" lines
before trusting a long sentence.

An edit becomes "the previous edit" only once its files are in the output
folder. If a copy fails, the disk fills, the job is cancelled or Ava is killed,
the last delivered version stays current and the unfinished files are removed.

What works, and where:

| | Command line | Desktop, API, Telegram adapters | Notes |
| --- | --- | --- | --- |
| Exact, joined and removed times | real render tested | same contract, tested with a stand-in worker | local files only |
| Follow-ups, shapes, undo | real render tested | same contract | undo and redo are command line only |
| Captions from SRT, WebVTT or word JSON | real render tested | same contract | two rows, inside each shape's safe area |
| Captions from local whisper.cpp | wired, not tested here | wired, not tested here | needs the tool and a model; nothing is downloaded |
| Closing dead air | real render tested | same contract | with a transcript, a word can never be cut; without one it goes by sound level and says so |
| Ranked clips from a long video | real render tested | same contract | uses Clipfarm's ranking; says when there are fewer |
| Brand kit | real render tested | same contract | caption colours, font, shape and loudness; no logo |
| Teaser | real render tested | same contract | see below |
| Templates, transitions, titles, logos, music, speed, grading, zooms | not supported | not supported | the answer says so when one is asked for |
| Hosted or live Telegram rendering | off | off | the private R-168 path is separate and unchanged |

A teaser ("make a launch teaser; show the plan before exporting") takes one
moment from each part of the video, in the order it was filmed: 15 seconds
unless a length is given. Each moment is picked on measured things only, picture
changes, loudness, black frames and whole transcript lines, and the plan lists
which. It does not judge what is interesting or predict views. Attach a
transcript to be sure no line is cut in half; without one, a cut can land inside
a sentence.

`/captions` and `/reframe` on a video file return the whole video, not a
highlight from it. `/edit` and `/clip` without exact times, and every command on
a link, still use the older highlight path below. Its captions come from the
vendored writer, which pushes ordinary lines past the sides of a 9:16 frame.

On Windows, point `CLIPFARM_FFMPEG` and `CLIPFARM_FFPROBE` at the real `.exe`
files. A `.cmd` shim on PATH cannot be started without a shell.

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

- **Time to first cut (`firstCutMs`)**: a run's first cut is the moment the
  end of the refine step is reached (`firstCutKind` `cut`); when a run has no
  refine step, it is the first rendered export (`firstCutKind` `rendered`).
  Both are measured from job start (`startedAt`). A refine step that exists but
  has not finished keeps the value `null` — an export never stands in for an
  unfinished refine. If no step finishes, the value is `null`, not zero.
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
| Time to first cut is the end of the refine step, or the first rendered export only when the run has no refine step; never invented and never filled from an export while a refine step exists | fake-clock test (5000 ms refine end), 24-round refine/no-refine property test, and 24-round unfinished-refine property test (fails before R-140, passes after) |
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

## Editor keyboard shortcuts (R-013 #43)

What existed before this pass, checked in the repo:

- The Avante Desktop OS and CLI had **no** editor key handling: the Desktop
  preview only showed the pipeline, and the CLI is command-driven.
- The vendored clipfarm Rust app (`vendor/clipfarm/crates/clipfarm-app`) has
  `Cmd/Ctrl+E` to render the selected clip (`start_export`) and `Cmd/Ctrl+Z` /
  `Shift+Cmd/Ctrl+Z` undo/redo, gated by `wants_keyboard_input()`. It also has
  `K/R` for keep/reject, `C`, arrows, `Alt+arrows`, `Cmd/Ctrl+1…4`, `Esc`,
  `Cmd/Ctrl+K/F/N/R` and `?`. It has **no** `J`, `L`, `I`, `O` or `Space`
  transport handling; `K` is keep, not pause; in/out are sliders and a frame
  strip, not `I/O`; and it has no video playback (only a frame preview strip).
  It could not be built or run in this VM because `cargo` is missing.

What this pass adds (`packages/avante-engine-sdk/src/editor-shortcuts.js`,
`./editor-shortcuts` export, `types/editor-shortcuts.d.ts`), wired to the real
plan/EDL history and drawn in the Desktop **Clip editor** card:

| shortcut | action |
|---|---|
| `J` | play reverse; each further press doubles speed up to 8x (`-1x` → `-2x` → `-4x` → `-8x`); from forward play starts at `-1x` |
| `K` | pause |
| `L` | play forward; each further press doubles speed up to 8x (`1x` → `2x` → `4x` → `8x`); from reverse play starts at `1x` |
| `I` | set the current clip's in point to the playhead (clamped to stay before the out point) |
| `O` | set the current clip's out point to the playhead (clamped after the in point and inside source duration when known) |
| `Space` | play forward at 1x, or pause when playing |
| `Cmd/Ctrl+E` | run the export handler with the current plan, clip, playhead, in/out and range; no handler says `export: no export handler connected` |
| `Cmd/Ctrl+Z` | undo the last plan edit through the same EDL history and show its diff lines |
| `Shift+Cmd/Ctrl+Z` / `Ctrl+Y` | redo |

- **Typing guard**: `isTypingTarget` refuses input, textarea, select and
  contenteditable targets (and IME composing/repeat events).
  `attachEditorKeys` calls `preventDefault()` only for handled shortcuts and
  never for typing targets.
- **Real plan edits**: `I`/`O` call `updateCutRange` from `edl.js` for
  clipfarm project JSON (`start`/`end`), edit-plan-v1 (`startS`/`endS`) and
  `cuts[]` (`sourceIn`/`sourceOut` and the other timing key pairs), inside
  `history.edit("in-point" | "out-point", ...)`. Other clips and fields stay
  unchanged; a no-op adds no history step and prints `no changes`.
- **Transport**: `tick(atMs)` advances the playhead by `rate × elapsed`
  seconds using the injected clock, clamps at the clip in/out and stops at the
  boundary. It owns editor state only: it does not decode or draw video frames.
- **On screen**: `examples/ava-desktop` adds a **Clip editor** card
  (`#clip-editor`) with the current cut, transport/playhead, in/out range,
  undo/redo state, last diff lines, export line and the shortcut hint list
  (`#editor-shortcuts`, from `EDITOR_SHORTCUT_HINTS` / `desktopView().editorShortcuts`).
  A `keydown` listener on `document` is attached with `attachEditorKeys`; the
  card shows the state and the hints where the user edits.

What ran for real here: the key handler, transport clock, in/out edits, EDL
history undo/redo, export callback and typing guard ran over real plan JSON in
Node. The preview HTML/JS/CSS wiring is asserted at source level, but no
browser session opened the page in this VM. No media player, clipfarm binary or
ffmpeg exists here, so no real frames played and no render ran; `Cmd/Ctrl+E`
ran the export callback (the preview handler records an export request and
says it is preview only). On a real desktop host the host passes its own
`onExport` and can draw frames from `snapshot().playhead`.

There is no speed target for this pass and no speed claim is made.

Invariants and proofs (`scripts/test-editor-shortcuts.mjs`):

| invariant | proof |
|---|---|
| Shuttle rates are only 0, ±1, ±2, ±4, ±8 and repeated J/L speed up then cap | J/K/L/Space test and 80-round property test |
| Playback advances by rate × elapsed time, stays inside the current clip and stops at the boundary | J/K/L test with fake clock and 80-round property test |
| I/O set the current clip's in/out at the real playhead, keep in < out, edit only that clip and go through EDL undo/redo with diff lines | I/O test, clamping/shape test, shared-history test |
| Cmd/Ctrl+E runs the export handler with the real plan/current clip/playhead/range, and no handler says so | export test (Cmd, Ctrl, missing handler, handler throws) |
| No shortcut fires in input, textarea, select or contenteditable or on repeat/composing events | typing-guard test and `attachEditorKeys` test with a fake event target |
| Shortcut hints show in the editor UI and Desktop model | `editorView`/`desktopView` test plus HTML/JS/CSS source assertions |
| Existing vendored Rust state is reported honestly | source assertions: Cmd/Ctrl+E and Cmd/Ctrl+Z exist; J/L/I/O/Space handling is absent; K is keep |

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
