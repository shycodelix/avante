#!/usr/bin/env node
/* R-506 (pass 76): whole BSD-3-Clause jsdiff 1.4.0 backs ordered diffCard
   line counts and hunk-only unified patches. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { diffCard } from "../packages/avante-engine-sdk/src/cards.js";
import { lineDiff, patchHunks } from "../packages/avante-engine-sdk/src/jsdiff.js";
import JsDiff from "../vendor/jsdiff/diff.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const diffCounts = (before, after) => {
  let additions = 0;
  let deletions = 0;
  for (const chunk of JsDiff.diffLines(before, after)) {
    const value = String(chunk.value ?? "");
    const lines = value ? value.split("\n").length - (value.endsWith("\n") ? 1 : 0) : 0;
    if (chunk.added) additions += lines;
    else if (chunk.removed) deletions += lines;
  }
  return { additions, deletions };
};

test("R-506 absorb: jsdiff is whole at the pinned BSD-3-Clause commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "jsdiff");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/kpdecker/jsdiff");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "27a750e9116e6ade6303bc24a9be72f6845e00ed");
  assert.equal(entry.version, "1.4.0");
  assert.equal(entry.licence, "BSD-3-Clause");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "cfb53bdc2e2a6e9bc27b0556db7346077fa2c9e0c6ae78bf192cef8e453a2db5");
  assert.equal(entry.folder, "vendor/jsdiff");
  assert.equal(entry.count, 22);
  assert.equal(entry.bytes, 122374);
  assert.equal(Object.keys(entry.files).length, 22);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "jsdiff", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "jsdiff", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /BSD License/);
  assert.match(licenceBytes.toString("utf8"), /Neither the name of Kevin Decker/);
  const pkg = JSON.parse(read("vendor", "jsdiff", "package.json"));
  assert.equal(pkg.name, "diff");
  assert.equal(pkg.version, "1.4.0");
  assert.equal(pkg.licenses[0].type, "BSD");
  assert.deepEqual(pkg.dependencies, {});
  assert.deepEqual(pkg.optionalDependencies, {});
  const provenance = read("vendor", "jsdiff", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /27a750e9116e6ade6303bc24a9be72f6845e00ed/);
  assert.match(provenance, /cfb53bdc2e2a6e9bc27b0556db7346077fa2c9e0c6ae78bf192cef8e453a2db5/);
  assert.match(provenance, /2026-12-26/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "jsdiff");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "BSD-3-Clause");
  assert.deepEqual(licenceEntry.paths, ["vendor/jsdiff/"]);
});

test("R-506 property: ordered reorders and duplicates report real line changes, not multiset zero", () => {
  for (const [before, after, additions, deletions] of [
    ["a\nb", "b\na", 2, 2],
    ["a\na\nb", "a\nb\na", 2, 2],
    ["a\nb", "a\nc\nd", 2, 1],
    ["a\nb\n", "a\nb\nc\n", 1, 0],
    ["a\nb\nc\n", "a\nb\n", 0, 1],
    ["", "a\n", 1, 0],
    ["a\n", "", 0, 1],
  ]) {
    const card = diffCard({ path: "file.txt", before, after });
    assert.equal(card.additions, additions, `${JSON.stringify([before, after])} additions`);
    assert.equal(card.deletions, deletions, `${JSON.stringify([before, after])} deletions`);
    assert.equal(card.summary, `+${additions} −${deletions}`);
    assert.deepEqual(lineDiff(before, after).additions, additions);
    assert.deepEqual(lineDiff(before, after).deletions, deletions);
  }
  const moved = diffCard({ path: "file.txt", before: "a\nb\n", after: "b\na\n" });
  assert.equal(moved.summary, "+1 −1");
  assert.notEqual(moved.patch, "", "a moved line still has a reviewable patch");
});

test("R-506 property: generated edits keep diffCard counts equal to ordered jsdiff, including reorder and duplicates", () => {
  let seed = 0x5eed506;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const alphabet = ["alpha", "beta", "gamma", "alpha", "delta", "line with café 😀", ""];
  for (let round = 0; round < 80; round += 1) {
    const length = 2 + Math.floor(random() * 8);
    const beforeLines = Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]);
    const afterLines = beforeLines.slice();
    const action = round % 4;
    if (action === 0) {
      // Move one line to another index, including across duplicates.
      const from = Math.floor(random() * afterLines.length);
      const [line] = afterLines.splice(from, 1);
      const at = Math.floor(random() * (afterLines.length + 1));
      afterLines.splice(at, 0, line);
    } else if (action === 1) {
      // Reverse a slice so order changes with repeated lines.
      afterLines.reverse();
    } else if (action === 2) {
      afterLines.splice(Math.floor(random() * (afterLines.length + 1)), 0, alphabet[Math.floor(random() * alphabet.length)]);
    } else {
      afterLines.splice(Math.floor(random() * afterLines.length), 1);
    }
    const before = beforeLines.join("\n") + (round % 2 ? "\n" : "");
    const after = afterLines.join("\n") + (round % 3 ? "\n" : "");
    const expected = diffCounts(before, after);
    const card = diffCard({ path: "generated.txt", before, after });
    assert.equal(card.additions, expected.additions, `round ${round} additions`);
    assert.equal(card.deletions, expected.deletions, `round ${round} deletions`);
    assert.equal(lineDiff(before, after).additions, expected.additions);
    assert.equal(lineDiff(before, after).deletions, expected.deletions);
  }
});

test("R-506 property: fallback patch is hunk-only with context and counts that match the diff", () => {
  const before = "a\nb\nc\nd\ne\n";
  const after = "a\nb\nX\nd\ne\n";
  const card = diffCard({ path: "src/app.js", before, after });
  assert.equal(card.additions, 1);
  assert.equal(card.deletions, 1);
  assert.match(card.patch, /^@@ -1,5 \+1,5 @@\n a\n b\n-c\n\+X\n d\n e$/);
  assert.doesNotMatch(card.patch, /^--- |^\+\+\+ /m, "no misleading file headers in the card patch");
  const lines = card.patch.split("\n");
  assert.equal(lines.filter((line) => line.startsWith("+")).length, card.additions);
  assert.equal(lines.filter((line) => line.startsWith("-")).length, card.deletions);
  assert.equal(card.patch, patchHunks("src/app.js", before, after));

  const added = diffCard({ path: "new.txt", before: "", after: "a\nb\n" });
  assert.equal(added.additions, 2);
  assert.equal(added.deletions, 0);
  assert.match(added.patch, /^@@ -1,0 \+1,2 @@\n\+a\n\+b$/);

  const empty = diffCard({ path: "empty.txt", before: "", after: "" });
  assert.equal(empty.summary, "+0 −0");
  assert.equal(empty.patch, "");

  const explicit = diffCard({ path: "explicit.txt", before: "a\nb\n", after: "a\nc\n", patch: "@@ -1,2 +1,2 @@\n-a\n-b\n+c\n" });
  assert.equal(explicit.additions, 1);
  assert.equal(explicit.deletions, 1);
  assert.equal(explicit.patch, "@@ -1,2 +1,2 @@\n-a\n-b\n+c");

  const secret = "sk-abcdefghijklmnop";
  const scrubbed = diffCard({ path: "secret.txt", before: `token=${secret}\n`, after: `token=${secret}\nnext\n` });
  assert.equal(scrubbed.additions, 1);
  assert.equal(scrubbed.deletions, 0);
  assert.equal(scrubbed.patch.includes(secret), false, "secrets never appear in the generated patch");
});
