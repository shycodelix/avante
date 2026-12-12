# 0001 — the workbench phone, and a failure that says why

Consumer: `shycodelix/shycodelix-site` at **`a9b0073`**. Patch: `workbench-phone.patch`.
Files: `components/RoomWalk.js`, `scripts/test-phone-state.mjs`, `scripts/workbench-browser.mjs`.

The browser check times out on `.ow-phone` and prints
`phonePressed: "true"` with `phoneOverlays: 0`. That says the rail button
reports itself pressed and no overlay exists; it does not say why.

**The browser flow is unproven here.** This machine cannot start a browser (the
headless shell needs `libglib-2.0.so.0`, and `playwright install-deps` needs
root, which this sandbox does not have). So this patch changes the two things
that cannot be wrong — a boolean from the world, and a probe that reads it — and
adds `scripts/test-phone-state.mjs`, a source check that runs anywhere.

If the string was only a symptom, the site's own browser check will say so on the
next run, and the annotation will name whether the press reached the world
(`phoneOpen: true`) or never did.

## How this was checked

- `git apply --check` on a clean tree of `a9b0073` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
