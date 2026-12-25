import assert from "node:assert/strict";
import test from "node:test";
import { runProcess } from "../src/process.mjs";

test("process runner captures output and exit metadata", async () => {
  const result = await runProcess("printf", ["hello"], { timeoutMs: 1_000 });
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, "hello");
  assert.equal(result.stderr, "");
  assert.equal(result.timedOut, false);
});

test("process runner truncates logs from the beginning", async () => {
  const result = await runProcess("printf", ["1234567890"], { timeoutMs: 1_000, maxBytes: 4 });
  assert.equal(result.stdout, "7890");
});
