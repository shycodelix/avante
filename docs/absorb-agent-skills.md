# Absorbed agent and skill repos

Four upstream repositories are kept whole as separate parts under `vendor/`.
Each keeps its own licence, folder, workspace/tooling and provenance note.
A fifth, `vendor/youtube-research-skills`, is recorded in
`docs/absorb-youtube-research.md`.

| Repo | Branch | Pinned commit | Licence | Folder | Files | Size |
|---|---|---|---|---|---|---|
| `anthropics/claude-quickstarts` | `main` | `e8af19b80b483eb805b54e1559a3498a32006535` | MIT | `vendor/claude-quickstarts` | 878 | 13,471,301 B |
| `wshobson/agents` | `main` | `ec7a90c03fcb6a453bf79e14de611b23d04c1c53` | MIT | `vendor/agents` | 1,246 | 8,525,520 B |
| `anthropics/knowledge-work-plugins` | `main` | `f25a35d97b8f776bae5361a19172c4d23b7694d6` | Apache-2.0 | `vendor/knowledge-work-plugins` | 1,289 | 8,196,099 B |
| `addyosmani/agent-skills` | `main` | `57d90c8b288b6d87787e6451f24af6e0954488` | MIT | `vendor/agent-skills` | 345 | 2,104,369 B |

Every folder has the upstream `LICENSE` byte-for-byte (sha256 recorded in
`registry/vendor-repos.json`), an `AVANTE-PROVENANCE.md` note naming repo URL,
branch, pinned commit, licence, date and licence sha256, and a sha256 for every
file in the manifest. `node scripts/vendor-agents.mjs --check` proves each tree
is whole; `node scripts/vendor-agents.mjs --clone` re-vendors at the pins.

No file from any of these trees is copied into Avante's MIT source tree. The
skills are registered in `registry/skills.json` with `source: "vendored"`, their
source repo, licence and `vendor/.../SKILL.md` path, and are read in place by
`packages/avante-engine-sdk/src/skill-load.js`. `scripts/check-absorb.mjs`
fails if a vendor file's digest appears anywhere in Avante source, if a vendor
repo has a non-permissive licence, or if a registered skill lacks repo, licence
or path. `scripts/vendor-agents.mjs` reads the same pins from
`registry/vendor-repos.json`; `.github/workflows/vendor-agents.yml` copies the
four trees whole when the registry changes.

## `anthropics/claude-quickstarts` — `vendor/claude-quickstarts`

| Part | What it holds | What Ava will use | Reference only |
|---|---|---|---|
| Quickstart apps | 11 top-level app examples: `agents`, `autonomous-coding`, `browser-toolset`, `browser-use-demo`, `computer-toolset`, `computer-use-best-practices`, `computer-use-demo`, `customer-support-agent`, `financial-data-analyst`, `managed-agents` (including self-hosted sandboxes), `pr-review-crew` | Nothing is ported into Avante; the app code stays an upstream reference | All app code, frontends, sandbox images, notebooks, tests and agent prompts |
| Skills | 4 `SKILL.md` files | All 4 registered: `quickstart-first-run`, `quickstart-verify-computer`, `quickstart-verify-copilot`, `quickstart-policy-advisor` | — |
| Agents / commands / plugins | 17 Markdown agent/prompt files; no `commands/` folder; no `plugin.json` | — | Agent and prompt examples are reference only |
| Other | 878 files total, including `.claude` skill examples, docs and tool wrappers | — | Everything not named as a registered skill |

## `wshobson/agents` — `vendor/agents`

| Part | What it holds | What Ava will use | Reference only |
|---|---|---|---|
| Plugins | 92 plugin folders, 146 `plugin.json` manifests | 21 high-value Markdown skills registered (see below) | The other 81 plugins and all plugin manifests/agents/commands |
| Skills | 186 `SKILL.md` files | Registered: `avoid-ai-writing`, `before-you-build`, `api-design-principles`, `architecture-patterns`, `screen-reader-testing`, `wcag-audit-patterns`, `deployment-pipeline-design`, `github-actions-templates`, `secrets-management`, `data-storytelling`, `kpi-dashboard-design`, `e2e-testing-patterns`, `error-handling-patterns`, `postgresql-table-design`, `sql-optimization-patterns`, `monorepo-management`, `auth-implementation-patterns`, `openapi-spec-generation`, `dependency-upgrade`, `database-migration`, `file-conversion` | The remaining 165 skills stay as reference for later passes |
| Agents / commands | 804 Markdown files under `agents/`; 103 commands under `commands/` | — | All agents and commands are reference only |
| Generators, evals, tools, docs, scorecards | `tools/`, `evals/`, `docs/`, `scorecards/` and the `.claude-plugin`/`.cursor-plugin` layouts | — | Reference only; nothing is ported to TypeScript |

## `anthropics/knowledge-work-plugins` — `vendor/knowledge-work-plugins`

