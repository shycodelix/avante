import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("./check-avante.mjs", import.meta.url));

function tree() {
  const root = mkdtempSync(join(tmpdir(), "datasource-gate-"));
  for (const pkg of ["datasource", "feed", "esports"]) {
    mkdirSync(join(root, "packages", pkg), { recursive: true });
    writeFileSync(join(root, "packages", pkg, "package.json"), "{\"name\":\"fixture\"}\n");
    writeFileSync(join(root, "packages", pkg, "index.js"), "export {};\n");
  }
  writeFileSync(
    join(root, "packages", "datasource", "index.js"),
    "export function hasRenderableRows() { return true; }\n",
  );
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [CHECK, "--datasources", "--datasource-root", root], {
    encoding: "utf8",
  });
}

test("check-avante fails when a datasource rule is broken", () => {
  const root = tree();
  try {
    const baseline = run(root);
    assert.equal(baseline.status, 0, baseline.stderr);

    rmSync(join(root, "packages", "feed", "package.json"));
    const noManifest = run(root);
    assert.equal(noManifest.status, 1, noManifest.stderr);
    assert.match(noManifest.stderr, /feed: package\.json missing/);

    writeFileSync(join(root, "packages", "feed", "package.json"), "{\"name\":\"fixture\"}\n");
    rmSync(join(root, "packages", "esports", "index.js"));
    const noIndex = run(root);
    assert.equal(noIndex.status, 1, noIndex.stderr);
    assert.match(noIndex.stderr, /esports: index\.js missing/);

    writeFileSync(join(root, "packages", "esports", "index.js"), "export {};\n");
    writeFileSync(
      join(root, "packages", "datasource", "index.js"),
      "export function somethingElse() { return true; }\n",
    );
    const noRows = run(root);
    assert.equal(noRows.status, 1, noRows.stderr);
    assert.match(noRows.stderr, /datasource: hasRenderableRows missing/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
