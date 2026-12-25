import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ensureControl, promote } from "../src/storage.mjs";
import { testConfig } from "./helpers.mjs";

test("each named loop starts in L1 and cannot promote before its report window", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-control-"));
  const start = new Date("2026-01-01T00:00:00.000Z");
  const config = testConfig();
  const control = await ensureControl(root, "ci-repair", config, start);
  assert.equal(control.level, "L1");
  assert.equal(control.loop, "ci-repair");
  await assert.rejects(
    promote(root, "ci-repair", config, "Reviewer", new Date("2026-01-07T23:59:59.000Z")),
    /remain in L1/
  );
});

test("promotion requires a named human and records the approval", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-control-"));
  const config = testConfig();
  await ensureControl(root, "ci-repair", config, new Date("2026-01-01T00:00:00.000Z"));
  await assert.rejects(
    promote(root, "ci-repair", config, "", new Date("2026-01-08T00:00:00.000Z")),
    /approved-by/
  );
  const control = await promote(root, "ci-repair", config, "Reviewer", new Date("2026-01-08T00:00:00.000Z"));
  assert.equal(control.level, "L2");
  assert.equal(control.approvedBy, "Reviewer");
});
