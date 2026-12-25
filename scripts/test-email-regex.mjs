#!/usr/bin/env node
/* R-457 (pass 58): the whole vendored MIT email-regex part backs email redaction in the SDK. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { emailRegex, redactEmails } from "../packages/avante-engine-sdk/src/email-regex.js";
import { redactFeedText } from "../packages/avante-engine-sdk/src/feeds.js";
import { redactLessonText } from "../packages/avante-engine-sdk/src/lessons.js";
import { redactForNight } from "../packages/avante-engine-sdk/src/night-runner.js";
import { buildKnowledgeIndex } from "../packages/avante-engine-sdk/src/ava-index.js";
import emailRegexBase from "../vendor/email-regex/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-457 absorb: email-regex is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "email-regex");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/email-regex");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "0967de8c7ebf27f30fa332fc251a9d2e00ba504b");
  assert.equal(entry.version, "6.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/email-regex");
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 13633);
  assert.equal(Object.keys(entry.files).length, 13);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "email-regex", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "email-regex", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "email-regex", "package.json"));
  assert.equal(pkg.name, "email-regex");
  assert.equal(pkg.version, "6.1.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const prov = read("vendor", "email-regex", "AVANTE-PROVENANCE.md");
  assert.match(prov, /0967de8c7ebf27f30fa332fc251a9d2e00ba504b/);
  assert.match(prov, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((x) => x.id === "email-regex" && x.licence === "MIT"));
});

test("R-457 property: RFC-atext emails are fully redacted while plain text and single-label domains stay", () => {
  assert.deepEqual(redactEmails("mail o'brien@example.com now"), "mail [redacted] now");
  assert.deepEqual(redactEmails("path a/b@example.com ok"), "path [redacted] ok");
  assert.deepEqual(redactEmails("x!y@example.org"), "[redacted]");
  assert.deepEqual(redactEmails("simple user.name+tag@example.co.uk end"), "simple [redacted] end");
  assert.deepEqual(redactEmails("single user@localhost text"), "single user@localhost text");
  assert.deepEqual(redactEmails("plain @mention and a@b"), "plain @mention and a@b");
  assert.deepEqual(redactEmails("call me at shy@example.com"), "call me at [redacted]");
  assert.deepEqual(redactEmails(redactEmails("o'brien@example.com")), "[redacted]", "redaction is idempotent");
  const old = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  assert.equal("o'brien@example.com".replace(old, "[redacted]"), "o'[redacted]", "old regex leaked the local-part prefix");
  const atext = "abcdefghijklmnopqrstuvwxyz0123456789!#$%&'*+-/=?^_`{|}~";
  for (let i = 0; i < 40; i += 1) {
    const tag = atext[i % atext.length];
    const local = `user${tag}name${i}`;
    const text = `contact ${local}@example.com today`;
    const cleaned = redactEmails(text);
    assert.equal(cleaned, "contact [redacted] today", `sample ${local}`);
    assert.equal(cleaned.includes(local.slice(0, 4)), false, `local fragment survived for ${local}`);
  }
  assert.ok(emailRegex().global);
  assert.deepEqual(emailRegexBase({ allowSingleLabelDomain: false }).source, emailRegex().source);
});

test("R-457 bug fix: feeds, index, lessons and night runner use the adapter and redact full RFC emails", () => {
  for (const [file, name] of [
    ["feeds.js", "redactFeedText"],
    ["ava-index.js", "buildKnowledgeIndex"],
    ["lessons.js", "redactLessonText"],
    ["night-runner.js", "redactForNight"],
  ]) {
    const source = read("packages", "avante-engine-sdk", "src", file);
    assert.match(source, /import \{ redactEmails \} from "\.\/email-regex\.js";/, `${file} imports adapter`);
    assert.equal(source.includes("@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"), false, `${file} keeps no hand-written email regex`);
    assert.doesNotMatch(source, /EMAIL_RE = \//, `${file} keeps no hand-written EMAIL_RE`);
    assert.ok(name.length > 0);
  }
  assert.equal(redactFeedText("mail o'brien@example.com"), "mail [redacted]");
  assert.equal(redactLessonText("path a/b@example.com"), "path [redacted]");
  assert.equal(redactForNight("x!y@example.org"), "[redacted]");
  const index = buildKnowledgeIndex([{ title: "mail", text: "write o'brien@example.com or keep user@localhost" }]);
  assert.equal(index.docs[0].text, "write [redacted] or keep user@localhost");
});
