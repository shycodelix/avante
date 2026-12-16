# Ava research report shape

`packages/avante-engine-sdk/src/ava-research.js` is the pure report builder for
Ava's research tasks. It is wired to the same skill loader as `/research`; the
report is a shape, not a scraper. No paid API and no network call is made here.

## The shape

1. **Headline** — `researchHeadline(subAgent, partCount)` returns
   `<sub-agent> research — <N> parts`. The sub-agent is named, and the part
   count is the number of sub-agents that reported.
2. **Findings grouped by type** — each finding carries `type`, `text`,
   `source` and an optional `url`. `mergeResearchReport()` groups them by type
   and keeps the source beside every item. A finding with no source is kept,
   but it is named in the confidence note.
3. **Dead ends** — one line per dead end, or `none reported`.
4. **Confidence note** — `missing proof for: ...` when a finding has no source
   or no URL. No proof means no confident claim.
5. **Assets at real size** — `assets` carry `width`, `height`, `savedWidth`
   and `savedHeight`; `native` is true only when the saved size equals the
   source size. A downscaled asset is refused, not silently accepted.

## Sub-agents

`createResearchPlan({ subAgents })` gives each sub-agent exactly one job. A
sub-agent with two jobs is refused. `dripResearch(parts)` returns one event per
finding as each part reports, so the main thread can merge a drip instead of
waiting for the whole set. `mergeResearchReport()` is the merge.

## Public sources only

`RESEARCH_BANNED` and `researchBanned()` refuse these requests before a plan is
made:

- breach-database lookups;
- password harvesting;
- home-address hunting;
- phone hunting.

`researchRefusal()` returns one plain line that says these stay out. A public
documentation comparison is not refused.

## Render

`renderResearchReport(report)` prints the headline, grouped findings with
`source:` lines, dead ends, confidence and assets. The same report object is
what the Telegram bot, Desktop OS chat and CLI can show; the renderer is plain
text so no surface needs a second format.

## Limits

- The module does not fetch a page, call a model or open a socket. A caller
  supplies the findings and the sources.
- A source name is required for a confident claim; a URL is preferred. The
  report says when either is missing.
- No speed target: this is a new report shape with no before/after timing.
