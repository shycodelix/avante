import assert from "node:assert/strict";
import test from "node:test";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runLoop } from "../src/runner.mjs";
import { makeProject, setControl, testConfig } from "./helpers.mjs";

const start = new Date("2026-02-01T00:00:00.000Z");

test("L1 diagnoses once with read-only access and leaves project files untouched", async () => {
  const root = await makeProject();
  const before = await readFile(path.join(root, "marker.txt"), "utf8");
  let receivedMode;
  const result = await runLoop({
    root,
    loopName: "ci-repair",
    config: testConfig(),
    now: start,
    adapterOverrides: {
      claude: async (request) => {
        receivedMode = request.mode;
        return { ok: true, infrastructureFailure: false, message: { status: "needs_action", summary: "marker is broken" } };
      }
    }
  });
  assert.equal(receivedMode, "read-only");
  assert.equal(result.state.status, "reported");
  assert.equal(result.state.iterations.length, 1);
  assert.equal(await readFile(path.join(root, "marker.txt"), "utf8"), before);
});

test("L2 repairs only an isolated worktree and emits a verified patch", async () => {
  const root = await makeProject({ git: true });
  await setControl(root, {
    level: "L2",
    reportOnlySince: "2026-01-01T00:00:00.000Z",
    promotedAt: "2026-01-08T00:00:00.000Z",
    approvedBy: "Reviewer"
  });
  const result = await runLoop({
    root,
    loopName: "ci-repair",
    config: testConfig(),
    now: start,
    adapterOverrides: {
      claude: async (request) => {
        assert.equal(request.mode, "workspace-write");
        assert.notEqual(request.cwd, root);
        await writeFile(path.join(request.cwd, "marker.txt"), "fixed\n", "utf8");
        return { ok: true, infrastructureFailure: false, message: { status: "completed", summary: "fixed marker" } };
      }
    }
  });
  assert.equal(result.state.status, "fixed");
  assert.equal(await readFile(path.join(root, "marker.txt"), "utf8"), "broken\n");
  const patch = await readFile(path.join(result.artifactDirectory, "change.patch"), "utf8");
  assert.match(patch, /\+fixed/);
  assert.match(patch, /-broken/);
});

test("L2 stops after two identical diffs", async () => {
  const root = await makeProject({ git: true });
  await setControl(root, {
    level: "L2",
    reportOnlySince: "2026-01-01T00:00:00.000Z",
    promotedAt: "2026-01-08T00:00:00.000Z",
    approvedBy: "Reviewer"
  });
  let calls = 0;
  const result = await runLoop({
    root,
    loopName: "ci-repair",
    config: testConfig(),
    now: start,
    adapterOverrides: {
      claude: async () => {
        calls++;
        return { ok: true, infrastructureFailure: false, message: { status: "blocked", summary: "no change" } };
      }
    }
  });
  assert.equal(result.state.status, "exhausted");
  assert.equal(calls, 2);
  assert.match(result.state.note, /same diff/);
});

test("L2 refuses changes outside the configured path allowlist", async () => {
  const root = await makeProject({ git: true });
  await setControl(root, {
    level: "L2",
    reportOnlySince: "2026-01-01T00:00:00.000Z",
    promotedAt: "2026-01-08T00:00:00.000Z",
    approvedBy: "Reviewer"
  });
  const result = await runLoop({
    root,
    loopName: "ci-repair",
    config: testConfig({ allowedPaths: ["src"] }),
    now: start,
    adapterOverrides: {
      claude: async (request) => {
        await writeFile(path.join(request.cwd, "marker.txt"), "fixed\n", "utf8");
        return { ok: true, infrastructureFailure: false, message: { status: "completed" } };
      }
    }
  });
  assert.equal(result.state.status, "blocked");
  assert.match(result.state.note, /outside the allowlist: marker.txt/);
  assert.equal(await readFile(path.join(root, "marker.txt"), "utf8"), "broken\n");
});

test("L2 blocks safely outside a Git repository", async () => {
  const root = await makeProject();
  await setControl(root, {
    level: "L2",
    reportOnlySince: "2026-01-01T00:00:00.000Z",
    promotedAt: "2026-01-08T00:00:00.000Z",
    approvedBy: "Reviewer"
  });
  const result = await runLoop({ root, loopName: "ci-repair", config: testConfig(), now: start });
  assert.equal(result.state.status, "blocked");
  assert.match(result.state.note, /Git repository/);
});

test("run stops before an agent call when the wall-clock budget is exhausted", async () => {
  const root = await makeProject();
  let calls = 0;
  const times = [0, 31_000];
  const result = await runLoop({
    root,
    loopName: "ci-repair",
    config: testConfig(),
    now: start,
    clock: () => times.shift() ?? 31_000,
    adapterOverrides: {
      claude: async () => {
        calls++;
        return { ok: true };
      }
    }
  });
  assert.equal(result.state.status, "budget_exceeded");
  assert.equal(calls, 0);
});
