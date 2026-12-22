"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const node_child_process_1 = require("node:child_process");
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const report_js_1 = require("../src/report.js");
const runner_js_1 = require("../src/runner.js");
const base = { version: 1, task: "test", allowedCommands: ["node"], checks: [] };
(0, node_test_1.default)("records a passing command", async () => {
    const result = await (0, runner_js_1.runCheck)({ id: "pass", command: "node", args: ["-e", "console.log('ok')"] }, base, process.cwd());
    strict_1.default.equal(result.status, "passed");
    strict_1.default.equal(result.exitCode, 0);
    strict_1.default.match(result.stdout, /ok/);
});
(0, node_test_1.default)("records a failing command and its exit code", async () => {
    const result = await (0, runner_js_1.runCheck)({ id: "fail", command: "node", args: ["-e", "console.error('broken'); process.exit(7)"] }, base, process.cwd());
    strict_1.default.equal(result.status, "failed");
    strict_1.default.equal(result.exitCode, 7);
    strict_1.default.match(result.stderr, /broken/);
});
(0, node_test_1.default)("times out a command", async () => {
    const result = await (0, runner_js_1.runCheck)({ id: "timeout", command: "node", args: ["-e", "setTimeout(() => {}, 1000)"], timeoutMs: 20 }, base, process.cwd());
    strict_1.default.equal(result.status, "timed_out");
    strict_1.default.equal(result.exitCode, null);
});
(0, node_test_1.default)("does not run commands outside the allowlist", async () => {
    const result = await (0, runner_js_1.runCheck)({ id: "blocked", command: "echo", args: ["should-not-run"] }, base, process.cwd());
    strict_1.default.equal(result.status, "disallowed");
    strict_1.default.match(result.stderr, /not in allowedCommands/);
});
(0, node_test_1.default)("allows an empty allowlist as a deny-all manifest", async () => {
    const report = await (0, runner_js_1.runManifest)({ version: 1, task: "deny all", allowedCommands: [], checks: [{ id: "blocked", command: "node" }] }, process.cwd());
    strict_1.default.equal(report.checks[0].status, "disallowed");
});
(0, node_test_1.default)("redacts configured secrets and truncates output", async () => {
    const manifest = { ...base, redact: ["private-value"], maxOutputChars: 20 };
    const result = await (0, runner_js_1.runCheck)({ id: "redact", command: "node", args: ["-e", "console.log('private-value api_key=also-secret sk-proj-example123456 12345678901234567890')"] }, manifest, process.cwd());
    strict_1.default.equal(result.status, "passed");
    strict_1.default.doesNotMatch(result.stdout, /private-value|also-secret|sk-proj-example123456/);
    strict_1.default.match(result.stdout, /REDACTED|TRUNCATED/);
});
(0, node_test_1.default)("rejects invalid manifests before executing any check", async (t) => {
    const directory = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "agent-proof-"));
    t.after(() => (0, promises_1.rm)(directory, { recursive: true, force: true }));
    const marker = (0, node_path_1.join)(directory, "executed");
    await strict_1.default.rejects((0, runner_js_1.runManifest)({
        version: 1,
        task: "valid until later",
        allowedCommands: ["node"],
        checks: [
            { id: "would-run", command: "node", args: ["-e", `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'ran')`] },
            { id: "would-run", command: "node" },
        ],
    }, process.cwd()), /duplicate check id/);
    await strict_1.default.rejects((0, promises_1.readFile)(marker, "utf8"));
});
(0, node_test_1.default)("rejects empty checks and invalid manifest values", async () => {
    const invalidManifests = [
        null,
        [],
        { version: 1, task: "test", allowedCommands: ["node"], checks: [] },
        { version: 1, task: "", allowedCommands: ["node"], checks: [{ id: "check", command: "node" }] },
        { version: 1, task: "test", allowedCommands: ["node", 1], checks: [{ id: "check", command: "node" }] },
        { version: 1, task: "test", allowedCommands: ["node"], maxOutputChars: -1, checks: [{ id: "check", command: "node" }] },
        { version: 1, task: "test", allowedCommands: ["node"], checks: [{ id: "check", command: "node", timeoutMs: Infinity }] },
    ];
    for (const manifest of invalidManifests)
        await strict_1.default.rejects((0, runner_js_1.runManifest)(manifest, process.cwd()), /Invalid/);
});
(0, node_test_1.default)("redacts custom values from JSON and Markdown metadata and output", async (t) => {
    const secret = "synthetic-private-marker-123";
    const directory = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "agent-proof-"));
    t.after(() => (0, promises_1.rm)(directory, { recursive: true, force: true }));
    const cwd = (0, node_path_1.join)(directory, secret);
    await (0, promises_1.mkdir)(cwd);
    const report = await (0, runner_js_1.runManifest)({
        version: 1,
        task: `task-${secret}`,
        allowedCommands: ["node"],
        redact: [secret],
        checks: [
            { id: `pass-${secret}`, command: "node", args: ["-e", `console.log('${secret}')`], cwd },
            { id: `fail-${secret}`, command: "node", args: ["-e", `console.error('${secret}'); process.exit(1)`] },
            { id: `blocked-${secret}`, command: `echo-${secret}`, args: [secret] },
        ],
    }, process.cwd());
    const json = JSON.stringify(report);
    const markdown = (0, report_js_1.toMarkdown)(report);
    strict_1.default.deepEqual(report.checks.map((check) => check.status), ["passed", "failed", "disallowed"]);
    strict_1.default.deepEqual(report.checks.map((check) => check.exitCode), [0, 1, null]);
    strict_1.default.doesNotMatch(json, new RegExp(secret));
    strict_1.default.doesNotMatch(markdown, new RegExp(secret));
    strict_1.default.match(markdown, /\[REDACTED\]/);
});
(0, node_test_1.default)("redacts built-in credential patterns from metadata", async () => {
    const report = await (0, runner_js_1.runManifest)({
        version: 1,
        task: "task token=metadata-secret",
        allowedCommands: [],
        checks: [{ id: "api_key=metadata-secret", command: "node", args: ["secret=metadata-secret"], cwd: "token=metadata-secret" }],
    }, process.cwd());
    const json = JSON.stringify(report);
    strict_1.default.doesNotMatch(json, /metadata-secret/);
    strict_1.default.match(json, /\[REDACTED\]/);
});
(0, node_test_1.default)("CLI exits 2 for an invalid manifest", async (t) => {
    const directory = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "agent-proof-"));
    t.after(() => (0, promises_1.rm)(directory, { recursive: true, force: true }));
    const manifestPath = (0, node_path_1.join)(directory, "invalid.json");
    await (0, promises_1.writeFile)(manifestPath, JSON.stringify({ version: 1, task: "invalid", allowedCommands: ["node"], checks: [] }));
    const result = (() => {
        try {
            (0, node_child_process_1.execFileSync)(process.execPath, ["dist/src/cli.js", "run", manifestPath], { cwd: process.cwd(), encoding: "utf8", stdio: "pipe" });
            return { status: 0, stderr: "" };
        }
        catch (error) {
            const failure = error;
            return { status: failure.status, stderr: failure.stderr };
        }
    })();
    strict_1.default.equal(result.status, 2);
    strict_1.default.match(result.stderr, /Invalid manifest/);
});
