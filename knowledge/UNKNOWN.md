# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- [x] runner numbers (cold start, idle memory, sandbox fps): measured by the `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the run that printed them. — closed 2026-12-22: docs/ARCHITECTURE.md#weight and CI run 50994816086 numbers job 157433656495 (artifact runner-numbers: 67 ms cold start, 10,000,000 bytes idle heap, 136,818,688 bytes idle RSS, 60 fps sandbox; measured 2026-12-22T06:56:45.943Z, linux SwiftShader DPR 2 1440x900)
- [x] consumer pins after the green build: recorded in `docs/ARCHITECTURE.md` with the gate result per consumer. — closed 2026-12-22: site shycodelix/shycodelix-site pin 0425e514e8f381866fab150b0d9b01a7f0287076 in b2e7b58ac83521aeb3bcdcdfe5e42d6a133222a7; esports shycodelix/avanteesports pin 0425e514e8f381866fab150b0d9b01a7f0287076 in 59f4c1d; engine head 0425e514e8f381866fab150b0d9b01a7f0287076 passed run 51021591649 (#881, engine job 157522692892), with Build and test run 51021591604, shallow and numbers green; site CI on b2e7b58a run 51023189000 pending
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy. mobile stays at compile.
- telegram summary from the browse proof: posts when `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
