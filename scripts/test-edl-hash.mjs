#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-585: EDL plan hashing uses the vendored fast-json-stable-stringify adapter.

   Pins two things:
   - edl.js imports the existing MIT adapter and keeps no local stableStringify;
   - the non-JSON rule matches the vendored library: undefined inside an array
     becomes null (valid JSON), top-level undefined stays undefined, and an
     object key whose value is undefined is dropped.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const EDL = new URL("../packages/avante-engine-sdk/src/edl.js", import.meta.url);
const ADAPTER = new URL("../packages/avante-engine-sdk/src/fast-json-stable-stringify.js", import.meta.url);
const { stableStringify } = await import(ADAPTER);
const { diffPlans, createEdlHistory } = await import(EDL);

test("R-585 edl.js imports the vendored adapter and defines no local stableStringify", () => {
  const source = readFileSync(EDL, "utf8");
  assert.match(source, /import \{ stableStringify \} from "\.\/fast-json-stable-stringify\.js";/);
  assert.doesNotMatch(source, /function stableStringify\(/);
  assert.doesNotMatch(source, /const stableStringify\s*=/);
  assert.equal((source.match(/fast-json-stable-stringify\.js/g) ?? []).length, 1);
});

test("R-585 non-JSON rule: array undefined is null, top-level undefined stays undefined, undefined keys drop", () => {
  assert.equal(stableStringify([undefined]), "[null]");
  assert.equal(stableStringify({ a: [undefined, 1, undefined] }), '{"a":[null,1,null]}');
  assert.equal(stableStringify(undefined), undefined);
  assert.equal(stableStringify({ b: undefined, a: 1 }), '{"a":1}');
  assert.equal(JSON.parse(stableStringify([undefined])).length, 1);
});

test("R-585 JSON plan diffs and history match the adapter's stable key order", () => {
  const before = { schema: "edit-plan-v1", shots: [{ startS: 0, endS: 2, z: 1, a: 2 }], title: "x" };
  const after = { schema: "edit-plan-v1", shots: [{ startS: 0, endS: 3, z: 1, a: 2 }], title: "x" };
  const diff = diffPlans(before, after);
  assert.equal(diff.hasChanges, true);
  assert.equal(diff.ok, true);
  assert.ok(diff.lines.length > 0);
  const history = createEdlHistory({ initial: before });
  const edited = history.edit("trim", (draft) => { draft.shots[0].endS = 3; });
  assert.equal(edited.changed, true);
  assert.deepEqual(history.undo().plan, before);
  assert.deepEqual(history.redo().plan, after);
});
