# 0005 — workspot handoff (part 5)

- Base: `4e67c4bb8f709076cfb624b5def21ce751c91b93` (`4e67c4b`)
- Content head: `bbd64f4c3bebb513139375653e5f500d14112b14` (`bbd64f4`)
- Apply: `git apply patches/ava-parity/0005/0005-workspots.patch`
- Lines: **+598 / −0** (4 files)

## What it adds

- `packages/avante-engine-sdk/src/workspots.js` — one Markdown plan file per
  handoff carrying the goal, pieces in order, workspot, where each piece lives
  and its done checkbox.
  - `buildWorkspotPlan`, `parseWorkspotPlan`, `checkWorkspotPlan`.
  - `handoffPiece(plan, id, { workspot, where })` rewrites only that row and
    marks the piece doing, returning `wakeOn: "completion"`.
  - `nextPiece`, `planProgress`, `addWorkspotPiece`, `setPieceState`/`markPieceDone`.
  - `pieceCompletionWake(...)` marks only a `finished` piece done, leaves
    failed/stopped/asking open, and produces the wake text with result, detail
    and next piece; `slot` is `piece:<id>:<status>`.
  - `answerPieceQuestion(question, { known, pieceId })` answers from `known`
    facts by shared words; asks the user only for their own decision categories
    (money, taste, sign-in, secrets); an unknown non-decision gets a safe default
    instead of interrupting the user.
- `scripts/ava-workspot.mjs` CLI: new/add/show/handoff/done/next/check.
- `docs/ava-handoff.md` section explaining the workspot plan beside the
  existing fresh-agent brief.

## Tests

`scripts/test-ava-parity-5-workspots.mjs` — four properties: the one-file plan
and parse round trip; single-row handoff, completion wake marking done and
failure staying open/next piece; adding a piece and malformed plan detection;
known-answer vs the four user-decision categories vs unknown default.

## Speed

No speed target; no timing claim.

## Rule 2

+598 / −0. New package module, CLI and tests with a docs section; nothing safe
to delete. Cannot be halved.

## Invariants

- The plan lives in one file with goal, ordered pieces, location and done state.
- Completion wakes once with result and next piece; a failed piece is not done.
- The user is asked only for money, taste, sign-in or secrets.
