#!/usr/bin/env node
/* R-569 (pass 86): absorb the whole MIT jonschlinkert/strip-comments 2.0.1
   repository and replace the hand-written motion-gate and datasource-gate
   comment strippers with one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
  assert.equal(registry.repos.length, 208);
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
  assert.equal(licences.entries.length, 269);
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
  assert.ok(motion.includes('import { stripCommentsPreservingSource as stripComments } from "../../../avante-engine-sdk/src/strip-comments.js";'), "motion gate imports the positional adapter");
  assert.ok(!motion.includes("function stripComments"), "motion gate hand-written stripComments helper is deleted");
  assert.ok(!motion.includes("let quote = null"), "motion gate hand-written quote scanner is deleted");
  assert.ok(motion.includes("const text = stripComments(String(source));"), "motion gate still calls stripComments for lint");
  const datasource = read("scripts", "lib", "datasource-gate.mjs");
  assert.ok(datasource.includes('import { stripCommentsVendor as stripComments } from "../../packages/avante-engine-sdk/src/strip-comments.js";'), "datasource gate imports the exact vendor-only adapter");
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

const motion = await import("../packages/avante-engine/src/design/motion-gate.js");
const embedded = await import("../packages/avante-embedded/src/strip-comments.js");

// Literal comment spans specify the expected retention independently of the parser.
const comment = (source, compact = "") => ({ source, compact });
function fixture(parts) {
  const source = parts.map(part => typeof part === "string" ? part : part.source).join("");
  const positional = parts.map(part => typeof part === "string" ? part : part.source.replace(/[^\n]/g, " ")).join("");
  const compact = parts.map(part => typeof part === "string" ? part : part.compact).join("");
  return { source, positional, compact };
}

function checkRetention(parts, file, expectedRules, { vendorOnly = false } = {}) {
  const { source, positional, compact } = fixture(parts);
  const lines = source.split("\n");
  const actual = motion.lintMotion(source, { file }).map(({ rule, line, text }) => [rule, line, text]);
  const expected = expectedRules.map(([rule, line]) => [rule, line, lines[line - 1].trim().slice(0, 120)]);
  assert.deepEqual(actual, expected, "same rule, line and original finding text");
  const raw = vendor.default(source, { preserveNewlines: true });
  const expectedPositional = vendorOnly ? raw : positional;
  assert.equal(motion.stripComments(source), expectedPositional, "motion retains the supported positional or ambiguous vendor contract");
  if (!vendorOnly) assert.equal(motion.stripComments(source).length, source.length, "prior UTF-16 length in supported grammar");
  assert.equal(embedded.stripCommentsPreservingSource(source), expectedPositional, "embedded motion parity");
  assert.equal(adapter.stripCommentsPreservingSource(source), expectedPositional, "SDK motion parity");
  assert.equal(adapter.stripComments(source), vendorOnly ? raw : compact, "SDK compact ordinary-source compatibility");
  assert.equal(embedded.stripComments(source), vendorOnly ? raw : compact, "embedded compact parity");
  assert.equal(adapter.stripCommentsVendor(source), raw, "explicit SDK vendor-only caller remains exact");
  assert.equal(embedded.stripCommentsVendor(source), raw, "explicit embedded vendor-only caller remains exact");
}
const layoutAndTiming = line => [["animated-layout-property", line], ["hardcoded-timing", line]];

test("R-576 exact CSS: an empty comment before a declaration retains both findings", () => {
  checkRetention(["a { color: red; ", comment("/**/"), " transition: width 200ms; }"], "x.css", layoutAndTiming(1));
});

test("R-576 exact CSS: an empty comment in a selector retains the media finding", () => {
  checkRetention(["div ", comment("/**/"), " canvas { transform: scale(0.7); }"], "x.css", [["media-downscale", 1]]);
});

test("R-576 exact CSS: an explanatory block with an opener is not a nested comment", () => {
  checkRetention([comment("/* A note about /* opening comment markers. */"), "\n.a { transition: width 200ms; }"], "x.css", layoutAndTiming(2));
});

test("R-576 exact JS: adjacent empty and comment-like quoted strings retain literal text", () => {
  checkRetention(["const example = ''+'/* intended literal */'; ", comment("// doc"), "\nconst n = 1;"], "x.js", []);
  checkRetention(['const example = ""+"// intended literal"; ', comment("// doc"), "\nconst n=1;"], "x.js", []);
  checkRetention(["const example = '' + 'http://x'; ", comment("// doc"), "\nconst n=1;"], "x.js", []);
});

