# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.

- runner numbers (cold start, idle memory, sandbox fps): measured by the
  `numbers` job in `ci.yml`; values land in `docs/ARCHITECTURE.md` with the
  run that printed them.
- consumer pins after the green build: recorded in `docs/ARCHITECTURE.md`
  with the gate result per consumer.
- sponsor slot for the ads lane: waiting on andy. the lane stays off.
- apple + android store accounts and signing credentials: waiting on andy.
  mobile stays at compile.
- telegram summary from the browse proof: posts when
  `TELEGRAM_BOT_TOKEN` + `AVA_TELEGRAM_CHAT_ID` are wired in the workflow.
