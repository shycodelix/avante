#!/usr/bin/env node
/* R-449 (pass 55): the vendored MIT strip-final-newline part backs ai-cli.js parseStructured. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripFinalNewline } from "../packages/avante-engine-sdk/src/strip-final-newline.js";
import { parseStructured } from "../packages/avante-engine-sdk/src/ai-cli.js";
import stripFinalNewlineBase from "../vendor/strip-final-newline/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-449 absorb: strip-final-newline is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "strip-final-newline");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/strip-final-newline");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "4e80ba16dc381d4b86f5fb686cf66805d83a9c12");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/strip-final-newline");
  assert.equal(entry.count, 14);
  assert.ok(existsSync(join(root, "vendor", "strip-final-newline", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "strip-final-newline", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "strip-final-newline", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "strip-final-newline", "package.json"));
  assert.equal(pkg.name, "strip-final-newline");
  assert.equal(pkg.version, "4.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "strip-final-newline", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /4e80ba16dc381d4b86f5fb686cf66805d83a9c12/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
});

test("R-449 property: stripFinalNewline matches the vendor base for LF, CRLF and boundaries", () => {
  const values = ["", "\n", "\r\n", "a", "a\n", "a\r\n", "a\n\n", "a\r", "a\rb", "a\nb\n", "line\r\nline\r\n"];
  for (const value of values) {
    assert.equal(stripFinalNewline(value), stripFinalNewlineBase(value));
    assert.equal(stripFinalNewline(value), value.replace(/\r?\n$/, ""));
  }
  for (const value of [null, undefined, 0, 42, true, {}, ["a\n"]]) {
    assert.equal(stripFinalNewline(value), stripFinalNewlineBase(String(value ?? "")));
  }
  assert.equal(stripFinalNewline("a\n\n"), "a\n");
  assert.equal(stripFinalNewline("a\r"), "a\r");
});

test("R-449 call site: ai-cli.js uses the adapter with no hand-written trailing newline strip", () => {
  const source = read("packages", "avante-engine-sdk", "src", "ai-cli.js");
  assert.match(source, /import \{ stripFinalNewline \} from "\.\/strip-final-newline\.js";/);
  assert.doesNotMatch(source, /replace\(\/\\r\?\\n\$\/, ""\)/);
  const lf = parseStructured("```js\nconst a = 1;\n```");
  assert.equal(lf.language, "js");
  assert.equal(lf.patch, "const a = 1;");
  const crlf = parseStructured("```js\r\nconst a = 1;\r\nconst b = 2;\r\n```");
  assert.equal(crlf.patch, "const a = 1;\r\nconst b = 2;");
  const plain = parseStructured("```\nno trailing newline\n```");
  assert.equal(plain.patch, "no trailing newline");
  const none = parseStructured("no fence here");
  assert.equal(none.patch, "");
});
