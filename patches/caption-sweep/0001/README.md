# 0001 — The caption sweep waits for the page to hold still

Consumer: `shycodelix/shycodelix-site` at **`61a0cbb`**. Patch: `caption-sweep-holds-still.patch`.
Files: `scripts/caption-contrast.mjs`.

`scripts/caption-contrast.mjs` now takes both of its shots until two in a row
are byte-identical, with CSS transitions off for the sweep. The frames strip is
pinned and scrubbed, so the old 60 ms gap measured a line across its own coast:
`2.42:1` with a `4.03:1` fifth percentile is a dark plate with a moving photo
edge in it, not a plate that misses the glyphs — the plate's own floor is about
13:1 over a white photograph.

Two things follow for the reader of the output: a line that never settles is
printed `???? never held still, not scored` and exits non-zero, and a failing
line prints the element stack under its glyphs (`painted through: b… < figcaption…
< figure… < div…`), so the next change goes to the element that paints the text.

The gate here is `node --check` plus `test-caption-scrim.mjs`: the sweep needs a
browser, and this machine has none. Run it where a browser exists:

```sh
npm run build:export
node scripts/serve-static.mjs out &
node scripts/caption-contrast.mjs --theme=dark --width=1440
```

A clean run ends `All N caption lines clear 4.5:1 at every pixel`.

## How this was checked

- `git apply --check` on a clean tree of `61a0cbb` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
