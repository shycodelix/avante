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
    // The existing vendor diffLines oracle is valid for ordinary LF/CRLF only.
    const crlfBefore = before.replaceAll("\n", "\r\n");
    const crlfAfter = after.replaceAll("\n", "\r\n");
    const crlf = diffCard({ path: "ordinary-crlf.txt", before: crlfBefore, after: crlfAfter });
    assert.deepEqual({ additions: crlf.additions, deletions: crlf.deletions }, diffCounts(crlfBefore, crlfAfter));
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

/** Independent LF-delimited hunk oracle: context/deletions must name the old
 * source lines and context/additions the new source lines, without normalizing
 * CRLF, lone CR or Unicode separators. EOF markers are not countable lines. */
function assertMixedHunks(before, after, message = "") {
  const path = "mixed.txt";
  const card = diffCard({ path, before, after });
  const rawLines = (text) => text === "" ? [] : text.split("\n").slice(0, text.endsWith("\n") ? -1 : undefined);
  const oldLines = rawLines(before);
  const newLines = rawLines(after);
  let additions = 0;
  let deletions = 0;
  let hunk;
  const finish = () => {
    if (!hunk) return;
    assert.equal(hunk.old.length, hunk.oldCount, message);
    assert.equal(hunk.new.length, hunk.newCount, message);
    assert.deepEqual(hunk.old, oldLines.slice(hunk.oldStart - 1, hunk.oldStart - 1 + hunk.oldCount), message);
    assert.deepEqual(hunk.new, newLines.slice(hunk.newStart - 1, hunk.newStart - 1 + hunk.newCount), message);
  };
  for (const line of card.patch ? card.patch.split("\n") : []) {
    if (line.startsWith("@@")) {
      finish();
      const header = /^@@ -(\d+),(\d+) \+(\d+),(\d+) @@$/.exec(line);
      assert.ok(header, message);
      hunk = {
        oldStart: Number(header[1]), oldCount: Number(header[2]), old: [],
        newStart: Number(header[3]), newCount: Number(header[4]), new: [],
      };
    } else if (line !== "\\ No newline at end of file") {
      assert.ok(hunk && [" ", "-", "+"].includes(line[0]), message);
      if (line[0] !== "+") hunk.old.push(line.slice(1));
      if (line[0] !== "-") hunk.new.push(line.slice(1));
      if (line[0] === "+") additions++;
      if (line[0] === "-") deletions++;
    }
  }
  finish();
  assert.equal(card.patch, patchHunks(path, before, after), message);
  assert.equal(card.patch === "", before === after, message);
  assert.deepEqual({ additions: card.additions, deletions: card.deletions }, { additions, deletions }, message);
  assert.equal(card.summary, "+" + additions + " −" + deletions, message);

  const diff = lineDiff(before, after);
  assert.deepEqual({ additions: diff.additions, deletions: diff.deletions }, { additions, deletions }, message);
  assert.equal(diff.chunks.filter((chunk) => !chunk.added).map((chunk) => chunk.value).join(""), before, message);
  assert.equal(diff.chunks.filter((chunk) => !chunk.removed).map((chunk) => chunk.value).join(""), after, message);
  return { additions, deletions };
}

test("R-509 diffCard uses the actual unified-hunk boundaries for CR, LS, PS and LF", () => {
  for (const [before, after, additions, deletions] of [
    ["b", "a\rb", 1, 1],
    ["b", "a\u2028b", 1, 1],
    ["b", "a\u2029b", 1, 1],
    ["a\nb", "a\rb", 1, 2],
    ["a\rb", "a\nb", 2, 1],
    ["a\n", "a\r", 1, 1],
    ["a\r\n", "a\n", 1, 1],
    ["a\r\nb\r\n", "a\r\nb\r\nc", 1, 0],
    ["a\nb\n", "a\nb", 1, 1],
    ["a\n", "a\n\n", 1, 0],
    ["", "\r", 1, 0],
    ["\u2028", "", 0, 1],
    ["", "", 0, 0],
    ["a\r\nb\rc\u2028d\u2029", "a\r\nb\rc\u2028d\u2029", 0, 0],
  ]) {
    assert.deepEqual(assertMixedHunks(before, after, JSON.stringify([before, after])), { additions, deletions });
  }
});

test("R-509 property: 4000 seeded mixed-separator edits match the hunk signs, headers and raw lines", () => {
  let seed = 0x5eed509;
  const pick = (values) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 0x100000000 * values.length)];
  };
  const separators = ["\n", "\r\n", "\r", "\u2028", "\u2029"];
  const words = ["alpha", "beta", "alpha", "", "café 😀", "+text", "-text", "@@ literal"];
  const lengths = Array.from({ length: 20 }, (_, index) => index);
  const sample = () => {
    let text = pick(words);
    const length = pick(lengths);
    for (let i = 0; i < length; i++) text += pick(separators) + pick(words);
    return text + pick(["", ...separators]);
  };
  for (let round = 0; round < 4000; round++) {
    let before = sample();
    let after = before;
    switch (round % 8) {
      case 0: after = sample(); break;
      case 1: before = ""; break;
      case 2: after = ""; break;
      case 3: after = before + pick(separators) + sample(); break;
      case 4: after = sample() + pick(separators) + before; break;
      case 5: {
        const chars = Array.from(before);
        const start = pick(Array.from({ length: chars.length + 1 }, (_, i) => i));
        chars.splice(start, pick([0, 1, 2, 3]), pick(separators) + pick(words));
        after = chars.join("");
        break;
      }
      case 6: after = before.split("\n").reverse().join("\n"); break;
      // Case 7 deliberately exercises identity.
    }
    assertMixedHunks(before, after, "round " + round + ": " + JSON.stringify([before, after]));
  }
  const context = Array.from({ length: 12 }, (_, i) => "context " + i + "\n").join("");
  assert.deepEqual(assertMixedHunks("first\r\n" + context + "last\u2028", "new\n" + context + "changed\u2029"), { additions: 2, deletions: 2 });
});

test("R-509 explicit patch override and secret scrubbing still use before/after counts", () => {
  const secret = "sk-abcdefghijklmnop";
  const before = "b";
  const after = "a\rb";
  const explicit = diffCard({ path: "explicit.txt", before, after, patch: "  @@ -1,2 +1,1 @@\n-old\n-older\n+" + secret + "\n  " });
  assert.equal(explicit.summary, "+1 −1");
  assert.equal(explicit.patch, "@@ -1,2 +1,1 @@\n-old\n-older\n+[redacted]");
  const generated = diffCard({ path: "secret.txt", before, after: "a\u2028" + secret });
  assert.equal(generated.summary, "+1 −1");
  assert.ok(!generated.patch.includes(secret));
  assert.match(generated.patch, /\[redacted\]/);
});
