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
