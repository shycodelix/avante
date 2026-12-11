# 0001 — The pinned lane is the lane that answers

Consumer: `shycodelix/shycodelix-site` at **`2943d2a`**. Patch: `pinned-lane-answers.patch`.
Files: `app/api/telegram/webhook/route.server.js`, `lib/ask.js`, `packages/avante-engine/registry/models.js`, `packages/avante-engine/registry/models.json`, `packages/avante-engine/src/policy.js`, `scripts/test-pin-answer.mjs`, `sites-static/serve.js`.

`/model <id>` pins a lane; from this set the next prompt asks it. The pin rides
from the webhook to `/api/shell` as `model`, the worker asks that model on its
configured endpoint, skips the answer cache (a cached line belongs to another
lane), and names the lane in the reply. `/model auto` and `/reset` clear it.

A pin with no keyed lane on the host refuses in words and never swaps in
another lane. A pin for a model the provider rejects comes back as that
provider's own error, not as a silent rotation.

The gate runs `scripts/test-pin-answer.mjs` against a local fake provider:
the fake records the model it is asked for, and four tests prove the pin
answers, names itself, is not cached, and refuses when no key exists.

Supersedes `patches/site-model-picker/0001`, which did not land.

## How this was checked

- `git apply --check` on a clean tree of `2943d2a` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.

## It also applies at `333965e`

The site moved once after this set was cut (`2943d2a4 → 333965ea`, a merge that
puts the webhook's `/plugins` and `/awake` on the real host). `git apply --check`
on a clean clone of `333965e` passes, so apply it there.
