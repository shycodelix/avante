#!/usr/bin/env node
/* R-467 (pass 59): the whole vendored MIT normalize-newline part backs CRLF normalization in SDK text readers. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import normalizeNewlineBase from "../vendor/normalize-newline/index.js";
import { normalizeNewline } from "../packages/avante-engine-sdk/src/normalize-newline.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("R-467 provenance: whole normalize-newline tree, MIT licence, registry and notice hashes match " + "disk", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "normalize-newline");
  assert.ok(entry, "normalize-newline registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/normalize-newline");
  assert.equal(entry.commit, "407b4a94a1aa2f62c39ea3df15620c6063c39cc2");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.scope, undefined);
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "normalize-newline", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "normalize-newline", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "normalize-newline", "package.json"));
  assert.equal(pkg.name, "normalize-newline");
  assert.equal(pkg.version, "5.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const prov = read("vendor", "normalize-newline", "AVANTE-PROVENANCE.md");
  assert.match(prov, /407b4a94a1aa2f62c39ea3df15620c6063c39cc2/);
  assert.match(prov, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((x) => x.id === "normalize-newline" && x.licence === "MIT"));
});

test("R-467 property: adapter equals the old CRLF replace on text, keeps lone CR, and handles bytes", () => {
  const old = (text) => String(text).replace(/\r\n/g, "\n");
  const samples = ["", "one line", "a\r\nb", "a\r\nb\r\n", "a\nb\r\nc", "lone\rcr", "mixed\r\n\r and \r\n", "emoji 😀\r\nend", "\r\r\n\r\n"];
  for (const sample of samples) {
    assert.equal(normalizeNewline(sample), old(sample), JSON.stringify(sample));
  }
  const alphabet = ["a", "b", " ", "😀", "\r", "\n"];
  for (let i = 0; i < 60; i += 1) {
    let text = "";
    for (let j = 0; j < 12; j += 1) text += alphabet[(i * 7 + j * 5) % alphabet.length];
    assert.equal(normalizeNewline(text), old(text), `sample ${i}`);
  }
  assert.equal(normalizeNewline("a\r\nb"), "a\nb");
  assert.equal(normalizeNewline("a\rb"), "a\rb", "lone CR stays as before");
  assert.equal(normalizeNewline("a\nb"), "a\nb");
  assert.deepEqual([...normalizeNewline(Uint8Array.from([97, 13, 10, 98]))], [97, 10, 98]);
  assert.equal(normalizeNewline(42), "42");
  assert.equal(normalizeNewline(undefined), "");
  assert.equal(normalizeNewlineBase("x\r\ny"), "x\ny");
});

test("R-467 call sites: four SDK text readers import the adapter and keep no raw CRLF replace", async () => {
  for (const name of ["ava-index.js", "feeds.js", "lessons.js", "recall.js"]) {
    const source = read("packages", "avante-engine-sdk", "src", name);
    assert.match(source, /from "\.\/normalize-newline\.js"/, `${name} imports adapter`);
    assert.equal(source.includes('.replace(/\\r\\n/g, "\\n")'), false, `${name} has no raw CRLF replace`);
  }
  const recall = await import("../packages/avante-engine-sdk/src/recall.js");
  const journal = recall.parseJournal('{"op":"save","id":"f-0001","text":"a"}\r\n{"op":"save","id":"f-0002","text":"b"}\r\n');
  assert.deepEqual(journal.map((x) => x.id), ["f-0001", "f-0002"]);
  const feed = await import("../packages/avante-engine-sdk/src/feeds.js");
  const lesson = await import("../packages/avante-engine-sdk/src/lessons.js");
  const index = await import("../packages/avante-engine-sdk/src/ava-index.js");
  assert.equal(typeof feed.parseFeedJournal, "function");
  assert.equal(typeof lesson.parseLessonJournal, "function");
  assert.equal(typeof index.buildKnowledgeIndex, "function");
});

test("R-502 call sites: every SDK reader uses normalize-newline and none keeps a raw CRLF replace", async () => {
  const walk = (dir, base = dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full, base) : [join(full).slice(base.length + 1)];
  });
  const sdkFiles = walk(join(root, "packages", "avante-engine-sdk", "src")).filter((name) => name.endsWith(".js"));
  const scriptFiles = walk(join(root, "scripts")).filter((name) => name.endsWith(".mjs") && name !== "test-normalize-newline.mjs");
  const offenders = [];
  for (const name of sdkFiles) {
    if (name === "normalize-newline.js") continue;
    const source = read("packages", "avante-engine-sdk", "src", name);
    if (source.includes('.replace(/\\r\\n/g, "\\n")')) offenders.push(`packages/avante-engine-sdk/src/${name}`);
  }
  for (const name of scriptFiles) {
    const source = read("scripts", name);
    if (source.includes('.replace(/\\r\\n/g, "\\n")')) offenders.push(`scripts/${name}`);
  }
  assert.deepEqual(offenders, [], "no SDK or script file keeps a hand-rolled CRLF replace");
  for (const name of ["self-improve.js", "knowledge.js", "ocr.js", "workspots.js", "rules-file.js", "unknowns.js", "ava-voice.js", "thread.js"]) {
    const source = read("packages", "avante-engine-sdk", "src", name);
    assert.match(source, /import \{ normalizeNewline \} from "\.\/normalize-newline\.js";/, `${name} imports the adapter`);
    assert.match(source, /normalizeNewline\(/, `${name} calls the adapter`);
  }
  const { parseUnknowns } = await import("../packages/avante-engine-sdk/src/unknowns.js");
  assert.deepEqual(parseUnknowns("- open item\r\ncontinued\r\n"), [{ text: "open item continued", closed: false, closedDay: "", proof: "" }]);
  const { parseRulesFile } = await import("../packages/avante-engine-sdk/src/rules-file.js");
  assert.equal(parseRulesFile("# rules\r\n## Rules\r\n- one\r\n- two\r\n").count, 2);
  const { parseWorkspotPlan } = await import("../packages/avante-engine-sdk/src/workspots.js");
  const plan = parseWorkspotPlan("# Workspot handoff\r\ngoal: ship\r\n\r\n## Goal\r\nship\r\n\r\n## Plan\r\n| # | Piece | Workspot | Where | Done |\r\n|---|---|---|---|---|\r\n| p1 | test | ava | x | [ ] |\r\n");
  assert.equal(plan.goal, "ship");
  assert.equal(plan.pieces.length, 1);
});
