#!/usr/bin/env node
/* R-569 (pass 86): absorb the whole MIT jonschlinkert/strip-comments 2.0.1
   repository and replace the hand-written motion-gate and datasource-gate
   comment strippers with one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/strip-comments.js").catch(() => null);
const vendor = await import("../vendor/strip-comments/index.js").catch(() => null);
const CRITICAL_FILES = [
  ".editorconfig", ".eslintrc.json", ".gitattributes", ".gitignore", ".travis.yml", ".verb.md",
  "CHANGELOG.md", "LICENSE", "README.md", "examples/block.js", "examples/example.js",
  "examples/line.js", "examples/strip.js", "examples/support/helpers.js", "index.js",
  "lib/Node.js", "lib/compile.js", "lib/languages.js", "lib/parse.js", "package.json",
  "test/HTML.js", "test/JavaScript.js", "test/other.js",
];

test("R-569 vendor: strip-comments whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "strip-comments vendor module imports");
  assert.ok(adapter && typeof adapter.stripComments === "function", "strip-comments adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "strip-comments");
  assert.ok(entry, "strip-comments is registered");
  assert.equal(registry.repos.length, 120);
  assert.equal(entry.repo, "https://github.com/jonschlinkert/strip-comments");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "d225101be939ed9fbda3f3869855fc67f0309f85");
  assert.equal(entry.version, "2.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2");
  assert.equal(entry.licenseSha256, sha256("vendor/strip-comments/LICENSE"));
  assert.equal(entry.folder, "vendor/strip-comments");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 77);
  assert.equal(entry.count, Object.keys(entry.files).length);
  assert.equal(Object.keys(entry.files).filter((file) => file !== "AVANTE-PROVENANCE.md").length, 76);
  for (const file of [...CRITICAL_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "strip-comments", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "strip-comments", "package.json"));
  assert.equal(pkg.name, "strip-comments");
  assert.equal(pkg.version, "2.0.1");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `strip-comments has no ${hook} hook`);
  }
  const provenance = read("vendor", "strip-comments", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "strip-comments", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "strip-comments", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 169);
  assert.ok(licences.entries.some((item) => item.id === "strip-comments" && item.licence === "MIT" && item.paths.includes("vendor/strip-comments/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("strip-comments 2.0.1"));
  assert.ok(read("docs", "absorb-strip-comments.md").includes("vendor/strip-comments"));
});

test("R-569 property: seeded adapter output matches raw vendor, drops comments and keeps code, strings and lines", () => {
  assert.ok(adapter && typeof adapter.stripComments === "function", "adapter exists");
  assert.ok(vendor && typeof vendor.default === "function", "vendor exists");
  const rng = seeded(569);
  for (let caseIndex = 0; caseIndex < 24; caseIndex += 1) {
    const tag = `case_${caseIndex}_${Math.floor(rng() * 1e6)}`;
    const lines = [
      `/* block ${tag}`,
      `   second ${tag} */`,
      `const a${caseIndex} = "http://keep-${tag}"; // line ${tag}`,
      `.x${caseIndex} { /* css ${tag} */ color: red; } // tail ${Math.floor(rng() * 100)}`,
      `const b${caseIndex} = '/* literal ${tag} */'; // last ${tag}`,
    ];
    const source = lines.join("\n");
    const actual = adapter.stripComments(source);
    const raw = vendor.default(source, { preserveNewlines: true });
    assert.equal(actual, raw, `case ${caseIndex}: adapter matches raw vendor with preserveNewlines`);
    assert.equal(actual.split("\n").length, lines.length, `case ${caseIndex}: line count preserved`);
    assert.ok(actual.includes(`"http://keep-${tag}"`), `case ${caseIndex}: URL string preserved`);
    assert.ok(actual.includes(`'/* literal ${tag} */'`), `case ${caseIndex}: quoted comment text preserved`);
    assert.ok(!actual.includes(`line ${tag}`), `case ${caseIndex}: line comment removed`);
    assert.ok(!actual.includes(`block ${tag}`), `case ${caseIndex}: block comment removed`);
    assert.ok(!actual.includes(`css ${tag}`), `case ${caseIndex}: CSS comment removed`);
  }
  assert.equal(adapter.stripComments(""), "", "empty source stays empty");
  assert.equal(adapter.stripComments("a /* x\ny */ b").split("\n").length, 2, "multiline block comment keeps two lines");
});

