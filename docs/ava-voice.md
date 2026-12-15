# The voice: one reply, never silent, honest, in their language

Three rules from the Buffy surface are enforced in code, not just written in a
prompt: `packages/avante-engine-sdk/src/voice.js`, with the rules also carried
by `VOICE_RULES` in `ai-cli.js` (and therefore by `botSystemPrompt()` on every
surface).

**No speed target** and no speed claim.

## 1. One turn is one reply, never silent

- `composeReply()` never returns an empty string. Before this piece, a task
  with no ack and no body returned `""` (a silent turn); it now returns `on it`.
  A greeting still returns exactly one greeting line (`hey`, `morning`), and a
  thank-you returns `any time`.
- `voiceReply()` returns one string, marks `replies: 1`, `silent: false`, and
  never returns blank for 250 seeded turns.
- `voiceReply()` supplies a short ack in the person's language when the caller
  gave none, so a task always opens with one line.

## 2. Never claim done without a check

`claimsDone(text)` looks for completion words (`done`, `fixed`, `finished`,
`landed`, `shipped`, `completed`, `resolved`, `all green`, `tests pass`,
`verified`, `it works`, `working now`, `deployed`, `built`, `ready`) after
removing plain negatives (`not done yet`, `haven't finished`, `isn't fixed`, …).

`checkEvidence(checks)` reads a check result or a list:

```json
{ "ran": true, "ok": true, "command": "node --test scripts/test-ava-voice.mjs", "result": "6 passed" }
```

- A claim with a passing check is kept and the reply carries
  `checked: <command> (pass)`.
- A claim with no check is replaced by
  `not done yet: no check ran. i will run the check and report what it says.`
- A claim whose check failed is replaced by
  `not done yet: the check failed. (<command>: <result>)`.
- A reply with no completion word is unchanged.

## 3. The person's own language

`detectLanguage(text)` reads scripts first (Han, Kana, Hangul, Arabic,
Cyrillic, Devanagari, Thai) and then common words for Filipino/Tagalog,
Spanish, French, German, Indonesian, Portuguese and Vietnamese; English is the
fallback. `languageLine(text)` gives the one prompt line naming the language,
and `voiceSystemRules(text)` returns the three rule lines. The fixed short lines
(ack, nothing to add, honest not-done lines) exist in all fifteen languages.

`detectLanguage` is a heuristic: a short single word in a language it knows may
read as English. The model is still told to follow the person's language.

## The commands

```
node scripts/ava-voice.mjs --language "Salamat po, kumusta ka?"
node scripts/ava-voice.mjs --reply --prompt "ship it" --body "done, tests pass"
node scripts/ava-voice.mjs --reply --prompt "ship it" --body "done" --check "node --test|pass"
node scripts/ava-voice.mjs --check
```

`--check` is the guard: it proves the rules are in `VOICE_RULES` and the bot
prompt, that a silent turn is impossible, that a claim without a check is
blocked, that a passing check keeps the claim with its evidence and that the
Filipino sample answers in Filipino.

## Invariants and their tests

`scripts/test-ava-voice.mjs`:

1. **Totality of reply.** `composeReply` and `voiceReply` return a non-empty
   string for every prompt/body pair (250 seeded turns + the exact regression
   case that returned `""` before).
2. **A done claim implies a passing check.** No check and a failed check both
   instead give the honest line; a passing check adds `checked: … (pass)`.
3. **Language.** 15 samples detect as expected; the Filipino silent turn gets
   `sige`; the Spanish unchecked claim gets the Spanish honest line.
4. **The prompt carries the rules.** `VOICE_RULES` and `botSystemPrompt()`
   contain the language, never-silent and check-before-done lines.

## What changed in the old code

`composeReply()` in `ai-cli.js` gained a one-line non-empty fallback (lines
added, no old behaviour removed); `VOICE_RULES` gained three rules. The rest is
the new module and its tests. The change cannot be halved further without
dropping one of the three Buffy rules.

## Limits

- Language detection reads shapes and common words, not a model; mixed
  languages go to the dominant script or the first two matching words.
- The check evidence is supplied by the caller; the guard proves the reply and
  the evidence agree, not that the command ran. A surface must pass the result
  it actually observed (the engine's own scripts do).
