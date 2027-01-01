#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-agent-skills — the four absorbed repos stay whole, their skills
   are listed and loaded in place, and the licence guard refuses bad trees.

   Invariants proved here:
   1. No file from vendor/ is copied into Avante's MIT source tree.
   2. Every registered skill names its repo, licence and path.
   3. A repo whose licence bans commercial use or changes is refused.
   4. Telegram, Desktop OS, CLI and engine loops see the same skill list.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  SKILL_ENTRY_POINTS,
  cliSkillList,
  desktopSkillList,
  engineSkillList,
  explicitSkillPick,
  pickSkills,
  pickSkillsForEntryPoint,
  skillListFor,
  telegramSkillList,
  validateRegistry,
} from "../packages/avante-engine-sdk/src/skills.js";
import { parseSkillsCommand, skillsListReply } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { desktopSkills } from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { loadSkillMarkdown, readSkillRegistry, skillBlocksFor } from "../packages/avante-engine-sdk/src/skill-load.js";
import { checkAbsorb, findVendorCopyFaults, vendorDigests } from "./check-absorb.mjs";
import { readRegistry, validateVendorRegistry, verifyVendorRepos, PROVENANCE_NAME } from "./vendor-agents.mjs";
import { telegramSkills, taskSkillPicks } from "./bot-task.mjs";
import { pickForRow } from "./heartbeat.mjs";
import { routeSkills } from "./skill-route.mjs";

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const registry = readSkillRegistry();
const vendorRegistry = readRegistry();

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

