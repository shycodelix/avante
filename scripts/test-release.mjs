// R-013 #31: releases are versioned and the changelog names the release.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));

test("manifest, root package and SDK package all name 0.4.0", () => {
  const manifest = json("avante.manifest.json");
  assert.equal(manifest.version, "0.4.0");
  assert.equal(manifest.versions.engine, "0.4.0");
  assert.equal(manifest.versions.sdk, "0.4.0");
  assert.equal(json("package.json").version, "0.4.0");
  assert.equal(json("packages/avante-engine-sdk/package.json").version, "0.4.0");
});

test("CHANGELOG.md names the v0.4.0 release and carries notes", () => {
  const text = readFileSync("CHANGELOG.md", "utf8");
  assert.match(text, /^## v0\.4\.0$/m);
  assert.match(text, /^### Features$/m);
  assert.ok((text.match(/^- .+ \([0-9a-f]{7}\)$/gm) || []).length > 20);
});

test("consumer drift fails CI and opens an issue on failure", () => {
  const yml = readFileSync(".github/workflows/engine.yml", "utf8");
  const job = yml.slice(yml.indexOf("  consumer-drift:"));
  assert.match(job, /run: npm run sync:check/);
  assert.match(job, /if: failure\(\)/);
  assert.match(job, /gh issue create/);
});

test("the master changelog step preserves the package version on regeneration", () => {
  const workflow = readFileSync(".github/workflows/engine.yml", "utf8");
  const command = workflow.match(/run: npm run changelog -- --write.*/)[0];
  assert.ok(command.includes('--tag') && command.includes('package.json') && command.includes('.version'), command);
});
