#!/usr/bin/env node
/* Pass 32 (R-786/R-787): absorbed nanoid and jsdiff call sites with fail-before/pass-after property tests. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { handleVideoRequest } from "../packages/avante-engine-sdk/src/video-edit.js";
import { newId } from "../packages/avante-engine-sdk/src/nanoid.js";

const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

function oldDraftIdFor(request) {
  const raw = `${request.requestedKind || "clip"}|${request.referenceOnly ? request.reference || "" : request.source || ""}|${request.instruction || ""}`;
  let hash = 2166136261;
  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `draft-${hash.toString(36)}`;
}

function oldDiffRows(before, after) {
  const a = String(before ?? "").split("\n");
  const b = String(after ?? "").split("\n");
  const rows = [];
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      rows.push({ kind: "same", text: a[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({ kind: "del", text: a[i] });
      i += 1;
    } else {
      rows.push({ kind: "add", text: b[j] });
      j += 1;
    }
  }
  while (i < a.length) rows.push({ kind: "del", text: a[i++] });
  while (j < b.length) rows.push({ kind: "add", text: b[j++] });
  return rows;
}

test("R-786 call site nanoid: draft IDs are fresh URL-safe IDs and do not repeat for identical drafts", async () => {
  const request = { text: "Make me a clip, only a draft, no export", attachments: ["fixture.mp4"] };
  const queue = { entries: 0, runs: 0, enqueue() { this.entries += 1; }, async run() { this.runs += 1; }, list() { return []; }, get() { return null; }, cancel() { return { ok: false, job: null, line: "" }; }, status() { return ""; } };
  const first = await handleVideoRequest(request, { queue });
  const second = await handleVideoRequest(request, { queue });
  assert.match(first.draftId, /^draft-[A-Za-z0-9_-]{21}$/);
  assert.match(second.draftId, /^draft-[A-Za-z0-9_-]{21}$/);
  assert.notEqual(first.draftId, oldDraftIdFor({ requestedKind: "clip", source: "fixture.mp4", instruction: request.text }), "the old deterministic hash is not the new ID");
  assert.notEqual(first.draftId, second.draftId, "identical requests get different IDs");
  assert.equal(queue.entries, 0);
  assert.equal(queue.runs, 0);

  const rng = seeded(7861);
  const ids = new Set();
  for (let i = 0; i < 400; i += 1) {
    const result = await handleVideoRequest({
      text: "draft only",
      attachments: [`fixture-${Math.floor(rng() * 1e9)}.mp4`],
      ...(i % 3 === 0 ? { instruction: `edit ${i}` } : {}),
    }, { queue });
    assert.match(result.draftId, /^draft-[A-Za-z0-9_-]{21}$/, "seeded draft ID " + i);
    ids.add(result.draftId);
  }
  assert.equal(ids.size, 400, "400 seeded draft IDs are unique");
  assert.match(newId(), /^[A-Za-z0-9_-]{21}$/);
});

test("R-787 call site jsdiff: site diffRows uses the vendored adapter and keeps row kinds, text and a trailing newline", () => {
  const site = new URL("../.consumers/shycodelix-site/public/tools/engines.js", import.meta.url);
  const script = `
    import { diffRows } from ${JSON.stringify(site.href)};
    const before = "one\\ntwo\\nthree";
    const after = "one\\nTWO\\nthree";
    console.log(JSON.stringify(diffRows(before, after)));
    console.log(JSON.stringify(diffRows("", "a\\n")));
    console.log(JSON.stringify(diffRows("a", "a\\nb")));
  `;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" }).trim().split("\n").map((line) => JSON.parse(line));
  const [changed, emptyToLine, appendLine] = out;
  assert.deepEqual(changed.map((row) => row.kind), ["same", "del", "add", "same"]);
  assert.deepEqual(changed.filter((row) => row.kind !== "same").map((row) => row.text), ["two", "TWO"]);
  assert.deepEqual(emptyToLine, [{ kind: "add", text: "a" }]);
  assert.deepEqual(appendLine.map((r) => `${r.kind}:${r.text}`), ["del:a", "add:a", "add:b"]);
  assert.match(execFileSync("grep", ["-n", "jsdiff", site.pathname], { encoding: "utf8" }), /lineDiff/);
  const edgeBefore = "a";
  const edgeAfter = "a\nb";
  const old = oldDiffRows(edgeBefore, edgeAfter);
  assert.deepEqual(old.map((r) => `${r.kind}:${r.text}`), ["same:a", "add:b"], "the old table kept the line on a pure append");
  assert.notDeepEqual(appendLine, old, "jsdiff reports the unchanged line as removed and added on a trailing-newline change");
  assert.equal(appendLine.length, old.length + 1);
  assert.deepEqual(appendLine.map((r) => `${r.kind}:${r.text}`), ["del:a", "add:a", "add:b"]);
});