test("all vendored trees match their pinned sha256 manifests and provenance", () => {
  assert.equal(vendorRegistry.repos.length, 281);
  assert.deepEqual(verifyVendorRepos(), []);
  for (const entry of vendorRegistry.repos) {
    assert.match(entry.commit, /^[0-9a-f]{40}$/);
    assert.equal(entry.branch, ["mirror", "godot-ci", "refero-skill", "cockatiel", "night-street", "bezier-easing", "dequal", "escape-html", "json5", "kind-of", "fast-json-stable-stringify", "slugify", "base64-js", "word-wrap", "clamp", "pad-start", "pluralize", "jsdiff", "normalize-path", "parse-duration", "xml-escape", "mri", "html-escaper", "regex-escape", "strip-comments", "forwarded", "range-parser", "vary", "etag", "fresh", "is-number", "is-extglob", "is-primitive", "js-string-escape", "is-posix-bracket", "longest", "is-arrayish", "fast-safe-stringify", "cssesc", "isarray", "is-buffer", "filename-regex", "arr-union", "is-whitespace", "is-lowercase", "is-uppercase", "is-function", "is-valid-glob", "is-url", "is-typedarray", "is-error", "is-alphanumeric", "is-es2016-keyword", "is-iterable", "is-negated-glob", "is-object-like", "is-positive", "is-base64", "is-domain-name", "is-defined", "is-var-name", "is-natural-number", "is-git-url", "is-numeric", "utils-merge", "unpipe", "ee-first", "ieee754", "strict-uri-encode", "array-unique", "sprintf-js", "json-stringify-safe", "hash-sum", "arr-flatten", "array-slice", "repeat-element", "dashify", "trim-off-newlines", "strip-bom-string", "is-empty-obj", "is-undefined", "array-range", "parse-unit", "array-chunk", "array-head", "array-min", "common-prefix", "wrap-text", "tinycolor2", "fecha", "lz-string", "querystringify", "sql-escape-string", "parse-diff", "bytes", "toidentifier", "tiny-emitter", "is-gzip", "is-class", "is-negative", "fast-deep-equal", "isobject", "is-plain-object"].includes(entry.name) ? "master" : entry.name === "json-parse-better-errors" ? "latest" : entry.name === "laravel-crm" ? "2.2" : "main");
    assert.match(entry.repo, /^https:\/\/github\.com\//);
    assert.ok(["MIT", "Apache-2.0", "BSD-3-Clause", "ISC", "Unlicense", "Zlib", "CC0-1.0"].includes(entry.licence) || (entry.licence === "GPL-3.0" && entry.optIn === true));
    assert.equal(entry.count, Object.keys(entry.files).length);
    const licence = readFileSync(join(entry.folder, entry.licenseFile));
    assert.equal(sha256(licence), entry.licenseSha256);
    const note = readFileSync(join(entry.folder, PROVENANCE_NAME), "utf8");
    for (const value of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
      assert.ok(note.includes(value), `${entry.name} provenance names ${value}`);
    }
  }
});

test("invariant: no file from vendor/ is copied into Avante's MIT source tree", () => {
  assert.deepEqual(findVendorCopyFaults({ root: process.cwd(), folders: vendorRegistry.repos.map((entry) => entry.folder) }), []);
  assert.deepEqual(checkAbsorb(), []);

  const root = mkdtempSync(join(tmpdir(), "avante-vendor-copy-"));
  mkdirSync(join(root, "vendor", "one"), { recursive: true });
  mkdirSync(join(root, "packages", "engine"), { recursive: true });
  const owned = join(root, "vendor", "one", "SKILL.md");
  const copy = join(root, "packages", "engine", "SKILL.md");
  writeFileSync(owned, "the same words\n");
  writeFileSync(copy, "the same words\n");
  const faults = findVendorCopyFaults({ root, folders: ["vendor/one"] });
  assert.equal(faults.length, 1);
  assert.match(faults[0], /packages\/engine\/SKILL\.md is a copy of vendor\/one\/SKILL\.md/);

  writeFileSync(copy, "Avante's own words\n");
  assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/one"] }), []);
});

test("property: copying any vendor file into source is caught, and changing it clears the fault", () => {
  const rng = seeded(112);
  const root = mkdtempSync(join(tmpdir(), "avante-vendor-copy-prop-"));
  mkdirSync(join(root, "vendor", "one"), { recursive: true });
  mkdirSync(join(root, "src"), { recursive: true });
  for (let i = 0; i < 25; i += 1) {
    const name = `file-${Math.floor(rng() * 1e9)}.md`;
    const body = `vendor body ${i}-${rng()}\n`;
    writeFileSync(join(root, "vendor", "one", name), body);
    const copied = join(root, "src", `copy-${i}.md`);
    writeFileSync(copied, body);
    const faults = findVendorCopyFaults({ root, folders: ["vendor/one"] });
    assert.ok(faults.some((fault) => fault.includes(`src/copy-${i}.md`)), `copy ${i} was not caught`);
    writeFileSync(copied, `${body}changed`);
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/one"] }), []);
  }
});

test("invariant: every registered skill names its repo, licence and path", () => {
  assert.equal(registry.skills.length, 171);
  for (const skill of registry.skills) {
    assert.ok(typeof skill.repo === "string" && skill.repo.trim(), `${skill.name} has a repo`);
    assert.ok(typeof skill.licence === "string" && skill.licence.trim(), `${skill.name} has a licence`);
    assert.ok(typeof skill.path === "string" && skill.path.trim(), `${skill.name} has a path`);
    assert.ok(!skill.path.startsWith("/") && !skill.path.includes(".."), `${skill.name} path is safe`);
  }
  const vendored = registry.skills.filter((skill) => skill.source === "vendored");
  assert.equal(vendored.length, 87);
  for (const skill of vendored) {
    const entry = vendorRegistry.repos.find((repo) => repo.repo.endsWith(`/${skill.repo}`));
    assert.ok(entry, `${skill.name} names a vendored repo`);
    assert.equal(skill.licence, entry.licence);
    assert.ok(skill.path.startsWith(`${entry.folder}/`), `${skill.name} stays under ${entry.folder}`);
    assert.ok(existsSync(skill.path), `${skill.name} file exists at ${skill.path}`);
  }
});

test("property: mutating a skill's repo, licence or path is rejected", () => {
  const rng = seeded(7);
  const fields = ["repo", "licence", "path"];
  for (let i = 0; i < 30; i += 1) {
    const doc = JSON.parse(JSON.stringify({ skills: [registry.skills[Math.floor(rng() * registry.skills.length)]] }));
    const field = fields[Math.floor(rng() * fields.length)];
    delete doc.skills[0][field];
    assert.throws(() => validateRegistry(doc), new RegExp(`has no ${field}`));
  }
});

test("invariant: a repo with a non-permissive licence is refused", () => {
  const base = vendorRegistry.repos[0];
  const refused = [
    "CC-BY-NC-4.0", "CC-BY-NC-SA-4.0", "CC-BY-ND-4.0", "AGPL-3.0", "LGPL-3.0",
    "LicenseRef-Proprietary", "BUSL-1.1", "NOASSERTION", "LicenseRef-Remotion",
  ];
  for (const licence of refused) {
    assert.throws(
      () => validateVendorRegistry({ repos: [{ ...base, licence }] }),
      /licence .* is refused/,
      `${licence} was accepted`,
    );
  }
  for (const licence of ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC"]) {
    assert.doesNotThrow(() => validateVendorRegistry({ repos: [{ ...base, licence }] }));
  }
  // GPL-3.0 passes the free/open gate only as a whole opt-in vendor part.
  assert.throws(() => validateVendorRegistry({ repos: [{ ...base, licence: "GPL-3.0" }] }), /optIn: true/);
  assert.doesNotThrow(() => validateVendorRegistry({ repos: [{ ...base, licence: "GPL-3.0", optIn: true }] }));
});

test("property: any licence that bans commercial use or changes is refused", () => {
  const rng = seeded(31);
  const base = vendorRegistry.repos[1];
  const banned = ["NC", "ND", "GPL", "AGPL", "LGPL", "Proprietary", "BUSL", "NOASSERTION"];
  for (let i = 0; i < 100; i += 1) {
    const licence = `LicenseRef-${banned[Math.floor(rng() * banned.length)]}-${i}`;
    assert.throws(() => validateVendorRegistry({ repos: [{ ...base, licence }] }), /is refused/);
  }
});

test("invariant: all four agent entry points see the same skill list", () => {
  const lists = SKILL_ENTRY_POINTS.map((entryPoint) => skillListFor(registry, entryPoint));
  for (const list of lists) assert.deepEqual(list, lists[0]);
  assert.deepEqual(telegramSkillList(registry), lists[0]);
  assert.deepEqual(desktopSkillList(registry), lists[0]);
  assert.deepEqual(cliSkillList(registry), lists[0]);
  assert.deepEqual(engineSkillList(registry), lists[0]);
  assert.deepEqual(desktopSkills(registry), lists[0]);
  assert.deepEqual(telegramSkills(registry), lists[0]);
  assert.equal(lists[0].length, 171);

  for (const entry of SKILL_ENTRY_POINTS) {
    const out = spawnSync(process.execPath, ["scripts/skill-route.mjs", "--list", "--entry", entry, "--json"], {
      cwd: new URL("..", import.meta.url).pathname,
      encoding: "utf8",
    });
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(JSON.parse(out.stdout).skills, lists[0]);
  }
});

test("every entry point picks the named skill from plain words", () => {
  const text = "use the review skill";
  for (const entryPoint of SKILL_ENTRY_POINTS) {
    const picks = pickSkillsForEntryPoint({ entryPoint, registry, text, repo: "avante" });
    assert.equal(picks.length, 1, `${entryPoint} picked ${picks.map((pick) => pick.name).join(", ")}`);
    assert.equal(picks[0].name, "code-review-and-quality");
    assert.equal(picks[0].explicit, true);
  }
  assert.equal(explicitSkillPick(registry, "use the review skill").name, "code-review-and-quality");
  assert.equal(routeSkills({ registry, text, repo: "avante", entryPoint: "cli" })[0].name, "code-review-and-quality");
  assert.equal(taskSkillPicks({ id: "review", goal: text, steps: [] }, { registry, repo: "avante" })[0].name, "code-review-and-quality");
  assert.equal(pickForRow({ item: text, files: "" }, { registry })[0].name, "code-review-and-quality");
});

test("property: case and spacing variants of the plain-word request pick the review skill", () => {
  const rng = seeded(53);
  const forms = ["use the review skill", "USE THE REVIEW SKILL", "use  the  Review skill", "load the review skill", "apply the review skill", "pick the review skill"];
  for (let i = 0; i < files(rng); i += 1) {
    const form = forms[i % forms.length];
    const extra = i % 2 ? ` ${["check", "this", "diff", "now"][Math.floor(rng() * 4)]}` : "";
    const picks = pickSkills({ registry, text: `${form}${extra}`, repo: "avante", surface: SKILL_ENTRY_POINTS[i % 4] === "cli" ? "command" : "chat" });
    assert.equal(picks[0].name, "code-review-and-quality");
  }
});

function files(rng) {
  return 12 + Math.floor(rng() * 20);
}

test("CLI /skills lists the full registry and loads Markdown as-is", () => {
  const out = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", "/skills"], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
  assert.equal(out.status, 0, out.stderr);
  const parsed = JSON.parse(out.stdout);
  assert.equal(parsed.action, "list");
  assert.match(parsed.reply, /^171 skills: 35 mine, 16 absorbed, 87 vendored, 33 built in\./);
  assert.equal(parsed.reply, skillsListReply(registry));

  for (const action of ["/skills", "/skills list", "skills:", "skills: list", "skills list"]) {
    assert.deepEqual(parseSkillsCommand(action), { action: "list" }, action);
  }
  assert.deepEqual(parseSkillsCommand("/skills why"), { action: "why" });

  for (const skill of registry.skills.filter((item) => item.source === "vendored")) {
    const { markdown } = loadSkillMarkdown(registry, skill.name);
    assert.equal(markdown, readFileSync(skill.path, "utf8"), `${skill.name} Markdown is unchanged`);
    assert.match(markdown, /^---\n/);
  }
  const [block] = skillBlocksFor(process.cwd(), registry, [{ name: "code-review-and-quality" }]);
  assert.ok(block.includes("repo addyosmani/agent-skills, licence MIT, path vendor/agent-skills/skills/code-review-and-quality/SKILL.md"));
  assert.ok(block.includes("Multi-dimensional code review"));
});

test("the inventory documents cover all repos and the vendor registry check stays green", () => {
  const doc = ["absorb-agent-skills", "absorb-youtube-research", "absorb-pentest-builder", "absorb-game-chunk-a", "absorb-game-chunk-c", "absorb-creator-chunk-a", "absorb-outreach-chunk-b", "absorb-proposal-chunk-c", "absorb-webdesign", "absorb-parse-ms", "absorb-pretty-bytes", "absorb-yocto-queue", "absorb-quick-lru", "absorb-rfdc", "absorb-rgb-hex", "absorb-xml-escape", "absorb-mri", "absorb-fnv1a", "absorb-hex-rgb", "absorb-devalue", "absorb-strip-indent", "absorb-p-defer", "absorb-p-is-promise", "absorb-filter-obj", "absorb-map-obj", "absorb-is-number", "absorb-shebang-regex", "absorb-path-key", "absorb-is-stream", "absorb-is-docker", "absorb-ms", "absorb-leven", "absorb-escape-goat", "absorb-lowercase-keys", "absorb-json5", "absorb-kind-of", "absorb-object-assign", "absorb-decode-uri-component", "absorb-is-retry-allowed", "absorb-is-extglob", "absorb-is-primitive", "absorb-js-string-escape", "absorb-is-posix-bracket", "absorb-longest", "absorb-is-arrayish", "absorb-fast-safe-stringify", "absorb-cssesc", "absorb-array-find-index", "absorb-isarray", "absorb-is-buffer", "absorb-is-fullwidth-code-point", "absorb-is-hexadecimal", "absorb-is-whitespace-character", "absorb-is-alphabetical", "absorb-is-decimal", "absorb-is-word-character", "absorb-is-natural-number", "absorb-filename-regex", "absorb-arr-union", "absorb-is-whitespace", "absorb-is-lowercase", "absorb-is-uppercase", "absorb-is-function", "absorb-is-valid-glob", "absorb-is-url", "absorb-is-typedarray", "absorb-is-error", "absorb-is-alphanumeric", "absorb-is-es2016-keyword", "absorb-is-iterable", "absorb-is-negated-glob", "absorb-is-object-like", "absorb-is-positive", "absorb-is-base64", "absorb-is-domain-name", "absorb-is-defined", "absorb-is-var-name", "absorb-is-fn", "absorb-is-generator-fn", "absorb-is-letter", "absorb-is-observable", "absorb-is-git-url", "absorb-is-numeric", "absorb-utils-merge", "absorb-unpipe", "absorb-pify", "absorb-ee-first", "absorb-ieee754", "absorb-merge-descriptors", "absorb-mimic-response", "absorb-strict-uri-encode", "absorb-wrappy", "absorb-inherits", "absorb-bytes", "absorb-toidentifier", "absorb-is-png", "absorb-tiny-emitter", "absorb-is-gif", "absorb-is-webp", "absorb-is-gzip", "absorb-is-jpg", "absorb-is-class", "absorb-is-negative", "absorb-strip-json-comments", "absorb-is-plain-object", "absorb-isobject", "absorb-fast-deep-equal", "absorb-uint8array-extras", "absorb-is-obj", "absorb-detect-indent", "absorb-indent-string", "absorb-trim-newlines", "absorb-camelcase", "absorb-decamelize", "absorb-fresh", "absorb-etag", "absorb-vary", "absorb-range-parser", "absorb-forwarded", "absorb-is-absolute-url", "absorb-validate-npm-package-name", "absorb-filenamify", "absorb-resolve-uri", "absorb-minimatch", "absorb-semver", "absorb-ansi-regex", "absorb-mime", "absorb-ini", "absorb-is-ip", "absorb-negotiator", "absorb-ssri", "absorb-pretty-ms", "absorb-html-escaper", "absorb-regex-escape", "absorb-url-join", "absorb-p-timeout", "absorb-p-map", "absorb-strip-comments", "absorb-ansi-styles", "absorb-array-unique", "absorb-cli-boxes", "absorb-emoji-regex", "absorb-json-parse-better-errors", "absorb-sprintf-js", "absorb-json-stringify-safe", "absorb-hash-sum", "absorb-arr-flatten", "absorb-array-slice", "absorb-html-tags", "absorb-split-on-first", "absorb-to-fast-properties", "absorb-has-own-prop", "absorb-repeat-element", "absorb-trim-right", "absorb-dashify", "absorb-trim-off-newlines", "absorb-detect-newline", "absorb-array-equal", "absorb-trim-left", "absorb-strip-bom-string", "absorb-is-empty-obj", "absorb-is-undefined", "absorb-array-range", "absorb-array-union", "absorb-parse-unit", "absorb-split-lines", "absorb-titleize", "absorb-in-range", "absorb-array-chunk", "absorb-array-head", "absorb-array-min", "absorb-array-shuffle", "absorb-common-prefix", "absorb-wrap-text", "absorb-tinycolor2", "absorb-fecha", "absorb-fraction.js", "absorb-lz-string", "absorb-querystringify", "absorb-sql-escape-string", "absorb-udsv", "absorb-parse-diff", "absorb-normalize-url", "absorb-is-unsafe", "absorb-agent-loop-guard", "absorb-p-throttle", "absorb-toml", "roadmap"]
    .map((name) => readFileSync(`docs/${name}.md`, "utf8")).join("\n");
  for (const name of vendorRegistry.repos.map((entry) => entry.name)) assert.ok(doc.includes(`vendor/${name}`), name);
  for (const repo of ["anthropics/claude-quickstarts", "wshobson/agents", "anthropics/knowledge-work-plugins", "addyosmani/agent-skills", "cicero343/pentest-builder"]) {
    assert.ok(doc.includes(repo), `inventory names ${repo}`);
  }
});

test("R-505 no-copy guard skips only the root .consumers checkout and catches nested copies", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-copy-skip-"));
  try {
    mkdirSync(join(root, "vendor", "demo"), { recursive: true });
    mkdirSync(join(root, ".consumers", "site"), { recursive: true });
    mkdirSync(join(root, "packages", ".consumers"), { recursive: true });
    const body = "export const vendorPart = 1;\n";
    writeFileSync(join(root, "vendor", "demo", "part.js"), body);
    writeFileSync(join(root, ".consumers", "site", "part.js"), body);
    writeFileSync(join(root, "packages", "copied.js"), body);
    writeFileSync(join(root, "packages", ".consumers", "copied.js"), body);
    writeFileSync(join(root, "packages", "own.js"), "export const own = 1;\n");
    writeFileSync(join(root, "packages", ".consumers", "own.js"), "export const nestedOwn = 2;\n");
    const digest = sha256(readFileSync(join(root, "vendor", "demo", "part.js")));
    assert.deepEqual(vendorDigests(root, "vendor/demo"), new Map([[digest, "vendor/demo/part.js"]]));
    for (const file of [".consumers/site/part.js", "packages/.consumers/copied.js", "packages/copied.js"]) {
      assert.equal(sha256(readFileSync(join(root, file))), digest);
    }
    const faults = findVendorCopyFaults({ root, folders: ["vendor/demo"] });
    const suffix = " is a copy of vendor/demo/part.js; vendor files stay under vendor/";
    assert.deepEqual(new Set(faults), new Set([
      "packages/.consumers/copied.js" + suffix,
      "packages/copied.js" + suffix,
    ]));
    writeFileSync(join(root, "packages", "copied.js"), "export const replacement = 1;\n");
    writeFileSync(join(root, "packages", ".consumers", "copied.js"), "export const nestedReplacement = 2;\n");
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/demo"] }), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
