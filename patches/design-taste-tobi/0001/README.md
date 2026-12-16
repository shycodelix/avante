# design-taste-tobi 0001 — R-122

Tobi's design method as a short checklist that the model reads while it builds
UI, plus the night miner fix for fake TODO/FIXME snippets from test text.

- Base: `bff2c3fc` (master after R-121).
- Feature commit: `6fe22e24`.
- Apply: `git apply 0001/0001-design-taste-tobi.patch` (10 files, +286 / −28).
- Ledger row: R-122. Roadmap entry: R-122.
- Source: Tobi's X post "How to Make Claude Design Like a Real Studio"
  (2026-12-15). Method summary only, no code copied. Free and open source only;
  no paid library, key, asset or external MCP.

## What it adds

- **`docs/design-taste-tobi.md`**: under 400 words. Names the four default
  looks (paper edition, launch page, dashboard, dark dev tool), the one
  signature move (fade-up and hover lift excluded), the swap test, the
  studio-portfolio overcorrection, the "slop usually is not ugly" line and the
  ship rule (code plus the prompt that rebuilds it; colour, word and light easy
  to change before use).
- **Read while building**: 18 UI design skills in `registry/skills.json` carry
  `checklist: docs/design-taste-tobi.md`. `skillBlocksFor` in
  `packages/avante-engine-sdk/src/skill-load.js` reads that checklist file into
  the prompt block next to each picked design skill. `styleseed`,
  `mengto-web-design` and `game-studio` also point at it in their `SKILL.md`.
- **Miner fix**: `collectTodos` in `scripts/lib/night-sources.mjs` skips test
  files, test trees and fixture trees; ignores TODO/FIXME in string literals;
  reads real comments in source and plain markers/HTML comments in docs; and
  rejects non-task text. `extractIdeas` also drops fixture refs and malformed
  snippets. Real source and doc TODOs still rank.

## Proof

- `node --test scripts/test-design.mjs` — 17/17 (checklist content, every UI
  design skill points at it, loader adds it to the prompt, no paid asset).
- `node --test scripts/test-ava-night.mjs` — 27/27, including the fixture
  property test: fake TODO/FIXME text in tests, fixtures and string literals is
  not ranked; the one real source TODO is picked.
- Combined with `scripts/test-skills.mjs` — 62/62.
- `npm run typecheck` — 0.
- `npm run check:guards` — pass.
- `npm run embedded:build` / `embedded:check` — pass.
- Patch applies cleanly to base `bff2c3fc` (`git apply --check` 0).
- Fixture dry run picks `make the night picker skip fake test todos`; repo dry
  run no longer picks `/FIXME`,``.

## Invariants proved

- Every design skill that builds UI points at the checklist file.
- The checklist names all four default looks, the signature move, the swap
  test and the overcorrection.
- No paid asset or external MCP is referenced.
- The miner never ranks a snippet from a test fixture and still ranks a real
  source TODO.

## Limits

- No speed target and no speed claim. This pass adds a design checklist and
  fixes ranking, not a faster night.
- No Shy site or consumer repo was changed.
