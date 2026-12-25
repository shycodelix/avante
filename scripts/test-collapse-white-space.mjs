#!/usr/bin/env node
/* R-432 (pass 47): the vendored collapse-white-space MIT part backs feeds.js oneLine.
   The adapter keeps the hand-written JS whitespace behavior: collapse \s+ to one
   space and trim the ends. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collapseWhitespace } from "../packages/avante-engine-sdk/src/collapse-white-space.js";
import { summarizeFeed } from "../packages/avante-engine-sdk/src/feeds.js";
import { collapseWhiteSpace } from "../vendor/collapse-white-space/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

test("R-432 absorb: collapse-white-space is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "collapse-white-space");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/wooorm/collapse-white-space");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "728911c098ddc70e6500cbdded13899e419c2f1f");
  assert.equal(entry.version, "2.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "63cb98b3f6abfb3c3592c16f88253c1bdc834087bf52671e8ce5609e4eb693cf");
  assert.equal(entry.folder, "vendor/collapse-white-space");
  assert.ok(existsSync(join(root, "vendor", "collapse-white-space", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "collapse-white-space", "test.js")));
  assert.ok(existsSync(join(root, "vendor", "collapse-white-space", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "collapse-white-space", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "collapse-white-space", "package.json"));
  assert.equal(pkg.name, "collapse-white-space");
  assert.equal(pkg.version, "2.1.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  const provenance = read("vendor", "collapse-white-space", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /728911c098ddc70e6500cbdded13899e419c2f1f/);
  assert.match(provenance, /63cb98b3f6abfb3c3592c16f88253c1bdc834087bf52671e8ce5609e4eb693cf/);
});

test("R-432 property: the adapter matches the old hand-written whitespace collapse", () => {
  const rng = seeded(47);
  const alphabet = ["a", "b", "c", " ", "\t", "\n", "\r", "\u00a0", "\u2003", "é", "😀", "-"];
  for (let i = 0; i < 240; i += 1) {
    const length = Math.floor(rng() * 60);
    let text = "";
    for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
    const expected = String(text ?? "").replace(/\s+/g, " ").trim();
    assert.equal(collapseWhitespace(text), expected, `seed 47 sample ${i}`);
    assert.equal(collapseWhitespace(text), collapseWhiteSpace(text, { trim: true }));
  }
  assert.equal(collapseWhitespace("  a \n\t b  "), "a b");
  assert.equal(collapseWhitespace(undefined), "");
});

test("R-432 call site: feeds.js oneLine uses the adapter and normalizes real feed text", () => {
  const source = read("packages", "avante-engine-sdk", "src", "feeds.js");
  assert.match(source, /import \{ collapseWhitespace \} from "\.\/collapse-white-space\.js";/);
  assert.match(source, /const oneLine = \(text\) => collapseWhitespace\(text\);/);
  assert.doesNotMatch(source, /const oneLine = \(text\) => String\(text \?\? ""\)\.replace/);
  assert.equal(summarizeFeed("  hello \n\t world   again  "), "hello world again");
});
