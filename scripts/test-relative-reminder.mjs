#!/usr/bin/env node
/* R-511 (pass 80): whole MIT parse-duration 2.2.1 backs relative duration
   reminder times such as in 2 hours, after 30 minutes and 2h 30m. Explicit
   dates, clocks, impossible dates and bad durations keep their behavior. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { parseDuration } from "../packages/avante-engine-sdk/src/parse-duration.js";
import { parseManila, remindCommand } from "../packages/avante-engine-sdk/src/reminders.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(root, "scripts", "ava-remind.mjs");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const NOW = Date.parse("2026-12-26T13:47:00+08:00");
const HOUR = 3600000;
const MINUTE = 60000;

test("R-511 absorb: parse-duration is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "parse-duration");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/jkroso/parse-duration");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "94a09d1c951f75b29c99c9d9d7cca806cf3e292c");
  assert.equal(entry.version, "2.2.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "License");
  assert.equal(entry.licenseSha256, "2d5ffdfe09268750ba687a149db8392038772e7f156db3a98b615a7de0cab76e");
  assert.equal(entry.folder, "vendor/parse-duration");
  assert.equal(entry.count, 30);
  assert.equal(entry.bytes, 64279);
  assert.equal(Object.keys(entry.files).length, 30);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "parse-duration", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "parse-duration", "License"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /The MIT License/);
  assert.match(licenceBytes.toString("utf8"), /Jake Rosoman/);
  const pkg = JSON.parse(read("vendor", "parse-duration", "package.json"));
  assert.equal(pkg.name, "parse-duration");
  assert.equal(pkg.version, "2.2.1");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies, {});
  const provenance = read("vendor", "parse-duration", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /94a09d1c951f75b29c99c9d9d7cca806cf3e292c/);
  assert.match(provenance, /2d5ffdfe09268750ba687a149db8392038772e7f156db3a98b615a7de0cab76e/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "parse-duration");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/parse-duration/"]);
  assert.equal(parseDuration("1 hr 20 mins"), 4800000);
  assert.equal(parseDuration("2 elephants"), null);
});

test("R-511 relative durations resolve to Manila now plus the duration", () => {
  assert.equal(parseManila("in 2 hours", NOW), NOW + 2 * HOUR);
  assert.equal(parseManila("after 30 minutes", NOW), NOW + 30 * MINUTE);
  assert.equal(parseManila("2h 30m", NOW), NOW + 2 * HOUR + 30 * MINUTE);
  assert.equal(parseManila("1 hour 30 minutes", NOW), NOW + 90 * MINUTE);
  assert.equal(parseManila("in 1 day 2 hours", NOW), NOW + 26 * HOUR);
  assert.equal(parseManila("in 2 hours and 30 minutes", NOW), NOW + 150 * MINUTE);
  assert.equal(parseManila("in 2h", NOW), NOW + 2 * HOUR);
  assert.equal(parseManila("after 2h", NOW), NOW + 2 * HOUR);
});

test("R-511 property: generated relative durations equal now plus reference milliseconds", () => {
  let seed = 0x511d0e;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const units = [
    ["s", 1000], ["sec", 1000], ["seconds", 1000],
    ["m", MINUTE], ["min", MINUTE], ["minutes", MINUTE],
    ["h", HOUR], ["hr", HOUR], ["hours", HOUR],
    ["d", 86400000], ["day", 86400000], ["days", 86400000],
  ];
  for (let i = 0; i < 120; i += 1) {
    const n = 1 + Math.floor(random() * 48);
    const [unit, ms] = units[Math.floor(random() * units.length)];
    const prefix = random() < 0.5 ? "in " : random() < 0.5 ? "after " : "";
    const phrase = `${prefix}${n} ${unit}`;
    const got = parseManila(phrase, NOW);
    const want = NOW + n * ms;
    assert.equal(got, want, phrase);
    assert.ok(got > NOW, `${phrase} must be future`);
  }
  for (const bad of ["in 0 minutes", "in -2h", "in 2 elephants", "0h", "-5m", "in 2 hours pm", "in 15:00"]) {
    assert.equal(parseManila(bad, NOW), 0, bad);
  }
});

test("R-511 property: explicit dates and clocks keep their old behavior beside relative times", () => {
  assert.equal(parseManila("2026-12-26 15:00", NOW), Date.UTC(2026, 11, 26, 7, 0));
  assert.equal(parseManila("8:00pm", NOW), Date.UTC(2026, 11, 26, 12, 0));
  assert.equal(parseManila("15:00", NOW), Date.UTC(2026, 11, 26, 7, 0));
  assert.equal(parseManila("2028-02-29 09:30", NOW), Date.UTC(2028, 1, 29, 1, 30));
  assert.equal(parseManila("2026-02-30 09:00", NOW), 0);
  assert.equal(parseManila("2026-12-26T24:00:00+08:00", NOW), 0);
});

test("R-511 command and CLI: /remind and ava-remind accept a relative time", () => {
  const command = remindCommand("/remind in 2h check the oven", { text: "", now: NOW });
  assert.match(command.reply, /r-000001 set: check the oven, 2026-12-26 15:47 Manila/);
  const record = JSON.parse(command.text.trim());
  assert.equal(record.text, "check the oven");
  assert.equal(record.when, "2026-12-26T15:47:00+08:00");
  const dir = mkdtempSync(join(tmpdir(), "ava-remind-relative-"));
  try {
    const file = join(dir, "reminders.jsonl");
    const out = execFileSync(process.execPath, [
      CLI, "--add", "in 2h", "check the oven", "--now", "2026-12-26T13:47:00+08:00", "--file", file,
    ], { encoding: "utf8" });
    assert.match(out, /r-000001 set: check the oven, 2026-12-26 15:47 Manila/);
    const journal = readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(journal[0].text, "check the oven");
    assert.equal(journal[0].when, "2026-12-26T15:47:00+08:00");
    assert.equal(journal.length, 1);
    assert.throws(() => execFileSync(process.execPath, [
      CLI, "--add", "in 0 minutes", "nothing", "--now", "2026-12-26T13:47:00+08:00", "--file", file,
    ], { encoding: "utf8", stdio: "pipe" }));
    assert.equal(readFileSync(file, "utf8").trim().split("\n").length, 1, "bad duration must not write");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
