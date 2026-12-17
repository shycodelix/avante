#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-clipfarm-sunset — the old clipfarm repo has no active path left.

   Proves:
   - a pointer to the clipfarm repo in an active file fails the check;
   - provenance files (vendor manifest, licences, history) are allowed;
   - sync/publish lists cannot name clipfarm or restore its retired workflows;
   - the vendor tool cannot clone or fetch the old repo;
   - the actual checkout passes and vendor/clipfarm is whole;
   - clipfarm resolves from inside Avante Engine, not a remote repo.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  checkSunset,
  findRepoPointers,
  findSyncListEntries,
  findVendorFetches,
  localTools,
} from "./check-clipfarm-sunset.mjs";
import { resolveClipfarmBinary } from "./lib/video-runner.mjs";

test("property: any active file pointing at the clipfarm repo is a fault", () => {
  const forms = [
    ["scripts/sync.mjs", 'const repo = "shycodelix/clipfarm";'],
    [".github/workflows/x.yml", "repository: shycodelix/clipfarm"],
    ["scripts/fetch.mjs", "https://github.com/shycodelix/clipfarm.git"],
    ["scripts/relock.mjs", 'workflow: "avante-relock.yml"'],
  ];
  for (const [path, text] of forms) {
    const faults = findRepoPointers({ [path]: text });
    assert.equal(faults.length, 1, `${path} must fail the sunset check`);
    assert.match(faults[0], /points at the clipfarm repo/);
  }
  assert.deepEqual(findRepoPointers({ "scripts/video.mjs": 'tool: "clipfarm", action: "edit"' }), []);
});

test("provenance files may keep the old repo URL for licence and vendor history", () => {
  const files = {
    "vendor/clipfarm/README.md": "https://github.com/shycodelix/clipfarm",
    "registry/clipfarm-vendor.json": '{"repo":"https://github.com/shycodelix/clipfarm"}',
    "licenses.json": '{"source":"https://github.com/shycodelix/clipfarm"}',
    "THIRD_PARTY_NOTICES.md": "https://github.com/shycodelix/clipfarm",
    "docs/video-editing.md": "the complete `shycodelix/clipfarm` repository",
  };
  assert.deepEqual(findRepoPointers(files), []);
});

test("sync and publish lists cannot name clipfarm, and retired workflows stay gone", () => {
  assert.ok(findSyncListEntries({ "scripts/sync-avante.mjs": 'repo: "shycodelix/clipfarm"' }).length > 0);
  assert.ok(findSyncListEntries({ "scripts/sync-skills.mjs": '["shycodelix-site", "clipfarm"]' }).length > 0);
  assert.ok(
    findSyncListEntries({ ".github/workflows/vendor-clipfarm.yml": "name: vendor-clipfarm" }).some((fault) =>
      /retired clipfarm workflow/.test(fault),
    ),
  );
  assert.ok(
    findSyncListEntries({ ".github/workflows/publish-absorb-clipfarm.yml": "name: publish-absorb-clipfarm" }).some((fault) =>
      /retired clipfarm workflow/.test(fault),
    ),
  );
  assert.deepEqual(findSyncListEntries({ "scripts/sync-avante.mjs": "sync the site and esports" }), []);
});

test("the vendor tool cannot clone or fetch the clipfarm repo again", () => {
  assert.ok(findVendorFetches({ "scripts/vendor-clipfarm.mjs": "node vendor.mjs --clone" }).length > 0);
  assert.ok(findVendorFetches({ "scripts/vendor-clipfarm.mjs": 'run(["remote", "add", "origin", repo])' }).length > 0);
  assert.ok(findVendorFetches({ "scripts/vendor-clipfarm.mjs": "function cloneAt(repo) {}" }).length > 0);
  assert.deepEqual(findVendorFetches({ "scripts/vendor-clipfarm.mjs": "verifyVendor();" }), []);
});

test("the real checkout passes the sunset check and the vendored copy is whole", () => {
  const result = checkSunset({ tools: false });
  assert.equal(result.ok, true, result.faults.join("\n"));
  assert.deepEqual(result.faults, []);
});

test("clipfarm resolves to a build inside Avante Engine, with CLIPFARM_BIN as the only override", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-clipfarm-sunset-"));
  try {
    const release = join(root, "vendor", "clipfarm", "target", "release", process.platform === "win32" ? "clipfarm.exe" : "clipfarm");
    mkdirSync(join(release, ".."), { recursive: true });
    writeFileSync(release, "#!/bin/sh\n");
    assert.equal(resolveClipfarmBinary({ root, env: {} }), release, "the vendored build is used by default");
    assert.equal(
      resolveClipfarmBinary({ root, env: { CLIPFARM_BIN: "/custom/local/clipfarm" } }),
      "/custom/local/clipfarm",
      "CLIPFARM_BIN overrides the vendored path",
    );
    const tools = localTools({ root, env: {} });
    assert.equal(tools.clipfarm.path, release);
    assert.equal(tools.clipfarm.present, true);
    assert.equal(tools.clipfarm.source, "vendor/clipfarm");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
