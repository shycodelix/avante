import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { addReminder, parseManila } from "../packages/avante-engine-sdk/src/reminders.js";

const CLI = fileURLToPath(new URL("./ava-remind.mjs", import.meta.url));
const NOW = Date.parse("2026-12-23T12:00:00+08:00");

test("impossible Manila dates, clock values and offsets are not times", () => {
  for (const bad of [
    "2026-02-30 15:00",
    "2027-02-29T09:00+08:00",
    "2026-13-01 09:00",
    "2026-04-31T10:00+08:00",
    "2026-12-23T24:00+08:00",
    "2026-12-23T12:60+08:00",
    "2026-12-23T12:00:60+08:00",
    "2026-12-23T12:00+24:00",
    "2026-02-30",
  ]) {
    assert.equal(parseManila(bad, NOW), 0, bad);
  }
});

test("valid leap days and explicit offsets keep their exact instant", () => {
  assert.equal(parseManila("2028-02-29 09:30", NOW), Date.UTC(2028, 1, 29, 1, 30));
  assert.equal(parseManila("2026-12-23T12:00:00Z", NOW), Date.UTC(2026, 11, 23, 12, 0, 0));
  assert.equal(parseManila("2026-12-23T12:00:00-05:00", NOW), Date.UTC(2026, 11, 23, 17, 0, 0));
  assert.equal(parseManila("2026-12-23T12:00:00+09:00", NOW), Date.UTC(2026, 11, 23, 3, 0, 0));
});

test("ava-remind refuses an impossible date without changing the journal", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-remind-date-"));
  const file = join(dir, "reminders.jsonl");
  const prior = addReminder("", { text: "keep me", when: "2026-12-24 09:00", now: NOW }).text;
  writeFileSync(file, prior, "utf8");
  const result = spawnSync(process.execPath, [
    CLI, "--file", file, "--now", "2026-12-23T12:00:00+08:00",
    "--add", "2026-02-30 15:00", "call mum",
  ], { encoding: "utf8" });
  assert.notEqual(result.status, 0, "the CLI rejects the impossible date");
  assert.equal(readFileSync(file, "utf8"), prior, "the journal is untouched");
});

test("ava-remind still writes a valid leap-day reminder", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-remind-leap-"));
  const file = join(dir, "reminders.jsonl");
  const result = spawnSync(process.execPath, [
    CLI, "--file", file, "--now", "2026-12-23T12:00:00+08:00",
    "--add", "2028-02-29 09:00", "leap call",
  ], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(file), true);
  assert.match(readFileSync(file, "utf8"), /"when":"2028-02-29T09:00:00\+08:00"/);
});
