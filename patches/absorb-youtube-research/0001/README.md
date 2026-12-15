# absorb-youtube-research/0001

Base sha: `95da4c57f352decf700788654c400a3bb1b59336` (`master` at pass start).

Absorbs `TubeLabHQ/youtube-research-skills` whole at its pinned MIT commit and
adds the thin `/research <niche or channel>` command.

## Patches

Apply in order to `95da4c57`:

1. `0001-vendor-repos.patch` — the whole `vendor/youtube-research-skills` tree
   and its updated `registry/vendor-repos.json` sha256 manifest.
2. `0002-youtube-research.patch` — licence entry and generated notices, 18
   skill rows, shared picker whitespace fix, `/skills` full-list fix, the
   `/research` command module and CLI wiring, docs and tests.

Both patches pass `git apply --check` on a clean tree of `95da4c57`.

## Absorbed whole

| Field | Value |
|---|---|
| Repository | `https://github.com/TubeLabHQ/youtube-research-skills` |
| Branch | `main` |
| Pinned commit | `7ea8d6d5288e139bdf7804ee055f3fce16383779` |
| Licence | MIT (`LICENSE`, sha256 `6cf8bdd0b480ffe8e0ae4457ed43873039bb92864f17b2460b9d67eb14c6a38d`) |
| Folder | `vendor/youtube-research-skills` |
| Files / bytes | 65 files, 1,201,787 bytes |
| Provenance | `vendor/youtube-research-skills/AVANTE-PROVENANCE.md` |
| Manifest | `registry/vendor-repos.json` (`youtube-research-skills`) |

The existing `scripts/vendor-agents.mjs` and `.github/workflows/vendor-agents.yml`
cover the fifth repo with no workflow edit. `scripts/check-absorb.mjs` checks
its tree, licence entry, provenance and no-copy digest.

## What Ava can now do

- 18 TubeLab skills are registered with source repo, licence and vendor path.
  Totals: 171 skills — 35 mine, 16 absorbed, 87 vendored, 33 built in.
- `/skills` lists all 171 skills (the old default cut off at 120, hiding the
  new rows) and `/skills why` explains a pick.
- Plain words "find outlier videos in this niche" pick
  `reverse-engineer-niche` on Telegram, Desktop OS chat, CLI and engine loops.
- `/research <niche or channel>` picks a TubeLab skill, reads its `SKILL.md`
  as-is, and returns one line when YouTube data is not connected:
  `The reverse-engineer-niche skill needs YouTube data from TubeLab MCP, which
  is not connected, so /research "fitness niche" makes no claim.`
- With `TUBELAB_API_KEY`, `TUBELAB_MCP_TOKEN` or `TUBELAB_MCP_API_KEY` present,
  the command returns the skill Markdown in the prompt unchanged and calls no
  API. It never embeds a scraper and never calls a paid API.
- Inventory is in `docs/absorb-youtube-research.md`.

## Invariants proved

1. **No file from `vendor/` is copied into Avante's MIT tree** —
   `checkAbsorb`, `findVendorCopyFaults`, and a 20-round copy property test.
2. **Every registered YouTube skill names its repo, licence and path** —
   registry check plus a 36-round mutation property test.
3. **Every entry point sees the same skill list** — all four entry points and
   `skill-route.mjs --list` return the same 171 rows.
4. **`/research` with no data source says so and makes no claim** — CLI check
   plus a 30-target property test; reply is one line, has no digits and names
   TubeLab MCP; `apiCalled: false` and skill Markdown equals the vendor file.

## Bug fixes with failing-before tests

- `/skills` truncated at 120 lines, so the 18 new YouTube rows were hidden.
  Fixed default limit to 500; the new test fails before and passes after.
- Keyword matching did not collapse repeated whitespace, so
  `find  outlier   videos in this niche` missed. Fixed in `scoreSkill`; the
  casing/spacing property test fails before and passes after.
- `@channel` targets picked no channel skill; `/research @mrbeast` now picks
  `reverse-engineer-channel`.

## Checks run

- `node --test scripts/test-absorb-youtube-research.mjs` — 12/12 pass.
- Focused run (`test-absorb-youtube-research`, `test-absorb-agent-skills`,
  `test-skills`, `test-ai-cli`, `test-absorb`) — 106/106 pass.
- `npm run check:guards` — passes, including 116/116 tests and guards.
- `node scripts/check-absorb.mjs` — 5 whole vendor repos, 87 vendored skills,
  all checks pass.
- `node scripts/check-licences.mjs --media` — 49 entries, all allowed.
- `node scripts/skills-doc.mjs --check` — 171 skills match.
- `node scripts/build-embedded.mjs --check` — embedded SDK matches source.
- `npm run typecheck` — exit 0.

## Rules and limits

- No speed target and no timing claim.
- No existing working code deleted; the command is a thin wrapper over the
  shared picker and loader and cannot be halved.
- Lines: code/docs/tests `+1,230 / −33` over 24 files (excluding vendor and
  roadmap); vendor tree adds 65 files and `+5,752` lines; total
  `+7,015 / −33` over 90 files.
- TubeLab MCP is not connected in this pass. `/research` therefore says so and
  makes no claim; no live YouTube data was fetched or tested.
- The Rust desktop shell was not changed; Desktop OS chat reads the shared
  registry through `ava-desktop.js`.
- Andy must decide whether to connect a TubeLab account (paid credits may be
  needed by the upstream service) before relying on live data.
