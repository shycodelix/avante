# Absorbed YouTube research skills

`TubeLabHQ/youtube-research-skills` is kept whole as its own part under
`vendor/youtube-research-skills` at pinned commit
`7ea8d6d5288e139bdf7804ee055f3fce16383779` on `main`. It is MIT licensed and
its original `LICENSE` and `AVANTE-PROVENANCE.md` travel with it. The sha256
manifest is in `registry/vendor-repos.json`; no file from this tree is copied
into Avante's MIT source tree.

## Inventory

| Part | What it holds | What Ava uses | Reference only |
|---|---|---|---|
| Research skills | 18 Markdown `SKILL.md` workflows under `skills/` | All 18 registered in `registry/skills.json` with repo, licence and path, read in place | — |
| Agents | 6 role agents under `agents/` | — | All agent files |
| Playbooks | 3 ordered chains under `playbooks/` | — | All playbooks |
| Examples | Real outputs and fixtures under `examples/` | — | All examples |
| Data layer | `.mcp.json` points at the hosted TubeLab MCP (`https://public-api.tubelab.net/mcp`) | One connection check for `/research`; no scraper and no paid API call from this engine | The API itself, credits and account |
| Packaging | `.claude-plugin/`, validation workflow and `scripts/validate-skills.mjs` | — | Plugin packaging and validation |

### Registered skills

| Skill | Use |
|---|---|
| `audit-channel-risk` | Check a channel's demonetization or termination risk |
| `comment-mining` | Mine comments for questions, objections and audience words |
| `creator-prospecting` | Find YouTube creators for a brand to sponsor |
| `niche-bending` | Bend a proven format into a new market |
| `niche-finder` | Find ranked new YouTube niche ideas |
| `niche-validator` | Validate a niche or shortlist |
| `niche-watchlist` | Watch niches on a schedule |
| `revenue-maxxing` | Score and raise channel revenue layers |
| `reverse-engineer-channel` | Break down one channel's formulas |
| `reverse-engineer-niche` | Find outlier videos and competitor patterns in a niche |
| `roast-channel` | Roast or analyze a channel directly |
| `script-breakdown` | Break down a hook, structure or beat sheet |
| `sponsor-prospecting` | Find sponsors for a channel |
| `thumbnail-concepts` | Generate thumbnail concepts |
| `title-formulas` | Write titles or title formulas |
| `trend-report` | Report what works now in a niche |
| `tubelab-mcp` | Explain TubeLab tool costs, quirks and API use |
| `video-ideation` | Rank video ideas for a channel |

## What Ava can now do

- `/skills` lists all 171 skills, including 87 vendored skills. The 18 new
  rows show `TubeLabHQ/youtube-research-skills (MIT)`.
- `/skills why` explains the pick, with the matched words and score.
- Plain words such as "find outlier videos in this niche" pick
  `reverse-engineer-niche` on every entry point.
- `/research <niche or channel>` is the thin engine command:
  - it picks one TubeLab skill through the existing picker;
  - it loads that skill's `SKILL.md` from `vendor/youtube-research-skills`
    byte-for-byte, unchanged;
  - with no TubeLab MCP account connected it answers in one line and makes
    no claim;
  - it never scrapes YouTube and never calls a paid API.
- Telegram, Desktop OS chat, CLI and engine loops read the same 171-row skill
  list and picker.

## Data source and limits

The skills expect the hosted TubeLab MCP and the user's own TubeLab account.
`/research` checks `TUBELAB_API_KEY`, `TUBELAB_MCP_TOKEN` or
`TUBELAB_MCP_API_KEY`. When none is set, it says YouTube data is not connected
and makes no claim. It does not embed a scraper or call a paid API. The TubeLab
MCP account itself is a decision for Andy.

## Rules check

1. **Speed.** No speed target and no timing claim in this pass.
2. **Delete safely.** No existing working code was deleted. The command is a
   thin wrapper over the existing picker and skill loader; it cannot be halved
   without losing the no-data refusal or the skill loading.
3. **Bugs and properties.** The new `/research` path and the plain-word pick
   are covered by property tests for casing, spacing, missing data and metadata
   mutation in `scripts/test-absorb-youtube-research.mjs`.
4. **Invariants.** Tests in `scripts/test-absorb-youtube-research.mjs` prove:
   no file from `vendor/` is copied into Avante's MIT tree; every registered
   YouTube skill names its repo, licence and path; all four entry points see the
   same skill list; a research command with no data source says so in one line
   and makes no claim.
