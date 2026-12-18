# Nightly queue

The open items, in dependency order. The bot reads the last 20 lines of this
file when it answers "what are you doing". One line per item; tick it here and
in the run's handover when it is done and checked.

- [x] site: apply `patches/telegram-bridge/` with the GitHub app, then confirm `check:llm` on main.
- [ ] site: send one real message from the owner's chat; the reply must open with an ack and name the lane and the model.
- [ ] avante: `buffy.yml` runs as the order worker — verify one dispatch end to end and the revert line in the reply.
- [ ] avante: `avante-sync --live` needs `GH_TOKEN` in the midnight run; today's three pin moves were made by hand.
- [ ] avante: turn the sponsor slot on in the bot and the CLI, then let the first `BUDGET.md` row record real income.
- [ ] site: browser check at 390 and 1440 DPR 2 for `/room`, `/os`, the world (needs Chromium's shared libraries, which need root).
- [x] engine: Part B of engine-first adoption — worker and OffscreenCanvas, streaming instantiate, wasm-opt budget, benchmark harness. Verified R-144: test-worker 1/1, check-wasm-budget ok, bench-host --check ok.
- [ ] site: the 384 lint findings (desktop.css off-grid, raw durations, the idle animations).
