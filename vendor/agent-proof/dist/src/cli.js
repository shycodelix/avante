#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const report_js_1 = require("./report.js");
const runner_js_1 = require("./runner.js");
function usage() { throw new Error("Usage: agent-proof run <manifest.json> [--out <directory>]"); }
async function main() {
    const [, , command, manifestPath, ...rest] = process.argv;
    if (command !== "run" || !manifestPath)
        usage();
    const outIndex = rest.indexOf("--out");
    if (outIndex !== -1 && (!rest[outIndex + 1] || rest.length !== 2))
        usage();
    if (outIndex === -1 && rest.length > 0)
        usage();
    const manifestFile = (0, node_path_1.resolve)(manifestPath);
    const outputDirectory = (0, node_path_1.resolve)(outIndex === -1 ? "evidence" : rest[outIndex + 1]);
    const manifest = JSON.parse(await (0, promises_1.readFile)(manifestFile, "utf8"));
    const report = await (0, runner_js_1.runManifest)(manifest, (0, node_path_1.dirname)(manifestFile));
    await (0, promises_1.mkdir)(outputDirectory, { recursive: true });
    await Promise.all([
        (0, promises_1.writeFile)((0, node_path_1.resolve)(outputDirectory, "evidence.json"), `${JSON.stringify(report, null, 2)}\n`),
        (0, promises_1.writeFile)((0, node_path_1.resolve)(outputDirectory, "evidence.md"), (0, report_js_1.toMarkdown)(report)),
    ]);
    process.stdout.write(`Wrote ${(0, node_path_1.resolve)(outputDirectory, "evidence.json")} and evidence.md\n`);
    process.exitCode = report.passed ? 0 : 1;
}
main().catch((error) => { process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`); process.exitCode = 2; });
