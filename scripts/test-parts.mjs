#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-parts — the whole suite, in pieces that each fit in one command.

   `npm test` used to be one long chain: cargo, then the node suites, then the
   smoke runs. On a slow machine it ran past the five-minute limit, so nobody
   could see a total. Each part below finishes on its own, prints its own
   result, and the last line is the sum.

     node scripts/test-parts.mjs            # every part, in order
     node scripts/test-parts.mjs cargo node # named parts only
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";

const has = (binary) => spawnSync(binary, ["--version"], { stdio: "ignore" }).status === 0;

const node = (...suites) => ["node", ["--test", "--test-reporter=spec", ...suites.map((s) => `scripts/${s}`)]];

const PARTS = [
  { id: "cargo", command: "cargo", args: ["test", "--workspace", "--locked"], needs: "cargo" },
  // The guards chain, split one script per part: a chain that fails in 0.2s
  // with inherited output names nothing; a named part names its script.
  { id: "guards-avante", command: "node", args: ["scripts/check-avante.mjs"] },
  // Datasource gate: the standalone check and its fixture tests both run in npm test.
  { id: "guards-datasources", command: "node", args: ["scripts/check-datasources.mjs"] },
  { id: "guards-datasource-gate", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-datasource-gate.mjs"] },
  // Orphaned tests are wired here, and the wiring itself is guarded.
  { id: "guards-wiring", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-guard-wiring.mjs"] },
  { id: "release", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-release.mjs"] },
  { id: "clipfarm-sunset", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-clipfarm-sunset.mjs"] },
  // R-503: every package export has a caller or a named consumer.
  { id: "guards-dead-exports", command: "node", args: ["scripts/dead-export-sweep.mjs", "--check"] },
  { id: "guards-dead-test", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-dead-exports.mjs"] },
  // A handoff is the first thing a fresh agent reads, so its format is a guard.
  { id: "guards-handoff", command: "node", args: ["scripts/ava-handoff.mjs", "--check"] },
  // One shared work tracker: every row has a valid lock or a proved done mark.
  { id: "guards-tracker", command: "node", args: ["scripts/check-tracker.mjs"] },
  // A project the prompt names must be a real one, so the store is a guard.
  { id: "guards-projects", command: "node", args: ["scripts/ava-projects.mjs", "--check"] },
  // A sign-in record and a browser profile are secrets: the gate is a guard.
  { id: "guards-browse", command: "node", args: ["scripts/ava-browse.mjs", "--check"] },
  // Connected-app secrets stay outside the repo and the confirmation journal stays clean.
  { id: "guards-apps", command: "node", args: ["scripts/ava-apps.mjs", "check"] },
  // The FCC router: AGPL vendor intact, keys outside the repo, balanced preset present.
  { id: "guards-fcc", command: "node", args: ["scripts/ava-fcc.mjs", "check"] },
  // The router's properties: fallback order, no loop, no key leak, no blocking turn.
  { id: "fcc", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-fcc.mjs"] },
  // The artifact store: outside the repo, revisions intact, fixtures for every kind.
  { id: "guards-artifacts", command: "node", args: ["scripts/ava-artifacts.mjs", "check"] },
  // The artifact properties: read-back, revision history, share yes, size cap.
  { id: "artifacts", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-artifacts.mjs"] },
  // A cart store must be append-only, one store per cart, and hold no card.
  { id: "guards-shop", command: "node", args: ["scripts/ava-shop.mjs", "--check"] },
  { id: "guards-wasm", command: "node", args: ["scripts/check-wasm-budget.mjs"] },
  { id: "guards-wasm-brotli", command: "node", args: ["--test", "scripts/test-wasm-brotli.mjs"] },
  { id: "guards-wasm-simd", command: "node", args: ["--test", "scripts/test-wasm-simd.mjs"] },
  { id: "guards-wasm-boot", command: "node", args: ["--test", "scripts/test-wasm-boot.mjs"] },
  // R-123: wasm-opt idempotence, measured+5% budget, and opt-in bindings default.
  { id: "guards-engine-sweep", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-engine-sweep.mjs"] },
  { id: "guards-orders", command: "node", args: ["scripts/check-orders.mjs"] },
  { id: "guards-licences", command: "node", args: ["scripts/check-licences.mjs", "--media"] },
  // R-299: every registry provenance sha256 must match the vendor file on disk.
  { id: "guards-vendor-provenance", command: "node", args: ["scripts/check-vendor-provenance.mjs"] },
  // Desktop update signature: tampered or unsigned installers never replace a build.
  { id: "guards-desktop-update", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-desktop-update-signature.mjs"] },
  { id: "guards-media", command: "node", args: ["scripts/check-media.mjs"] },
  // The generated licence files against licenses.json, in a temp dir: a stale
  // THIRD_PARTY_NOTICES.md or lib/licences.generated.js fails here.
  { id: "guards-notices", command: "node", args: ["--test", "scripts/test-notices.mjs"] },
  // A step that fails must print why: every script a workflow runs has to
  // speak, and the tauri proof has to name each way out.
  { id: "guards-ci", command: "node", args: ["--test", "scripts/test-ci-diagnostics.mjs"] },
  { id: "guards-skills", command: "node", args: ["scripts/sync-skills.mjs", "--check"] },
  { id: "guards-tests", command: "node", args: ["--test", "scripts/test-heartbeat.mjs", "scripts/test-ava-worker.mjs", "scripts/test-skills.mjs", "scripts/test-absorb-agent-skills.mjs", "scripts/test-absorb-youtube-research.mjs", "scripts/test-absorb-pentest-builder.mjs", "scripts/test-git-push.mjs", "scripts/test-git-token.mjs", "scripts/test-ledger-append.mjs", "scripts/test-dead-export-sweep.mjs", "scripts/test-text-coercion.mjs", "scripts/test-jsdiff.mjs", "scripts/test-is-path-inside.mjs", "scripts/test-path-boundary.mjs", "scripts/test-absolute-path.mjs", "scripts/test-relative-reminder.mjs", "scripts/test-weekday-reminder.mjs", "scripts/test-month-reminder.mjs", "scripts/test-feed-search.mjs", "scripts/test-feed-list-status.mjs", "scripts/test-telegram-bot-feed.mjs", "scripts/test-handoff-prune.mjs", "scripts/test-local-ask-args.mjs", "scripts/test-feed-manila-day.mjs", "scripts/test-feed-export.mjs", "scripts/test-feed-export-file.mjs", "scripts/test-history-query.mjs", "scripts/test-panel-undo.mjs", "scripts/test-panel-reopen.mjs", "scripts/test-watcher-snooze.mjs", "scripts/test-watcher-list-filter.mjs", "scripts/test-reminder-list-filter.mjs", "scripts/test-reminder-operations.mjs", "scripts/test-reminder-edit.mjs", "scripts/test-invalid-cron.mjs", "scripts/test-reminder-chat-edit.mjs", "scripts/test-reminder-fired-snooze.mjs", "scripts/test-watcher-next.mjs", "scripts/test-watcher-tune.mjs", "scripts/test-sandbox-vendor-serve.mjs", "scripts/test-watcher-last-fire.mjs", "scripts/test-desktop-cron-toggle.mjs", "scripts/test-job-id-unique.mjs", "scripts/test-feed-flagged.mjs", "scripts/test-reminder-snooze.mjs", "scripts/test-cron-slot-speed.mjs", "scripts/test-cron-names.mjs", "scripts/test-memory-search-speed.mjs", "scripts/test-ava-cli-help.mjs", "scripts/test-build-pin.mjs", "scripts/test-render-ladder.mjs"] },  { id: "guards-doc", command: "node", args: ["scripts/skills-doc.mjs", "--check"] },  { id: "guards-motion", command: "node", args: ["--test", "scripts/test-motion-gate.mjs"] },  { id: "guards-motion-gate", command: "node", args: ["scripts/check-motion.mjs", "packages/avante-motion", "packages/avante-editorial", "packages/avante-engine/src/design"] },
  // The ten node suites are one command in `npm run check`; split in two so a
  // slow machine still finishes each half inside one command.
  { id: "node-a", command: node("test-pin-guard.mjs", "test-sources.mjs", "test-room-physics.mjs", "test-media-compute.mjs", "test-media-golden.mjs", "test-media-packages.mjs")[0], args: node("test-pin-guard.mjs", "test-sources.mjs", "test-room-physics.mjs", "test-media-compute.mjs", "test-media-golden.mjs", "test-media-packages.mjs")[1] },
  { id: "node-b", command: node("test-engine-golden.mjs", "test-kanda-practice-drive.mjs", "test-street-dressing.mjs", "test-sim.mjs", "test-ai-cli.mjs", "test-model.mjs", "test-plugins.mjs", "test-design.mjs", "test-bot.mjs", "test-bot-task.mjs", "test-reminder-dates.mjs")[0], args: node("test-engine-golden.mjs", "test-kanda-practice-drive.mjs", "test-street-dressing.mjs", "test-sim.mjs", "test-ai-cli.mjs", "test-model.mjs", "test-plugins.mjs", "test-design.mjs", "test-bot.mjs", "test-bot-task.mjs", "test-reminder-dates.mjs", "test-ava-lessons-verified.mjs", "test-freeai-reference.mjs", "test-blender-skills-reference.mjs", "test-blender-asset-receipt.mjs", "test-kanda-radio.mjs", "test-ava-selfcheck-entry.mjs", "test-datasource-gate.mjs", "test-work-receipt.mjs")[1] },
  // The absorb pass: ledger, candidates, plugin manifests, shared skills router, panel, local whisper, game loop and OG cards.
  { id: "absorb", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-absorb.mjs", "scripts/test-whisper-cues.mjs", "scripts/test-whisper-worker-media.mjs", "scripts/test-whisper-doctor.mjs", "scripts/test-absorb-chunk-a.mjs", "scripts/test-absorb-chunk-b.mjs", "scripts/test-absorb-chunk-c.mjs", "scripts/test-absorb-3d-audio.mjs", "scripts/test-absorb-creator-chunk-a.mjs", "scripts/test-absorb-outreach-chunk-b.mjs", "scripts/test-absorb-proposal-chunk-c.mjs", "scripts/test-absorb-agent-skills.mjs", "scripts/test-absorb-youtube-research.mjs", "scripts/test-absorb-pentest-builder.mjs", "scripts/test-absorb-webdesign.mjs"] },
  // Piece 4: Hermes lessons — agent loop, Telegram bubbles/status/pin, full access, CDP browser, secrets, learning loop.
  { id: "hermes", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-hermes.mjs", "scripts/test-ava-hermes-pass.mjs", "scripts/test-ava-transliterate.mjs", "scripts/test-ava-unknowns.mjs", "scripts/test-ava-todo-plan.mjs", "scripts/test-ava-evidence-verdict.mjs", "scripts/test-ava-loop-wiring.mjs", "scripts/test-motion-commons.mjs", "scripts/test-simplex-noise.mjs", "scripts/test-earcut.mjs", "scripts/test-d3-polygon.mjs", "scripts/test-d3-path.mjs", "scripts/test-d3-quadtree.mjs", "scripts/test-vendor-provenance.mjs", "scripts/test-d3-format.mjs", "scripts/test-d3-timer.mjs", "scripts/test-d3-ease.mjs", "scripts/test-d3-color.mjs", "scripts/test-d3-dispatch.mjs", "scripts/test-tinyqueue.mjs", "scripts/test-quickselect.mjs", "scripts/test-bezier-easing.mjs", "scripts/test-kdbush.mjs", "scripts/test-point-geometry.mjs", "scripts/test-dequal.mjs", "scripts/test-nanoid.mjs", "scripts/test-escape-html.mjs", "scripts/test-escape-string-regexp.mjs", "scripts/test-verify-live-deploy.mjs", "scripts/test-dispatch-consumers.mjs", "scripts/test-fast-json-stable-stringify.mjs", "scripts/test-devalue.mjs", "scripts/test-resolve-uri.mjs", "scripts/test-minimatch.mjs", "scripts/test-semver.mjs", "scripts/test-ansi-regex.mjs", "scripts/test-mime.mjs", "scripts/test-ini.mjs", "scripts/test-is-ip.mjs", "scripts/test-negotiator.mjs", "scripts/test-slash.mjs", "scripts/test-ssri.mjs", "scripts/test-strip-indent.mjs", "scripts/test-p-defer.mjs", "scripts/test-p-is-promise.mjs", "scripts/test-filter-obj.mjs", "scripts/test-map-obj.mjs", "scripts/test-is-number.mjs", "scripts/test-shebang-regex.mjs", "scripts/test-path-key.mjs", "scripts/test-is-stream.mjs", "scripts/test-is-docker.mjs", "scripts/test-ms.mjs", "scripts/test-leven.mjs", "scripts/test-escape-goat.mjs", "scripts/test-lowercase-keys.mjs", "scripts/test-json5.mjs", "scripts/test-kind-of.mjs", "scripts/test-object-assign.mjs", "scripts/test-decode-uri-component.mjs", "scripts/test-is-retry-allowed.mjs", "scripts/test-is-extglob.mjs", "scripts/test-is-primitive.mjs", "scripts/test-js-string-escape.mjs", "scripts/test-is-posix-bracket.mjs", "scripts/test-longest.mjs", "scripts/test-is-arrayish.mjs", "scripts/test-fast-safe-stringify.mjs", "scripts/test-cssesc.mjs", "scripts/test-array-find-index.mjs", "scripts/test-isarray.mjs", "scripts/test-is-buffer.mjs", "scripts/test-is-fullwidth-code-point.mjs", "scripts/test-is-hexadecimal.mjs", "scripts/test-is-whitespace-character.mjs", "scripts/test-is-alphabetical.mjs", "scripts/test-is-decimal.mjs", "scripts/test-is-word-character.mjs", "scripts/test-is-natural-number.mjs", "scripts/test-filename-regex.mjs", "scripts/test-arr-union.mjs", "scripts/test-is-whitespace.mjs", "scripts/test-is-lowercase.mjs", "scripts/test-is-uppercase.mjs", "scripts/test-is-function.mjs", "scripts/test-is-valid-glob.mjs", "scripts/test-is-url.mjs", "scripts/test-is-typedarray.mjs", "scripts/test-is-error.mjs", "scripts/test-is-alphanumeric.mjs", "scripts/test-is-es2016-keyword.mjs", "scripts/test-is-iterable.mjs", "scripts/test-is-negated-glob.mjs", "scripts/test-is-object-like.mjs", "scripts/test-is-positive.mjs", "scripts/test-is-base64.mjs", "scripts/test-is-domain-name.mjs", "scripts/test-is-defined.mjs", "scripts/test-is-var-name.mjs", "scripts/test-is-fn.mjs", "scripts/test-is-generator-fn.mjs", "scripts/test-is-letter.mjs", "scripts/test-is-observable.mjs", "scripts/test-is-git-url.mjs", "scripts/test-is-numeric.mjs", "scripts/test-utils-merge.mjs", "scripts/test-unpipe.mjs", "scripts/test-pify.mjs", "scripts/test-ee-first.mjs", "scripts/test-ieee754.mjs", "scripts/test-merge-descriptors.mjs", "scripts/test-mimic-response.mjs", "scripts/test-strict-uri-encode.mjs", "scripts/test-cli-boxes.mjs", "scripts/test-emoji-regex.mjs", "scripts/test-json-parse-better-errors.mjs", "scripts/test-sprintf-js.mjs", "scripts/test-json-stringify-safe.mjs", "scripts/test-hash-sum.mjs", "scripts/test-arr-flatten.mjs", "scripts/test-array-slice.mjs", "scripts/test-html-tags.mjs", "scripts/test-split-on-first.mjs", "scripts/test-to-fast-properties.mjs", "scripts/test-has-own-prop.mjs", "scripts/test-repeat-element.mjs", "scripts/test-trim-right.mjs", "scripts/test-dashify.mjs", "scripts/test-trim-off-newlines.mjs", "scripts/test-detect-newline.mjs", "scripts/test-array-equal.mjs", "scripts/test-trim-left.mjs", "scripts/test-strip-bom-string.mjs", "scripts/test-is-empty-obj.mjs", "scripts/test-is-undefined.mjs", "scripts/test-array-range.mjs", "scripts/test-array-union.mjs", "scripts/test-parse-unit.mjs", "scripts/test-split-lines.mjs", "scripts/test-titleize.mjs", "scripts/test-in-range.mjs", "scripts/test-array-chunk.mjs", "scripts/test-array-head.mjs", "scripts/test-array-min.mjs", "scripts/test-array-shuffle.mjs", "scripts/test-common-prefix.mjs", "scripts/test-wrap-text.mjs", "scripts/test-call-sites-pass28.mjs", "scripts/test-call-sites-pass29.mjs", "scripts/test-call-sites-pass30.mjs", "scripts/test-voice-contract.mjs", "scripts/test-tinycolor2.mjs", "scripts/test-fecha.mjs", "scripts/test-fraction.js.mjs", "scripts/test-lz-string.mjs", "scripts/test-querystringify.mjs", "scripts/test-sql-escape-string.mjs", "scripts/test-udsv.mjs", "scripts/test-parse-diff.mjs", "scripts/test-normalize-url.mjs", "scripts/test-is-unsafe.mjs", "scripts/test-agent-loop-guard.mjs", "scripts/test-ansi-styles.mjs", "scripts/test-array-unique.mjs", "scripts/test-wrappy.mjs", "scripts/test-inherits.mjs", "scripts/test-bytes.mjs", "scripts/test-toidentifier.mjs", "scripts/test-is-png.mjs", "scripts/test-tiny-emitter.mjs", "scripts/test-is-gif.mjs", "scripts/test-is-webp.mjs", "scripts/test-is-gzip.mjs", "scripts/test-is-jpg.mjs", "scripts/test-is-class.mjs", "scripts/test-is-negative.mjs", "scripts/test-strip-json-comments.mjs", "scripts/test-is-plain-object.mjs", "scripts/test-isobject.mjs", "scripts/test-fast-deep-equal.mjs", "scripts/test-uint8array-extras.mjs", "scripts/test-is-obj.mjs", "scripts/test-detect-indent.mjs", "scripts/test-indent-string.mjs", "scripts/test-trim-newlines.mjs", "scripts/test-camelcase.mjs", "scripts/test-decamelize.mjs", "scripts/test-fresh.mjs", "scripts/test-etag.mjs", "scripts/test-vary.mjs", "scripts/test-range-parser.mjs", "scripts/test-forwarded.mjs", "scripts/test-is-absolute-url.mjs", "scripts/test-validate-npm-package-name.mjs", "scripts/test-filenamify.mjs", "scripts/test-slugify.mjs", "scripts/test-base64-js.mjs", "scripts/test-ava-index.mjs", "scripts/test-word-wrap.mjs", "scripts/test-ava-thread-fold.mjs", "scripts/test-string-truncate.mjs", "scripts/test-ava-feed-summary.mjs", "scripts/test-collapse-white-space.mjs", "scripts/test-ava-card-cut.mjs", "scripts/test-clamp.mjs", "scripts/test-ava-text-cut.mjs", "scripts/test-array-uniq.mjs", "scripts/test-is-plain-obj.mjs", "scripts/test-round-to.mjs", "scripts/test-is-finite.mjs", "scripts/test-strip-bom.mjs", "scripts/test-strip-final-newline.mjs", "scripts/test-is-url-superb.mjs", "scripts/test-arrify.mjs", "scripts/test-email-regex.mjs", "scripts/test-normalize-newline.mjs", "scripts/test-research-rows.mjs", "scripts/test-rejected-repos.mjs", "scripts/test-ava-text-cut-sweep.mjs", "scripts/test-pad-start.mjs", "scripts/test-parse-ms.mjs", "scripts/test-pretty-bytes.mjs", "scripts/test-pretty-ms.mjs", "scripts/test-yocto-queue.mjs", "scripts/test-quick-lru.mjs", "scripts/test-rfdc.mjs", "scripts/test-xml-escape.mjs", "scripts/test-rgb-hex.mjs", "scripts/test-mri.mjs", "scripts/test-fnv1a.mjs", "scripts/test-hex-rgb.mjs", "scripts/test-html-escaper.mjs", "scripts/test-regex-escape.mjs", "scripts/test-p-timeout.mjs", "scripts/test-p-throttle.mjs", "scripts/test-toml.mjs", "scripts/test-p-map.mjs", "scripts/test-strip-comments.mjs", "scripts/test-browse-timeout.mjs", "scripts/test-url-join.mjs", "scripts/test-url-join-ampersand.mjs", "scripts/test-local-lane-timeout.mjs", "scripts/test-smoke-sdk-cargo.mjs", "scripts/test-pluralize.mjs", "scripts/test-he.mjs", "scripts/test-text-cut-outside-sdk.mjs"] },
  // Piece 5: the local model lane and the picker: probe timeout, fallthrough, pinned model never swapped.
  { id: "local", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-local.mjs"] },
  // Piece 6: the night runner: mining/redaction, grill, lanes, checkpoints, never push/send/spend, dry run.
  { id: "night", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-night.mjs"] },
  // Video editing: the one job path across Telegram/Desktop/CLI/API, cancel never writes a file, clipfarm stays whole.
  { id: "video", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-video-edit.mjs", "scripts/test-video-cuts.mjs", "scripts/test-video-corrections.mjs", "scripts/test-edl.mjs", "scripts/test-edl-hash.mjs", "scripts/test-editor-shortcuts.mjs", "scripts/test-clipfarm-vendor.mjs", "scripts/test-video-job-store.mjs", "scripts/test-video-brief.mjs", "scripts/test-ava-video-draft.mjs", "scripts/test-video-source-bound.mjs"] },
  // The four-core proofs (npm run check runs them; they were absent here, so
  // `npm test` never exercised Core 1–4): Ava compaction/lanes/ads/stops/
  // absorb, the shared app shell, the data-only sandbox, and the site-min
  // starter build. CI runs npm test, so they belong in the parts.
  { id: "cores", command: "node", args: node("test-ava.mjs", "test-ava-autonomy.mjs", "test-jobs-worker-guard.mjs", "test-ava-browse.mjs", "test-ava-apps.mjs", "test-ava-settings.mjs", "test-ava-shop.mjs", "test-app-shell.mjs", "test-tauri-page.mjs", "test-sandbox.mjs", "test-site-min.mjs", "test-esports-conflicts.mjs", "test-desktop-pinned-bots.mjs", "test-embedded-extra.mjs")[1] },
  { id: "smoke", command: "npm", args: ["run", "smoke"] },
  { id: "sdk", command: "npm", args: ["run", "smoke:sdk"] },
  { id: "procgen", command: "npm", args: ["run", "procgen:check"] },
  { id: "seoul-district", command: "node", args: ["--test", "scripts/test-seoul-district.mjs"] },
  { id: "seoul-first-block", command: "node", args: ["--test", "scripts/test-seoul-first-block.mjs"] },
  // Ava parity parts 1–7 last, so a failing part's own lines are the tail of the log.
  { id: "parity", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-parity-1-thread-memory.mjs", "scripts/test-ava-parity-2-watch-schedule.mjs", "scripts/test-ava-parity-3-apps.mjs", "scripts/test-ava-parity-4-browse-shop.mjs", "scripts/test-ava-parity-5-workspots.mjs", "scripts/test-ava-parity-6-voice.mjs", "scripts/test-ava-parity-7-desktop.mjs", "scripts/test-ava-private-runs.mjs", "scripts/test-ava-run-continuity.mjs", "scripts/test-chat-rename.mjs"] },
  // R-112: feeds, the local knowledge index, lessons from jobs, the self-improvement loop and its five invariants.
  { id: "self-develop", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-self-develop.mjs"] },
  // Shared tracker proof: fail-before/pass-after, one lock, proof required, known tools only.
  { id: "quay", command: "node", args: ["--test", "scripts/quay/test.mjs"] },
  { id: "competition", command: "node", args: ["--test", "scripts/test-competition.mjs"] },
  { id: "rain-block", command: "node", args: ["--test", "scripts/test-rain-block.mjs"] },
  { id: "tracker", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-tracker.mjs"] },
  // R-117: image generation and editing, off until a free or local lane is ready; its four invariants.
  { id: "image", command: "node", args: ["--test", "--test-reporter=spec", "scripts/test-ava-image.mjs"] },
];

const wanted = process.argv.slice(2);
// The same execution plan CI uses, without probing or spawning any part.
if (wanted.length === 1 && wanted[0] === "--inventory") {
  console.log(JSON.stringify(PARTS));
  process.exit(0);
}
const parts = wanted.length ? PARTS.filter((part) => wanted.includes(part.id)) : PARTS;
if (parts.length === 0) {
  console.error(`test-parts: no part called ${wanted.join(", ")}; try ${PARTS.map((p) => p.id).join(", ")}`);
  process.exit(2);
}

const results = [];
for (const part of parts) {
  if (part.needs && !has(part.needs)) {
    console.log(`test-parts: ${part.id} skipped — ${part.needs} is not installed here`);
    results.push({ id: part.id, status: 0, seconds: "skipped" });
    continue;
  }
  const started = Date.now();
  const run = spawnSync(part.command, part.args, { stdio: "inherit", shell: process.platform === "win32" });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  results.push({ id: part.id, status: run.status ?? 1, seconds });
  console.log(`\ntest-parts: ${part.id} ${run.status === 0 ? "passed" : "FAILED"} in ${seconds}s\n`);
}

const failed = results.filter((result) => result.status !== 0);
console.log("test-parts: " + results.map((r) => `${r.id} ${r.status === 0 ? "ok" : "fail"} ${r.seconds}s`).join(" · "));
process.exit(failed.length ? 1 : 0);
