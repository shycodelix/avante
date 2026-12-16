// R-013 #35: generated type docs stay in step and every package has a runnable demo.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

test("docs/API-TYPES.md matches the shipped .d.ts tree", () => {
  const res = spawnSync(process.execPath, ["scripts/api-types-doc.mjs", "--check"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const doc = readFileSync("docs/API-TYPES.md", "utf8");
  assert.ok((doc.match(/^- `/gm) || []).length >= 500);
});

test("every package with a package.json has a demo and all demos run", async () => {
  const packages = readdirSync("packages").filter((p) => existsSync(`packages/${p}/package.json`)).sort();
  for (const p of packages) assert.ok(existsSync(`scripts/demos/${p}.mjs`), `demo for ${p}`);
  const demos = readdirSync("scripts/demos").filter((f) => f.endsWith(".mjs")).sort();
  assert.equal(demos.length, packages.length);
  for (const file of demos) {
    const { default: run } = await import(`./demos/${file}`);
    const out = await run();
    assert.equal(typeof out, "string", file);
    assert.ok(out.length > 10, file + " prints something");
  }
  const res = spawnSync(process.execPath, ["scripts/run-demos.mjs"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout.trim().split("\n").length, demos.length);
});