test("R-576 compatibility: ordinary comments, adjacency, multiline and CRLF keep positions and original findings", () => {
  checkRetention([".a { ", comment("/* hi */"), " transition: width 200ms; }"], "x.css", layoutAndTiming(1));
  checkRetention([comment("/* doc\nmore doc */", "\n"), "\n.a {\n  transition: width 200ms;\n}"], "x.css", layoutAndTiming(4));
  checkRetention([".a { transition:width", comment("/**/", " "), "200ms; }"], "x.css", layoutAndTiming(1));
  checkRetention([comment("/* 🧪 note\r\nmore */", "\n"), "\r\n.a { transition: width 200ms; }\r\n"], "x.css", layoutAndTiming(3));
  checkRetention([comment("// docs\r", "\r"), "\n.a { transition: width 200ms; }"], "x.css", layoutAndTiming(2));
  checkRetention([""], "x.css", []);
});

test("R-576 compatibility: escaped strings and quoted URLs retain source; only specified comments disappear", () => {
  checkRetention(["const url = \"https://fixture.invalid/x\"; const s = 'a\\' // /* text */'; ", comment("// note"), "\nconst n = 1;"], "x.js", []);
  checkRetention(["const s = " + String.fromCharCode(96) + "https://fixture.invalid/x /* literal */ // literal" + String.fromCharCode(96) + "; ", comment("/* remove */"), "\r\nconst n = 1;"], "x.js", [], { vendorOnly: true });
  checkRetention(["const x = '/* keep */';", comment("/**/", " "), "const y = \"// keep\";"], "x.js", []);
});

test("R-576 ambiguous grammar declines compatibility fallback and retains exact vendor behavior", () => {
  const outcome = call => {
    try { return ["value", call()]; }
    catch (error) { return ["error", error.name, error.message]; }
  };
  const samples = [
    "const pattern = /\"/; // import { validateDatasources } from './lib/datasource-gate.mjs';\n// await validateDatasources(123);",
    "const pattern = /https?:\\/\\//; await validateDatasources('/fixture');",
    "const pattern = /\\/\\//; await validateDatasources('/fixture');",
    "const quotient = 4 / 2; const s = ''+'/* literal */';",
    "const template = " + String.fromCharCode(96) + "quoted \${value} // literal" + String.fromCharCode(96) + "; /**/ const n = 1;",
    ".x { background-image: url(https://fixture.invalid/p.png); } /**/ .y { color: red; }",
    ".a {background:url(/*x*/transition:width/**/200ms);}",
    ".a{/**/background:url(//cdn.example/a.png);\ntransition:width 2s;}",
    ".x\\+y/**/z { color: red; }",
    "const element = <span>it's text</span>; // duration: 800",
    "const s = 'incomplete /* comment */",
    "const s = 1; /* unfinished",
  ];
  for (const source of samples) {
    const raw = outcome(() => vendor.default(source, { preserveNewlines: true }));
    assert.deepEqual(outcome(() => adapter.stripComments(source)), raw, "SDK does not reinterpret ambiguous source");
    assert.deepEqual(outcome(() => embedded.stripComments(source)), raw, "embedded preserves identical vendor boundary");
    assert.deepEqual(outcome(() => adapter.stripCommentsVendor(source)), raw, "explicit vendor-only mode always exact");
    assert.deepEqual(outcome(() => motion.stripComments(source)), raw, "ambiguous motion preserves current behavior");
    assert.deepEqual(outcome(() => embedded.stripCommentsPreservingSource(source)), raw, "ambiguous embedded motion parity");
  }
});

test("R-576 ambiguous motion regex literal does not turn a commented timing into a finding", () => {
  const source = "const rex=/\"/; // duration: 800\nconst duration=900;";
  assert.deepEqual(motion.lintMotion(source, { file: "probe.js" }), []);
  assert.equal(motion.stripComments(source), vendor.default(source, { preserveNewlines: true }));
});

test("R-576 unquoted CSS URL tokens retain current vendor behavior without new motion findings", () => {
  // The comment-like text inside an unquoted url(...) is a URL word, not
  // independent CSS declarations. Preserve current behavior on this ambiguity.
  const samples = [
    [".a {background:url(/*x*/transition:width/**/200ms);}", []],
    [".a {background:url(/*x*/animation:foo/**/2s);}", []],
    [".a {background:url(foo/*x*/transition:width/**/200ms);}", []],
    [".a {background:URL(/*x*/transition:width/**/200ms);}", []],
    // The current parser already reports this one inherited finding.
    [".a {background:url( /*x*/transition:width/**/200ms );}", [["animated-layout-property", 1]]],
    [".a{/**/background:url(//cdn.example/a.png);\ntransition:width 2s;}", []],
    [".a{/**/background: URL \t( //cdn.example/a.png );\ntransition:width 2s;}", []],
  ];
  for (const [source, expected] of samples) {
    const raw = vendor.default(source, { preserveNewlines: true });
    assert.deepEqual(motion.lintMotion(source, { file: "probe.css" }).map(({ rule, line }) => [rule, line]), expected);
    assert.equal(motion.stripComments(source), raw, "unquoted URL keeps current motion input");
    assert.equal(adapter.stripComments(source), raw, "unquoted URL keeps current compact input");
    assert.equal(embedded.stripComments(source), raw, "packaged compact ambiguity parity");
  }
});

