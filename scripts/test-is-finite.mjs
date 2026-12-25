#!/usr/bin/env node
/* R-443 (pass 53): the vendored MIT is-finite part backs ai-cli.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isFiniteNumber } from "../packages/avante-engine-sdk/src/is-finite.js";
import { validateArgs, cliName } from "../packages/avante-engine-sdk/src/ai-cli.js";
import isFiniteBase from "../vendor/is-finite/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-443 absorb: is-finite is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "is-finite");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-finite");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "d92db5c0751a5050788ce33ab5637e3a8252048d");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0");
  assert.equal(entry.folder, "vendor/is-finite");
  assert.equal(entry.count, 13);
  assert.ok(existsSync(join(root, "vendor", "is-finite", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "is-finite", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "is-finite", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "is-finite", "package.json"));
  assert.equal(pkg.name, "is-finite");
  assert.equal(pkg.version, "1.1.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "is-finite", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /d92db5c0751a5050788ce33ab5637e3a8252048d/);
  assert.match(provenance, /48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0/);
});

test("R-443 property: isFiniteNumber matches the vendor and Number.isFinite", () => {
  const values = [0, -0, 1, -1, 1.5, 1e300, Number.MAX_VALUE, Number.MIN_VALUE, NaN, Infinity, -Infinity, "2", "", null, undefined, true, {}, [], 2n];
  for (const value of values) {
    assert.equal(isFiniteNumber(value), isFiniteBase(value));
    assert.equal(isFiniteNumber(value), Number.isFinite(value));
  }
});

test("R-443 call site: ai-cli.js uses the adapter with no hand-written finite helper", () => {
  const source = read("packages", "avante-engine-sdk", "src", "ai-cli.js");
  assert.match(source, /import \{ isFiniteNumber \} from "\.\/is-finite\.js";/);
  assert.match(source, /const positive = \(value\) => isFiniteNumber\(value\) && value > 0;/);
  assert.doesNotMatch(source, /const finite = \(value\) => typeof value === "number" && Number\.isFinite\(value\)/);
  assert.equal(cliName("engine.sens"), "sens");
  assert.deepEqual(validateArgs("engine.sens", { sens: 0.382 }), { ok: true, args: { from: "valorant", to: "cs2", sens: 0.382, dpi: 1600 } });
  for (const bad of [Number.NaN, Infinity, -Infinity, "not-a-number", ""]) {
    const result = validateArgs("engine.sens", { sens: bad });
    assert.equal(result.ok, false, `rejects ${String(bad)}`);
    assert.match(result.errors[0], /takes a number/);
  }
});
