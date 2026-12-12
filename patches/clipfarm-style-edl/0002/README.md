# clipfarm 0002 — the desk can ask for the cut list

Base: `clipfarm` `250d83e` (after `0001`). Head: `0f6c246`. Files: 1
(`crates/clipfarm-app/src/app.rs`).

```sh
cd clipfarm
git am patches/clipfarm-style-edl/0001/0001-style-edl.patch
git am patches/clipfarm-style-edl/0002/0002-desk-edl.patch
```

## What changed

`PaletteCommand::WriteEdl` and `App::write_cutlist()`: the command palette now
offers **"Write the cut list as an EDL"**, which writes
`<data>/<project>-cutlist.edl` beside the project with the default deck
(High-Retention Zoom) at 30 fps. It calls the same `clipfarm_core::edl`
function the CLI calls, so the desk and the terminal cannot disagree about the
cut. An empty project gets a toast, not an empty file.

## Checks that ran

- `cargo build -p clipfarm-app` — no errors.
- `cargo test -p clipfarm-core --lib` — 115 passed.
- `cargo test -p clipfarm-cli` — 7 + 6 passed.

## What I could not check

**The button itself.** This machine has no display, so the palette entry and the
toast are unviewed. What is proven is that the crate builds with them and that
the function they call is the one with 10 passing tests behind it.

## Not done

- clipfarm is **not pushed**: `git push` has no credentials here and I will not
  put a token in a command. Apply `0001` and `0002` in the clipfarm chat, or give
  this chat a way to push that repository.
- The desk always uses the default deck. Choosing a deck or a saved profile is
  the CLI's `--style` for now.
