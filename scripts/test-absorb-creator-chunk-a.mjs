#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-creator-chunk-a — links 71–77: creator discovery and analytics.

   Licence gate first. Four MIT repos are vendored whole; three repos with no
   licence file at the pinned commit stay out with the reason recorded.
   Invariants proved here:
   1. Every whole vendor tree has its own licence file and pinned commit.
   2. No vendor file is copied into Avante's MIT source tree.
   3. A missing optional Meta/Instagram token gives one plain line and never
      crashes the part (module, property matrix and CLI).
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  ABSORB_LINK_COUNT,
  isPermissiveAbsorbLicence,
  validateAbsorbLedger,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import {
  CREATOR_PART_IDS,
  CREATOR_PARTS,
  META_TOKEN_ENVS,
  creatorPartStatus,
  creatorStatusLines,
  creatorTokenLine,
  discoverCreatorParts,
  findMetaToken,
  hasMetaToken,
} from "../packages/avante-engine-sdk/src/creator-tools.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { checkAbsorb, findVendorCopyFaults } from "./check-absorb.mjs";
import { validateVendorRegistry, verifyRepo, verifyVendorRepos } from "./vendor-agents.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");

const CHUNK = [
  { link: 71, repo: "oratis/influencex", commit: "97d3bcc0c650d6702b6c92b1378a380a5617a04e", spdx: "MIT", bytes: 1080, hash: "4698d5db5bc7ae9f08c7dd1178aa47768bdd7572c9aa1914195370d52e0541f5", name: "influencex", count: 325, totalBytes: 3443953 },
  { link: 72, repo: "iftechio/easykol-skills", commit: "2724beeada3ffb25731776158cd82545d35ad35e", spdx: "NOASSERTION", name: "easykol-skills" },
  { link: 73, repo: "tigerless-labs/influencer-discovery", commit: "5762bd82cca37e78b4f2e25abe64e09695cea216", spdx: "NOASSERTION", name: "influencer-discovery" },
  { link: 74, repo: "Crynge/InfluencerHub", commit: "c3c5b4527ba6cc47f69c35dc61f387af3985320c", spdx: "NOASSERTION", name: "InfluencerHub" },
  { link: 75, repo: "disit-tech/viral-scout", commit: "005598a007e81664fcb8b017fae74f5dc2cd2253", spdx: "MIT", bytes: 1076, hash: "53b9f517314fb0c314ff3e58ebf1153c6706aa8fad4496d1aa25899b3321db91", name: "viral-scout", count: 453, totalBytes: 25648995 },
  { link: 76, repo: "BenAbdou1001/creator-analytics", commit: "3c17dc8638fe3543fc00b3de0ae338652eae4ac6", spdx: "MIT", bytes: 1076, hash: "3826b98e49b72caef27acc634576a646d459884dc8bdb046683e74906ae26015", name: "creator-analytics", count: 252, totalBytes: 4135218 },
  { link: 77, repo: "BilalTariq01/instagram-analytics-mcp", commit: "82c3017c52915b71fa884ef789edeea86364bbb8", spdx: "MIT", bytes: 1087, hash: "134c6e1d40226053c57ca8f6615bc3c946fcc6d86d73effd025c433bf1ee1523", name: "instagram-analytics-mcp", count: 61, totalBytes: 551392 },
];
const VENDORED = CHUNK.filter((item) => item.spdx === "MIT");
const LEFT_OUT = CHUNK.filter((item) => item.spdx !== "MIT");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("licence gate: chunk A URLs, full commits and pinned licences verify offline", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ABSORB_LINK_COUNT, 111);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.match(ledger.brief, /creator discovery and analytics chunk A \(links 71–77/);
  assert.match(ledger.brief, /R-128 \(networking and Godot CI chunk C, links 68–70\)/);
  for (const item of CHUNK) {
    const row = ledger.rows.find((entry) => entry.link === item.link);
    assert.ok(row, `link ${item.link} is in the ledger`);
    assert.deepEqual([row.link, row.repo, row.url, row.commit, row.spdx, row.copied], [
      item.link, item.repo, `https://github.com/${item.repo}`, item.commit, item.spdx, [],
    ]);
    assert.equal(row.speed, "Not about speed; no before/after claim.");
    assert.ok(row.what && row.taken && row.skipped);
    if (item.spdx === "MIT") {
      assert.ok(isPermissiveAbsorbLicence(row.spdx), `${item.repo} is permissive`);
      assert.equal(row.licenseFile, "LICENSE");
      assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${item.repo}/${item.commit}/LICENSE`);
      assert.deepEqual([row.licenseBytes, row.licenseSha256], [item.bytes, item.hash]);
      assert.equal(row.vendored, `vendor/${item.name}`);
      assert.equal(row.optIn, true);
      assert.match(row.build, /not installed|build skipped/i);
      assert.match(row.taken, /no vendor code copied into Avante MIT files/i);
      const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
      assert.equal(raw.length, item.bytes);
      assert.equal(sha256(raw), item.hash);
    } else {
      assert.deepEqual([row.licenseFile, row.licenseUrl, row.licenseSha256, row.licenseBytes], [null, null, null, null]);
      assert.equal(row.vendored, undefined);
      assert.equal(existsSync(join(ROOT, "vendor", item.name)), false);
      assert.match(row.taken, /no (?:vendor folder and no file|code) copied/i);
      assert.match(row.skipped, new RegExp(`no licence file at ${item.commit}`, "i"));
      assert.match(row.taken + row.skipped, /NOASSERTION/);
    }
  }
  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.match(generated, /- Links: 111/);
  // Helio is reference-only; keep all per-tree licence checks below.
  assert.match(generated, /^- Whole vendor trees: 36$/m);
  for (const item of CHUNK) {
    assert.ok(generated.includes(`https://github.com/${item.repo}`), `${item.repo} URL is in the generated doc`);
    assert.ok(generated.includes(item.commit), `${item.repo} full commit is in the generated doc`);
  }
});

