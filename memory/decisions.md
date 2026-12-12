# Decisions, with the day they were made

- **2026-12-09** Free and open source only. HorizonX, Grainient, Jiro and header.design are out: paid.
- **2026-12-09** MIT licence for the engine.
- **2026-12-09** The site gets a real macOS Liquid Glass desktop at `/os/desktop`, usable as a sandbox.
- **2026-12-10** All coding for all four repos runs in the one "avante engine" chat, to save daily hours.
- **2026-12-10** Site and consumer changes land through patch sets under `patches/<name>/000N/`, applied by each repo's own worker. Buffy lands workflow files with the GitHub app.
- **2026-12-10** One ledger, `ROADMAP_LEDGER.md`, one item at a time, the claim as the lock.
- **2026-12-10** The manager is renamed Ava; `/buffy` and `buffy.yml` stay as aliases.
- **2026-12-11** Paid lanes unlock only above a $0.25 credit reserve, and fall back to free lanes on any credit error.
- **2026-12-11** The sponsor footer is hidden until a real ad source funds it.
- **2026-12-11** Registries live in `registry/`, not `.internal/`: a file outside the repo is empty when a pass clones it.
- **2026-12-11** A pass may push a consumer repo directly when its gates pass. No patch set for a lint fix.
