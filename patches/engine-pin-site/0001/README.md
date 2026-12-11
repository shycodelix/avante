# 0001 — Move the engine pin to avante `8ea97e2f`

Consumer: `shycodelix/shycodelix-site` at **`61a0cbb`**. Patch: `engine-pin-8ea97e2.patch`.
Files: `engine.lock.json`, `public/avante/build.json`.

`engine.lock.json` and `public/avante/build.json` move from `96f50bbc` to
`8ea97e2f`, the commit `shycodelix/avante@master`'s manifest names. The WASM
digest already matches upstream (`90f91136`), so this is the promise catching
up with the bytes, not a rebuild.

Apply the two mirrors (`engine-pin-avanteesports`, `engine-pin-clipfarm`)
**first**: `check:avante:drift` reads their pins live from
`raw.githubusercontent.com`, so it stays red on their rows until they land.
The gate here is the site's own three reads: pin equals upstream's manifest
commit, the stamp agrees, and the committed WASM is upstream's digest.

## How this was checked

- `git apply --check` on a clean tree of `61a0cbb` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
