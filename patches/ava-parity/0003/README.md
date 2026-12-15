# 0003 — the voice: one reply, never silent, honest, in their language

Item 13. Commit `d03700f` on `freebuff/ava-parity` (on top of 0002).
Ledger row R-101. Patch: `0003-voice.patch` (+628 / −2 over 12 files).

## Outcome

One turn is one reply and never silent (the empty `composeReply` path that
returned `""` is fixed), a completion claim without a passing check is replaced
by an honest not-done line (a failed check is named; a passing check keeps the
claim and adds `checked: <command> (pass)`), and the reply and the prompt line
follow the person's own language (15 languages by script and words).

## What changed

- `packages/avante-engine-sdk/src/voice.js`: `detectLanguage`, `languageLine`,
  localized short lines, `checkEvidence`, `claimsDone`, `guardClaim`,
  `voiceReply`, `voiceSystemRules`.
- `packages/avante-engine-sdk/src/ai-cli.js`: `composeReply()` never returns
  `""`; `VOICE_RULES` gains the language, never-silent and check-before-done
  rules (carried by `botSystemPrompt()`).
- `scripts/ava-voice.mjs`: `--language`, `--reply` with `--check "cmd|pass"`,
  and the `--check` guard.
- `scripts/test-ava-voice.mjs`: 250 seeded never-silent turns, claim guard
  (no check / failed / passing), 15 language samples, prompt rules, CLI.
- `docs/ava-voice.md`, types, shim, exports, scripts and test-parts wiring.

## Speed target

None. No speed target and no timing claim. The change cannot be halved without
dropping one of the three Buffy voice rules.

## Invariants and tests

1. `composeReply` and `voiceReply` are total over prompts/bodies: always a
   non-empty string (250 seeded turns plus the exact regression case that used
   to return `""`).
2. A done claim implies a passing check in the same reply; no check and a
   failed check both give the honest line instead; a pass adds the check line.
3. 15 language samples detect as expected; a silent Filipino turn gets `sige`;
   a Spanish unchecked claim gets the Spanish honest line.
4. `VOICE_RULES` and `botSystemPrompt()` carry the language, never-silent and
   check-before-done rules.

## What is next / decisions

Nothing required to use it: `node scripts/ava-voice.mjs --reply --prompt "…"
--body "…" [--check "cmd|pass"]`. A surface must pass the check result it
actually observed; the guard proves reply and evidence agree, not that the
command ran. Language detection is a script/word heuristic, not a model.
