#!/usr/bin/env node
/* R-404 guard slice: the normal check:avante gate must execute the shared
   datasource validator, not only check that a filename string appears. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function disposable() {
  const dir = mkdtempSync(path.join(tmpdir(), "avante-dsgate-"));
  for (const entry of readdirSync(REPO)) {
    if (entry === ".git" || entry === "node_modules") continue;
    if (entry === "scripts" || entry === "packages") cpSync(path.join(REPO, entry), path.join(dir, entry), { recursive: true });
    else symlinkSync(path.join(REPO, entry), path.join(dir, entry));
  }
  return dir;
}

function run(dir, script, args = []) {
  return spawnSync(process.execPath, [path.join(dir, script), ...args], { cwd: dir, encoding: "utf8", timeout: 30_000 });
}

test("R-404: normal check:avante fails on missing feed package.json and passes valid baseline", () => {
  const dir = disposable();
  try {
    const baseline = run(dir, "scripts/check-avante.mjs");
    assert.equal(baseline.status, 0, baseline.stderr + baseline.stdout);
    rmSync(path.join(dir, "packages/feed/package.json"));
    const missing = run(dir, "scripts/check-avante.mjs");
    assert.notEqual(missing.status, 0, "missing feed/package.json is not a false green");
    assert.match(missing.stderr, /feed: package\.json missing/);
    assert.match(missing.stderr, /datasource gate/i);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("R-404: normal check:avante catches a broken datasource export and focused CLI agrees", () => {
  const dir = disposable();
  try {
    const file = path.join(dir, "packages/datasource/index.js");
    writeFileSync(file, readFileSync(file, "utf8").replace("export function hasRenderableRows", "function hiddenHasRenderableRows"));
    const normal = run(dir, "scripts/check-avante.mjs");
    assert.notEqual(normal.status, 0, "broken datasource export is not a false green");
    assert.match(normal.stderr, /datasource: hasRenderableRows missing/);
    const focused = run(dir, "scripts/check-datasources.mjs");
    assert.notEqual(focused.status, 0);
    assert.match(focused.stderr, /datasource: hasRenderableRows missing/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("R-404: focused check-datasources validates wiring by an executed call, not a comment", async () => {
  const dir = disposable();
  try {
    const checkPath = path.join(dir, "scripts/check-avante.mjs");
    const original = readFileSync(checkPath, "utf8");
    const source = original
      .replace(/import\s*\{[^}]*validateDatasources[^}]*\}\s*from\s*["'][^"']*datasource-gate\.mjs["'];?/, "")
      .replace(/await\s+validateDatasources\s*\([^)]*\)/g, "null");
    writeFileSync(checkPath, `// check-datasources validateDatasources check-datasources.mjs\n${source}`);
    const focused = run(dir, "scripts/check-datasources.mjs");
    assert.notEqual(focused.status, 0, "comment-only wiring is refused");
    assert.match(focused.stderr, /check-avante.*validateDatasources|does not call validateDatasources/i);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