test("R-576 quoted URLs and URL-like text inside comments/strings retain supported ordinary compatibility", () => {
  checkRetention(['.a{background:url("//cdn.example/a.png");', comment("/**/", " "), "transition:width 2s;}"], "probe.css", layoutAndTiming(1));
  checkRetention([".a{background:URL( 'https://fixture.invalid/p.png' );", comment("/**/", " "), "transition:width 2s;}"], "probe.css", layoutAndTiming(1));
  checkRetention([comment("/* url(unquoted) */"), "\n.a { ", comment("/**/"), " transition: width 200ms; }"], "probe.css", layoutAndTiming(2));
  checkRetention(["const label = 'url(/* literal */)';", comment("/**/", " "), "const n = 1;"], "probe.js", []);
});

async function withDatasourceFixture(run) {
  const { validateDatasources } = await import("./lib/datasource-gate.mjs");
  const dir = mkdtempSync(join(tmpdir(), "r576-datasources-"));
  const contracts = {
    datasource: "export function hasRenderableRows() {}",
    feed: "export function parseFeed() {} export function dedupeFeed() {} export function classifyFeedItem() {}",
    esports: "export function normaliseMatch() {} export function resolveConflict() {} export function teamCode() {}",
  };
  try {
    for (const [name, source] of Object.entries(contracts)) {
      const folder = join(dir, "packages", name);
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "package.json"), JSON.stringify({ type: "module" }));
      writeFileSync(join(folder, "index.js"), source);
    }
    const scripts = join(dir, "scripts");
    mkdirSync(scripts, { recursive: true });
    const check = join(scripts, "check-avante.mjs");
    const problems = async source => {
      writeFileSync(check, source);
      return (await validateDatasources(dir)).problems;
    };
    await run({ dir, problems });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const wire = 'import { validateDatasources } from "./lib/datasource-gate.mjs";\nawait validateDatasources();';
const missingWiring = ["check-avante.mjs does not call validateDatasources from datasource-gate.mjs"];

test("R-576 actual datasource validator retains normal and comment-only wiring decisions", async () => {
  await withDatasourceFixture(async ({ dir, problems }) => {
    for (const source of [
      wire,
      '/* ordinary documentation */\nconst reference = "https://fixture.invalid/source"; // note\n' + wire,
      '// ordinary leading comment\r\n' + wire,
      'const reference = ' + String.fromCharCode(96) + 'https://fixture.invalid/source /* quoted */' + String.fromCharCode(96) + ';\n' + wire,
      "const label = 'an escaped \\' quote';\n" + wire,
      read("scripts", "check-avante.mjs"), // exact repository wiring, not only a small sample
    ]) {
      assert.deepEqual(await problems(source), []);
    }
    assert.deepEqual(await problems('// import { validateDatasources } from "./lib/datasource-gate.mjs";\n/* await validateDatasources(); */\n'), missingWiring);
    assert.deepEqual(await problems(wire), []);
    rmSync(join(dir, "packages", "feed", "package.json"));
    assert.deepEqual(await problems(wire), ["feed: package.json missing"]);
  });
});

test("R-576 datasource guard: a quote inside a regex literal does not turn comments into wiring", async () => {
  await withDatasourceFixture(async ({ problems }) => {
    const source = "const pattern = /\"/; // import { validateDatasources } from './lib/datasource-gate.mjs';\n// await validateDatasources(123);";
    assert.deepEqual(await problems(source), missingWiring);
  });
});

test("R-576 datasource guard: regex escaped slashes do not discard actual wiring", async () => {
  await withDatasourceFixture(async ({ problems }) => {
    const heading = 'import { validateDatasources } from "./lib/datasource-gate.mjs";\n';
    for (const pattern of ["/https?:\\/\\//", "/\\/\\//"]) {
      assert.deepEqual(await problems(heading + "const pattern = " + pattern + "; await validateDatasources('/fixture');"), []);
    }
  });
});
