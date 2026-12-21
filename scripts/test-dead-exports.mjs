import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SWEEP = fileURLToPath(new URL("./dead-export-sweep.mjs", import.meta.url));

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "dead-export-test-"));
  mkdirSync(join(root, "packages", "demo"), { recursive: true });
  writeFileSync(join(root, "packages", "demo", "index.js"), "export function deadOne() { return 1; }\n");
  return root;
}

function run(root, extra = []) {
  return spawnSync(process.execPath, [SWEEP, "--check", ...extra], { cwd: root, encoding: "utf8" });
}

test("dead:check fails on an unreferenced export and passes after it is removed or allowlisted", () => {
  const root = fixture();
  try {
    const failed = run(root);
    assert.equal(failed.status, 1, failed.stderr);
    assert.match(failed.stderr, /packages\/demo\/index\.js :: deadOne/);

    const allowlist = join(root, "allowlist.json");
    writeFileSync(allowlist, JSON.stringify({ deadOne: "fixture consumer file" }));
    const allowed = run(root, ["--allowlist-file", allowlist]);
    assert.equal(allowed.status, 0, allowed.stderr);
    assert.match(allowed.stdout, /named keepers/);

    writeFileSync(join(root, "packages", "demo", "index.js"), "const kept = 1;\nvoid kept;\n");
    const removed = run(root);
    assert.equal(removed.status, 0, removed.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("counterexample: an allowlist entry with no named user fails", () => {
  const root = fixture();
  try {
    const allowlist = join(root, "allowlist.json");
    writeFileSync(allowlist, JSON.stringify({ deadOne: "   " }));
    const result = run(root, ["--allowlist-file", allowlist]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /allowlist entry has no named user: deadOne/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
