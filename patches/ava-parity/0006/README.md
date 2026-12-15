# 0006 — voice and honesty (part 6)

- Base: `bbd64f4c3bebb513139375653e5f500d14112b14` (`bbd64f4`)
- Content head: `7f06c2f40a87efc06d5ec2caec68029aef8ee2a5` (`7f06c2f`)
- Apply: `git apply patches/ava-parity/0006/0006-voice.patch`
- Lines: **+384 / −0** (3 files)

## What it adds

- `packages/avante-engine-sdk/src/ava-voice.js`:
  - `acknowledge(prompt)` and `composeTurn()` put one short ack line (`on it.`,
    `got it.`, `looking now.`) before work, matching the person's lowercase or
    capitalised style, never doubling an existing ack.
  - `narratesWork(line)` and `stripNarration(text)` remove tool/file/branch/path
    narration and replace leftover paths with `the file`; cards carry paths when
    something is worth opening.
  - `claimsIn(text)` detects sent/saved/started/finished/fixed/posted/deleted/
    paid/completed/done claims, ignoring negations and future tense;
    `guardClaims(text, evidence)` lets a claim stand only with `{ action, ok:
    true }` evidence and replaces an unproved reply with “I could not confirm
    that yet. Nothing is reported until it works.”
  - `cleanCatchphrases()` and `shapeReply()` remove templated openers and
    heading/bold markup, match lowercase style and cut past `maxWords` (160).
  - `VOICE_RULES` / `voiceSystemLine()` carry the five rules to any model prompt.
- `docs/ava-voice.md` documents the five rules, proof and limits.

## Tests

`scripts/test-ava-parity-6-voice.mjs` — five properties: ack-first and no double
ack; no narration/path in prose; no unproved claim and proved claim stands with
negation/future handled; short plain catchphrase-free style; all card kinds
render beside the reply with token query stripped from a page card.

## Speed

No speed target; no timing claim.

## Rule 2

+384 / −0. New pure layer and docs/tests; nothing safe to delete. Cannot be
halved.

## Invariants

- Acknowledge first, one short line, before a tool call.
- Never narrate tools, files, branches or paths.
- Nothing is said to be sent, saved, started or finished unless evidence says it
  worked.
- Short plain messages, matched style, no catchphrases, cards beside the reply.
