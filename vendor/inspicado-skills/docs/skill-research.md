# Skill research and design decisions

Reviewed on December 7, 2026. This is a task-specific comparison, not a universal ranking
or an output-quality benchmark. Sources were read as external documentation; no third-party
skill code was installed or executed. The additions here use original Inspicado guidance.

| Source inspected | Useful idea | Inspicado decision |
| --- | --- | --- |
| [Anthropic frontend design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | Connect visual choices to subject, audience and a clear design direction | Add a short direction step for new work; preserve an existing product's tokens and components |
| [Impeccable critique](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/reference/critique.md) and [rubric](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/reference/critique-rubric.md) | Separate design judgment from browser evidence; inspect cognitive effort and interaction states | Add scoped, evidence-based review. Avoid mandatory agents, global scores and unrelated scans for small changes |
| [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md) and [bundled rules](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/references/command.md) | Make interaction, accessibility and state checks concrete | Add applicable keyboard, focus, responsive and recovery checks; do not treat a screenshot as an accessibility test |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/SKILL.md) | Detect the actual stack and retrieve narrowly relevant guidance | Add controlled search recovery and platform-aware selection. Do not import a large style database or impose a replacement design system |
| [Emil design engineering](https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md) | Tie motion to purpose and interaction frequency | Add interruption, spatial origin and reduced-motion review. Do not impose universal timing values or ban every keyboard-triggered transition |
| [Interface Design](https://github.com/Dammyjay93/interface-design/blob/main/.claude/skills/interface-design/SKILL.md) | Make direction explicit and retain consistent product decisions | Reuse the project's existing design-system record; offer a local handoff rather than silently adding global memory or another source of truth |
| [Better Interface](https://github.com/jakubkrehel/skills/blob/main/skills/better-interface/SKILL.md) | Separate demonstrated friction from taste and rank by impact | Add a shared-cause review report with observed scope, proposed fix and recheck; no required external skill chain |
| [shadcn/ui skills](https://ui.shadcn.com/docs/skills) | Inspect installed component APIs and project configuration before composing UI | Add conditional component discovery for existing shadcn projects; other projects keep their own primitives |
| [Agent Skills evaluation guidance](https://agentskills.io/skill-creation/evaluating-skills) | Test realistic prompts against a baseline and distinguish objective assertions from judgment | Add structured behavior cases and regression checks. Report contract tests separately from agent-output evaluation |

## What changed

- Search planning now distinguishes user intent, indexed vocabulary and visual mood;
  empty, irrelevant, unavailable-media and failed-tool outcomes take different paths.
- Visual research records observations separately from interpretations and adaptations.
- New workflows cover responsive composition, motion, microcopy and scoped critique.
- UGC briefs can propose original creative variants and objective-aligned test hypotheses.
- An optional local formatter preserves reference IDs, editions, evidence limits and
  implementation decisions in a portable Markdown brief. It never writes to an account.
- Live checks now exercise filter discovery, inline-image delivery or explicit fallback,
  comparisons and continuation, alongside the existing detail paths.

## Deliberate boundaries

Keep one discoverable Inspicado skill with focused references rather than several
near-identical entrypoints competing for the same task. Load only the relevant reference.
No new server-side search capability is implied by additional workflow guidance. Semantic
retrieval, image similarity and private writes remain capability-gated.

The repository's tests establish package integrity, formatter behavior and MCP contract
compatibility. They do not establish that one skill produces better designs than another.
Use the behavior cases and a human review of actual artifacts for that claim.
