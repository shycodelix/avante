# 0003 — connected apps outbound card (part 3)

- Base: `5ac0bbe86aee304a842f316c93a41517765429f5` (`5ac0bbe`)
- Content head: `84e6c29625b87d6a6015088327cdd6b10585b0de` (`84e6c29`)
- Apply: `git apply patches/ava-parity/0003/0003-outbound-card.patch`
- Lines: **+102 / −0** (3 files)

## What it adds

- `outboundCard(appId, toolId, args, { confirmed, secrets })` in `apps.js`:
  wraps the existing `writePreview()` with `redactText()` and returns the one
  structured card a thread shows before an outward action — summary, exact
  preview payload, `kind: "approval"`, `needsYes: true` until a recorded yes,
  `sends: false` always.
- Covers all nine part-9 apps (Gmail, Google Calendar, Google Drive, Google
  Sheets, GitHub, Vercel, Slack, Notion, Linear); reading stays always allowed,
  every write stays behind its recorded yes in the existing `apps.js` journal.
- `docs/ava-apps.md` describes the card and the gate.

## Tests

`scripts/test-ava-parity-3-apps.mjs` walks every registered app and every write
tool (at least 14), checks its card has a non-empty exact summary and preview,
still asks for a yes, never sends, and never contains a secret passed in the
arguments. It also checks the nine app ids, uniform list/read/write shape and
that read tools carry no confirmation flag.

## Speed

No speed target; no timing claim.

## Rule 2

+102 / −0. New wrapper over existing preview/redaction code; nothing safe to
delete. Cannot be halved.

## Invariant

A send, post or delete never happens without the user's yes; before the yes the
person sees exactly what will go out, and a card never sends or leaks a secret.
