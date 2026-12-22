# Agent Loop

Agent Loop is a reusable, bounded feedback controller for coding agents. A
project declares its checks, repair goal, writable paths, budgets, and human
gate. The CLI supplies evidence to Claude Code or Codex one turn at a time and
decides whether to continue from external verification—not from the model's
claim that it finished.

```text
observe → prompt agent → verify → stop, retry, or escalate
```

The MVP supports:

- multiple named loops in one project;
- Claude Code as a primary provider and Codex as a primary or fallback;
- seven-day report-only L1 before human-approved L2;
- detached Git worktrees for L2 repairs;
- path allowlists, reduced check environments, locks, and run budgets;
- Markdown, JSON, raw event logs, and verified patch artifacts.

It deliberately does not create commits, push branches, open PRs, run a
central service, or hide scheduling inside a resident process.

## Install

Until the first npm registry release, install directly from GitHub:

```sh
npm install --save-dev github:lucaswangdev/agent-loop#v0.1.0
npx agent-loop init
npx agent-loop doctor
```

`init` detects common Node.js, Python, Go, and Rust checks and writes
`agent-loop.config.mjs`. Review the generated task and `allowedPaths` before
the first run.

## Configure

```js
// agent-loop.config.mjs
export default {
  schemaVersion: 1,
  defaultLoop: "ci-repair",
  providers: {
    primary: "claude",
    fallback: "codex",
    claude: { command: "claude", maxBudgetUsd: 5 },
    codex: { command: "codex" }
  },
  loops: {
    "ci-repair": {
      task: "Diagnose failing checks and make the smallest relevant repair.",
      checks: [
        { name: "test", command: "npm", args: ["test"], timeoutMs: 600000 },
        { name: "lint", command: "npm", args: ["run", "lint"], timeoutMs: 600000 }
      ],
      allowedPaths: ["src", "test"],
      checkEnvAllowlist: [],
      policy: {
        initialLevel: "report",
        reportOnlyDays: 7,
        maxIterations: 3,
        maxRunMs: 1800000,
        maxLogBytes: 65536,
        staleLockMs: 3600000,
        output: "patch"
      }
    }
  }
};
```

Checks are argument arrays rather than shell strings, so configuration does not
require shell parsing. `checkEnvAllowlist` can expose specific non-secret
environment variables to checks; agent credentials are not forwarded to check
processes by default.

## Operate

```sh
npx agent-loop run                    # run the default loop
npx agent-loop run ci-repair          # run a named loop
npx agent-loop status ci-repair
npx agent-loop promote ci-repair --approved-by "Reviewer Name"
```

Schedule `run` through cron or CI. Each invocation is finite and guarded by a
per-loop lock. Runtime state is stored under:

```text
.agent-loop/
├── control/<loop>.json
├── locks/<loop>.lock
└── runs/<loop>/<run-id>/
    ├── run.json
    ├── report.md
    ├── prompt-1.md
    ├── agent-1-*.log
    └── change.patch
```

See [LOOP.md](./LOOP.md) for the operating and safety model.
For a Chinese development summary and problem-to-loop guide, see
[PROJECT_GUIDE.zh-CN.md](./PROJECT_GUIDE.zh-CN.md).

## Develop and verify

```sh
npm test
npm run test:integration
npm run lint
npm pack --dry-run
```

Integration tests execute the published CLI entrypoint against temporary
projects. They cover initialization, environment diagnosis, an L1 provider
turn, and an L2 repair in a real detached Git worktree while confirming the
main checkout remains unchanged.

## License

MIT