test("whole vendor trees: four MIT parts keep own licences, provenance and notices", () => {
  validateVendorRegistry(vendorRegistry);
<<<<<<< HEAD
  assert.equal(vendorRegistry.repos.length, 55);
=======
  assert.equal(vendorRegistry.repos.length, 56);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  for (const item of VENDORED) {
    const entry = vendorRegistry.repos.find((repo) => repo.name === item.name);
    const row = ledger.rows.find((entryRow) => entryRow.link === item.link);
    assert.ok(entry, `${item.name} is in the vendor registry`);
    assert.deepEqual([entry.repo, entry.folder, entry.commit, entry.licence, entry.licenseFile, entry.branch], [
      `https://github.com/${item.repo}`, `vendor/${item.name}`, item.commit, item.spdx, "LICENSE", "main",
    ]);
    assert.deepEqual([entry.optIn, entry.count, entry.bytes], [true, item.count, item.totalBytes]);
    assert.equal(entry.licenseSha256, row.licenseSha256);
    assert.match(entry.buildNote, /not installed|build skipped/i);
    assert.ok(existsSync(join(ROOT, entry.folder, "AVANTE-PROVENANCE.md")), `${item.name} has provenance`);
    assert.equal(readFileSync(join(ROOT, entry.folder, "LICENSE")).length, item.bytes);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
    const notice = licences.entries.find((noticeEntry) => noticeEntry.id === item.name);
    assert.ok(notice, `${item.name} has a licenses.json entry`);
    assert.deepEqual([notice.optIn, notice.licence, notice.licenceUrl, notice.paths, notice.modified], [
      true, item.spdx, row.licenseUrl, [`vendor/${item.name}/`], false,
    ]);
    assert.ok(existsSync(join(ROOT, entry.folder, ".gitignore")), `${item.name} keeps its upstream .gitignore`);
  }
  for (const item of LEFT_OUT) {
    assert.equal(vendorRegistry.repos.some((entry) => entry.name === item.name || entry.repo.endsWith(`/${item.repo}`)), false);
    assert.equal(licences.entries.some((entry) => entry.source === `https://github.com/${item.repo}`), false);
  }
<<<<<<< HEAD
  assert.equal(licences.entries.length, 102);
=======
  assert.equal(licences.entries.length, 103);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  assert.ok(!licences.entries.some((entry) => entry.id === "helio-sequencer"));
  assert.deepEqual(verifyVendorRepos({ root: ROOT, registry: vendorRegistry }), []);
  assert.deepEqual(checkAbsorb(), []);
});

