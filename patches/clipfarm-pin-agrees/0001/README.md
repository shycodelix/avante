# 0001 — The Cargo pin and the manifest name the same commit

Consumer: `shycodelix/clipfarm` at **`6ef7edd`**. Patch: `cargo-pin-matches-manifest.patch`.
Files: `Cargo.lock`, `Cargo.toml`.

`Cargo.toml` pinned `96f50bbc` while `avante.manifest.json` recorded
`8ea97e2f`. Two records of one dependency disagreed, and the drift gate reads
the manifest, so the tree could look pinned and build from another commit.

This set moves the pin in `Cargo.toml` and the one `Cargo.lock` source line to
the manifest's revision. The gate compares the two files and fails on any
difference; it also checks the lock. `cargo` is not on this machine, so the
lock is checked as text and the build is this repo's own CI step.

## How this was checked

- `git apply --check` on a clean tree of `6ef7edd` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
