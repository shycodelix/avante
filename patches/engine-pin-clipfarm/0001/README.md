# 0001 — Move the engine pin to avante `8ea97e2f`

Consumer: `shycodelix/clipfarm` at **`e2ad371`**. Patch: `engine-pin-8ea97e2.patch`.
Files: `avante.manifest.json`.

`avante.manifest.json` moves `engine.revision` from `96f50bbc` to `8ea97e2f`.
`Cargo.toml`'s git rev and `Cargo.lock` are not touched: the adapter crate is
built from its own rev, and the drift check reads the manifest.

## How this was checked

- `git apply --check` on a clean tree of `e2ad371` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
