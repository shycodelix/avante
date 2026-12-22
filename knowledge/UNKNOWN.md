# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- [x] runner numbers (cold start, idle memory, sandbox fps): measured by the `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the run that printed them. — closed 2026-12-22: docs/ARCHITECTURE.md#weight and CI run 50994816086 numbers job 157433656495 (artifact runner-numbers: 67 ms cold start, 10,000,000 bytes idle heap, 136,818,688 bytes idle RSS, 60 fps sandbox; measured 2026-12-22T06:56:45.943Z, linux SwiftShader DPR 2 1440x900)
- [x] consumer pins after the green build: recorded in `docs/ARCHITECTURE.md` with the gate result per consumer. — closed 2026-12-22: site shycodelix/shycodelix-site pin a501dd7c0bd32ff06628c4a9d05a96a3d7d926dd in 131c2ffc8c6eeaf6e08c4428e2503b997793b425; esports shycodelix/avanteesports pin a501dd7c0bd32ff06628c4a9d05a96a3d7d926dd in db86a61; engine head a501dd7c0bd32ff06628c4a9d05a96a3d7d926dd passed run 51010650397 (#874, engine job 157485792941); site CI on 131c2ffc green (run 51012688696), esports CI on db86a61 green (run 51012547454)
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy. mobile stays at compile.
- telegram summary from the browse proof: posts when `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
