# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- [x] runner numbers (cold start, idle memory, sandbox fps): measured by the `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the run that printed them. — closed 2026-12-22: docs/ARCHITECTURE.md#weight and CI run 50994816086 numbers job 157433656495 (artifact runner-numbers: 67 ms cold start, 10,000,000 bytes idle heap, 136,818,688 bytes idle RSS, 60 fps sandbox; measured 2026-12-22T06:56:45.943Z, linux SwiftShader DPR 2 1440x900)
- [x] consumer pins after the green build: recorded in docs/ARCHITECTURE.md with the gate result per consumer. — closed 2026-12-22: site shycodelix/shycodelix-site pin bee9936a45099ce68b7a4859ef8d303b9f524f1e in c9985eef4c068e3f82476edfed7a20c01785cbba; esports shycodelix/avanteesports pin bee9936a45099ce68b7a4859ef8d303b9f524f1e in 43d8eef9bda7e8bab4e3c04921cd0a23720cbc08; engine head bee9936a45099ce68b7a4859ef8d303b9f524f1e passed Avante Engine run 51163610943 (#904, Build and test job 158014990120) and ci run 51163610951 green; site CI run 51170536600 green; esports CI run 51167657182 job 158029045282 green; remote pin checks run after site CI green
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy. mobile stays at compile.
- telegram summary from the browse proof: posts when `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
- vendor-agents workflow staging gap: `.github/workflows/vendor-agents.yml` line `git add vendor/claude-quickstarts vendor/agents vendor/knowledge-work-plugins vendor/agent-skills registry/vendor-repos.json` must be `git add vendor/ registry/vendor-repos.json`; blocked because the push token has no `workflow` scope and rejects workflow edits, so a future registry push can leave `AVANTE-PROVENANCE.md` hashes out of sync.
