# Roadmap

Progress for the work in this repository. Every commit and push updates this
file so Freebuff and Freemilk see the same state. The ledger in
`ROADMAP_LEDGER.md` holds the canonical R-number row for each pass.

## R-100 — Ava desktop app, everything bundled (in progress)

_Update 2026-12-15:_ core library (`ava-core`), engine sidecar
(`ava-engine-sidecar`) and the pure Rust egui GUI (`ava-desktop`) are drafted
with property tests; first CI compile check running. Packaging, clean-install
smoke tests and measured numbers are next.

Goal: a native Rust desktop app for Ava on Windows, macOS and Linux, shipped as
one installer per platform with every runtime dependency inside it. After
installing, the app opens and works offline; no Node, Python, ffmpeg, WebView,
model runtime or script runtime is installed by hand. Free and open source only.

- [ ] **R-100.1 — Rust app and screens** (`apps/ava-desktop/`): pure Rust UI
  (egui/eframe, no WebView dependency), chat with Ava as one endless thread with
  memory, sessions and bots tabs, model picker with use hints, watchers and
  schedules, connected apps, settings; tray icon, global hotkey, notifications
  and auto-update. Same design tokens, corner labels and motion as the Desktop
  OS; motion stays on everywhere.
- [ ] **R-100.2 — everything bundled**: Avante engine sidecar (Rust), Free
  Claude Code router with its own CPython runtime and site-packages, static
  ffmpeg, llama.cpp `llama-server` local model runner, a script runtime if used,
  TLS CA certificates and OFL fonts inside the installer. No first-run download.
- [ ] **R-100.3 — one-step install proof**: clean container/runner smoke test
  per platform (download/install, launch, send one chat message), with installer
  size, install time and first-launch time printed before and after. CI matrix
  for Linux, Windows and macOS; Windows installer ships the WebView2-free pure
  Rust UI, Linux .deb carries no WebKitGTK dependency.
- [ ] **R-100.4 — property tests, docs and patch set**: property tests for the
  four invariants (clean install opens with zero manual steps; every runtime
  dependency is inside the installer; app starts and stays usable offline; no
  file is written outside the install folder and the user data folder);
  `docs/BUILD.md` and `docs/INSIDE.md`; patch set
  `patches/ava-desktop/0001/` with README and base sha; ledger row R-100.

### Decisions recorded for this pass

- Pure Rust UI (egui/eframe) instead of Tauri. The goal names "no WebView to
  install by hand"; Tauri on Linux needs system WebKitGTK and on Windows
  WebView2, which would either violate that or add a 130 MB WebView2 offline
  installer. egui is MIT/Apache-2.0 and links no webview.
- No model weights are shipped. The installer carries the runners (llama.cpp
  `llama-server`, FCC with CPython) and the model lanes; weights are a user
  choice, not a runtime dependency. Offline chat, memory, sessions, watchers
  and settings work with no model at all.
- Speed claims: this pass has no speed target. Installer size, install time
  and first-launch time are recorded as measurements, not before/after
  speedups. Any cold-start or memory numbers are printed only where measured.

## R-104 — Ava self-developing assistant (in progress)

Goal: make Ava absorb what users feed her, learn from every job she does, and
improve herself and Avante Engine with changes that pass the full test suite.
She should feel like an LLM that knows the engine and the user, not a lookup
script.

- [ ] **R-104.1 — feed intake** (`feeds.js`, `ava-feed.mjs`): message, link,
  document, repo, screenshot and note through Telegram, desktop chat, CLI and
  API; `/feed`, `/learn`, `/note` and plain words ("remember this", "read this
  repo", "learn from this"); source, date, licence, summary; secrets redacted;
  new/reviewed/rejected, only reviewed material used.
- [ ] **R-104.2 — memory index** (`ava-index.js`, `ava-ask.mjs`): local index
  of docs, lessons, reviewed feeds, past reports, roadmap rows and
  `docs/andrew-rules.md`; local free open-source embeddings; every answer names
  its source; no source, no claim; the user's rules read on every entry point.
- [ ] **R-104.3 — lessons from every job** (`lessons.js`, `ava-learn.mjs`):
  asked, worked, failed and the rule that would have helped; short, deduped,
  ranked by use, redacted; tips in the prompt, never commands; lasting rules
  added to `docs/andrew-rules.md`.
- [ ] **R-104.4 — self-improvement loop** (`self-improve.js`,
  `self-improve-runner.mjs`, `ava-self-improve.mjs`): proposals, branch or
  worktree, full test suite, one commit, one ledger row, daily cap, no secrets
  or lockfiles, no test deletion, no guard weakening; stop and ask on risky or
  user decisions; landed changes listed in the night report with revert.
- [ ] **R-104.5 — run on her own**: the night runner (commit `ee207cd4`) picks
  one improvement, builds it, tests it, lands it, writes the report and ends at
  07:30 Manila; daytime tasks can queue one improvement for the next night.
- [ ] **R-104.6 — proofs, docs and patch set**: property tests and the five
  invariants; `docs/ava-self-develop.md`; patch set
  `patches/ava-self-develop/0001/` with README and base sha; ledger row R-104.

### Decisions recorded for this pass

- No speed target in this pass. The index is small and local; no speedup is
  claimed without before and after numbers.
- Search embeddings are local feature hashing written in this repository (free,
  open source): no paid API and no model download.
- The night runner already landed at `ee207cd4` drives the loop; this pass adds
  the self-improvement step to its report and worker.

## R-112 — Absorb four agent and skill repositories as separate parts (in progress)

Goal: absorb `anthropics/claude-quickstarts` (MIT),
`wshobson/agents` (MIT), `anthropics/knowledge-work-plugins` (Apache-2.0)
and `addyosmani/agent-skills` (MIT) whole under `vendor/`, without copying any
file into Avante's MIT source tree, and let Ava list and load their useful
Markdown skills from the same registry on every entry point.

- [ ] **R-112.1 — vendoring**: each repo whole at its pinned main commit in its
own `vendor/<name>` folder with `LICENSE`, `AVANTE-PROVENANCE.md` and a sha256
manifest in `registry/vendor-repos.json`; shared `scripts/vendor-agents.mjs`
(`--from`, `--clone`, `--check`) and `.github/workflows/vendor-agents.yml`.
- [ ] **R-112.2 — inventory**: `docs/absorb-agent-skills.md` with a table per
repo for skills, agents, commands, plugins and quickstart apps, what Ava uses
and what is reference only.
- [ ] **R-112.3 — skill loading**: 69 useful skills registered with source
repo, licence and path; `/skills` lists them; plain words like "use the review
skill" pick one; Markdown is read in place; Telegram bot, Desktop OS chat, CLI
and engine loops read the same list.
- [ ] **R-112.4 — licence guard and proofs**: `check-absorb` refuses a repo
with a non-permissive licence and any vendor file copied into MIT source;
property tests for the four invariants; ledger row R-112; patch set
`patches/absorb-agent-skills/0001/`.

### Decisions recorded for this pass

- No speed target: no speedup is claimed and no timing before/after was run.
- No existing working code was deleted; the change cannot be halved because
the vendor guard, provenance manifest, shared loader and entry-point picker are
each required by the brief.
- `docs/andrew-rules.md` is not present in the repository at the base commit;
the standing rules read instead were `memory/rules.md`, `AGENTS.md` and
`docs/roadmap.md`.
- Vendored skills are loaded from their `vendor/.../SKILL.md` paths as-is; no
Markdown or code from the four repos is copied into Avante's source tree.

## Earlier passes

See `ROADMAP_LEDGER.md` for the full R-001 … R-099 record.
