#!/usr/bin/env node
/* R-530 (pass 97): the vendored MIT parse-ms part backs panel formatTimer and fixes minute carry. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatTimer } from "../packages/avante-engine-sdk/src/parse-ms.js";
import { createToolCall, formatTimer as panelFormatTimer, toolCallView } from "../packages/avante-engine-sdk/src/panel.js";
import parseMilliseconds from "../vendor/parse-ms/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

/** The exact old hand-written formatTimer body, kept here as the comparison oracle. */
function oldFormatTimer(ms) {
  const number = Number(ms);
  const nonNegative = Number.isFinite(number) && number >= 0 ? number : 0;
  const total = Math.max(0, Math.round(nonNegative));
  if (total < 1000) return `${total}ms`;
  const seconds = total / 1000;
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

test("R-530 absorb: parse-ms is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "parse-ms");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/parse-ms");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "c065907a36031d0ec5eadd99d93d5a4caf48c376");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/parse-ms");
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 14828);
  assert.ok(existsSync(join(root, "vendor", "parse-ms", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "parse-ms", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "parse-ms", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "parse-ms", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "parse-ms", "package.json"));
  assert.equal(pkg.name, "parse-ms");
  assert.equal(pkg.version, "5.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "parse-ms", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /c065907a36031d0ec5eadd99d93d5a4caf48c376/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "parse-ms", file))), digest, `${file} hash`);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "parse-ms" && item.licence === "MIT" && item.paths.includes("vendor/parse-ms/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("parse-ms 5.0.0"));
});

test("R-530 invariant: formatTimer matches the old output on seeded inputs wherever the old output is valid", () => {
  const rng = seeded(530);
  let matched = 0;
  let carried = 0;
  for (let i = 0; i < 1200; i += 1) {
    const value = rng() * 7_200_000;
    const before = oldFormatTimer(value);
    const after = formatTimer(value);
    if (/^\d+m 60s$/.test(before)) {
      const minutes = Number(before.split("m ")[0]);
      assert.equal(after, `${minutes + 1}m 00s`, `carry sample ${i}: ${value} old ${before}`);
      carried += 1;
    } else {
      assert.equal(after, before, `match sample ${i}: ${value}`);
      matched += 1;
    }
    assert.ok(!/^\d+m 60s$/.test(after), `output never reports 60 seconds: ${after}`);
  }
  assert.ok(matched > 900, `compared ${matched} valid old samples`);
  assert.ok(carried > 0, `saw ${carried} old carry bugs`);
  assert.equal(formatTimer(0), oldFormatTimer(0));
  assert.equal(formatTimer(1000), "1.0s");
  assert.equal(formatTimer(65000), "1m 05s");
  assert.equal(formatTimer(119499), oldFormatTimer(119499));
  assert.equal(formatTimer(-5), "0ms");
  assert.equal(formatTimer(Number.NaN), "0ms");
  assert.equal(formatTimer(Number.POSITIVE_INFINITY), "0ms");
});

test("R-530 fail-before / pass-after: old formatTimer printed 1m 60s at 119999 ms and new prints 2m 00s", () => {
  assert.equal(oldFormatTimer(119999), "1m 60s", "old code fails the carry case");
  assert.equal(formatTimer(119999), "2m 00s", "new code passes the carry case");
  assert.equal(oldFormatTimer(119500), "1m 60s");
  assert.equal(formatTimer(119500), "2m 00s");
  assert.equal(oldFormatTimer(3_599_999), "59m 60s");
  assert.equal(formatTimer(3_599_999), "60m 00s");
  assert.equal(oldFormatTimer(119499), "1m 59s");
  assert.equal(formatTimer(119499), "1m 59s");
  assert.match(formatTimer(119999), /^\d+m (?:0\d|[1-5]\d)s$/);
});

test("R-530 call site: panel.js uses the adapter and has no hand-written minute/rest decomposition", () => {
  const source = read("packages", "avante-engine-sdk", "src", "panel.js");
  const adapter = read("packages", "avante-engine-sdk", "src", "parse-ms.js");
  assert.match(source, /import \{ formatTimer \} from "\.\/parse-ms\.js";/);
  assert.match(source, /export \{ escapeHtml, formatTimer \};/);
  assert.doesNotMatch(source, /export function formatTimer/);
  assert.doesNotMatch(source, /Math\.floor\(seconds \/ 60\)/);
  assert.doesNotMatch(source, /Math\.round\(seconds % 60\)/);
  assert.match(adapter, /import parseMilliseconds from "\.\.\/\.\.\/\.\.\/vendor\/parse-ms\/index\.js";/);
  assert.equal(panelFormatTimer, formatTimer);
  assert.equal(parseMilliseconds(119999).minutes, 1);
  assert.equal(parseMilliseconds(119999).seconds, 59);
  const call = createToolCall({ id: "c1", name: "run", args: {}, startedAt: 0, status: "running" });
  assert.equal(toolCallView(call, 119999).timer, "2m 00s");
});
