# 0001 — `/improve` scans, a skipped run says so, and one lane per reply

Consumer: `shycodelix/shycodelix-site` at **`37bb1e7`**. Patch: `improve-scan-and-dispatch-truth.patch`.
Files: `app/api/telegram/webhook/route.server.js`, `lib/llm/improve.js`, `scripts/test-improve.mjs`.

`/improve <target>` now reads the tree's own defects — the ledger's first
open row and the repository's last failing run — and hands them to the model as
the symptom. The prompt forbids asking for a symptom the scan can find, and a
clean scan still answers with the check to add first.

The dispatch note is read back from the run it made. A run that is `skipped`, or
that has no jobs, prints `the worker skipped the run: <reason>` and **no link**;
a dispatch that failed says so; a run that really ran prints its link once.

The reply carries one lane: every `model:`/`lane:` line the body or composer
added is removed, and the resolved model is written once.

Gate: `node --test scripts/test-improve.mjs` — seven tests over the pure half
(the prompt, four verdicts, the note, the single line). **Not run live**: the
GitHub reads need the deployed host and its token.

## How this was checked

- `git apply --check` on a clean tree of `37bb1e7` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
