# Inspicado skills

Real product references, better design decisions.

An agent skill for researching app screens, user flows, websites and creator ads with
[Inspicado](https://inspicado.com), then turning the evidence into your product.
Works with your existing framework, components and design system.

**Find relevant examples → inspect the source → adapt the structure → build and verify**

## Install

Clone the repository and copy the skill into your agent's skills directory. For Codex:

```sh
git clone https://github.com/inspicado/skills.git inspicado-skills
mkdir -p ~/.codex/skills
cp -R inspicado-skills/skills/inspicado ~/.codex/skills/inspicado
codex mcp add inspicado --url https://inspicado.com/api/mcp
```

If a skill named `inspicado` is already installed, review it before replacing it.
Restart or reload your agent if it does not discover the skill immediately. Other
skill-compatible agents can use the same [skill folder](skills/inspicado); see the
[connection guide](skills/inspicado/references/connection.md) for MCP client settings.
Installing the skill and connecting the MCP are separate steps.

## Use it

```text
Use $inspicado to improve this onboarding flow using our existing components

Use $inspicado to compare pricing sections for a developer tool

Use $inspicado to find creator ads for a recipe app and draft three original hooks
```

The skill chooses the relevant content type, discovers valid filters, inspects selected
references and keeps source links. For implementation requests, it carries those decisions
into the code and checks the result. Research-only requests stay research.

## Workflows

- Find useful references with task-specific queries and controlled recovery from poor matches
- Develop a visual direction that respects the existing product and component APIs
- Compare complete flows, editions, page compositions and focused UI patterns
- Review responsive layout, interaction states, motion, accessibility and interface copy
- Draft original UGC concepts with explicit evidence limits and test hypotheses
- Export a local research brief with durable IDs, source links and implementation checks

## What's inside

| File | Purpose |
| --- | --- |
| [SKILL.md](skills/inspicado/SKILL.md) | Core workflow and evidence standards |
| [MCP guide](skills/inspicado/references/mcp-tools.md) | Tools, IDs, filters, pagination and media |
| [Interface workflows](skills/inspicado/references/interface-workflows.md) | Apps, journeys, components and websites |
| [UGC workflow](skills/inspicado/references/ugc-workflow.md) | Hooks, scripts, video evidence and creative briefs |
| [Delivery](skills/inspicado/references/delivery.md) | Implementation and proportional verification |
| [Search playbook](skills/inspicado/references/search-playbook.md) | Query planning, recovery and contrasting references |
| [Visual direction](skills/inspicado/references/visual-direction.md) | Composition, responsive behavior, motion and copy |
| [Review](skills/inspicado/references/review.md) | Findings grounded in task impact and inspected evidence |
| [Research handoff](skills/inspicado/references/research-handoff.md) | Portable briefs and optional local Markdown formatter |
| [Examples](skills/inspicado/references/examples.json) | Arguments checked against the live MCP schemas |

The public MCP is read-only. Available features are discovered at runtime; the skill
does not assume semantic search, image similarity or private collection writes. Screens,
OCR, transcripts and generated analysis are different evidence types. Revenue estimates
and video views do not establish conversion performance.

## Development

### Official public commits

Maintainers publishing on behalf of Inspicado must use
`Inspicado <commits@inspicado.invalid>` for both author and committer.
Set the identity locally in this checkout and avoid personal signing keys.
Before every push, verify the publishing account and inspect outgoing commits
for personal names, emails, signatures and trailers. Keep outside contributors’
own attribution intact.

```sh
git config --local user.name Inspicado
git config --local user.email commits@inspicado.invalid
git config --local commit.gpgsign false
git fetch origin main
git log --show-signature --format='%h %an <%ae> | %cn <%ce>%n%B' FETCH_HEAD..HEAD
```

### Checks

Node.js 22 or newer is required for repository checks. Using the skill itself does not
require Node.js or this repository's development dependencies.

```sh
npm ci
npm test           # Local structure, links and example coverage
npm run test:live  # Live schema validation and bounded read-only research checks
```

The live check uses the public MCP, does not need account secrets, and makes a small
number of calls. It verifies transport, schema compatibility, filter discovery, comparison,
pagination, image delivery/fallback and selected app, flow, website and video detail paths.
It does not claim to visually review the media.
[Behavior evaluations](tests/evals.json) cover decisions that schema checks cannot. See the
[evaluation procedure](tests/scenarios.md) before claiming an improvement over a baseline.
The [research notes](docs/skill-research.md) explain the external skills inspected and the
specific ideas selected for this version.

This repository contains the skill and its checks, not the application, catalog or source
media. See [LICENSE](LICENSE) for the skill's license; reference content retains its own rights.
