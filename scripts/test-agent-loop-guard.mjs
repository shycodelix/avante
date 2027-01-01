#!/usr/bin/env node
/* R-788: whole MIT nextbridgehq/agent-loop-guard 0.2.0 vendor tree,
   separate adapter, real runAgentTurn call site, fail-before/pass-after
   property tests and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/agent-loop-guard.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/agent-loop-guard/src/index.js")).href);
const { runAgentTurn, stopSummary } = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/ava-agent.js")).href);

const PIN = "354d233e85fd3f0a079af8857c7255e782b54ca6";
const LICENSE_SHA = "012941f19e34a5feb966d47a274dc381f64822928e432c8e3a018a893c340df0";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-788 vendor pin: whole repo, licence, registry, notices and dependency shape", () => {
  assert.equal(exists("vendor/agent-loop-guard/LICENSE"), true);
  assert.equal(sha256(read("vendor/agent-loop-guard/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/agent-loop-guard/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "agent-loop-guard");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/nextbridgehq/agent-loop-guard");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "0.2.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  for (const rel of ["LICENSE", "package.json", "README.md", "src/index.js", "src/loop-guard.js", "src/signature.js", "src/index.d.ts", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[rel], "string", rel + " is in the manifest");
  }
  assert.equal(exists("vendor/agent-loop-guard/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "src/index.js": "0".repeat(64) } } }), [
    "vendor/agent-loop-guard/src/index.js changed after it was vendored",
  ]);
  const pkg = JSON.parse(read("vendor/agent-loop-guard/package.json"));
  assert.equal(pkg.name, "agent-loop-guard");
  assert.equal(pkg.version, "0.2.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.optionalDependencies, undefined);
  assert.equal(pkg.bundledDependencies, undefined);
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.prepare, undefined);
  assert.equal(pkg.scripts.prepack, undefined);
  assert.equal(pkg.scripts.prepublish, undefined);
  assert.match(pkg.scripts.prepublishOnly, /npm run check/);
  assert.deepEqual(pkg.files, ["src"]);
  assert.deepEqual(Object.keys(pkg.devDependencies), ["typescript"]);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "agent-loop-guard");
  assert.ok(licence);
  assert.equal(licence.name, "agent-loop-guard 0.2.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/nextbridgehq/agent-loop-guard/blob/${PIN}/LICENSE`);
  assert.deepEqual(licence.paths, ["vendor/agent-loop-guard/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /agent-loop-guard 0\.2\.0/);
});

test("R-788 adapter: LoopGuard is the raw vendor class and blocks a repeated call", () => {
  assert.equal(adapter.LoopGuard, raw.LoopGuard);
  const guard = new adapter.LoopGuard({ maxCalls: 10, repeatThreshold: 3, stagnationThreshold: 3, warn: false });
  assert.equal(guard.beforeCall("read_file", { path: "a.js" }).allowed, true);
  assert.equal(guard.afterCall("read_file", { path: "a.js" }, "same").allowed, true);
  assert.equal(guard.beforeCall("read_file", { path: "a.js" }).allowed, true);
  assert.equal(guard.afterCall("read_file", { path: "a.js" }, "same").allowed, true);
  const blocked = guard.beforeCall("read_file", { path: "a.js" });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.code, "REPEATED_CALL");
});

test("R-788 call site: runAgentTurn imports the adapter and the old hand-written tool block is gone", () => {
  const source = read("packages/avante-engine-sdk/src/ava-agent.js");
  assert.match(source, /import \{ LoopGuard \} from "\.\/agent-loop-guard\.js";/);
  assert.match(source, /guard\.run\(name, args,/);
  assert.match(source, /stopReason: reason/);
  assert.doesNotMatch(source, /let raw = "tool is not registered";/);
  assert.match(source, /"tool is not registered"/);
  assert.match(source, /"tool could not complete"/);
  assert.match(read("docs/absorb-agent-loop-guard.md"), /1 existing production call site was changed/);
  assert.match(read("docs/absorb-agent-loop-guard.md"), /nothing can be safely halved/i);
  assert.match(read("docs/absorb-agent-loop-guard.md"), /no speed target/i);
});

test("R-788 fail-before/pass-after: repeated identical tool calls stop early with loop", async () => {
  const events = [];
  let toolRuns = 0;
  const result = await runAgentTurn({
    prompt: "loop forever",
    maxIterations: 10,
    complete: async () => ({ ok: true, text: "thinking", toolCalls: [{ id: "x", name: "ping", args: { same: true } }] }),
    tools: { ping: async () => { toolRuns += 1; return "pong"; } },
    onEvent: (event) => events.push(event),
  });
  assert.equal(result.ok, false);
  assert.equal(result.stopReason, "loop");
  assert.ok(result.iterations < 10, `expected fewer than cap iterations, got ${result.iterations}`);
  assert.ok(toolRuns < 10, `expected fewer than cap tool runs, got ${toolRuns}`);
  assert.match(result.summary, /^stopped: /);
  assert.equal(stopSummary({ reason: "loop", iterations: result.iterations, cap: 10, error: "loop" }).startsWith("stopped: "), true);
  assert.ok(events.some((event) => event.type === "loop"));
  assert.equal(events[events.length - 1].type, "stop");
  assert.equal(events[events.length - 1].summary, result.summary);
});

test("R-788 property: 80 seeded caps stop repeated calls early and unique calls never trip the guard", async () => {
  const rng = seeded(788);
  for (let i = 0; i < 80; i += 1) {
    const cap = 4 + Math.floor(rng() * 7);
    let repeatedRuns = 0;
    const repeated = await runAgentTurn({
      prompt: "repeat",
      maxIterations: cap,
      complete: async () => ({ ok: true, text: "again", toolCalls: [{ id: "r", name: "ping", args: { seed: i } }] }),
      tools: { ping: async () => { repeatedRuns += 1; return `same-${i}`; } },
    });
    assert.equal(repeated.ok, false, `case ${i}`);
    assert.equal(repeated.stopReason, "loop", `case ${i}`);
    assert.ok(repeated.iterations < cap, `case ${i}: iterations ${repeated.iterations} cap ${cap}`);
    assert.ok(repeatedRuns < cap, `case ${i}: tool runs ${repeatedRuns} cap ${cap}`);
    assert.match(repeated.summary, /^stopped: /);

    let uniqueRuns = 0;
    const unique = await runAgentTurn({
      prompt: "progress",
      maxIterations: cap,
      complete: async ({ iteration }) => iteration <= 3
        ? { ok: true, text: "", toolCalls: [{ id: `u${iteration}`, name: "echo", args: { step: iteration } }] }
        : { ok: true, text: "finished" },
      tools: { echo: async ({ step }) => { uniqueRuns += 1; return `value-${i}-${step}`; } },
    });
    assert.equal(unique.ok, true, `unique case ${i}`);
    assert.equal(unique.stopReason, "done", `unique case ${i}`);
    assert.equal(unique.answer, "finished");
    assert.equal(uniqueRuns, 3);
  }
});

test("R-788 property: a repeated two-call cycle stops early while a thrown tool keeps its error text", async () => {
  let cycleRuns = 0;
  let turn = 0;
  const cycle = await runAgentTurn({
    prompt: "cycle",
    maxIterations: 12,
    complete: async () => {
      turn += 1;
      const odd = turn % 2 === 1;
      return { ok: true, text: "", toolCalls: [{ id: `c${turn}`, name: odd ? "left" : "right", args: { side: odd ? "L" : "R" } }] };
    },
    tools: {
      left: async () => { cycleRuns += 1; return "left-result"; },
      right: async () => { cycleRuns += 1; return "right-result"; },
    },
  });
  assert.equal(cycle.ok, false);
  assert.equal(cycle.stopReason, "loop");
  assert.ok(cycle.iterations < 12, `cycle iterations ${cycle.iterations}`);
  assert.ok(cycleRuns < 12, `cycle tool runs ${cycleRuns}`);
  assert.match(cycle.summary, /^stopped: /);

  const events = [];
  const thrown = await runAgentTurn({
    prompt: "fail",
    maxIterations: 8,
    complete: async () => ({ ok: true, text: "", toolCalls: [{ id: "t", name: "broken", args: {} }] }),
    tools: { broken: () => { throw new Error("secret-detail"); } },
    onEvent: (event) => events.push(event),
  });
  assert.equal(thrown.stopReason, "loop");
  assert.ok(thrown.iterations < 8);
  assert.match(thrown.summary, /^stopped: /);
  assert.doesNotMatch(JSON.stringify(thrown), /secret-detail/);
  assert.ok(events.some((event) => event.type === "tool_end" && event.ok === false && event.output === "tool could not complete"));
});

test("R-788 embedded mirror: adapter, vendor and wired runAgentTurn work outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-agent-loop-guard-embedded-"));
  try {
    const manifest = build({ out, revision: "r788-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/agent-loop-guard.js",
      "src/ava-agent.js",
      "vendor/agent-loop-guard/src/index.js",
      "vendor/agent-loop-guard/src/loop-guard.js",
      "vendor/agent-loop-guard/src/signature.js",
      "vendor/agent-loop-guard/package.json",
      "vendor/agent-loop-guard/LICENSE",
      "vendor/agent-loop-guard/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/ava-agent.js")).href);
      const result = await embedded.runAgentTurn({
        prompt: "embedded loop",
        maxIterations: 8,
        complete: async () => ({ ok: true, text: "", toolCalls: [{ id: "e", name: "ping", args: {} }] }),
        tools: { ping: async () => "pong" },
      });
      assert.equal(result.stopReason, "loop");
      assert.ok(result.iterations < 8);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