| Part | What it holds | What Ava will use | Reference only |
|---|---|---|---|
| Plugins | 22 plugin manifests across knowledge-work domains: bio-research, cowork-plugin-management, customer-support, data, design, engineering, enterprise-search, finance, human-resources, legal, marketing, operations, partner-built, pdf-viewer, product-management, productivity, sales, small-business | 18 general skills registered (see below) | Domain-specific workflows, connector configs, partner-built plugins and all plugin code |
| Skills | 256 `SKILL.md` files | Registered: `ticket-triage`, `customer-escalation`, `data-visualization`, `statistical-analysis`, `design-critique`, `accessibility-review`, `design-system`, `ux-copy`, `system-design`, `incident-response`, `deploy-checklist`, `testing-strategy`, `tech-debt`, `review-contract`, `runbook`, `write-spec`, `roadmap-update`, `task-management` | The remaining 238 skills, including finance, sales, HR, bio-research, small-business and partner-built skills |
| Commands / agents | 15 command Markdown files; 5 agent Markdown files | — | All commands and agents are reference only |
| Licence | Apache-2.0; copyright header stays in `vendor/knowledge-work-plugins/LICENSE` | — | No Apache file is copied into Avante's MIT tree |

## `addyosmani/agent-skills` — `vendor/agent-skills`

| Part | What it holds | What Ava will use | Reference only |
|---|---|---|---|
| Skills | 26 unique engineering skills (52 `SKILL.md` paths because the `.opencode/skills` symlink is dereferenced in the vendor copy) | All 26 registered: `accessibility-engineering`, `api-and-interface-design`, `browser-testing-with-devtools`, `ci-cd-and-automation`, `code-review-and-quality` (alias `review`), `code-simplification`, `constraint-driven-development`, `context-engineering`, `debugging-and-error-recovery`, `deprecation-and-migration`, `documentation-and-adrs`, `doubt-driven-development`, `frontend-ui-engineering`, `git-workflow-and-versioning`, `idea-refine`, `incremental-implementation`, `interview-me`, `observability-and-instrumentation`, `performance-optimization`, `planning-and-task-breakdown`, `security-and-hardening`, `shipping-and-launch`, `source-driven-development`, `spec-driven-development`, `test-driven-development`, `using-agent-skills` | — (the skills themselves are loaded in place, not copied) |
| Agents / commands | 10 commands, 5 agent Markdown files, `evals/`, `hooks/`, `scripts/`, `references/` | — | All agents, commands, hooks, evals and helper scripts stay reference only |
| Plugins | 3 `plugin.json` manifests (Claude, Codex, Gemini/OpenCode layouts) | — | Plugin packaging is reference only |

## How Ava loads them

- `registry/skills.json`: one row per registered skill with `source`,
  `repo`, `licence`, `path`, cost, scope and surfaces. 171 rows total:
  35 mine, 16 absorbed, 87 vendored (69 from these four repos plus 18 from
  `vendor/youtube-research-skills`), 33 built in.
- `/skills` and `skills: list` list every registered skill; vendored rows also
  show their repo and licence. `skills: why` explains the last pick.
- Plain words such as `use the review skill` pick that one skill for every
  entry point. Its Markdown is read from the vendor path as-is and put in the
  prompt; it is never rewritten or copied.
- Telegram bot (`scripts/bot-task.mjs`), Desktop OS chat model
  (`packages/avante-engine-sdk/src/ava-desktop.js`), CLI (`scripts/ava-agent.mjs`
  and `scripts/skill-route.mjs`) and engine loops (`scripts/heartbeat.mjs` and
  the night runner) all call the same `skills.js` list and picker.

## Licence guard

- Only permissive licences (MIT, Apache-2.0, BSD, ISC, CC0, Unlicense, OFL and
  CC-BY) are accepted for skill repos. GPL-3.0 is accepted only for a whole
  vendor tree with `optIn: true` (see `docs/absorb-pentest-builder.md`). A repo
  licensed CC-BY-NC, CC-BY-ND, AGPL/LGPL, BUSL, proprietary or `NOASSERTION` is
  refused by `validateVendorRegistry` before any copy is made, and by
  `scripts/check-absorb.mjs`.
- Any file copied from `vendor/` into Avante's MIT tree fails the absorb check:
  the check digests every vendor file and fails a matching file elsewhere in the
  source tree (the legacy `.agents/skills` mirror is excluded because it predates
  this pass and is governed by `.agents/skills/LOCK.json`).
- `licenses.json` has one entry per vendor repo with its source URL, licence and
  `vendor/<name>/` path; `THIRD_PARTY_NOTICES.md` and
  `lib/licences.generated.js` are regenerated from it.

## Rules check

1. **Speed.** This pass has no speed target and makes no speed claim. Vendoring
   and registry rows were measured by file count/bytes and test pass count only.
2. **Delete safely.** No existing working code was deleted. New code is the
   shared vendor script, the Node skill loader and extra picker helpers; the
   change cannot be halved without losing the guard, the loader or the shared
   entry-point list. Line counts are in the patch README.
3. **Bug fixes and property tests.** `/skills` was not recognised by
   `parseSkillsCommand` (it accepted only `skills:`) and plain words did not
   force a pick. `scripts/test-absorb-agent-skills.mjs` has property tests for
   spaced/cased `use the review skill`, `/skills` parsing, skill metadata
   mutation, licence refusal, copy detection and the four entry-point lists.
4. **Invariants.** Four named invariants are proved in
   `scripts/test-absorb-agent-skills.mjs`: no vendor file copied into source;
   every registered skill names repo/licence/path; non-permissive licence
   refused; all four entry points see the same skill list.
