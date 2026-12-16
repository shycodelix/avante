# absorb-clipfarm

Bring the whole `shycodelix/clipfarm` repository into Avante Engine as its own
part, make video editing an Ava skill and tool with one job path across
Telegram, the Desktop OS, the CLI and the API, and record the free and
open-source tool choices (Remotion and noncommercial licences left out with
reasons).

- Base sha: `53351ae` (master when this pass started; the shared checkout had
  also advanced to `37c4243` before the first commit of this pass landed, and
  the patches in `0001/` are the exact pass commits in order).
- Vendored clipfarm commit at the absorb pass: `e67ec49f201e89ff931e30034a1b7436bec0210b` (MIT).
- Current vendored clipfarm commit: `91c56a871d73d43f49e0bc56f81b136176e80816` (last good commit, parent of the eframe bump; re-vendored 2026-12-16, R-126; 4,569 files, MIT). The later main commit `8fe147a78831a6b617b9244c1bff11da50c3cb79` is broken upstream (eframe 0.38.1 with egui 0.31; `clipfarm-app` does not compile).
- Patch set: `0001/` — `README.md` plus the patch files in order.
- Docs: `docs/video-editing.md`.
- Ledger row: R-113 in `ROADMAP_LEDGER.md`.
