#!/usr/bin/env node
/* R-496 (pass 67): the whole vendored MIT pluralize part backs count labels in the SDK. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { countLabel, pluralize } from "../packages/avante-engine-sdk/src/pluralize.js";
import { appStatus } from "../packages/avante-engine-sdk/src/apps.js";
import { lessonCommand, recordLesson } from "../packages/avante-engine-sdk/src/lessons.js";
import { manifestSummaryLine } from "../packages/avante-engine-sdk/src/plugin-manifest.js";
import { notesForStatus, saveFact } from "../packages/avante-engine-sdk/src/recall.js";
import pluralizeBase from "../vendor/pluralize/pluralize.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-496 absorb: pluralize is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "pluralize");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/plurals/pluralize");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "1c42761e49f7a78b756841528d99dfbbca8d903c");
  assert.equal(entry.version, "8.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "5822e0d816e53e3537b306a4132cb7a70881897cf51bf483282148a602979076");
  assert.equal(entry.folder, "vendor/pluralize");
  assert.equal(entry.count, 12);
  assert.equal(entry.bytes, 115926);
  assert.equal(Object.keys(entry.files).length, 12);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "pluralize", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "pluralize", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /The MIT License \(MIT\)/);
  assert.match(licenceBytes.toString("utf8"), /Copyright \(c\) 2013 Blake Embrey/);
  const pkg = JSON.parse(read("vendor", "pluralize", "package.json"));
  assert.equal(pkg.name, "pluralize");
  assert.equal(pkg.version, "8.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "pluralize", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /1c42761e49f7a78b756841528d99dfbbca8d903c/);
  assert.match(provenance, /5822e0d816e53e3537b306a4132cb7a70881897cf51bf483282148a602979076/);
  assert.match(provenance, /2026-12-25/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "pluralize");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/pluralize/"]);
});

test("R-496 property: countLabel matches the vendor pluralize base for every count", () => {
  const words = ["tool", "request", "note", "command", "day", "person", "child", "box", "query", "mouse", "bus", "knife", "hero", "city"];
  for (let count = 0; count <= 25; count += 1) {
    for (const word of words) {
      const expected = pluralizeBase(word, count);
      assert.equal(pluralize(word, count), expected);
      assert.equal(countLabel(count, word), `${count} ${expected}`);
      if (count === 1) assert.equal(pluralize(word, 1), word);
      else assert.equal(pluralize(word, count), pluralizeBase(word, 2));
    }
  }
  assert.equal(countLabel(1, "request"), "1 request");
  assert.equal(countLabel(0, "request"), "0 requests");
  assert.equal(countLabel(2, "person"), "2 people");
  assert.equal(countLabel(3, "box"), "3 boxes");
  assert.equal(countLabel(Number.NaN, "tool"), "0 tools");
});

test("R-496 call sites: natural count labels replace hand-written pluralization", () => {
  const appsSource = read("packages", "avante-engine-sdk", "src", "apps.js");
  assert.match(appsSource, /import \{ countLabel \} from "\.\/pluralize\.js";/);
  assert.doesNotMatch(appsSource, /read tool\$\{app\.readTools\.length === 1 \? "" : "s"\}/);
  assert.doesNotMatch(appsSource, /request\$\{limit\.remaining === 1 \? "" : "s"\}/);
  assert.doesNotMatch(appsSource, /request\$\{info\.remaining === 1 \? "" : "s"\}/);
  const recallSource = read("packages", "avante-engine-sdk", "src", "recall.js");
  assert.match(recallSource, /import \{ countLabel \} from "\.\/pluralize\.js";/);
  assert.doesNotMatch(recallSource, /older note\$\{dropped === 1 \? "" : "s"\}/);
  const pluginSource = read("packages", "avante-engine-sdk", "src", "plugin-manifest.js");
  assert.match(pluginSource, /import \{ countLabel \} from "\.\/pluralize\.js";/);
  assert.doesNotMatch(pluginSource, /command\(s\)/);
  const lessonsSource = read("packages", "avante-engine-sdk", "src", "lessons.js");
  assert.match(lessonsSource, /import \{ countLabel \} from "\.\/pluralize\.js";/);
  assert.doesNotMatch(lessonsSource, /day\(s\)/);
  const learnSource = read("scripts", "ava-learn.mjs");
  assert.match(learnSource, /import \{ countLabel \} from "\.\.\/packages\/avante-engine-sdk\/src\/pluralize\.js";/);
  assert.doesNotMatch(learnSource, /day\(s\)/);

  assert.match(
    appStatus({ id: "github", readTools: [{}], writeTools: [] }),
    /github: not connected; 1 read tool, 0 write tools \(read-only\)$/,
  );
  assert.match(
    appStatus({ id: "github", readTools: [{}, {}], writeTools: [{}] }),
    /github: not connected; 2 read tools, 1 write tool$/,
  );

  let journal = "";
  for (const text of ["first note", "second note", "third note"]) {
    journal = saveFact(journal, { text, day: "2026-12-14", who: "buffy" }).text;
  }
  assert.deepEqual(notesForStatus(journal, { limit: 2 }), ["(2 older notes left out)", "third note"]);

  const base = { name: "demo", version: "1.0.0", description: "demo plugin", author: { name: "shycodelix" }, license: "MIT" };
  assert.equal(manifestSummaryLine({ ...base, commands: [] }), "demo 1.0.0 — MIT — 0 commands — no mcp");
  assert.equal(manifestSummaryLine({ ...base, commands: ["one"] }), "demo 1.0.0 — MIT — 1 command — no mcp");
  assert.equal(manifestSummaryLine({ ...base, commands: ["one", "two"] }), "demo 1.0.0 — MIT — 2 commands — no mcp");

  const oneDay = recordLesson("", { task: "young lesson", learned: "keep it", day: "2026-12-24", who: "buffy" }).text;
  const oldDays = recordLesson(oneDay, { task: "old lesson", learned: "review it", day: "2026-12-20", who: "buffy" }).text;
  const reply = lessonCommand("/lesson review 1", { journal: oldDays, day: "2026-12-25" }).reply;
  assert.match(reply, /l-0001 · 1 day old · young lesson: keep it/);
  assert.match(reply, /l-0002 · 5 days old · old lesson: review it/);
});
