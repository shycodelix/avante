#!/usr/bin/env node
/* R-451 (pass 56): the vendored MIT is-url-superb part backs image.js planImageEdit. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isHttpUrl } from "../packages/avante-engine-sdk/src/is-url-superb.js";
import { planImageEdit, assertLanes } from "../packages/avante-engine-sdk/src/image.js";
import isUrlSuperbBase from "../vendor/is-url-superb/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-451 absorb: is-url-superb is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "is-url-superb");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-url-superb");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "9a3d124e5513af792aa46174bf7ab17fcc10b91e");
  assert.equal(entry.version, "6.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/is-url-superb");
  assert.equal(entry.count, 14);
  assert.ok(existsSync(join(root, "vendor", "is-url-superb", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "is-url-superb", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "is-url-superb", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "is-url-superb", "package.json"));
  assert.equal(pkg.name, "is-url-superb");
  assert.equal(pkg.version, "6.1.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "is-url-superb", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /9a3d124e5513af792aa46174bf7ab17fcc10b91e/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((x) => x.id === "is-url-superb" && x.licence === "MIT"));
});

test("R-451 property: only well-formed absolute http(s) URLs are links", () => {
  const accepted = [
    "https://shop.example/a.png",
    "http://127.0.0.1:7860/sd",
    "HTTPS://EXAMPLE.COM/a.png",
    "  https://x/y.png  ",
  ];
  for (const value of accepted) {
    assert.equal(isHttpUrl(value), true, `${JSON.stringify(value)} is a valid http(s) link`);
    assert.equal(isUrlSuperbBase(value.trim()), true, "the vendor base agrees on valid http(s) URLs");
  }
  const refused = [
    "http://", "https://", "https:// a", "ftp://example.com/a.png",
    "mailto:andy@example.com", "javascript:alert(1)", "/home/andy/pic.png", "pic.jpg", "", "   ",
  ];
  for (const value of refused) {
    assert.equal(isHttpUrl(value), false, `${JSON.stringify(value)} is not an http(s) link`);
  }
  for (const value of [null, undefined, 0, 42, true, {}]) {
    assert.equal(isHttpUrl(value), false, "non-string values are not links and never throw");
  }
  assert.equal(isHttpUrl(["https://x/y.png"]), true, "a one-item array stringifies like the old String(source)");
});

test("R-451 bug fix: image.js accepts the adapter and does not call malformed http text a link", () => {
  const source = read("packages", "avante-engine-sdk", "src", "image.js");
  assert.match(source, /import \{ isHttpUrl \} from "\.\/is-url-superb\.js";/);
  assert.doesNotMatch(source, /const isLink = \/\^https\?:\\\/\\\/\/i\.test\(from\)/);
  const doc = assertLanes(JSON.parse(read("registry", "image-lanes.json")));
  const lane = doc.lanes.find((l) => l.type === "local");
  const env = { [lane.endpointEnv]: "http://127.0.0.1:7860" };
  const valid = planImageEdit({ source: "https://shop.example/a.png", prompt: "p", doc, env });
  assert.equal(valid.ok, true);
  assert.equal(valid.request.sourceKind, "link");
  for (const bad of ["http://", "https://"]) {
    const plan = planImageEdit({ source: bad, prompt: "p", doc, env });
    assert.equal(plan.ok, true);
    assert.equal(plan.request.sourceKind, "file", `${JSON.stringify(bad)} must not be accepted as a link`);
  }
  const file = planImageEdit({ source: "/home/andy/pic.png", prompt: "p", doc, env });
  assert.equal(file.request.sourceKind, "file");
});
