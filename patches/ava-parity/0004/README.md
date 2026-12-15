# 0004 — safe defaults: outward asks, secrets scrubbed, text is data

Item 14. Commit `8c013c7` on `freebuff/ava-parity` (on top of 0003).
Ledger row R-102. Patch: `0004-safety.patch` (+666 / −8 over 14 files).

## Outcome

Every outward or hard-to-undo action asks first (authority ladder or the
built-in outward list, a clear-yes gate, and a browser click gate wired into
both the pure browse tool and the Chromium worker); secrets are scrubbed from
chat replies and logs with the existing `redactText`/`secretLeaks`; other
people's text (with app/mail/page content) is marked `untrusted`, instruction-like
text is reported as data and never followed, and a prompt fence cannot be
closed from inside; card-shaped input is refused wherever typed.

## What changed

- `packages/avante-engine-sdk/src/safety.js`: `guardOutward`,
  `requireOutward`, `clickNeedsYes`, `cardInText`, `scrubSecrets`, `safeReply`,
  `safeLog`, `secretShaped`, `screenText`, `untrustedBlock`.
- `ava-browse.js` and `scripts/ava-browse-worker.mjs`: open/read/snapshot mark
  `untrusted` with `injection` and `notices`; `click` refuses without
  `approved` with code `needs_yes` (CLI exits 3, `--approved` confirms); `type`
  refuses a card-shaped value.
- `scripts/ava-safety.mjs`: `--check`, `--outward`, `--screen`, `--scrub`.
- `scripts/test-ava-safety.mjs`: ladder all-ask, browser gate, 100 random
  secrets, 5 instruction-like samples, fence neutralising, card, CLI.
- `docs/ava-safety.md` (includes the Buffy wallet/card difference: engine wins,
  no wallet or card storage), types, shim, exports, scripts and test-parts
  wiring.

## Speed target

None. No speed target and no timing claim. The change cannot be halved: each
guard is one of the three named rules, and the browser wiring is what makes
"no human in the loop" real.

## Invariants and tests

1. Outward implies a yes: 15 ask kinds land on ask in the ladder and built-in
   list; no yes or a vague yes is refused; a clear yes passes; reversible repo
   kinds are alone; an unknown kind asks as a gap.
2. Browser gate: 9 outward labels and 4 outward selectors ask; 6 benign labels
   do not; an unapproved click does not call the page; a card number is never
   typed.
3. Untrusted text is data: 5 instruction-like samples flagged, 3 benign texts
   not; an injected closing fence is neutralised; long/emoji cuts are safe;
   open/read mark untrusted with the notice.
4. Secrets never survive: 100 random GitHub/`sk-`/Slack/known secrets gone from
   `safeReply` and `safeLog`, unicode intact, a commit id not mistaken.
5. The CLI guard exits 0 on `--check` and 3 on an outward action without a yes.

## What is next / decisions

The person decides the Buffy wallet/card question: this piece keeps the engine
rule (no card storage, no wallet, payment at the form by the person) because it
protects their money; the difference is written in `docs/ava-safety.md`. A
surface that holds a conversation should keep the yes; the worker asks for an
approved click but keeps no separate yes journal.
