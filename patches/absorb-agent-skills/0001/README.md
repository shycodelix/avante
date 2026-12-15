# absorb-agent-skills/0001

Base sha: `4b42c5bffa42b1a4b062ed2e9f9142382722bbe1` (`master` at request start).

This pass absorbs four open-source agent and skill repositories whole under
`vendor/`, registers their useful Markdown skills for Ava, and proves that no
vendor file enters Avante's own source tree.

## Patches

Apply in order to `4b42c5b`:

1. `0001-vendor-repos.patch` — the four whole vendor trees, their fixed
   `registry/vendor-repos.json` sha256 manifest, and the shared
   `scripts/vendor-agents.mjs` (`--from`, `--clone`, `--check`). 35 MB.
2. `0002-skill-loading.patch` — the licence entries, 153-row skill registry
   metadata, shared skill loader and entry-point picker, `/skills` replies,
   wiring for Telegram, Desktop OS chat, CLI and engine loops, guards, docs and
   tests. 248 KB.
3. `0003-vendor-workflow.patch` — `.github/workflows/vendor-agents.yml`, which
   copies each pinned tree whole and runs the vendor checks. This file landed
   separately at `b87c2f17c766236b9e440614ce4e96f876bbff33` through the GitHub
   app because a repository token cannot push workflow files.

All three patches pass `git apply --check` on a clean tree of `4b42c5b`.

## Absorbed whole, pinned commits

| Vendor folder | Repository | Branch | Pin | Licence | Files | Bytes |
|---|---|---|---|---:|---:|---:|
| `vendor/claude-quickstarts` | `anthropics/claude-quickstarts` | main | `e8af19b80b483eb805b54e1559a3498a32006535` | MIT | 878 | 13,471,301 |
| `vendor/agents` | `wshobson/agents` | main | `ec7a90c03fcb6a453bf79e14de611b23d04c1c53` | MIT | 1,246 | 8,525,520 |
| `vendor/knowledge-work-plugins` | `anthropics/knowledge-work-plugins` | main | `f25a35d97b8f776bae5361a19172c4d23b7694d6` | Apache-2.0 | 1,289 | 8,196,099 |
| `vendor/agent-skills` | `addyosmani/agent-skills` | main | `57d90c8b288b6d87787e6451f24af6e095ef4488` | MIT | 345 | 2,104,369 |

Each folder keeps its original code and licence and gains
`AVANTE-PROVENANCE.md` (repo URL, branch, pinned commit, licence, date, file
sha256 manifest). `docs/absorb-agent-skills.md` records what each repo holds,
what Ava uses, and what is reference only.

## What Ava can now do

- 69 useful Markdown skills are registered with source repo, licence and path
  (4 quickstarts, 26 agent-skills, 18 knowledge-work, 21 agents). Existing 84
  rows gained `repo`, `licence` and `path`; total 153 skills.
- `/skills` lists the shared list everywhere; `/skills why` names a pick.
- Plain words like "use the review skill" pick `code-review-and-quality` on
  every entry point.
- Skill Markdown is read in place from `vendor/.../SKILL.md`, unchanged.
- Telegram bot (`scripts/bot-task.mjs`), Desktop OS chat model
  (`packages/avante-engine-sdk/src/ava-desktop.js`), CLI
  (`scripts/ava-agent.mjs`) and engine loops (`scripts/heartbeat.mjs`,
  `scripts/ava-night-worker.mjs`) call the same list and picker.

## Invariants proved

1. **No vendor file is copied into Avante's MIT source tree** —
   `scripts/check-absorb.mjs` digest scan; property test in
   `scripts/test-absorb-agent-skills.mjs`.
2. **Every registered skill names its repo, licence and path** — registry
   validation in `scripts/check-absorb.mjs`; property test.
3. **A repo with a non-permissive licence is refused** — licence guard and
   `findVendorCopyFaults`; property test.
4. **All four entry points see the same skill list, including an explicit
   "use the review skill" pick** — `skillListFor` and
   `pickSkillsForEntryPoint`; tests.

## Checks run

- `node --test scripts/test-absorb-agent-skills.mjs` — 12/12 pass.
- Combined focused run (`test-absorb-agent-skills`, `test-skills`,
  `test-absorb`, `test-clipfarm-vendor`, `test-heartbeat`, `test-ava-night`,
  `test-bot-task`, `test-ai-cli`) — 141/141 pass.
- `npm run typecheck` — exit 0.
- `node scripts/check-absorb.mjs` — 4 whole vendor repos, 69 vendored skills,
  51 ledger rows, all checks pass.
- `node scripts/check-licences.mjs --media` — 48 entries, all allowed.
- `node scripts/skills-doc.mjs --check` — 153 skills match.
- `node scripts/build-embedded.mjs --check` — embedded SDK matches source.

## Rules and limits

- No speed target and no timing claim.
- No existing working code was deleted; the change cannot be halved because
  vendor provenance, the no-copy guard, licence guard, shared loader and
  entry-point picker are each required.
- Lines: code/docs/tests `+8709 / −246` over 32 files (excluding vendor and
  roadmap); vendor trees add 3,758 files and `+648047` lines; total
  `+656792 / −246` over 3,791 files.
- `docs/andrew-rules.md` was absent at `4b42c5b`; `memory/rules.md`,
  `AGENTS.md` and `docs/roadmap.md` were read. The file landed later on master
  in R-112 and was read before the merge.
- The Rust desktop shell (`apps/ava-desktop`) was not changed: `cargo` could
  not resolve offline and `rustc` is not on PATH; the Desktop OS chat entry
  point wired here is the shared engine desktop model in `ava-desktop.js`.
- Re-vendoring requires bumping `registry/vendor-repos.json` and running the
  `vendor-agents` workflow.
