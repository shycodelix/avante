# ava-self-developing/0001 — structured user lessons, stale review and approval-gated self-improvement

Base SHA: `c2a93ed9e8749e8bbf42e7c9908c951117c14448` (`c2a93ed9e`, after the R-135 claim and rebuild).
Content head: `c26a7b04fed18321a799e124b49e3885f4c007ca` (`c26a7b04f`).

Apply from a clean checkout at the base SHA:

```sh
git apply patches/ava-self-developing/0001/0001-ava-self-developing.patch
```

The pass adds **1,536 lines and removes 110** across 25 files, including the
rebuilt `packages/avante-embedded/` copies; without the embedded copies the
source, scripts, docs and tests add **1,106 lines and remove 66** across 18
files. The patch and this README are not counted in those numbers. The change
cannot be halved: the lesson schema and command, semantic task match, stale
review, draft/approval gate, surface wiring and their proofs are separate
required parts. No speed target and no before/after speed claim.

## What changed

1. **User-fed structured lessons** — `packages/avante-engine-sdk/src/lessons.js`,
   `feeds.js`, `scripts/lib/ava-entry.mjs`, `scripts/ava-agent.mjs`,
   `scripts/ava-telegram-bot.mjs`, `scripts/ava-feed.mjs`, `scripts/ava-learn.mjs`.
   One lesson line in `memory/lessons.jsonl` stores `learned`, `source`, `day`
   and `appliesTo` (plus the existing job fields). `/lesson <what> --source …
   --applies …`, `/teach`, `/lessons`, plain `lesson: ...`, `ava-learn teach`,
   `feedTurn` and `POST /api/feed` share the handler. Secrets are scrubbed or
   refused; lessons stay `data: true`, `instruction: false`. Existing `/remember`
   (rules file) and `/feed` stay intact and are not duplicated.
2. **Find by meaning** — `lessonsForTask` and `lessonBlock(..., { task })` use
   the local recall index (synonyms, BM25, trigrams). The CLI agent, Telegram
   system prompt, `botSystemPrompt`, the system-prompt rewriter and CLI
   `ava-learn find` / `tips --task` inject only matching live lessons; an
   unrelated task gets no lesson block.
3. **Stale review** — `reviewLessons`, `markLessonStale`, `/lesson review`,
   `/lesson stale <id> [reason]`, `ava-learn review` and `ava-learn stale`
   append a `stale` line. Stale lessons stay in the journal for audit and leave
   ranking, prompts and task matches.
4. **Clear proposal drafts** — `proposalDraft` prints What, Why, Files and
   Source. Proposals now carry `what`, and `ava-self-improve propose`, `queue`,
   `show` and `status` print the draft.
5. **Andy's approval gate** — `landSelfImprovement` and the night runner return
   `action: "awaiting-approval"` with the draft and start no worktree until a
   clear `yes` from Andy is recorded (`approveImprovement` /
   `rejectImprovement` in `memory/self-improve.jsonl`; CLI `approve --yes`,
   `reject`, `show`; chat/Telegram/CLI `/approve <id>`, `/reject <id>`,
   `yes <id>`). Only Andy can approve; `maybe` or another person is refused.
   Nothing is pushed to any repo; existing push/deploy/send/spend blocks stay.
6. **Safe additive lesson exception** — `isSafeAdditiveLesson` allows a
   `kind: "lesson"` proposal that only appends to `memory/lessons.jsonl`, removes
   nothing and holds no secret to land without a yes. A removing or rewriting
   lesson proposal is refused. Direct lesson writes use the same safe path.
7. **Docs and short roadmap** — `docs/andrew-rules.md` short roadmap now marks
   Ava parity with Freemilk (R-104 to R-110) and the clipfarm sunset (R-134) as
   done, and keeps self-developing, 3D/audio absorb, weekly review and R-013
   items open. `docs/ava-self-develop.md` and `docs/roadmap.md` document R-135.

## Invariants and proofs

`node --test --test-reporter=spec scripts/test-ava-self-develop.mjs` passes
34/34:

1. **A lesson learned in one turn is used on the next turn** — CLI `/lesson` then
   a second CLI turn with a mock model sees the lesson in its system prompt when
   the task matches.
2. **No engine/Ava change lands without Andy's yes** — a property test over
   random proposal ids confirms zero worktrees and zero merges without approval;
   direct `yes` works, `maybe` and non-Andy are refused, rejection stops landing,
   and no push is attempted.
3. **A safe additive lesson may land without a yes** — additive
   `memory/lessons.jsonl` lands; a lesson change that removes lines is refused.
4. **Stale lessons leave the prompt** — review finds old lessons, marking stale
   removes them from ranking, task match and prompts; stale data stays for audit.
5. **Meaning match works and unrelated tasks get nothing** — local semantic
   lookup finds the matching lesson and returns no block for an unrelated task.
6. **No secret in lessons or drafts** — a 30-round property over random token
   shapes and known-secret redaction; lesson and draft text never carry a secret.
7. **A user lesson is structured** — what, source, date, applies-to are stored
   from chat, Telegram, CLI and API; repeated lessons stay one line.

Bug fixed with a fail-before/pass-after property test: `lessonSignature` ignored
`learned` and `appliesTo`, so distinct lessons with the same task collapsed into
one. A 25-round property over distinct learned facts fails before the fix and
passes now. The old automatic-land path was also replaced by the approval gate;
the no-yes property would fail before this pass because it started the worktree.

## Checks run

- `node --test --test-reporter=spec scripts/test-ava-self-develop.mjs` — 34/34.
- `node --test --test-reporter=spec scripts/test-ava-self-develop.mjs scripts/test-ai-cli.mjs scripts/test-ava-night.mjs scripts/test-bot.mjs scripts/test-embedded.mjs` — 139/139.
- `npm run typecheck`.
- `node scripts/build-embedded.mjs --check`.
- `node scripts/bot-status.mjs --check`.
- `node scripts/check-tracker.mjs` (133 rows, 0 faults).
- `node scripts/check-clipfarm-sunset.mjs` (ok; ffmpeg/cargo/clipfarm absent here).

No model preset was changed. Nothing was pushed to `shycodelix/clipfarm`, and
no `shycodelix-site` file was touched.
