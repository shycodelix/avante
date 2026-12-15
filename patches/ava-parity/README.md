# Ava parity pass — parts 1–7

Seven patch sets, one per part, stacked on the parity branch and pushed to
`shycodelix/avante` `master`. Each directory holds the commit's raw diff and a
README with its base SHA, line counts, tests, speed note and invariants. Every
part keeps the engine MIT and brings in no new dependency or upstream code.

| Set | Part | Commit | Base SHA | Lines |
|---|---|---|---|---|
| `0001` | 1 — thread and lasting memory | `ce7f7a7` | `9503af6` | +135 / −2 |
| `0002` | 2 — watchers and schedules | `5ac0bbe` | `ce7f7a7` | +467 / −55 |
| `0003` | 3 — connected apps outbound card | `84e6c29` | `5ac0bbe` | +102 / −0 |
| `0004` | 4 — browser sign-in and shopping cards | `4e67c4b` | `b2d5be2` | +369 / −1 |
| `0005` | 5 — workspot handoff | `bbd64f4` | `4e67c4b` | +598 / −0 |
| `0006` | 6 — voice and honesty | `7f06c2f` | `bbd64f4` | +384 / −0 |
| `0007` | 7 — desktop GUI parity | `86a6c67` | `7f06c2f` | +877 / −1 |
| `0008` | fixes found by CI | `bf2be36` | `86a6c67` | +12 / −9 |
| `0009` | shopping card refusal and page path fix | `4f18888` | `733c594` | +10 / −1 |

Totals for the pass: **+2,954 / −69**. The 69 removed lines are replaced lines
in existing helpers (reminder and watcher signatures, browse command tuple,
package script list, test expectations and the ledger run marker); no old
module was safe to delete wholesale, so the change cannot be halved. All seven
parts have **no speed target and no timing claim**; none is a speed piece.

## Apply order

```sh
git apply patches/ava-parity/0001/0001-thread-memory.patch
git apply patches/ava-parity/0002/0002-watch-schedule.patch
git apply patches/ava-parity/0003/0003-outbound-card.patch
git apply patches/ava-parity/0004/0004-thread-cards.patch
git apply patches/ava-parity/0005/0005-workspots.patch
git apply patches/ava-parity/0006/0006-voice.patch
git apply patches/ava-parity/0007/0007-desktop.patch
git apply patches/ava-parity/0008/0008-parity-fixes.patch
git apply patches/ava-parity/0009/0009-card-refusal-fix.patch
```

`0004` sits on `b2d5be2` (an interleaved docs-only ledger commit) so its base
SHA is that commit; it touches none of the same files and applies cleanly after
`0003` on the stack. `0007` also wires the seven suites into
`scripts/test-parts.mjs` and `package.json`.

## Tests

`npm run parity` runs the seven suites:

```
node --test --test-reporter=spec \
  scripts/test-ava-parity-1-thread-memory.mjs \
  scripts/test-ava-parity-2-watch-schedule.mjs \
  scripts/test-ava-parity-3-apps.mjs \
  scripts/test-ava-parity-4-browse-shop.mjs \
  scripts/test-ava-parity-5-workspots.mjs \
  scripts/test-ava-parity-6-voice.mjs \
  scripts/test-ava-parity-7-desktop.mjs
```

`scripts/test-parts.mjs` runs the same command as the `parity` part, last in
the order, so the engine's `npm test` and CI's `Build and test` exercise them.
The observed CI result is recorded in the ledger rows R-104 to R-110 in
`ROADMAP_LEDGER.md`.

## Invariants named and proved

- A saved memory is still there on the next turn; a forgotten fact is gone from
  the prompt block (`test-ava-parity-1-thread-memory.mjs`).
- A reminder or schedule fires once per slot and its result says when it fires
  next; a watcher fires once and says its next slot
  (`test-ava-parity-2-watch-schedule.mjs`).
- A send, post, delete or payment never happens without the user's yes; every
  write tool shows its exact outbound card first, and a card never sends
  (`test-ava-parity-3-apps.mjs`, `test-ava-parity-4-browse-shop.mjs`).
- No secret or card number reaches a card, a status line, a preview, a shopping
  request or a log (`test-ava-parity-3-apps.mjs`,
  `test-ava-parity-4-browse-shop.mjs`, `test-ava-parity-7-desktop.mjs`).
- A handoff question is answered from what is known; the user is asked only for
  money, taste, sign-in or secrets (`test-ava-parity-5-workspots.mjs`).
- No claim of sent/saved/started/finished without proof, no tool/file/branch/
  path narration in prose, one ack before work
  (`test-ava-parity-6-voice.mjs`).
- Both desktop tabs, session search, grouped/pinned sessions, cron list,
  hinted model picker, diff card and scrubbed live status render from the view
  model and the pixel-desktop tokens (`test-ava-parity-7-desktop.mjs`).

## Licence and upstream code

No external code was copied. The parts are original MIT work in
`packages/avante-engine-sdk/src/` and `scripts/`; the desktop preview copies
only the engine's own desktop token values from `shycodelix-site/app/pixel-os.css`.
