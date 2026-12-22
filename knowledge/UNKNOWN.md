# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- [x] runner numbers (cold start, idle memory, sandbox fps): measured by the `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the run that printed them. — closed 2026-12-22: docs/ARCHITECTURE.md#weight and CI run 50994816086 numbers job 157433656495 (artifact runner-numbers: 67 ms cold start, 10,000,000 bytes idle heap, 136,818,688 bytes idle RSS, 60 fps sandbox; measured 2026-12-22T06:56:45.943Z, linux SwiftShader DPR 2 1440x900)
- [x] consumer pins after the green build: recorded in docs/ARCHITECTURE.md with the gate result per consumer. — closed 2026-12-22: site shycodelix/shycodelix-site pin 9491060983fe16e735b89856144da3c6c6db78e1 in 50f7dcc99bd471a5ef9ec4d526c72b5a2cd6d604; esports shycodelix/avanteesports pin 9491060983fe16e735b89856144da3c6c6db78e1 in 50e2cb3ddb90f219b40b6476a6463fe58314ca4d; engine head 9491060983fe16e735b89856144da3c6c6db78e1 passed Avante Engine run 51151607574 (#903, Build and test job 157973314350) and ci run 51151607602 green; site CI run 51152647703 all executable jobs green; esports CI run 51152660433 job 157976967910 green; remote pin checks run after site CI green
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy. mobile stays at compile.
- telegram summary from the browse proof: posts when `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
- vendor-agents workflow staging gap: `.github/workflows/vendor-agents.yml` line `git add vendor/claude-quickstarts vendor/agents vendor/knowledge-work-plugins vendor/agent-skills registry/vendor-repos.json` must be `git add vendor/ registry/vendor-repos.json`; blocked because the push token has no `workflow` scope and rejects workflow edits, so a future registry push can leave `AVANTE-PROVENANCE.md` hashes out of sync.
