# Agent Loop operating model

Agent Loop is an external controller. Claude Code and Codex perform individual
turns; they do not own scheduling, retries, success criteria, permissions, or
promotion.

## Lifecycle

Each named loop follows the same finite state machine:

```text
acquire lock
  → run configured checks
  → healthy: stop
  → failing in L1: request read-only diagnosis and report
  → failing in L2: create worktree, request repair, verify
      → checks pass: save patch and stop
      → checks fail: feed evidence into the next bounded turn
      → budget/no progress/policy violation: stop and escalate
```

Terminal states are `healthy`, `reported`, `fixed`, `exhausted`,
`budget_exceeded`, `blocked`, and `infra_failed`.

## L1 and L2 human gate

Every generated loop starts in L1 report mode. Its control record is independent
from other loops in the same project. After the configured `reportOnlyDays` has
elapsed, a human may promote it:

```sh
agent-loop promote ci-repair --approved-by "Reviewer Name"
```

Promotion is never automatic. Setting `initialLevel: "fix"` is an explicit
project-owner override intended for controlled test or migration scenarios.

L1 requests read-only provider permissions. L2 requires a clean Git repository,
operates in a detached temporary worktree, enforces `allowedPaths` before checks
run, and writes a binary patch to the run directory. It never changes the main
checkout or performs remote Git operations.

## Scheduling

The CLI does not remain resident. Run it manually, from CI, or from an external
scheduler. For example:

```cron
0 */6 * * * cd /path/to/project && npx agent-loop run ci-repair
```

Per-loop locks prevent overlapping invocations. Stale locks are reclaimed only
after `policy.staleLockMs`.

## Verification and security

- Agent messages are advisory; only configured checks determine success.
- Commands are executed without a shell.
- Check processes receive a reduced environment plus explicitly allowlisted
  variables.
- Agent fallback occurs only for CLI, authentication, rate-limit, network, or
  timeout failures—not because a repair failed its checks.
- Two consecutive turns with an identical diff stop early.
- Untrusted repositories should run the entire CLI inside a disposable
  container; a worktree isolates source changes but is not an OS security
  boundary.

Credentials come from each provider's normal CLI authentication or process
environment. Agent Loop does not read, copy, or persist credential values.
