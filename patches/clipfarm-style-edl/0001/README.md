# clipfarm — style decks and the EDL cut list, with a real caller

Base: `clipfarm` main **`6ebcb80`**. Head: `250d83e` (two commits). Files: 3.
The patch file holds both commits.

```sh
cd clipfarm
git am patches/clipfarm-style-edl/0001/0001-style-edl.patch
```

**I could not push this.** `clipfarm` is not the connected repository, and I will
not put a token in a command, so the work sits as this patch plus the local
branch `83737d0` → `250d83e` in `.consumers/clipfarm`.

## 1. `crates/clipfarm-core/src/style_profile.rs`

- `StyleProfile` — the deck from `docs/EDIT-PLAN-v1.md`: `cut_every_s`,
  `ceiling_s`, `hook_first`, `hook_cadence_s`, `zoom_scale`, `caption_words`,
  `music_duck_db`, `transition`, `overlays`. Serde, so a saved custom profile is
  the same type.
- `builtin_profiles()` — the four decks in the document's order and numbers
  (3.5/52, 2.5/45, 6/75, 4/60), plus `builtin_profile_named()` which ignores case
  and spacing.
- `events()` / `edl()` — a CMX 3600 list. A clip longer than the deck's ceiling is
  trimmed to it; a clip shorter than one frame is dropped; events are numbered
  without a gap.
- `timecode()` — `HH:MM:SS:FF`, rounded to the nearest frame.

## 2. `clipfarm edl` — the caller

```sh
clipfarm edl <project>                 # writes <data>/<name>-cutlist.edl
clipfarm edl <project> --print         # the list on stdout
clipfarm edl <project> --style "Gaming Highlights" --out cut.edl
clipfarm edl <project> --fps 25
```

`--style` takes a built-in name or a path to a profile JSON. An unknown name
prints the four names it knows and stops.

## Checks that ran

- `cargo test -p clipfarm-core --lib` → **115 passed, 0 failed** (10 new in
  `style_profile`).
- `cargo build -p clipfarm-cli` → no errors, no new warnings.
- End to end with a real project file:

```
$ clipfarm edl /tmp/demo.json --print
TITLE: demo harvest
FCM: NON-DROP FRAME

001  AX       V     C        00:00:00:00 00:00:12:00 00:00:00:00 00:00:12:00
* FROM CLIP NAME: open on the hook

$ clipfarm edl /tmp/demo.json --out /tmp/demo.edl --style "gaming highlights"
Edit list: 1 clip(s), deck `Gaming Highlights`, /tmp/demo.edl

$ clipfarm edl /tmp/demo.json --style nope
  ✗ No style deck called `nope`. Built in: High-Retention Zoom, Gaming Highlights,
    Minimal Editorial, Split-Screen Reaction. Or give a path to a profile JSON.
```

## Not done

- No **UI** button yet: the desk has no "export cut list" action, so the CLI is
  the only caller. The library and the command are in place for it.
- `rustfmt` and `clippy` ran on the touched files only; the workspace has 388
  pre-existing warnings that this patch does not add to.
