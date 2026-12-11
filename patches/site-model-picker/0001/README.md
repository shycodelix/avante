# 0001 — The site's picker reads the engine's model policy

Consumer: `shycodelix/shycodelix-site` at **`cc70347`**. Patch: `model-policy-picker.patch`.
Files: `app/api/telegram/webhook/route.server.js`, `packages/avante-engine/registry/models.js`, `packages/avante-engine/registry/models.json`, `packages/avante-engine/src/policy.js`.

`/model` now answers from `packages/avante-engine/registry/models.json` through
the same `policy.js` the engine tests. It lists every enabled lane with its
job and tier, pins one with `/model <id>`, clears the pin with `/model auto`,
sets Andy's mode with `/model powerful|balanced|cheap` (shown as `Auto (Opus
Ensemble)`, `Auto (Budget / Free-Only)`, `Manual <model_id>`), and sets the
separate effort with `/model low|balanced|high`.

A pinned lane that is switched off, paid without a funded balance, or not in
the table is refused with one line and the reason. `/reset` clears the pin.

**Honest limit:** the pin is stored per chat and reported by `/model`, but the
shell worker that answers a prompt does not read it yet. So the picker is the
site's own data and logic, but a pinned lane does not yet change which lane
answers. That wiring is the next pass.

## How this was checked

- `git apply --check` on a clean tree of `cc70347` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
