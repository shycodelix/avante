#!/usr/bin/env node
/* R-504 (pass 75): restore the pre-R502 String coercion before normalizeNewline.
   Buffer, bare Uint8Array and non-string inputs must behave like the old
   String(value ?? "") call at all 14 changed sites, while strings keep LF,
   CRLF and lone CR behavior. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

import { shapeReply, stripNarration } from "../packages/avante-engine-sdk/src/ava-voice.js";
import { ocrImage } from "../packages/avante-engine-sdk/src/ocr.js";
import { appendRule, parseRulesFile, rulesForStatus, rulesSections } from "../packages/avante-engine-sdk/src/rules-file.js";
import { appendSelfLedger, parseImproveQueue, parseSelfLedger } from "../packages/avante-engine-sdk/src/self-improve.js";
import { parseUnknowns } from "../packages/avante-engine-sdk/src/unknowns.js";
import { buildWorkspotPlan, parseWorkspotPlan } from "../packages/avante-engine-sdk/src/workspots.js";
import { parseLedgerRows } from "./check-ledger-append.mjs";
import { checkTracker } from "./check-tracker.mjs";

const root = join(fileURLToPath(new URL("..", import.meta.url)));
const RULES = "# Andrew's rules\r\n\r\n## Rules\r\n- alpha\r\n\r\n## Preferences\r\n- beta\r\n\r\n## Learned rules\r\n- gamma\r\n";
const LEDGER_ROWS = '{"op":"landed","r":"R-1","sha":"abc1234"}\r\n{"op":"asked","r":"R-2"}\r\n';
const QUEUE_ROWS = '{"op":"queue","id":"q-0001","title":"one"}\r\n{"op":"done","id":"q-0001"}\r\n';
const UNKNOWN = "- first item\r\ncontinued\r\n- [x] closed item — closed 2026-12-26: measured proof\r\n";
const PLAN = buildWorkspotPlan({
  goal: "ship the card",
  created: "2026-12-26T00:00:00+08:00",
  pieces: [{ id: "p1", title: "write it", workspot: "ava", where: "packages/avante-engine-sdk/src/cards.js" }],
});
const TRACKER =
  "| Item ID | Item | Repo | Target files | Status | Verification Proof | Needs |\n" +
  "|---|---|---|---|---|---|---|\n" +
  "| R-900 | thing | shycodelix/avante | `x.js` | `[ ]` | — | — |\n";

// Old behavior: String(value ?? "") (OCR used String(result.stdout || "")).
const coerced = (value) => String(value ?? "");
const outcome = (fn, value) => {
  try {
    return { ok: true, value: fn(value) };
  } catch (error) {
    return { ok: false, message: error.message };
  }
};
const variants = (text) => [text, text.replace(/\n/g, "\r\n"), text.replace(/\n/g, "\r")];

const CALLS = [
  ["stripNarration", (value) => stripNarration(value), "Result is ready.\nNext line with café 😀.\n"],
  ["shapeReply", (value) => shapeReply(value), "Certainly! This is the fix.\n"],
  ["ocrImage", null, null],
  ["rulesSections", (value) => rulesSections(value), RULES],
  ["parseRulesFile", (value) => parseRulesFile(value), RULES],
  ["rulesForStatus", (value) => rulesForStatus(value), RULES],
  ["appendRule", (value) => appendRule(value, { rule: "prefer one line", day: "2026-12-26" }), RULES],
  ["parseSelfLedger", (value) => parseSelfLedger(value), LEDGER_ROWS],
  ["appendSelfLedger", (value) => appendSelfLedger(value, { op: "landed", r: "R-3", id: "x" }), LEDGER_ROWS],
  ["parseImproveQueue", (value) => parseImproveQueue(value), QUEUE_ROWS],
  ["parseUnknowns", (value) => parseUnknowns(value), UNKNOWN],
  ["parseWorkspotPlan", (value) => parseWorkspotPlan(value), PLAN],
  ["parseLedgerRows", (value) => parseLedgerRows(value), TRACKER],
  ["checkTracker", (value) => checkTracker(value), TRACKER],
];

test("R-504 property: all 14 text call sites match the old String coercion for byte, nullish and number inputs", () => {
  for (const [name, call, fixture] of CALLS) {
    if (!call) continue;
    for (const sample of variants(fixture)) {
      const values = [sample, Buffer.from(sample, "utf8"), Uint8Array.from(Buffer.from(sample, "utf8")), null, undefined, 42];
      for (const value of values) {
        const expected = outcome(call, coerced(value));
        const actual = outcome(call, value);
        assert.deepEqual(actual, expected, `${name} must coerce ${value?.constructor?.name || JSON.stringify(value)} like String(value ?? "")`);
        if (expected.ok) {
          assert.equal(actual.ok, true);
          assert.deepEqual(actual.value, expected.value, `${name} result for ${value?.constructor?.name || JSON.stringify(value)}`);
        }
      }
    }
  }
});

test("R-504 property: OCR injected stdout Buffer/Uint8Array matches String(result.stdout || '')", () => {
  const texts = ["NIGHT OWL\r\nSTILL OPEN\r\n", "one\ntwo\n", "lone\rcr\r\nend", "café 😀\r\n", ""];
  for (const sample of texts) {
    for (const value of [sample, Buffer.from(sample, "utf8"), Uint8Array.from(Buffer.from(sample, "utf8")), null, undefined, 0, 42]) {
      const expected = outcome((stdout) => ocrImage({ path: "image.png", spawn: () => ({ status: 0, stdout }) }), String(value || ""));
      const actual = outcome((stdout) => ocrImage({ path: "image.png", spawn: () => ({ status: 0, stdout }) }), value);
      assert.deepEqual(actual, expected, `ocrImage stdout ${value?.constructor?.name || JSON.stringify(value)}`);
    }
  }
});

test("R-504 invariant: string LF/CRLF/lone-CR behavior is retained and Buffer CRLF matches string CRLF", () => {
  assert.equal(parseUnknowns(UNKNOWN)[0].text, "first item continued");
  assert.equal(parseUnknowns(Buffer.from(UNKNOWN))[0].text, "first item continued");
  assert.equal(rulesForStatus("a\r\nb\rc"), "a\nb\rc");
  assert.equal(rulesForStatus(Buffer.from("a\r\nb\rc")), "a\nb\rc");
  assert.equal(stripNarration("Result is ready.\r\nNext line."), "Result is ready.\nNext line.");
  assert.equal(shapeReply(Buffer.from("Certainly! This is the fix.\r\n"), { prompt: "what changed?" }), "this is the fix.");
  assert.equal(parseRulesFile(Buffer.from(RULES)).count, 3);
  assert.equal(parseRulesFile(Buffer.from(RULES)).learned.length, 1);
  assert.equal(parseSelfLedger(Buffer.from(LEDGER_ROWS)).length, 2);
  assert.equal(parseImproveQueue(Buffer.from(QUEUE_ROWS)).length, 2);
  assert.deepEqual(parseWorkspotPlan(Buffer.from(PLAN)).pieces.map((piece) => piece.id), ["p1"]);
  assert.deepEqual(parseLedgerRows(Buffer.from(TRACKER)), parseLedgerRows(TRACKER));
  assert.deepEqual(checkTracker(Buffer.from(TRACKER)), checkTracker(TRACKER));
  assert.deepEqual(ocrImage({ path: "x.png", spawn: () => ({ status: 0, stdout: Buffer.from("NIGHT OWL\r\nSTILL OPEN\r\n") }) }), {
    ok: true,
    text: "NIGHT OWL\nSTILL OPEN",
  });
  const appended = appendSelfLedger(Buffer.from(LEDGER_ROWS), { op: "landed", r: "R-3", id: "x" });
  assert.equal(parseSelfLedger(appended).length, 3, "append keeps the existing rows instead of resetting a Buffer ledger");
  assert.equal(appendRule(Buffer.from(RULES), { rule: "prefer one line", day: "2026-12-26" }).added, true);
});

test("R-504 source invariant: the 14 changed call sites wrap String before normalizeNewline", () => {
  const files = [
    "packages/avante-engine-sdk/src/ava-voice.js",
    "packages/avante-engine-sdk/src/ocr.js",
    "packages/avante-engine-sdk/src/rules-file.js",
    "packages/avante-engine-sdk/src/self-improve.js",
    "packages/avante-engine-sdk/src/unknowns.js",
    "packages/avante-engine-sdk/src/workspots.js",
    "scripts/check-ledger-append.mjs",
    "scripts/check-tracker.mjs",
  ];
  let sites = 0;
  for (const file of files) {
    const source = readFileSync(join(root, file), "utf8");
    const calls = [...source.matchAll(/normalizeNewline\(([^\n]*)/g)];
    assert.ok(calls.length > 0, `${file} still uses normalizeNewline`);
    for (const match of calls) {
      sites += 1;
      assert.match(match[1], /^String\(/, `${file}: normalizeNewline argument must wrap String(...): ${match[0]}`);
    }
  }
  assert.equal(sites, 14, "all 14 changed call sites are wrapped");
});
