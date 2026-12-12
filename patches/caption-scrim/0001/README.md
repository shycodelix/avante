# 0001 — the caption scrim

Consumer: `shycodelix/shycodelix-site` at **`a9b0073`**. Patch: `caption-scrim.patch`.
Files: `app/globals.css`, `scripts/test-caption-scrim.mjs`.

The sweep found a caption at 1.12:1: white text in the transparent end of
the `.shot figcaption` gradient. The plate now starts at 0.88, which is 12.1:1
over the brightest pixel a photograph can hold, and `scripts/test-caption-scrim.mjs` computes that
floor from the stylesheet on every run of the site's tests.

The browser sweep itself (`scripts/caption-contrast.mjs`) is the check that
proves it on real pixels, and it runs in the site's own CI.

## How this was checked

- `git apply --check` on a clean tree of `a9b0073` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
