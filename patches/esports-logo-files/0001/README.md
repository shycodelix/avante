# 0001 — An SVG favicon and a square avatar, from the one mark

Consumer: `shycodelix/avanteesports` at **`4ebe365`**. Patch: `favicon-and-avatar.patch`.
Files: `public/brand/avante-avatar.svg`, `src/app/icon.svg`.

`src/app/icon.svg` is Next's favicon convention: the file itself generates
the link, so no metadata edit can forget it. `public/brand/avante-avatar.svg`
is a 512×512 square for social crops: the mark's own drawing on `#0a0c0d`,
scaled to 0.4 with 40 px of ground, so a round crop does not clip it.

Both are the mark, not a redraw: the favicon is byte-identical to
`public/brand/avante-mark.svg`, and the avatar embeds its inner drawing, so the
files cannot disagree about the logo.

The gate parses both files with `svgo` (malformed XML fails), then checks the
square, the ground, the scale, and the byte-identical favicon. **Not viewed:**
the favicon at 16 px and the social crop are a picture, and there is no browser
here.

## How this was checked

- `git apply --check` on a clean tree of `4ebe365` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