test("R-569 invariants: motion lint ignores comments and still reports the declared line", async () => {
  assert.ok(adapter && typeof adapter.stripComments === "function", "adapter exists");
  const { lintMotion } = await import("../packages/avante-engine/src/design/motion-gate.js");
  const doc = "/*\n   A component that types `transition: 0.3s ease` fails.\n*/\n.a { transition: transform var(--ed-dur) var(--ed-ease); }";
  assert.deepEqual(lintMotion(doc).filter((finding) => finding.rule === "hardcoded-timing"), [], "quoted anti-pattern in a block comment is ignored");
  const line = "// transition: width 200ms ease;\n.a { transition: transform var(--ed-dur) var(--ed-ease); }";
  assert.deepEqual(lintMotion(line).filter((finding) => finding.rule === "animated-layout-property"), [], "line comment is ignored");
  const after = "/* one\ntwo */\n.a {\n  transition: transform 240ms ease;\n}";
  const found = lintMotion(after).filter((finding) => finding.rule === "hardcoded-timing");
  assert.deepEqual(found.map((finding) => finding.line), [4], "declaration after a multiline comment keeps its line number");
  const inline = ".a {\n  /* transition: width 200ms ease;\n     more */\n  transition: transform 240ms ease;\n}";
  const inlineFound = lintMotion(inline).filter((finding) => finding.rule === "hardcoded-timing");
  assert.deepEqual(inlineFound.map((finding) => finding.line), [4], "inline block comment keeps the following line number");
});

test("R-569 call site: motion-gate and datasource-gate use the adapter and delete both hand-written strippers", async () => {
  const motion = read("packages", "avante-engine", "src", "design", "motion-gate.js");
  assert.ok(motion.includes('import { stripComments } from "../../../avante-engine-sdk/src/strip-comments.js";'), "motion gate imports the adapter");
  assert.ok(!motion.includes("function stripComments"), "motion gate hand-written stripComments helper is deleted");
  assert.ok(!motion.includes("let quote = null"), "motion gate hand-written quote scanner is deleted");
  assert.ok(motion.includes("const text = stripComments(String(source));"), "motion gate still calls stripComments for lint");
  const datasource = read("scripts", "lib", "datasource-gate.mjs");
  assert.ok(datasource.includes('import { stripComments } from "../../packages/avante-engine-sdk/src/strip-comments.js";'), "datasource gate imports the adapter");
  assert.ok(!datasource.includes("function stripComments"), "datasource gate hand-written stripComments helper is deleted");
  assert.ok(datasource.includes("const code = stripComments(readFileSync(checkPath, \"utf8\"));"), "datasource gate still calls stripComments");
  assert.ok(existsSync(join(ROOT, "packages", "avante-embedded", "src", "strip-comments.js")), "embedded adapter mirror exists");
  const embeddedAdapter = read("packages", "avante-embedded", "src", "strip-comments.js");
  assert.ok(embeddedAdapter.includes('from "../vendor/strip-comments/index.js"'), "embedded adapter points at the packaged vendor part");
  assert.ok(existsSync(join(ROOT, "packages", "avante-embedded", "vendor", "strip-comments", "index.js")), "embedded package carries the strip-comments runtime file");
  const embedded = await import("../packages/avante-embedded/src/strip-comments.js");
  const stripped = embedded.stripComments("a /* hidden */ b\n// tail\nconst s = '/* keep */';");
  assert.ok(!stripped.includes("hidden") && !stripped.includes("tail"), "embedded adapter strips comments");
  assert.ok(stripped.includes("'/* keep */'"), "embedded adapter keeps quoted comment text");
});
