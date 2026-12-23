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

## Offline creator strategy drafts (R-400)

When a creator supplies their own observations or authorized citations, the
CLI can prepare a deterministic draft without connecting TubeLab or invoking
a model. This is a separate, explicit command, not a relaxation of the ordinary
`/research <niche or channel>` data-source refusal:

```sh
node scripts/ava-agent.mjs --json '/research draft {"target":"original repair tutorials","sources":[{"id":"notes","kind":"user-observation","label":"My own repair notes","observedOn":"2026-12-20"}],"criteria":[{"name":"production-effort","score":4,"assessment":"I own the necessary tools","sourceIds":["notes"]}],"production":{"draftsPerWeek":1,"assets":[{"id":"kit","label":"My own repair kit"}],"drafts":[{"topic":"Troubleshoot a switch","assetIds":["kit"]}]}}'
```

Omit `--json` for the readable report. JSON payload is bounded to 16,000
characters and only recognized fields are accepted. The bare draft command and JSON-shaped payloads are reserved; ordinary niche
names such as `/research draft strategy trends` still use the regular research path.
Invalid JSON-shaped inputs return a brief, bounded refusal, not a provider request. The output is a draft, not a
video job, independent verification, prediction or instruction to publish.

- `target` is required. `sources` accepts at most 16 unique IDs with
  `kind` of `user-observation`, `public-url` or `example` and exact
  `observedOn` date. Supply a label for notes/examples or HTTPS citation for
  public URLs (no credentials, fragments or arbitrary query tokens; ordinary
  YouTube video IDs are accepted). No URL is opened.
- `criteria` has at most five distinct names: `economic-potential`,
  `demand`, `competitive-feasibility`, `evergreen-interest`,
  `production-effort`. Each supplied 1–5 rating needs a distinct valid name,
  assessment and observation source IDs (examples cannot rate a niche).
  Higher means favorable, including lower production effort. Missing ratings
  and total with incomplete evidence remain unknown.
- `competitors` rows contain `pattern`, proposed `gap` and `sourceIds`.
  They are supplied observations/examples and hypotheses, not factual
  certification. `identity` accepts proposed `audience`, `positioning`,
  `voice` and original `series` ideas; absent values stay unknown.
- `keywords` rows contain `phrase`, `type` (`search`, `long-tail`,
  `question`, `trend`), `intent` (`informational`, `commercial`,
  `transactional`, `navigational`, `unknown`) and `sourceIds`.
  Source dates are explicit. Search volumes are not derived from keywords.
- `metrics` supports `search-volume`, `cpm`, `rpm`, `views`
  (long-form), `shorts-public-starts-replays`, `shorts-engaged-views`,
  and `eligible-watch-hours` (long-form). Every row needs `format`
  (`shorts`, `longform`, `channel` or `unspecified`), `value`,
  `unit` (count, hours, or a user-supplied three-letter currency code for CPM/RPM (not validated against an ISO registry)), `sourceId`,
  and a `window:{start,end}` ending no later than the observation date.
  Optional `subject` distinguishes own-channel, competitor, market, example
  or unspecified. Each observation stays separate; examples never replace
  missing observations. No aggregation across windows, revenue extrapolation,
  CTR prediction or substitution of public Shorts starts/replays for Engaged
  views.
- `production` accepts a known `draftsPerWeek` (0–7), available original
  `assets` (id/label), and `drafts` (topic/assetIds). A 30-day draft calendar
  fills at most four weeks at supplied capacity, reserves days 29–30 for review,
  and holds ideas with missing assets or exhausted/unknown capacity.
- `checkpoints` are optional `day`, `condition`, `nextAction` rows.
  These are explicitly conditional, not promised milestones. Current-account
  eligibility remains unassessed; the report links official YouTube guidance on
  eligibility, Shorts metrics and originality/metadata. No threshold is hardcoded.

The workflow names existing registered TubeLab skill references without
running those hosted tools. Source evidence must be supplied by the user. The
CLI does not create Clipfarm jobs or modify material; production brief and
rendering are separate downstream tasks. Hosted Telegram/desktop integration
is not implied by this CLI check.
