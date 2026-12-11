# The registries

Two files, both data. Nothing in this repo names a skill or an integration in
code, so adding one is an edit here.

## `registry/skills.json`

One row per skill: `name`, `when`, `keywords`, `cost` (`cheap`, `normal`,
`heavy`), `applies_to` (`chat`, `command`, `heartbeat`), `scope` (a repo list,
or `null` for any repo), and an optional `group` when two rows answer the same
question (only the better one is picked).

The router reads it before a pass: at most two skills, cheapest first, narrower
scope wins a tie, and a skill that failed twice is skipped for a day. A pick is
written into the reply as `skills: name, name`.

`docs/SKILLS.md` is generated from this file: `node scripts/skills-doc.mjs --write`.
`--check` fails when the two disagree, and `npm run check:guards` runs it.

## `registry/integrations.json`

One row per integration: `id`, `kind` (`bespoke` or `mcp`), `scopes`, `env`
(variable **names**, never values), `health`, `actions`, and for an MCP server a
`command`.

An MCP server is one row and its command. Add the row, restart nothing, and it
appears in the same list as GitHub and Vercel. `publicView()` in
`packages/avante-engine-sdk/src/integrations.js` is the only shape that leaves a
process, and it carries a name and a boolean, never a value.
