# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- [x] runner numbers (cold start, idle memory, sandbox fps): measured by the `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the run that printed them. — closed 2026-12-22: docs/ARCHITECTURE.md#weight and CI run 50994816086 numbers job 157433656495 (artifact runner-numbers: 67 ms cold start, 10,000,000 bytes idle heap, 136,818,688 bytes idle RSS, 60 fps sandbox; measured 2026-12-22T06:56:45.943Z, linux SwiftShader DPR 2 1440x900)
- [x] consumer pins after the green build: recorded in `docs/ARCHITECTURE.md` with the gate result per consumer. — closed 2026-12-22: site shycodelix/shycodelix-site pin b4c66d2bbf05fe29adfbe9ede39880ad5685b8c6 in 7ff785d2269d37ac692dc36b714ea7de6942c593; esports shycodelix/avanteesports pin b4c66d2bbf05fe29adfbe9ede39880ad5685b8c6 in 855cb5e1598896fc80cfb30606ddf615170d52ea; engine head b4c66d2bbf05fe29adfbe9ede39880ad5685b8c6 passed run 51047791687 (#891, Build and test job 157611908938), ci run 51047791585 engine job 157611908859, numbers 157611908774 and shallow 157611908684 green
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy. mobile stays at compile.
- telegram summary from the browse proof: posts when `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
- vendor-agents workflow staging gap: `.github/workflows/vendor-agents.yml` line `git add vendor/claude-quickstarts vendor/agents vendor/knowledge-work-plugins vendor/agent-skills registry/vendor-repos.json` must be `git add vendor/ registry/vendor-repos.json`; blocked because the push token has no `workflow` scope and rejects workflow edits, so a future registry push can leave `AVANTE-PROVENANCE.md` hashes out of sync.
