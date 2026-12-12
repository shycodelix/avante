# 0001 — The TOOLS sensitivity maths has tests

Consumer: `shycodelix/shycodelix-site` at **`cc70347`**. Patch: `tools-sensitivity-tests.patch`.
Files: `scripts/test-tools-sens.mjs`.

`scripts/test-tools-sens.mjs` holds the sentence the page makes: `0.382` at
1600 DPI in VALORANT, `1.2145892` in CS2, `0.094` in Roblox and `39` in PUBG
are the same turn, 21.38 cm/360°, inside the rounding the display shows. It
also checks that the conversion reproduces the target preset and that eDPI
and a refusing case stay honest.

The gate runs the test in the clone. Not done here: the one-line explainer
under each tool in the UI, which needs a screenshot to judge.

## How this was checked

- `git apply --check` on a clean tree of `cc70347` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
