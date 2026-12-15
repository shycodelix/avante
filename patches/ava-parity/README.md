# ava-parity — Ava equal to Buffy

Branch: `freebuff/ava-parity`, cut from master `5e3a9ca`.
Base for every patch set: `5e3a9ca`; apply `0001` through `0009` in order.

This pass gap-checked the 14-item Buffy surface on current master (see
`docs/ava-gap.md`) and built the missing or partial pieces, one patch set and
one ledger row each:

| Set | Item | Commit | Ledger | Lines |
|---|---|---|---|---|
| `0001` | 11 — image generation and editing, full size, free lanes only | `db6634a` | R-099 | +2,130 / −1 |
| `0002` | 12 — settings control, applied and shown at once | `fbea3e8` | R-100 | +852 / −1 |
| `0003` | 13 — the voice: one reply, never silent, no claim without a check, own language | `d03700f` | R-101 | +628 / −2 |
| `0004` | 14 — safe defaults: outward asks, secrets scrubbed, text is data | `8c013c7` | R-102 | +666 / −8 |
| `0005` | 3 — follow-up for work left unfinished | `b91719c` | R-103 | +471 / −5 |
| `0006` | 4 — watchers: app event and days of silence | `f22c2f6` | R-104 | +352 / −25 |
| `0007` | 5 — stop and resume a chat | `7e0a439` | R-105 | +232 / −15 |
| `0008` | 8 — one order at a time | `c9c6fb2` | R-106 | +130 / −22 |
| `0009` | fixes found by the engine checks on 0001–0008 | `830203f`, `07bb152`, `50cf7cc`, `1987c40` | — | +40 / −35 |

Total: +5,501 added, −114 removed. The removals are replaced lines (the old
`composeReply` silent return, old voice rules, old checkout block, old browse
click/snapshot lines, old chat render lines); no old module was safe to delete
wholesale. **No speed target** applies to any piece in this pass (no timing
claim is made; the only numbers in the docs are sizes, revision counts and
day counts). Each piece is mostly a new module with its property tests, so rule
(b) — "delete half the code touched" — is not met and the change cannot be
halved without dropping one of the named Buffy rules or invariants.

Rules for the port kept: reuse (settings reuses the app's `createSettingsStore`
and `ui-rune` COLORWAY_IDS; voice reuses `composeReply`/`ackText`; safety reuses
`authority.js`, `redactText`/`scanInjection` from `apps.js` and `cardShaped` from
`shops.js`); engine storage (`~/.avante/images`, `~/.avante/settings.json`,
`memory/followups.jsonl`); free lane only (no paid lane, no card, no key); and
Ava can use each piece alone through its CLI and exported functions.

## How to apply

```
git am --binary patches/ava-parity/0001/0001-images.patch
git am --binary patches/ava-parity/0002/0002-settings.patch
...
git am --binary patches/ava-parity/0008/0008-shop-order.patch
git am --binary patches/ava-parity/0009/0009-fix-1.patch
git am --binary patches/ava-parity/0009/0009-fix-2.patch
git am --binary patches/ava-parity/0009/0009-fix-3.patch
git am --binary patches/ava-parity/0009/0009-fix-4.patch
```

Each patch file is the exact commit patch from `shycodelix/avante`. Every
directory has a README with its outcome, what changed, lines removed against
added, invariants and tests, what is next and what the person must decide.

## Checks

Engine checks that touch the pieces (all in `npm test` through
`scripts/test-parts.mjs` and in `npm run check:guards` where a guard exists):

- `node --test scripts/test-ava-image.mjs`, `node scripts/ava-image.mjs check`
- `node --test scripts/test-ava-settings.mjs`, `node scripts/ava-settings.mjs check`
- `node --test scripts/test-ava-voice.mjs`, `node scripts/ava-voice.mjs --check`
- `node --test scripts/test-ava-safety.mjs`, `node scripts/ava-safety.mjs --check`
- `node --test scripts/test-ava-followup.mjs`, `node scripts/ava-remind.mjs --check`
- `node --test scripts/test-ava-watchers.mjs`
- `node --test scripts/test-ava-chats.mjs`, `node scripts/ava-chat.mjs --check`
- `node --test scripts/test-ava-shop-order.mjs`

The same checks run in the `Build and test` job of `.github/workflows/engine.yml`
on the branch; its result is recorded in the ledger rows R-099 to R-106.
`Build and test` passed on `50cf7cc` (job `152769725375`) with every piece's
tests and the whole engine suite green, and the final branch head was checked
again after the ledger, embedded copy and manifest commits.
