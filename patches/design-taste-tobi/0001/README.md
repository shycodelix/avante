# design-taste-tobi / 0001 — the free design-method checklist

**Pass:** one small absorption, engine and skill files only.
**Base:** `5e3a9ca4f2e0cd3977e6697440253579ebd8e503` (`shycodelix/avante` `origin/master`, 2026-12-15)
**Branch:** `freebuff/design-taste-tobi`
**Source:** Tobi, "How to Make Claude Design Like a Real Studio", https://x.com/tobiadonadon_/article/2124269680122638822

## What changed

- **Canonical checklist:** `.agents/skills/design-taste-tobi/CHECKLIST.md` (35 lines). It holds the three rules (the four default looks with the three-feature test, one signature move, the swap test), the overcorrection warning (the studio portfolio look), the "every choice left on the default" quote, and the ship-with-code-and-prompt rule.
- **Design skills point at it and credit the source:** `.agents/skills/better-design/better-design/SKILL.md`, `.agents/skills/cc-skills/frontend-design-deslop/SKILL.md`, `.agents/skills/make-interfaces-feel-better/SKILL.md`, `.agents/skills/extract-design-system/extract-design-system/SKILL.md`, `.agents/skills/logo-design/SKILL.md`, `skills/absorbed/styleseed/SKILL.md`, `skills/absorbed/mengto-web-design/SKILL.md`.
- **Registry:** `registry/skills.json` design rows carry `"checklist": ".agents/skills/design-taste-tobi/CHECKLIST.md"` (frontend-design, impeccable, unslop, make-interfaces-feel-better, better-design, design-taste-frontend, extract-design-system, ui-ux-pro-max, styleseed, mengto-web-design). The 83-row count and the generated `docs/SKILLS.md` stay unchanged.
- **Build prompt / system prompt:** `registry/intents.json` and `packages/avante-engine-sdk/src/intents.js` point the web intent at the checklist; `packages/avante-engine-sdk/src/ai-cli.js` adds one `SKILL_RULES` line so `botSystemPrompt` points a design task at it.
- **Notes:** `registry/README.md` documents the optional `checklist` field; `AGENTS.md` names the shared checklist and its source.
- **Tests:** `scripts/test-skills.mjs` (two new tests), `scripts/test-intents.mjs` (one new test), `scripts/test-bot.mjs` (assertion in the prompt test).

## Free method only

Only the free checklist from the post is used. No paid design library, MCP server, key or paid asset is called, linked, installed or copied. No dependency was added. The shared skill files outside this repository (the app's user skill set) are not reachable from this checkout; Shy decides whether to add the same one-line pointer there.

## Lines

- `git diff --stat 5e3a9ca` on the tracked edits: 16 files changed, 145 insertions(+), 15 deletions(-).
- New canonical checklist: 35 lines added.
- This README: 40 lines added.
- Total: 220 additions, 15 deletions.
- No code was deleted; the 15 deletions are replaced lines in the registry rows, docs and tests that now carry the pointer. There was nothing safe to delete.

## Speed

**No speed target.** This pass adds no runtime code, measures no timing, and claims no before-or-after speed number.

## Invariants proved

1. **The checklist file exists and every design skill points to it.** `scripts/test-skills.mjs` fails if the checklist is missing, loses a required part or the source credit, or if any of the seven design skill files or ten design registry rows stops pointing at it. `scripts/test-intents.mjs` checks the web intent; `scripts/test-bot.mjs` checks the system prompt.
2. **No reference to the paid design library or its MCP endpoint exists anywhere in the repo.** `scripts/test-skills.mjs` walks the repo's text files and fails on a hit.

## Checks

`engine.yml` runs `node scripts/build-embedded.mjs` and `npm test` on this branch; the skill-touching checks are `node --test scripts/test-skills.mjs scripts/test-intents.mjs scripts/test-bot.mjs`. The generated `packages/avante-embedded/` copy is refreshed by that CI build step, not edited by hand.
