# 0001 — The seven plugins at the desk, written but not compiled here

Consumer: `shycodelix/clipfarm` at **`5ba715a`**. Patch: `desk-plugin-host.patch`.
Files: `crates/clipfarm-app/src/main.rs`, `crates/clipfarm-app/src/plugins.rs`.

`crates/clipfarm-app/src/plugins.rs` adds the plugin host to the desk: the
seven ids, on by default, one switch each, `/plugins` as a list, and the
keep-awake command for macOS, Linux and Windows. It carries six `#[cfg(test)]`
tests: seven ids, every plugin off and back on alone, one switch not stopping
another, an unknown id as an error, the seven-line list, and the commands.

**This file has not been compiled.** The machine that cut this patch has no
`cargo` or `rustc`, so the gate reads the file rather than building it: the
seven ids, balanced delimiters, the `mod plugins;` line and the tests. The
first real build is `cargo test -p clipfarm-app` in this repo's CI.

The egui palette commands that call `/plugins` and `/awake` are not in this
set: they need the same compiler to read.

## How this was checked

- `git apply --check` on a clean tree of `5ba715a` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
