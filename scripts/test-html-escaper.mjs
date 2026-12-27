#!/usr/bin/env node
/* R-556 (pass 77): absorb the whole MIT WebReflection/html-escaper 3.0.3
   repository and replace the hand-written HTML escape map in
   proposal-tools.js with one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildProposal, renderProposalHtml } from "../packages/avante-engine-sdk/src/proposal-tools.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/html-escaper.js").catch(() => null);
const vendor = await import("../vendor/html-escaper/esm/index.js").catch(() => null);
const UPSTREAM_FILES = [
  ".gitignore", ".npmignore", ".travis.yml", "LICENSE.txt", "README.md",
  "cjs/index.js", "cjs/package.json", "esm/index.js", "index.js", "min.js",
  "package.json", "rollup.config.js", "test/index.js", "test/package.json",
];

function oldEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

test("R-556 vendor: html-escaper whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.escape === "function", "html-escaper vendor module imports");
  assert.ok(adapter && typeof adapter.escapeHtmlText === "function", "html-escaper adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "html-escaper");
  assert.ok(entry, "html-escaper is registered");
  assert.equal(entry.repo, "https://github.com/WebReflection/html-escaper");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "c6e2b50d7b6f486afb3ddc92bfcfec89857b75d7");
  assert.equal(entry.version, "3.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.txt");
  assert.equal(entry.licenseSha256, "27d06bbb2eb031be8aa376868a2e1f11b6acba938d4cc8e1234b66b9739c54a3");
  assert.equal(entry.licenseSha256, sha256("vendor/html-escaper/LICENSE.txt"));
  assert.equal(entry.folder, "vendor/html-escaper");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 15);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "html-escaper", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "html-escaper", "package.json"));
  assert.equal(pkg.name, "html-escaper");
  assert.equal(pkg.version, "3.0.3");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `html-escaper has no ${hook} hook`);
  }
  const provenance = read("vendor", "html-escaper", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "html-escaper", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "html-escaper", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "html-escaper" && item.licence === "MIT" && item.paths.includes("vendor/html-escaper/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("html-escaper 3.0.3"));
  assert.ok(read("docs", "absorb-html-escaper.md").includes("vendor/html-escaper"));
});

test("R-556 property: adapter matches the old escape map on 800 seeded strings and raw html-escaper", () => {
  assert.ok(adapter && typeof adapter.escapeHtmlText === "function", "adapter exists");
  const alphabet = ["a", "Z", "0", " ", "&", "<", ">", '"', "'", "-", "é", "😀", "\n", "\t", "&amp;", "&#39;", "</script>"];
  const rng = seeded(556);
  const samples = ["", "&<>\"'", "&amp;", "A & B 'quoted' <tag>", null, undefined, 42, false];
  for (let i = 0; i < 800; i += 1) {
    let text = "";
    const length = Math.floor(rng() * 24);
    for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
    samples.push(text);
  }
  for (const sample of samples) {
    const expected = oldEscape(sample);
    assert.equal(adapter.escapeHtmlText(sample), expected, `adapter ${JSON.stringify(sample)}`);
    assert.equal(vendor.escape(String(sample ?? "")), expected, `vendor ${JSON.stringify(sample)}`);
  }
  assert.equal(adapter.escapeHtmlText("&<>\"'"), "&amp;&lt;&gt;&quot;&#39;");
  assert.equal(adapter.escapeHtmlText(null), "");
  assert.equal(adapter.escapeHtmlText(undefined), "");
});

test("R-556 call site: proposal-tools.js imports the adapter, has no hand-written escape map, and renderProposalHtml escapes every field", () => {
  const source = read("packages", "avante-engine-sdk", "src", "proposal-tools.js");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "html-escaper.js");
  assert.match(source, /import \{ escapeHtmlText as esc \} from "\.\/html-escaper\.js";/);
  assert.doesNotMatch(source, /const esc = \(value\) => String\(value \?\? ""\)\.replace/);
  assert.doesNotMatch(source, /"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"/);
  assert.match(adapterSource, /import \{ escape \} from "\.\.\/\.\.\/\.\.\/vendor\/html-escaper\/esm\/index\.js";/);
  assert.match(adapterSource, /export function escapeHtmlText\(value\)/);

  const snippet = `A & <B> "C" 'D' </script>`;
  const proposal = buildProposal({
    brief: { client: `Client ${snippet}`, goal: `Goal ${snippet}`, budget: 4000 },
    creators: [{
      handle: `@safe`,
      platform: "YouTube",
      followers: 1000,
      recentPosts: [{ title: `Post ${snippet}`, views: 500, likes: 10, comments: 2, date: "2026-12-01" }],
    }],
  });
  const html = renderProposalHtml(proposal);
  assert.ok(html.includes(oldEscape(`Client ${snippet}`)), "client field is escaped with the old mapping");
  assert.ok(html.includes(oldEscape(`Goal ${snippet}`)), "goal field is escaped with the old mapping");
  assert.ok(html.includes(oldEscape(`Post ${snippet}`)), "post title is escaped with the old mapping");
  assert.ok(!html.includes(`Client ${snippet}`), "raw client text never enters the deck");
  assert.ok(!html.includes("</script>"), "raw closing script tag never enters the deck");
});
