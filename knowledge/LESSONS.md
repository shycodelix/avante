# Lessons, by module

What a pass learned, in the shape a pass can use. One block is one lesson; read
it before touching the module. A repeat merges into the block that is already
here; a lesson that stopped being true is marked `stale <commit>` and is never
returned again.

Proof is a commit, a run id or a URL. No proof, no entry.

## k-0001
module: components/room07/Room07.js
trap: React runs its capture and its bubble listeners on the same root, so calling stopPropagation in onKeyDownCapture also stops onKeyDown: the key that was meant to be protected does nothing at all.
check: node scripts/workbench-browser.mjs (opens a book, turns a page with ArrowRight, lifts a cartridge, presses Escape)
proof: f2d4bb8f
status: live

## k-0002
module: components/room07/Room07.js
trap: A mount-scoped debug handle that the cleanup deletes unconditionally goes missing when React mounts the room twice: the first mount's cleanup removes the second mount's window.__room07State.
check: node scripts/workbench-browser.mjs (phone context reads the room's state after a remount)
proof: fa2b5865
status: live

## k-0003
module: scripts/test-room07-skills.mjs
trap: fast-check's fc.double yields NaN unless noNaN is set, so a property over distances failed on a value the code already guards against and looked like a product bug.
check: for s in 1 2 3 4 5; do FC_SEED=$s node --test scripts/test-room07-skills.mjs; done
proof: 3e5bcffc
status: live

## k-0004
module: packages/avante-engine-sdk/src/recall.js
trap: A trigram cosine over every candidate costs more than the index saves. The first version scored all 11 000 documents of the speed fixture and answered in 22 ms, ten times over the budget, because each document paid for a Map lookup per query trigram.
check: node --test scripts/test-ava-autonomy.mjs (search answers in under a millisecond at 1 000 facts and 10 000 passages)
proof: R-070
status: live

## k-0005
module: lib/penthouse
trap: R-148 Kanda Afterlight adds PBR sky, terrace dressing and loose-prop contacts; it is a visual/physics pass, not a speedup: headless software-WebGL fps fell 7.1 to 5.0 at 390 and 2.6 to 1.9 at 1440 in a consistent same-machine static-export test, and real GPU fps is unmeasured. Adopt the original lounge planter candidate from PR #59 at head c97da68f182a516a291ab7f36d133f3636f1245f without merging the PR; keep the tall plant one opaque canopy with its existing footprint and compact plants unchanged.
check: node scripts/test-room-step.mjs (fails 4/4 before, passes 4/4 after); node --test scripts/test-skyhouse-props.mjs (fails before with 0 !== 1 foliage batch, passes 5/5 after); site npm test 833 (832 pass, 1 skipped), typecheck, check:motion and build:export pass; kanda-bench same harness 4 s dpr 1 390/1440 before 7.1/2.6 after 5.0/1.9, zero page errors.
proof: site https://github.com/shycodelix/shycodelix-site/commit/8dca24decb8c37c56b8529d493ff197ac151ae3b and PR https://github.com/shycodelix/shycodelix-site/pull/59 ; avante https://github.com/shycodelix/avante/commit/fa5b77b70498633c4abd65bbec45b503a9a9ba9d ; live https://shycodelix.vercel.app/penthouse/
status: live

## k-0006
module: src/lib/match-form.ts
trap: R-149 Avante Esports provider form hides cleanly when the board has no completed provider rows, and the dedicated static /teams/avante-esports route overrides teams/[slug] so both routes need FormPills wiring. Only completed provider rows can become W/L; missing scores stay dashes; provider credit always shows; Sheep Esports is pattern-only with no code, copy, logo, photos or data.
check: cd track-esports && npm test 15/15, npm run typecheck, npm run build, npm run test:pins 19/19; live /, /teams/avante-esports, /matches, /news and /status return 200; Freebuff host has no provider rows (pandascore/vlr unset, opendota no answer), so the new form hides by design.
proof: https://github.com/shycodelix/avanteesports/commit/7df4c322c13c21daff577c41a70b2d36d12074e0 and https://github.com/shycodelix/avanteesports/commit/74d9e9339c90a9e719adab42542517e03a0c944b ; live https://avante-esports-w8d1fv.freebuff.site/teams/avante-esports (deploy 6ecf78d8-065b-43ac-a199-d0639b959515)
status: live

## k-0007
module: packages/avante-engine-sdk/src/ava-agent.js
trap: R-150: an empty or whitespace final model reply must get one bounded self-check nudge, then an honest 'empty model reply' error, never a blank done event. Keep the model preset balanced.
check: node --test scripts/test-ava-hermes.mjs 35/35; both new empty-reply tests failed against the old SDK and pass after.
proof: https://github.com/shycodelix/avante/commit/fa5b77b70498633c4abd65bbec45b503a9a9ba9d
status: live

## k-0008
module: app/work/CaseStudy.js
trap: R-151: the Shy case-study chapter rail needs unique local anchors and four chapter links (4 links and 4 matching anchors) with token hover/focus; do not touch reduced motion or reference copy.
check: node --test scripts/test-case-chapters.mjs 3/3; site npm test 833 (832 pass, 1 skipped); check:motion clean; live /work/avante/ returns 200 on both hosts with the rail markup.
proof: https://github.com/shycodelix/shycodelix-site/commit/98734903be4b9d34d48338a89ffa5cc01be37327 ; Vercel https://shycodelix.vercel.app/work/avante/ and Freebuff https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site/work/avante/
status: live

## k-0009
module: scripts/build-embedded.mjs
trap: R-152: engine consumers pin the same master engine head e89b136f9e53bfc0d71498aca1c7e3f101052276; site and esports must move together, embedded copies must match the SDK, and vendor/ plus clipfarm stay untouched.
check: node scripts/build-embedded.mjs --check; node scripts/check-tracker.mjs 150 rows 0 faults; npm run check:guards; site npm run check:avante; esports npm run test:pins 19/19; live /avante/build.json reports revision e89b136f9.
proof: https://github.com/shycodelix/avante/commit/246284903f2978bccbbc7049ac6cf9ddf7124158 ; engine https://github.com/shycodelix/avante/commit/e89b136f9e53bfc0d71498aca1c7e3f101052276 ; https://shycodelix.vercel.app/avante/build.json
status: live

## k-0010
module: packages/avante-engine-sdk/src/telegram-turn.js
trap: R-157: streaming an over-limit Telegram answer sent a new continuation bubble on every edit because only the first bubble had a saved message id; long answers piled up duplicate continuation bubbles. Pattern from spinabot/brigade (MIT, ledger link 110): keep an id per chunk, edit each continuation bubble in place and send only a chunk that does not exist yet.
check: node --test scripts/test-ava-hermes.mjs 36/36 (new property test failed before: part 2 of a 3-part answer was sent 2 times; passes after); node scripts/check-absorb.mjs 110 rows; node scripts/absorb-ledger.mjs --check; node scripts/build-embedded.mjs --check.
proof: https://github.com/shycodelix/avante/commit/23fe91e0edace463b91ccd9a83874b5ab42923ab ; ledger link 110 https://github.com/spinabot/brigade/commit/6aa84b6ba9c749951a2f6801f887bfdc1d86bdc8
status: live

## k-0011
module: lib/penthouse/rain-scene.js
trap: Three ShapeGeometry UVs are in local shape coordinates, not normalized. Remap the existing outline into the shared RG8 alpha texture and use the green channel. Feather inward to avoid a halo, then compare matched crop poses and draw counts.
check: node --test scripts/test-rain-look.mjs; node scripts/rain-block-browser.mjs with the local exact export at 390 and 1440.
proof: https://github.com/shycodelix/shycodelix-site/pull/77 ; https://github.com/shycodelix/shycodelix-site/actions/runs/50855636505
status: live

## k-0012
module: scripts/dispatch-consumers.mjs
trap: A source merge can carry the new raw module while its derived manifest still lists the previous hash. A consumer must pin the authoritative manifest revision whose raw digest matches its fresh build, not assume the source merge is the release pin.
check: Rebuild under the resolved pin using the consumer script; compare the authoritative manifest, consumer stamp and deployed raw bytes without weakening parity.
proof: https://github.com/shycodelix/avante/pull/35 ; https://github.com/shycodelix/shycodelix-site/actions/runs/50865450937 ; https://github.com/shycodelix/shycodelix-site/actions/runs/50871281867
status: live

## k-0013
module: scripts/publish-home-parity.mjs
trap: A generated report that rebases over newer commits can publish numbers measured from an older tree, and a token without workflow scope cannot land the CI swap even when the helper and tests push cleanly. Validate the measured source SHA against the checked-out head and remote head, push fast-forward only, and split workflow edits from code pushes so the blocked part is named.
check: node --test scripts/test-home-parity-publish.mjs (success, failed-measurement retention, stale source, two-writer race, non-race push failure); node scripts/check-tracker.mjs.
proof: https://github.com/shycodelix/shycodelix-site/commit/6b41fd84ec160e123d5cca25c2c28367133fd2a9 ; https://github.com/shycodelix/avante/commit/f8ac8faaf90576681668e4f76510746b60907c46
status: partial

## k-0014
module: lib/penthouse/storefront-diners.js
trap: Headless Chromium installed by Playwright still will not launch on a VM without libglib-2.0.so.0; a UI change and its 390/1440 draw-call numbers stay unverified until the system libraries are present. Budget the diner geometry into existing material batches so the static bound (zero new draw calls, requests or lights) can be proved in Node while browser numbers wait.
check: node --test scripts/test-storefront-diners.mjs scripts/test-world-vehicles.mjs; node scripts/check-tracker.mjs; browser measurement pending.
proof: https://github.com/shycodelix/shycodelix-site/commit/6b41fd84ec160e123d5cca25c2c28367133fd2a9
status: partial

## k-0015
module: packages/avante-engine-sdk/src/ocr.js
trap: A new local binary lane must pass the source path straight to the tool, return one honest line when the binary is missing, and be testable without the real tool. Inject or point at a fake executable in a temp dir; assert the source bytes hash before and after so no resize or rewrite can sneak in, and grep the module for network calls.
check: node --test scripts/test-ava-ocr.mjs scripts/test-ava-browse.mjs
proof: engine R-181 commit (claim 72aa7c2e5)
status: live

## k-0016
module: lib/world/vehicles.js
trap: A wet-only handling change can keep every dry and straight-line number exact. Gate the scrub on wet && steer, add a property test that fails on the old code (wet turn speed equal to dry) and passes after, and run the existing INV1-INV9 suite as the guard rather than only the new assertion.
check: node --test scripts/test-world-vehicles.mjs
proof: site R-201 commit
status: live

## k-0017
module: lib/ascii-look.js
trap: Applying an absorbed browser/Node glyph runtime to a React lab works with a thin adapter importing the whole vendored file in place, plus LICENSE and provenance beside it; keep the default look equal to the old output so existing behaviour is unchanged, and add the new look as an explicit choice. Verify licence sha256 and provenance pin in the test.
check: node --test scripts/test-ascii-look.mjs
proof: site R-202 commit
status: live

## k-0018
module: registry/vendor-repos.json
trap: A component-scoped vendor part must carry a component-scoped manifest, and the vendor-agents workflow must not re-vendor it whole. The freebuff entry had the whole upstream manifest; fixing only the registry was reverted by workflow commit bdcbc6cff because `--clone` processes every registry entry. Mark the entry `scope: "component"`, skip and refuse component-scoped entries in `scripts/vendor-agents.mjs`, add the `test-absorb-parts` guard, and never edit `vendor/` or weaken the check.
check: node --test scripts/test-absorb-parts.mjs; node scripts/vendor-agents.mjs --check --name freebuff
proof: avante 03a4010d4079b6358832eb02a610711cbbc619c7
status: live

## k-0019
module: lib/world/vehicles.js
trap: Damage already cuts top speed, so a damaged car enters a turn slower and lower speed raises the steering formula; a damage grip factor must be large enough to overcome that coupling or the damaged car can turn more than a fresh one. Multiply grip by `1 - DAMAGE_GRIP * car.damage` (0.5 here) and assert monotonic reduction plus exact straight-line and fresh-car numbers; run INV1-INV10 as guards.
check: node --test scripts/test-world-vehicles.mjs
proof: site 88836a1207d21d0fe30f7b0090ded49560babd81
status: live


## k-0020
module: packages/avante-engine-sdk/src/kanda-practice-drive.js
trap: Kanda practice coupe coordinate sign and reset accumulator belong to its own Avante session. Zero heading drives along negative Z, unlike Shy's separate world-vehicle solver. Render a narrow pose from the practice solver and rebuild its seeded session on restart; target respawn does not clear car state. Never advance both solvers for a single input. Original practice tunes reset that same seeded session on selection: Power increases straight-line acceleration; Grip reduces handbrake-induced slip at the same entry speed. Stock and the shared drivetrain keep their original settings.
check: node --test scripts/test-kanda-practice-drive.mjs scripts/test-engine-golden.mjs
proof: https://github.com/shycodelix/avante/pull/35 ; R-207 fixed-step replay, collision, reset, and offline Ava retrieval checks.
status: live

## k-0021
module: lib/llm/router.js; app/api/telegram/webhook/route.server.js
trap: Hosted Ava preflight failures returned zero attempts, so Telegram collapsed missing config, catalog timeout/non-2xx/malformed/empty, all-cooling and confirmed quota into one retry line. Classify those states in runAva before any provider POST, expose the code through /api/chat, and map each code to a redacted actionable Telegram notice; a generic 429 stays rate-limited, never daily exhausted.
check: node --test scripts/test-llm.mjs scripts/test-telegram-webhook.mjs
proof: site 02319cf3706c69f87e3c1f1c803a8865708b8022 CI 51338709071 green; Vercel dpl_5HTTEkkwpn5cPjUe2BSQkL5sTUEt READY/PROMOTED production
status: live

## k-0022
module: packages/avante-engine-sdk/src/reminders.js
trap: Date.UTC silently normalizes impossible dates and clock values such as 2026-02-30 or 24:00 onto another instant, so a reminder can land on a different day. Validate the written calendar date, clock range and explicit offset before conversion; refuse an invalid CLI --add without changing the journal, and keep leap days and offsets exact.
check: node --test scripts/test-reminder-dates.mjs scripts/test-ava-autonomy.mjs scripts/test-ava-parity-2-watch-schedule.mjs
proof: avante 97b7798395f107d14efdccd6f7d2257185076104
status: live

## k-0023
module: scripts/bot-task.mjs
trap: A missing check must not become an inert true command or a successful task receipt. Block missing and recognized standalone no-op checks before executing any fix; denied execution is not a retryable failure. Count only actual passing checks and match historical receipts to the exact task and step identity, without rerunning historical work or claiming a fresh pass. Keep findings and progress unchanged. A receipt digest detects accidental drift, not authentication or arbitrary shell correctness.
check: node --test scripts/test-bot-task.mjs; nine R399 regressions and prior SDK tests, including real CLI blocked exit and silent-check reload.
proof: https://github.com/shycodelix/avante/pull/43 ; https://github.com/shycodelix/avante/actions/runs/51344118576 ; https://github.com/shycodelix/avante/actions/runs/51346402487 ; original reference https://www.youtube.com/watch?v=O_zcc6Xl12g&t=911s (adapted principle, no copied code)
status: live

## k-0024
module: lib/llm/ava-roadmap.js; app/api/telegram/webhook/route.server.js
trap: A hosted Ava roadmap answer must read the current public ROADMAP_LEDGER.md at the exact commit from master.patch with a 2 MB byte cap, classify task commands before state questions, label the older build snapshot separately, and fail closed on bad pins, malformed ledgers or unavailable fetches; never put the raw ledger or private fields in the prompt.
check: node --test scripts/test-llm.mjs scripts/test-telegram-webhook.mjs
proof: site R-386 commit; R-386 site tests green 149/149
status: live
license: MIT

## k-0025
module: packages/avante-engine-sdk/src/ava-index.js; packages/avante-engine-sdk/src/knowledge.js; packages/avante-engine-sdk/src/lessons.js
trap: Project lessons carry verification status. Index live/verified lessons as verified with source SHA, proof and licence; keep partial lessons explicitly as "partial evidence (not complete)"; never index stale or unverified lessons; deduplicate journal lessons by source plus meaning; retrieve only relevant bounded lessons and never put the raw ledger in a prompt.
check: node --test scripts/test-ava-lessons-verified.mjs scripts/test-ava-self-develop.mjs
proof: engine R-389 commit; R-389 red-before 3 failing tests then 4/4 green
status: live
license: MIT

## k-0026
module: apps/ava-desktop/crates/ava-core/src/chat.rs; apps/ava-desktop/crates/ava-desktop/src/process.rs
trap: Native local chat uses a 4096-token context with 1200 tokens reserved for the reply. Enforce the aggregate system prompt plus user message input budget with a conservative UTF-8 byte upper bound, keep rules and the user ask intact, fail honestly on oversize input without sending or falling back to remote, and never erase stored history. Keep design and lexer tests in Node unrun when cargo is unavailable on the cloud VM.
check: node --test scripts/test-ava-local.mjs (Rust cargo test pending on a machine with cargo)
proof: engine R-389 commit; Rust budget tests written but unrun (no cargo in cloud VM)
status: stale c331a0c08ea40a62d3daaea621fd791c758b196f
license: MIT

## k-0027
module: packages/avante-engine-sdk/src/ai-cli.js; packages/avante-engine/src/agent.js; lib/llm/prompts.js
trap: Ava's original irreverent voice needs strict limits: quick-witted, self-aware fourth-wall jokes, warm sarcasm, concise banter and occasional mild language; no copied character, insults, sexual or cruel jokes, or jokes on serious failures; banter stays out of code, patches, financial and quality-critical work. Keep one Ava voice instruction per route; the coding playbook does not repeat it. Task reports lead with outcome, commit SHA, resolved model and next checkbox when known. Never repeat or concatenate the user's message. Ordinary chat carries no model-name or lane footer; /model and diagnostics stay explicit and accurate. Facts and outages bypass the model and get plain facts.
check: node --test scripts/test-bot.mjs; site node --test scripts/test-llm.mjs scripts/test-telegram-webhook.mjs scripts/test-improve.mjs scripts/test-agent.mjs
proof: engine and site R-387 commits; fail-before 2 engine + 1 site tests red, pass-after green
status: live
license: MIT

## k-0028
module: packages/avante-engine-sdk/src/video-brief.js; packages/avante-engine-sdk/src/video-edit.js; packages/avante-engine-sdk/src/edl.js; scripts/ava-video.mjs
trap: Clipfarm creator briefs are drafts only: explicit format, supplied transcript/media evidence, evidenced-only brand scores with no fake total, timestamped beats inside the cut and target duration, titles checked against cut evidence, stable thumbnail selection separate from volatile thumbnail paths, one-variable A/B hypotheses, no predicted CTR/revenue, no queue/render/upload/post. Explicit draft/read-only intent must win before mutation parsing. Validate source/timeline spans before EDL apply; frame --at is clip-relative and ambiguous retimed/transitioned/multi-clip mapping is rejected.
check: node --test scripts/test-video-brief.mjs scripts/test-video-edit.mjs scripts/test-edl.mjs scripts/test-video-job-store.mjs
proof: engine R-401 commit; R-401 red-before 9/10 tests failed, pass-after 10/10 and focused 53/53 green
status: live
license: MIT

## k-0029
module: apps/ava-desktop/crates/ava-core/src/chat.rs; apps/ava-desktop/crates/ava-desktop/src/process.rs
trap: Native local chat uses authenticated /props slot context and /v1/chat/completions/input_tokens template-aware exact counts, capped at 4096 with 1200 reserved for output. Preserve required rules and user ask; bound optional notes/history to four candidates. Generate only the already counted body once; missing metadata or oversize refuses without remote fallback or history deletion. macOS installed smoke was cancelled, and real GGUF inference and public release remain unverified.
check: Cargo workspace tests and clean installed Linux/Windows smoke passed; macOS installed smoke cancelled before steps.
proof: c331a0c08ea40a62d3daaea621fd791c758b196f; Desktop CI 51400768990: Rust 158819244936, Linux smoke 158823109111 and Windows smoke 158824663983 passed; macOS smoke 158823643856 cancelled.
status: partial
license: MIT

## k-0030
module: packages/avante-engine-sdk/src/work-receipt.js; scripts/bot-order.mjs; scripts/bot-jobs.mjs; scripts/bot-status.mjs; lib/llm/work-receipt.js; app/api/telegram/webhook/route.server.js
trap: Explicit work requests need a durable correlated receipt and a pre-write intent brief, not just the newest repository_dispatch run. Keep the actual user goal separate from assumptions, refuse scope expansion, protected or conflicting scope, keep playback/status/chatter non-executing, start queued or accepted with real evidence required for done, and never link a competing run. Adapts the pstack in-your-own-words principle (MIT, cursor/plugins commit 48669ee2546d78385e7ef9373fa389050f03b910); no plugin install, no copied code and no new paid service.
check: node --test scripts/test-work-receipt.mjs scripts/test-bot.mjs scripts/test-bot-task.mjs; site node --test scripts/test-improve.mjs scripts/test-telegram-webhook.mjs and npm run check:llm
proof: engine R-390 commit; fail-before new module/tests missing, pass-after engine focused 74/74 and site check:llm 153/153
status: stale f2b7a1114d57fe3d29d636297b515ced64c73a64
license: MIT


## k-0031
module: lib/llm/router.js (hosted Ava)
trap: Task-fit sorting may put discovered free lanes ahead of a healthy preferred lane. Once the discovered attempt cap of two is exhausted, skip additional discovered candidates, not the rest of the ordered list; continue to eligible preferred models within the existing total hop and deadline budgets. Keep zero-price catalog and exact max_price guard, cooldown, confirmed quota, and strict local route isolation. Do not infer a model is superior from catalog capabilities. Synthetic replay and mocked entry only, no live model benchmark or dispatch.
check: site node --test scripts/test-llm.mjs; R422 candidate regression with three discovered candidates and a healthy preferred, plus total hop/deadline bounds.
proof: source https://github.com/shycodelix/shycodelix-site/commit/fcb80839ab1afe3f123c084746a1ea4a4c432c93 ; exact source replay: two synthetic discovered 503s wrongly ended the old turn, same replay with continue reaches preferred in three hops, all max_price fields zero. Candidate https://github.com/shycodelix/shycodelix-site/commit/a6967788dc825add907d61d516d439e5dc34a643 ; see canonical R-422 for actual release proof.
status: live
license: MIT


## k-0032
module: packages/avante-engine-sdk/src/work-receipt.js; app/api/telegram/webhook/route.server.js
trap: Hosted receipt durability is not established by a stable ID or process-local Map. Before dispatch, require private durable owner-and-target-bound intent, an atomic claim stable across independent processes, and a worker acceptance contract with exact reconciliation after acceptance or response loss. Do not send another dispatch when the outcome is unknown, and never promote a workflow's successful checks into proof of authorized work. Until the contract is verified, /improve is a read-only plan with no dispatch or invented receipt. Keep past receipts unavailable when ownership/evidence cannot be verified. R421 corrected owner-bound lookup and false completion; R423 is a safety hold, not a durable worker implementation. No new grants, paid service, or disclosure of private receipt data.
check: Engine node --test scripts/test-work-receipt.mjs; site authenticated mocked webhook, independent cold hosts and zero mutation requests. No live dispatch.
proof: R421 Engine 56da9cefb811a6879d8191600dcdb052323b46e7 and Shy f2b7a1114d57fe3d29d636297b515ced64c73a64 actual CI and live source. R423 candidate 3df03b82f990e62a585ce6f7950801b716b486b1, not asserted deployed; see canonical R423. Durable cross-instance worker recovery remains open.
status: partial
license: MIT

## k-0033
module: shycodelix-site/lib/penthouse/portrait.js; shycodelix-site/lib/penthouse/avatar.js; shycodelix-site/scripts/test-skyhouse-portrait.mjs; shycodelix-site/scripts/skyhouse-portrait.mjs
trap: Kanda retro protagonist avatar scalp coverage needs real front, three-quarter, profile and rear/chase views at both LODs. Green geometry budgets hid visible crown/nape gaps; continuous original matte hair backing and regression rays close them without changing the CC0 rig, original default, materials or asset requests. Original/retro close/chase head meshes contain 90,668/21,758/8,894 triangles; stationary draw calls match, not an FPS benchmark. Keep the opt-in pilot reversible and acknowledge pre-existing collar clipping.
check: site node --test scripts/test-skyhouse-portrait.mjs; CI actual 24 matched 1440/390 browser captures and geometry/request counts.
proof: https://github.com/shycodelix/shycodelix-site/pull/91 ; https://github.com/shycodelix/shycodelix-site/commit/d47842cd6c040a7fbda05f8855934ce8aa9a49f8 ; https://github.com/shycodelix/shycodelix-site/actions/runs/51654003350
status: verified
license: CC0 1.0 (existing Grab3D body); original procedural portrait, no imported image or new external code

## k-0034
module: shycodelix-site/lib/llm/router.js; shycodelix-site/scripts/test-llm.mjs
trap: Ava free-lane visibility must be a deterministic total order: task fit descending, finite observed score descending with fresh/unmeasured lanes at 0, then stable preference index ascending. A comparator that switches between task-only and observed-aware modes can cycle; avoid the old measured-only branch and map candidates in one pass. Keep task-fit precedence, cooldown, disabled/unavailable/non-text/non-zero-pricing rejection, confirmed-quota handling, and R-422 failed-lane continuation in place. This fixes ordering only; it does not claim model quality, added probes/retries/time, paid lanes or a speed target.
check: site node --test scripts/test-llm.mjs and npm run check:llm; engine node --test scripts/test-ava-lessons-verified.mjs.
proof: site commit ae7bbd778746b4140eb982d838e8181cfea0cfe6; fail-before with old router blob 5edd8f96 at site HEAD: 87 tests, 84 pass, 3 fail (new runChat ordering actual [A,B,C] expected [C,B,A], helper missing, existing transient-429 old order), pass-after 87/87 and combined check:llm 173/173. Site production READY deploy remained rate limited at pass 60.
status: live
license: MIT

## k-0035
module: packages/avante-engine-sdk/src/ui-rune.js; shycodelix-site/lib/openworld/motion.js; shycodelix-site/components/openworld/PauseMenu.js
trap: Anime.js v5.1.0 scoped media queries, batch revert and externally driven engine update are useful reference patterns, but adding it would be a third animation runtime beside Engine's dependency-free ui-rune springs, Shy GSAP/Lenis/Three and Esports GSAP/Framer Motion. Keep the evaluation reference-only: do not install or vendor Anime.js or duplicate a helper. Shy open-world PauseMenu uses one caller-owned rAF in useSurfaceStyle(settingsOpen); cleanup cancels the frame and the hook is above the early return, but settingsOpen is not reset when parent open turns false, leaving a source-level hidden-spring hypothesis that is not browser-confirmed. No lifecycle fix, duplicate timeline fix or performance claim is proven here.
check: site node --test scripts/test-pause-prefs.mjs (3/3 static controls); upstream tag commit 271ec6787976305647d63cb4d406a8b3ca4fe447, LICENSE.md blob f999fa58ebdda6d8d0f3ae581ebdfe821f09603a, package.json 5.1.0 deps {} optional three/@types/three >=0.150.0; engine node --test scripts/test-ava-lessons-verified.mjs relevant retrieval and unrelated negative.
proof: site ae7bbd778746b4140eb982d838e8181cfea0cfe6 PauseMenu.js blob 727f16c49f95afc0f65967c5e894ff446c0bc07a and motion.js blob b91cd012c012ce233fc2c3d1029e8ff382f24d4d; docs/ANIME-MOTION-EVALUATION.md; no browser available, no site code change or pin move.
status: live
license: MIT reference only (no Anime.js code copied or vendored)

## k-0036
module: scripts/skill-route.mjs; packages/avante-engine-sdk/src/skills.js; registry/skills.json
trap: Explicit --entry overrides --surface; Ava CLI routes and reports the same effective surface. Unknown or empty entries fail closed. Telegram and desktop are chat, CLI is command, engine is heartbeat. Automatic skill selection requires a genuine whole-keyword hit before `when` words can rank it. Preserve explicit requests, scope, group, limit two and flaky exclusion. Freeze representative natural-language positives and unrelated negatives before tightening a rule; restore only demonstrated intent phrases, not generic words. This is deterministic routing evidence, not model quality or native/hosted activation.
check: node --test scripts/test-skills.mjs; node --test scripts/test-ava-lessons-verified.mjs (actual local Ava CLI fresh and cached retrieval). Lauren Tan's independently scored skill evaluation and executable corrections: https://latent.space/p/deep_dive_on_grok_bot_1_0_lauren_tan_matt_palmer_spacexsi/ (24:20, 26:56), https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine (9:28).
proof: exact base f2b333bfdf5dabcba965543801205435bc893252 real Node fixture 26/36 pass and 10 fail; strict floor alone 31/36; curated candidate 36/36. Frozen 18 cases: baseline intended positive 11/11 but five depended on no-keyword scoring; unrelated zero picks 5/7. Strict floor alone 6/11 and 7/7; final 11/11 and 7/7, every automatic pick has a keyword. No provider, model or paid call.
status: verified
license: MIT original implementation and tests; public talks reference only

## k-0037
module: packages/avante-engine-sdk/src/video-brief.js; packages/avante-engine-sdk/src/video-edit.js; scripts/ava-video.mjs
trap: Clipfarm reference-only launch teaser draft: zero runnable steps. Frame-exact recipes are explicit opt-in only, sourced from one declared authorized local or synthetic clip. Separate public reference-only inspiration from source identity and factual evidence. Plan compact hook, contrasted original cue descriptions and stable CTA hold on a contiguous output-cadence grid, preserve half-open clip and thumbnail boundaries, short grounded overlay and neutral creative CTA. Treat motion/text/cut timing as proposal, not decoded frames or rendered effect; reference-only or inspiration-only video intent has zero runnable steps and no source eligible for ingest. Brief CLI must not instantiate job store or runner. Existing captions, receipts, ordinary explicit edits and default briefs remain separate, unchanged. No music, model, paid lane, media copying, training, hosted or installed release claim.
check: node --test scripts/test-video-brief.mjs; actual node --test scripts/test-ava-lessons-verified.mjs fresh/cached relevant retrieval and unrelated negative. Public captioned reference https://www.instagram.com/reel/DgrNN8aPHGM/embed/captioned/ reviewed caption and static poster only, not playback/audio; reference facts unverified.
proof: f351c5b672340da9fd1ecd31937b75f53d361608 ; actual Node on exact base 0d1686760ec9b661fea785ce955e0a05644b3a67 with new tests 20/26 pass (six named failures); pass-after 26/26, synthetic original silent color-card descriptors, exact selected 120 output grid frames at 30fps, source hash unchanged and corrupted job/history bytes untouched.
status: verified
license: MIT original implementation; external post inspiration only, no copied content

## k-0038
module: qa/vgpu/run.mjs; qa/vgpu/shaders/dusk-fog.wgsl; qa/vgpu/golden.json
trap: vgpu 0.7.1 is an optional isolated QA-only shader check, never a production renderer or second runtime. Verify the pinned commit, LICENSE blob and package.json blob before use, install exact npm tarballs with --ignore-scripts (skip @vgpu/adapter-node and webgpu postinstall), and verify Dawn/lavapipe binaries by SHA-256. The mock checks command/resource lifecycle only and never proves shader pixels. A real Dawn CPU readback at 16x16 with six fixed golden samples and a stated +/-3 per-channel tolerance accepted the original PS2-palette dusk-fog gradient and rejected the inverted gradient 6/6. vgpu check --require-validation failed closed on invalid WGSL. No speed target, no device performance or visual-gameplay claim; Shy 390/1440 browser captures remain the consumer visual authority.
check: cd qa/vgpu && npm ci --ignore-scripts && LD_LIBRARY_PATH=<libvulkan+libdrm path> node run.mjs --report report.json; node scripts/check-licences.mjs --media; node --test scripts/test-ava-lessons-verified.mjs relevant retrieval and unrelated negative.
proof: upstream https://github.com/vercel-labs/vgpu/release v0.7.1 commit 3b54f8d4a5cb1add78965861cb3656b096077b2c, LICENSE blob 23f6a8fb86e7f7a245195757758999c460f53dda, packages/vgpu-api/package.json blob 59334d676abc809cee61e24c95ee709c48ce9d15; measured backend llvmpipe Mesa 25.0.7 (LLVM 19.1.7) CPU via Dawn webgpu 0.4.0, actual pixels (2,1)=[25,33,90,255], (9,1)=[33,33,90,255], (13,4)=[107,82,132,255], (12,7)=[197,107,115,255], (10,10)=[239,165,99,255], (14,14)=[156,148,156,255]; qa/vgpu/report.json.
status: verified
license: MIT (vgpu and transitive packages; pixelmatch ISC; @webgpu/types BSD-3-Clause)

## k-0039
module: packages/avante-engine-sdk/src/video-brief.js; scripts/ava-video.mjs; docs/AVA-CLIPFARM-SERIES-KIT.md
trap: Ava Clipfarm series kit is request-only, never persistent uniqueness. Explicit bounded 2–8 episode drafts preserve client-owned design tokens and distinct episode IDs within one request. Pair distinct authorized-local or fixture source IDs/assets with matching per-episode transcript and thumbnail; factual headline/context must cite only complete supplied evidence inside that episode's effective output cut, with editorial hypotheses separate. Treat sponsor disclosure as explicit supplied metadata, unknown otherwise. Use validated opaque 4.5:1 text panel contrast, separate normalized safe slots and decorative accent; no actual rendered layout, motion, audio, virality, training, hosted or installed proof. Existing R487/R490 launch and ordinary briefs remain separate. Draft CLI must not create or mutate job store, source, queue, upload, render or post. Reuse R400 calendar context, not external distribution automation.
check: node --test scripts/test-video-brief.mjs; actual node --test scripts/test-ava-lessons-verified.mjs fresh and cached retrieval, unrelated negative. Public static profile and five captioned embeds recorded in Engine docs; no playback, media download or copied artwork.
proof: e11544a0fd8d0a4330be4438556a0fbe34888ca9 ; actual Node v24.24.0 fail-before exact engine source with R488 tests 34/42 pass and eight named failures, pass-after 42/42 including paired SDK/embedded fixtures, fresh and corrupt CLI job home, unchanged source digests; no factual truth or media-byte verification asserted from descriptors.
status: verified
license: MIT original implementation; third-party visual references only, no copied media

## k-0040
module: scripts/check-kanda-radio.mjs; registry/kanda-radio.json
trap: Original Kanda radio fixture only: pin source and audio hashes, verify complete offline decode and distinguish commissioned instrumental test use from voice/stream or public release rights. Force MP3 demux and file-only input protocol, even for a hash-matched local descriptor. FFprobe 7 padded vs 8 gapless duration is not a changed asset: verify exact MPEG packet count and decoded frames; accept only those two packet-bound durations within 10 microseconds, never broaden a timer tolerance. Keep an explicit local asset path, byte/duration/decoded frame budgets, stable fictional artist/release/lineup IDs with home affiliation and eligibility snapshots, and reject ambiguous credits or draft playback. The B2 Superstar instrumental has no samples, weights, borrowed audio or voices. Tool licenses are not composition rights; no consumer playback or public music release, no listening or Korean lyric review, no legal guarantee. Future car radio must be opt-in, lazy, safe to mute/dispose and independent of vehicle simulation.
check: node --test scripts/test-kanda-radio.mjs; node scripts/check-kanda-radio.mjs --decode; node --test scripts/test-ava-lessons-verified.mjs; docs/KANDA-RADIO-PILOT.md.
proof: commissioned original source SHA256 d612d5da3fd915188f9b77b13a756c589b8fc603bb8dcd231ce5f13b788aa906; WAV a1f2921a5a52e522d1193d229c26f3757a8825b3fd9ceb3f10c88bf132237bd9 and MP3 2c8ec9a477fde8dfc3d2e797a52ef8c4f0dbab71ccf4f21b6a73f63e50d20bd0 matched two isolated same-environment exports and original. Actual FFprobe 8.0.1 CI159938966028 reports 32.17619 s gapless while original 7.1.6 reports 32.20898 s padded; 1233 MPEG packets ×1152 samples, 1446 trimmed samples. Real decoded 1418970 stereo frames at 44100 Hz, 11351760 float32 bytes, 0 clipped samples, -13 LUFS/-1.0 dBTP, 1031689 encoded bytes. Source and artifact kept non-runtime, no performance claim.
status: verified
license: Original commissioned Kanda fixture use; no public release/license certification; offline tool licenses documented separately.

## k-0041
module: Kanda Afterlight playtesting (Room 03 archive)
trap: Apply selective production rules from MarkBai's 15-repo game-development post (https://x.com/MarkBaii/status/2135318061641281725): greybox one playable room or street before adding art or expanding the map, drive an interaction with player input, read the resulting game state, then leave and check the return position and focus. Label playable, scripted and render-only proof separately: a scripted sequence or render-only frame is neither player control nor a playable street. Reuse the existing Shy Three.js/Playwright/Blender workflow; no engine migration, paid tool, new MCP authority, model, copied game asset or duplicate installer.
check: Reference only: https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/2edd54a2af7234030770e862b155057df79988be/skills/web-engines/web-game-playtest/SKILL.md . Actual assertions: https://github.com/shycodelix/shycodelix-site/blob/07ed01712976921517d4e59e7002fe70aad87020/scripts/workbench-browser.mjs#L181-L292 ; current live run 2026-12-29: node scripts/kanda-archive-browser.mjs https://shycodelix.vercel.app passed mobile 390×844 touch emulation, map fallback and desktop 1440×900 keyboard/mouse with archive focus, inert penthouse, Escape order and exact return.
proof: Shy Workbench job 159981085364 at https://github.com/shycodelix/shycodelix-site/actions/runs/51749831485/job/159981085364 — Room 03 archive: W then D moved the walk state above 0.8 then below 0.2. ArrowRight turned the book page; two turns rotated a cartridge at least π radians and Escape cleared the hand. Clicking Return restored exact shelf x/z and canvas focus. Current live kanda-archive-browser run 2026-12-29 at https://shycodelix.vercel.app/penthouse/?room=studio passed mobile, map and desktop exact-return checks; 390 touch emulation is not a physical phone. Not touch, physical hardware, background-tab, keyboard exit/focus trap, Studio PC or a playable Seoul street.
status: verified
license: Original project observations; Apache-2.0 playtest reference, no code or assets imported.

## k-0042
module: lib/penthouse/bedside-light.js; lib/penthouse/home.js; lib/penthouse/prep.js
trap: A real light never reaches an unlit baked GLB, so a lamp can light the floor and leave the bed beside it unchanged. Keep an immutable copy of the vertex colours, add a bounded share per lamp, and write only when a switch changes or the model arrives late. Compare rendered pixels before trusting a passing test: the first tuning passed every numeric check and moved the linen 2 to 4 levels out of 255, which nobody can see. Assert a floor on the mean change over a whole surface, not a peak near the lamp.
check: node --test scripts/test-bedside-light.mjs; node scripts/kanda-bedside-browser.mjs <origin> "" mobile|desktop|missing
proof: shycodelix-site PR #101 merged as 08d9c45eaaddd2e00ccaf45237a45011adfe06dc; CI run 51769777072 passed the browser flows; the bedside browser check passed on production in mobile, desktop and missing-model views (2026-12-25).
status: verified
license: MIT original implementation; no new assets or dependencies

## k-0043
module: Ava Clipfarm video-brief.js
trap: Speech-lock is a pure draft, not independent audio/ASR verification. It compares caller-reviewed complete transcript and proposed caption sequences. Require matching authorized source, clip and supplied SHA-256, exact ordered cue/token identities and whole-millisecond boundaries, and one unchanged contiguous audio span. Only ASCII layout whitespace may change; never omit negation, punctuation, repeated terms or diacritics. Reject incomplete or altered evidence before ordinary brief handling. Digests bind supplied records, not source authenticity or decoded audio. Visual-only proposal, no render, queue, export, upload or post.
check: node --test scripts/test-video-brief.mjs scripts/test-video-edit.mjs scripts/test-edl.mjs scripts/test-ava-video-draft.mjs; docs/AVA-CLIPFARM-SPEECH-LOCK.md
proof: R494 red local 4f0ebaa1 (identical test blob in 58e448acb7be972d6ba0d48fe5e71b50abf14ae3): actual ordinary CLI succeeds, explicit incomplete speech-lock incorrectly succeeds instead of exit2. Fix local a86aa0544829eaf80a5bae584f37571232887c4a (identical feature/test blobs in 360da690e659433c19f1d34385ce533889e742c4): SDK/embedded and actual offline CLI 6 focused regressions plus 91 total creator/EDL/draft/video tests, synthetic colored-card source unchanged, no job/history or media writes. Browser import regression local red 22c865eb: restricted VM linker rejected static node:crypto import. Local fix 9219754f: no static Node import, ordinary/launch/series and SDK/embedded graph still browser-importable under restricted VM; unsupported speech-lock fails closed; 108 focused tests green. Real Chromium unavailable in executor, no browser speech-lock rollout. Local source/draft-contract evidence only, no actual speech/audio, hosted or public release proof.
status: verified
license: Original implementation and synthetic test fixtures; no reference media or music copied.

## k-0044
module: lib/penthouse/collar.js; lib/penthouse/avatar.js; lib/penthouse/portrait.js
trap: A garment edge cut at a fixed height leaves torn triangles, and a collar parented to the head swings out of the shirt when the body leans. Measure the neckline from the licensed mesh, keep every face that touches cloth, draw their neck-side corners down to that line, and give the band the bone weights of the cloth under it. Blend the neck from shirt to head. Bind-space offsets need the inverse of both bind matrices; the wrong direction throws the mesh thousands of units away and still passes a triangle count.
check: node --test scripts/test-skyhouse-portrait.mjs; node scripts/skyhouse-portrait.mjs <origin> <dir> [baseline origin]
proof: shycodelix-site PR #109 merged as 55adb0e92e599e735307c6fcaff0795d645e003e; CI run 51880763049 passed with eight matched before and after pairs; 32 live production captures at 390 and 1440 reviewed 2026-12-27.
status: verified
license: MIT original geometry over the existing CC0 character; no new assets or dependencies

## k-0045
module: Ava FreeAI offline routing reference (R-577)
trap: FreeAI is reference-only: no provider enabled, no Codex replacement or allowance-saving proof. No workplace credits used; no new free model fallback or model provider for Ava. Never send private, unknown or local-only data. Local-only prompts and private project data stay local. Only synthetic offline fixtures qualify for the reference evaluation. Catalog price/availability do not establish access, privacy, upstream attribution or observed quality. Separate complete stop and matched model from substitution, missing attribution/usage and partial output. Missing usage is unknown, not zero. Discard incomplete action evidence and never replay a simulated completed action. Distinguish task-limit 429 from confirmed quota, denial, cost or availability; no retry around denial. Preserve existing R-388/R-422/R-486 routing and local-only isolation.
check: node --test scripts/test-freeai-reference.mjs scripts/test-ava-lessons-verified.mjs; docs/FREEAI-OFFLINE-REFERENCE.md (source-only, synthetic local mock and scoped retrieval; no live provider call).
proof: Public helper blob 86964713a357a11ee7bbc6b2611ff6d6bcf08db7; source https://api.github.com/repos/cheaper-inference/freeai-skill/git/blobs/86964713a357a11ee7bbc6b2611ff6d6bcf08db7 ; December 27–28, 2026 official source snapshot: https://www.freeai.com/integrations/codex#limitations , https://www.freeai.com/docs/integrations , https://www.freeai.com/openapi.json , https://www.freeai.com/privacy , https://www.freeai.com/docs/errors ; prior offline helper replay and existing Shy router blob 9a940ffe566703c235de874c759d1483b6ffeaa7. No entitlement, billing, quality or privacy guarantee.
status: verified
license: MIT original project lesson; public source references only, no third-party code copied.

## k-0046
module: shycodelix-site scripts/lib/rendered-frames.mjs and scripts/skyhouse-portrait.mjs
trap: Kanda portrait capture can time out after fonts load. A submitted draw may still be queued in SwiftShader. Separate CPU page compositing from WebGL, hold the next tick, read one pixel before the buffer clears and wait for presentation. Release the hold on failure. Keep readback and screenshots outside pacing samples.
check: node --test scripts/test-skyhouse-portrait.mjs and node scripts/skyhouse-portrait.mjs <origin> <output>
proof: Shy #112 b911e1bdd3ed19347c0cd14aa8fb0dfdf3f10716, Chromium 159. Baseline run 52171810272 timed out. Run 52222716886 captured all 32 views. Local 1440 original profile captured in 6852 ms including 289 ms viewport copy. No phone measurement.
status: verified
license: MIT original test harness

## k-0047
module: shycodelix-site scripts/test-kanda-lounge-floor.mjs and licenses.json
trap: For the Kanda lounge satin oak, preserve independent 1.7 m albedo, normal and roughness inputs, mobile albedo and baked vertex falloff. Check wall contact against a clear floor sample. Inventory the provenance file as well as the CC0 maps. Check the offline Blender header without adding a runtime importer.
check: node scripts/check-licences.mjs --root . and node --test scripts/test-kanda-lounge-floor.mjs
proof: Shy #111 5a620437232a030cf2c41bc50b584d848903a0a6. Run 52164268247 covered 89 assets and 28 entries. Source https://polyhaven.com/a/wood_floor
status: verified
license: MIT tests, Wood Floor by Dimitrios Savva (Poly Haven) CC0 1.0

## k-0048
module: docs/BLENDER-SKILLS-REFERENCE.md (R-579 Blender Skills reference and PS2 static asset handoff)
trap: Blender Skills is a reference catalog only: arjun988/blender-skills at a681018a9acf664e9e0d3a23f4581aa7e774fae0 (MIT) has 95 canonical skill IDs; do not install it, copy its Cursor mirror or treat MIT instructions as rights for exported meshes or textures. A PS2 static prop handoff needs separate source/licence/digest, real-world metres and expected bounds, facing with an asymmetric marker, pivot, project budgets and a target-loader import result distinct from export success; 100x scale, reversed axis/facing, wrong pivot, provenance or budget mismatch, or export-only evidence fails closed. NVIDIA SimReady is CC BY 4.0 reference only (3,285 USD entries; pepper shaker at its separate package revision), not CC0 or a Kanda fixture. Shy verify-3d-assets checks only the CC0 open-world manifest and verify-glb-parse stubs a 1x1 image, so a GLB or parse success does not prove embedded textured pixels; fixture parser proof is weaker than browser/GLTFLoader capture.
check: node --test scripts/test-blender-skills-reference.mjs scripts/test-blender-asset-receipt.mjs scripts/test-ava-lessons-verified.mjs; docs/BLENDER-SKILLS-REFERENCE.md
proof: arjun988/blender-skills commit a681018a9acf664e9e0d3a23f4581aa7e774fae0; Shy 2426d5216974c8c16cd48a4bd8dcfda3e8f5095d; Engine R-579 docs/BLENDER-SKILLS-REFERENCE.md and scripts/fixtures/blender-asset-receipt/
status: verified
license: MIT reference only; asset-specific rights separate (SimReady CC BY 4.0 reference, no assets copied or installed)

## k-0049
module: packages/avante-engine-sdk/src/video-brief.js; scripts/ava-video.mjs; scripts/test-video-brief.mjs
trap: Clipfarm trial-result evaluation is a review-only draft from owner-supplied observations, not a connector, forecast, causal result or verified analytics. Bind rows to the declared source-bound A/B variable, exact asset/cut, distinct observation/source IDs, equal elapsed windows, same creator/account/platform/format/audience and continuous matched distribution, with explicit comparable impressions and unique qualifying responses once per impression. Never use plays or missing counts as denominators. Predeclare median baseline from at least two own-creator observations, minimum impressions/lift and conservative Wilson non-overlap; zero baseline, incomplete, tied, uncertain or incomparable evidence yields inconclusive and no winner. Ordinary briefs stay unchanged; CLI writes no job, media, metrics, history or provider call.
check: node --test scripts/test-video-brief.mjs; actual node --test scripts/test-ava-lessons-verified.mjs fresh/cached retrieval and unrelated negative.
proof: R-580 code commit; red-before new R-580 tests 6 fail of 55 -> pass-after 55/55 including SDK/embedded parity and actual offline CLI sentinel home unchanged; synthetic counts only, no live analytics.
status: verified
license: MIT original implementation and synthetic fixtures; no copied media or external data.

## k-0050
module: shycodelix-site/lib/penthouse/static-batch.js and static-bake.js (Kanda Skyhouse furniture)
trap: A uniform upward light sample flattens sofa cushions. Bake the fixed furniture using each vertex normal and world position before combining colour buffers. Restore the original frustum culling groups afterwards. Mixing a chair with distant walls sent 46712 triangles through the bath view instead of 31578. Test the duvet hem against the frame and mattress independently of shading.
check: In Shy run node --test scripts/test-skyhouse-shading.mjs scripts/test-bedside-light.mjs and compare the bath at 390 by 844, DPR 1, 24 draws and 31578 triangles. Software WebGL only.
proof: shycodelix/shycodelix-site@baf5e7b6d52afc0d016284f7d17305dc1540865e local export. Shy PR 119 release pending.
status: partial
license: MIT original code and Skyhouse models

## k-0051
module: shycodelix-site/lib/penthouse/gait.js and avatar.js (Kanda walk and run clips)
trap: Playing a walk or run clip faster to match the Engine speed makes the feet slide. Measure the clip first. Share the extra speed between cadence and stride, plant the bearing toe where it landed with two-bone leg correction, and spread the clip's loop seam over its last third. Old Kanda clips slid near 1 m/s with a 139 degree knee; the fitted ones stay under 0.12 m/s. Keep the simulation fixed: only the pose changes, after the mixer and before drawing.
check: In Shy run node --test scripts/test-kanda-gait.mjs at 60 and 30 Hz for foot slide, knee range, toe speed, joint snaps, head jolt and jogging elbows.
proof: shycodelix/shycodelix-site@fedbad6f2ab094ccd21d5676dfd4ee87a09457c7 local export. Release pending.
status: partial
license: MIT original code; the rig keeps its recorded CC0 source

## k-0052
module: shycodelix-site/lib/penthouse/seoul-panorama.js and scene.js (Kanda lounge window city)
trap: A city behind glass can cost a weak GPU more than the room. Use one mesh with night and day vertex colours and draw windows in the shader. Pass the building seed as a flat varying, or interpolation noise turns lit windows into speckle. Fade window detail to its average before it shimmers. Give the city a later renderOrder than the opaque room so walls reject it first.
check: In Shy run node --test scripts/test-seoul-panorama.mjs, then compare kanda-bench old and new with software WebGL in alternating pairs.
proof: shycodelix/shycodelix-site@fedbad6f2ab094ccd21d5676dfd4ee87a09457c7 local export. Release pending.
status: partial
license: MIT original code and geometry