test("invariant: every whole vendor repo has its own licence file and pinned commit", () => {
  for (const entry of vendorRegistry.repos) {
    assert.match(entry.commit, /^[0-9a-f]{40}$/, `${entry.name} has a full pinned commit`);
    assert.match(entry.repo, /^https:\/\/github\.com\//, `${entry.name} names its URL`);
    assert.ok(entry.licenseFile && existsSync(join(ROOT, entry.folder, entry.licenseFile)), `${entry.name} has own licence file`);
    const raw = readFileSync(join(ROOT, entry.folder, entry.licenseFile));
    assert.equal(sha256(raw), entry.licenseSha256, `${entry.name} licence matches its pin`);
    assert.ok(raw.length > 0, `${entry.name} licence is not empty`);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  }
  for (const item of VENDORED) {
    const entry = vendorRegistry.repos.find((repo) => repo.name === item.name);
    const wrongHash = { ...entry, licenseSha256: "0".repeat(64) };
    assert.ok(verifyRepo({ root: ROOT, entry: wrongHash }).some((fault) => /does not match the pinned licence sha256/.test(fault)));
    const missingLicence = { ...entry, licenseFile: "NO-LICENSE" };
    assert.ok(verifyRepo({ root: ROOT, entry: missingLicence }).some((fault) => /NO-LICENSE is missing/.test(fault)));
    for (const licence of ["NOASSERTION", "CC-BY-NC-4.0", "CC-BY-ND-4.0", "LicenseRef-Proprietary"]) {
      assert.throws(() => validateVendorRegistry({ repos: [{ ...entry, licence }] }), /is refused/);
    }
  }
  const badLedger = structuredClone(ledger);
  badLedger.rows.find((row) => row.link === 71).commit = "97d3bcc0c650";
  assert.throws(() => validateAbsorbLedger(badLedger), /full 40-character commit/);
  badLedger.rows.find((row) => row.link === 71).commit = CHUNK[0].commit;
  badLedger.rows.find((row) => row.link === 71).licenseSha256 = "not-a-sha";
  assert.throws(() => validateAbsorbLedger(badLedger), /invalid licenseSha256/);
});

test("every new vendor manifest file is tracked in git, including ignored upstream paths", () => {
  for (const item of VENDORED) {
    const entry = vendorRegistry.repos.find((repo) => repo.name === item.name);
    const listed = spawnSync("git", ["ls-files", "--", entry.folder], { cwd: ROOT, encoding: "utf8" });
    assert.equal(listed.status, 0, listed.stderr);
    const tracked = new Set(listed.stdout.split("\n").filter(Boolean).map((file) => file.slice(entry.folder.length + 1)));
    const missing = Object.keys(entry.files).filter((file) => !tracked.has(file));
    assert.deepEqual(missing, [], `${item.name} has manifest files that are not tracked in git`);
    const ignored = spawnSync("git", ["status", "--porcelain", "--ignored", "--", entry.folder], { cwd: ROOT, encoding: "utf8" });
    assert.equal(ignored.status, 0, ignored.stderr);
    assert.ok(!/^!!/m.test(ignored.stdout), `${item.name} leaves ignored files outside git`);
    assert.ok(Object.keys(entry.files).includes(".gitignore"), `${item.name} keeps its .gitignore in the manifest`);
  }
});

test("invariant: no vendor file from chunk A is copied into Avante's MIT source tree", () => {
  assert.deepEqual(
    findVendorCopyFaults({ root: ROOT, folders: vendorRegistry.repos.map((entry) => entry.folder) }),
    [],
  );
  assert.deepEqual(checkAbsorb(), []);
  assert.equal(ledger.rows.filter((row) => CHUNK.some((item) => item.link === row.link)).every((row) => row.copied.length === 0), true);

  // Counterexample for each new vendor tree: a byte-identical copy outside vendor/ is caught.
  for (const item of VENDORED) {
    const root = mkdtempSync(join(tmpdir(), `avante-creator-copy-${item.name}-`));
    mkdirSync(join(root, "vendor", "one"), { recursive: true });
    mkdirSync(join(root, "packages", "creator"), { recursive: true });
    const bytes = readFileSync(join(ROOT, "vendor", item.name, "LICENSE"));
    writeFileSync(join(root, "vendor", "one", "LICENSE"), bytes);
    writeFileSync(join(root, "packages", "creator", `${item.name}.txt`), bytes);
    const faults = findVendorCopyFaults({ root, folders: ["vendor/one"] });
    assert.ok(faults.some((fault) => fault.includes(`packages/creator/${item.name}.txt`)), `${item.name} copy was not caught`);
    writeFileSync(join(root, "packages", "creator", `${item.name}.txt`), Buffer.concat([bytes, Buffer.from("changed")]));
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/one"] }), []);
  }
});

test("missing optional Instagram token gives one plain line and never crashes (module + property)", () => {
  assert.deepEqual(CREATOR_PART_IDS, ["influencex", "viral-scout", "creator-analytics", "instagram-analytics-mcp"]);
  assert.equal(CREATOR_PARTS.length, 4);
  const clean = creatorPartStatus({});
  assert.equal(clean.length, 4);
  const instagram = clean.find((part) => part.id === "instagram-analytics-mcp");
  assert.equal(instagram.loaded, true);
  assert.equal(instagram.ready, false);
  assert.match(instagram.line, /^instagram-analytics-mcp: token missing; set /);
  assert.ok(!instagram.line.includes("\n"));
  for (const key of META_TOKEN_ENVS) assert.ok(instagram.line.includes(key), `missing-token line names ${key}`);
  for (const part of clean.filter((item) => item.id !== "instagram-analytics-mcp")) {
    assert.equal(part.loaded, true);
    assert.equal(part.ready, true);
    assert.match(part.line, /no token needed/);
    assert.ok(!part.line.includes("\n"));
  }
  const lines = creatorStatusLines({});
  assert.equal(lines.length, 4);
  assert.equal(lines.every((line) => !line.includes("\n") && line.length > 0), true);

  const rng = seeded(171);
  for (let i = 0; i < 120; i += 1) {
    const env = {};
    let present = null;
    let secret = null;
    for (const key of META_TOKEN_ENVS) {
      const roll = Math.floor(rng() * 6);
      if (roll === 0) env[key] = "   ";
      else if (roll === 1) env[key] = "";
      else if (roll === 2) env[key] = null;
      else if (roll === 3) env[key] = undefined;
      else if (roll === 4) env[key] = 17;
      else {
        const value = `secret-${i}-${key}`;
        env[key] = value;
        if (!present) { present = { key, value }; secret = value; }
      }
    }
    assert.equal(hasMetaToken(env), Boolean(present));
    const status = creatorPartStatus(env).find((part) => part.id === "instagram-analytics-mcp");
    assert.equal(status.ready, Boolean(present));
    assert.equal(status.line.includes("\n"), false);
    if (present) {
      assert.match(status.line, /token present/i);
      assert.ok(status.line.includes(present.key), `line names token source ${present.key}`);
      assert.ok(!status.line.includes(secret), "token value is never leaked");
      assert.equal(findMetaToken(env).key, present.key);
    } else {
      assert.match(status.line, /^instagram-analytics-mcp: token missing; set /);
    }
  }

  const prefs = { META_ACCESS_TOKEN: "meta-token", INSTAGRAM_ACCESS_TOKEN: "ig-token" };
  assert.equal(findMetaToken(prefs).key, "INSTAGRAM_ACCESS_TOKEN");
  assert.equal(creatorPartStatus(prefs).find((part) => part.id === "instagram-analytics-mcp").ready, true);
  const throwing = new Proxy({}, { get() { throw new Error("env boom"); } });
  const throwingGetter = Object.defineProperty({}, "META_ACCESS_TOKEN", { get() { throw new Error("getter boom"); } });
  for (const env of [undefined, null, "", 42, [], Object.create(null), throwing, throwingGetter]) {
    assert.doesNotThrow(() => creatorStatusLines(env), "environment read never throws");
    const line = creatorTokenLine("instagram-analytics-mcp", env);
    assert.match(line, /^instagram-analytics-mcp: token missing; set /);
    assert.ok(!line.includes("\n"));
  }
  assert.match(creatorTokenLine("not-a-part", {}), /unknown creator part/);
  assert.ok(discoverCreatorParts("viral outliers", {}).some((item) => item.id === "viral-scout"));
  assert.ok(discoverCreatorParts("csv analytics", {}).some((item) => item.id === "creator-analytics"));
  assert.ok(discoverCreatorParts("kol contacts roi", {}).some((item) => item.id === "influencex"));
  assert.ok(discoverCreatorParts("instagram reach", {}).some((item) => item.id === "instagram-analytics-mcp"));
});

test("missing token CLI: status and token report one plain line and exit 0", () => {
  const env = { ...process.env };
  for (const key of META_TOKEN_ENVS) delete env[key];
  const run = (...args) => spawnSync(process.execPath, ["scripts/ava-creators.mjs", ...args], { cwd: ROOT, encoding: "utf8", env });
  const status = run("status");
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.stderr, "");
  const lines = status.stdout.trimEnd().split("\n");
  assert.equal(lines.length, 4);
  assert.ok(lines.some((line) => /^instagram-analytics-mcp: token missing; set /.test(line)));
  const token = run("token", "instagram-analytics-mcp");
  assert.equal(token.status, 0, token.stderr);
  assert.equal(token.stderr, "");
  assert.equal(token.stdout.trimEnd().split("\n").length, 1);
  assert.match(token.stdout, /^instagram-analytics-mcp: token missing; set /);
  assert.equal(token.stdout.includes("\n"), true, "CLI prints one line with a final newline");
  assert.equal(token.stdout.trimEnd().includes("\n"), false);
  const unknown = run("token", "nope");
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /usage: token <part-id>/);
  const discovered = run("discover", "instagram", "reach");
  assert.equal(discovered.status, 0, discovered.stderr);
  assert.ok(JSON.parse(discovered.stdout).some((part) => part.id === "instagram-analytics-mcp"));
  const parts = run("parts");
  assert.equal(parts.status, 0, parts.stderr);
  const listed = JSON.parse(parts.stdout);
  assert.equal(listed.length, 4);
  assert.equal(listed.every((part) => part.folderPresent === true), true);
});
