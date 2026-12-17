# Behavior evaluation procedure

[evals.json](evals.json) contains realistic prompts, host preconditions, expected outcomes
and observable assertions. These cases are not automatically executed by `npm test`.
The local tests exercise package and formatter behavior; `test:live` checks public MCP
contracts and bounded read paths. Neither grades an agent's design judgment.

To compare a revision, save the earlier skill version in a temporary folder outside the
repository. Run the same selected prompt with the old and revised skill, in separate clean
sessions with equivalent inputs, permissions and tool availability. Start with a small
representative set; do not run costly or externally mutating tasks just to fill a benchmark.

Retain the resulting artifacts, tool evidence, elapsed time and token usage if the host
provides them. Grade assertions against evidence in the actual output; mark unavailable
checks unverified. Compare the outputs without revealing their version when practical.
A schema pass or a report heading is not evidence that the task was performed correctly.

Use human review for coherence, aesthetic fit and the quality of tradeoffs. Record the
specific failure that motivates a correction. Do not add rules for every possible future
case, or report a percentage improvement without matched runs and defensible measurements.

For local formatter behavior, run `npm test`: the tests preserve IDs and uncertainty,
reject invalid or dangling references, keep notes inert and verify non-overwriting output.
