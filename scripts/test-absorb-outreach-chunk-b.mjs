#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-outreach-chunk-b — links 78–85: outreach and pipeline (CRM + email).

   Licence gate first. Seven MIT/Apache repos are vendored whole; Twenty stays
   reference only because its LICENSE mixes AGPL-3.0 with commercial Enterprise
   files (and MIT packages). Invariants proved here:
   1. Every absorbed repo has its own licence file and pinned commit.
   2. No vendor file is copied into Avante's MIT source tree.
   3. Missing optional tokens give one plain line and never crash.
   4. Deals keep a next-step date; drafts never send without Andy's yes; a reply
      stops follow-ups; secrets are redacted before a draft is returned.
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
  OUTREACH_PARTS,
  OUTREACH_PART_IDS,
  OUTREACH_TOKEN_ENVS,
  PIPELINE_STAGES,
  PRIVACY_RULES,
  approveDraft,
  canFollowUp,
  createDeal,
  dealErrors,
  draftFollowUp,
  draftOutreach,
  dueDeals,
  findOptionalToken,
  handleReply,
  moveDeal,
  outreachPartStatus,
  outreachStatusLines,
  outreachTokenLine,
  pipelineSummary,
  redactSecrets,
  sendDraft,
  updateDeal,
} from "../packages/avante-engine-sdk/src/outreach-tools.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { checkAbsorb, findVendorCopyFaults } from "./check-absorb.mjs";
import { validateVendorRegistry, verifyRepo, verifyVendorRepos } from "./vendor-agents.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");

const TWENTY = {
  link: 78,
  repo: "twentyhq/twenty",
  commit: "4f55eabc8011d3a1d003073f015f2394ebe8d7ba",
  bytes: 39965,
  hash: "caece25ff05e7058a8fd98c34313757ed48d5e9304e0aeb7875d4b11de77bc01",
};
const VENDORED = [
  { link: 79, repo: "krayin/laravel-crm", commit: "d8f56150214ac5f89f3f6f5fc10e9254e84ec567", spdx: "MIT", bytes: 1078, hash: "a76aa4a4405c85ff25e705a6b715996623b86a6b053211726338c5dcc0357352", name: "laravel-crm", branch: "2.2", licenseFile: "LICENSE", count: 1397, totalBytes: 45349911 },
  { link: 80, repo: "Channel-Wise/outreach-wise", commit: "36e91b262f568104ce9bf29479bc28d154fde5bb", spdx: "MIT", bytes: 1069, hash: "6f06e87e7a446d32c22b6071d52f8b01214b21ba5244cf8e9bd4ea83103242f4", name: "outreach-wise", branch: "main", licenseFile: "LICENSE", count: 110, totalBytes: 3439916 },
  { link: 81, repo: "AbdelftahZowail/Quickly", commit: "df59cb62bb22ea983b66c5e33489da930c4427c7", spdx: "MIT", bytes: 1077, hash: "1a8c11047289c5100af995238bcca80eff2f422e5f983560bfb1910113d2bc02", name: "quickly", branch: "main", licenseFile: "LICENSE", count: 375, totalBytes: 9762408 },
  { link: 82, repo: "Bhanuteja005/openprospect", commit: "6c11160dadfbc826c17dfcb0022ad16b8ed46a44", spdx: "MIT", bytes: 1082, hash: "440a95d72fa4e0817c576faa9b71f149ebbcd1c88652dfe19c218db66640b9fe", name: "openprospect", branch: "main", licenseFile: "LICENSE", count: 121, totalBytes: 500765 },
  { link: 83, repo: "Makeph/coldforge", commit: "2cb96aa98c8e15ceb1cdce19b116e5da610978be", spdx: "MIT", bytes: 1063, hash: "2149dd63f46268f43dd9cb0f01806b49cf7649007ac105b6a9c42363f9ba3bdf", name: "coldforge", branch: "main", licenseFile: "LICENSE", count: 63, totalBytes: 302468 },
  { link: 84, repo: "eracle/OpenOutreach", commit: "4e1b6464e67795e544f2b23269daa8adcd81cd46", spdx: "Apache-2.0", bytes: 11358, hash: "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30", name: "openoutreach", branch: "main", licenseFile: "LICENCE.md", count: 42, totalBytes: 7490056 },
  { link: 85, repo: "contactout/campaigns", commit: "feceec7cf31839d81d56669a74b3e664956b3c0d", spdx: "MIT", bytes: 1067, hash: "b676e5118934299f0de66d4c79d1649abec73818d24cb4480750c1d84679ac53", name: "campaigns", branch: "main", licenseFile: "LICENSE", count: 671, totalBytes: 12533744 },
];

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

test("licence gate: chunk B URLs, commits and pinned licences verify offline", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ABSORB_LINK_COUNT, 111);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.match(ledger.brief, /growth-repo outreach and pipeline chunk B \(links 78–85/);
  assert.match(ledger.brief, /creator discovery and analytics chunk A \(links 71–77/);
  assert.match(ledger.brief, /R-128 \(networking and Godot CI chunk C, links 68–70\)/);

  const twenty = ledger.rows.find((row) => row.link === TWENTY.link);
  assert.ok(twenty);
  assert.deepEqual([twenty.repo, twenty.url, twenty.commit, twenty.spdx, twenty.copied], [
    TWENTY.repo, `https://github.com/${TWENTY.repo}`, TWENTY.commit, "AGPL-3.0", [],
  ]);
  assert.equal(twenty.licenseFile, "LICENSE");
  assert.equal(twenty.licenseUrl, `https://raw.githubusercontent.com/${TWENTY.repo}/${TWENTY.commit}/LICENSE`);
  assert.deepEqual([twenty.licenseBytes, twenty.licenseSha256], [TWENTY.bytes, TWENTY.hash]);
  assert.equal(twenty.vendored, undefined);
  assert.equal(existsSync(join(ROOT, "vendor/twenty")), false);
  assert.match(twenty.skipped, /mixed AGPL-3\.0\/commercial Enterprise\/MIT LICENSE/i);
  assert.match(twenty.skipped, /4\.1 GB|size is too large/i);
  assert.match(twenty.taken, /no vendor folder and no twenty code copied/i);
  assert.equal(twenty.speed, "Not about speed; no before/after claim.");

  for (const item of VENDORED) {
    const row = ledger.rows.find((entry) => entry.link === item.link);
    assert.ok(row, `link ${item.link} is in the ledger`);
    assert.deepEqual([row.link, row.repo, row.url, row.commit, row.spdx, row.copied], [
      item.link, item.repo, `https://github.com/${item.repo}`, item.commit, item.spdx, [],
    ]);
    assert.ok(isPermissiveAbsorbLicence(row.spdx), `${item.repo} is permissive`);
    assert.equal(row.licenseFile, item.licenseFile);
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${item.repo}/${item.commit}/${item.licenseFile}`);
    assert.deepEqual([row.licenseBytes, row.licenseSha256], [item.bytes, item.hash]);
    assert.equal(row.vendored, `vendor/${item.name}`);
    assert.equal(row.optIn, true);
    assert.match(row.build, /not installed|build skipped/i);
    assert.match(row.taken, /no vendor code copied into Avante MIT files/i);
    assert.match(row.skipped, /not run|not built|not needed/i);
    assert.equal(row.speed, "Not about speed; no before/after claim.");
    const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
    assert.equal(raw.length, item.bytes);
    assert.equal(sha256(raw), item.hash);
  }

  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.match(generated, /- Links: 111/);
  // Helio is reference-only; keep all per-tree licence checks below.
  assert.match(generated, /^- Whole vendor trees: 36$/m);
  for (const repo of [TWENTY, ...VENDORED]) {
    assert.ok(generated.includes(`https://github.com/${repo.repo}`), `${repo.repo} URL is in the generated doc`);
    assert.ok(generated.includes(repo.commit), `${repo.repo} full commit is in the generated doc`);
  }
});

test("whole vendor trees: seven MIT/Apache parts keep own licences, provenance and notices", () => {
  validateVendorRegistry(vendorRegistry);
<<<<<<< HEAD
  assert.equal(vendorRegistry.repos.length, 55);
=======
  assert.equal(vendorRegistry.repos.length, 56);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  for (const item of VENDORED) {
    const entry = vendorRegistry.repos.find((repo) => repo.name === item.name);
    const row = ledger.rows.find((ledgerRow) => ledgerRow.link === item.link);
    assert.ok(entry, `${item.name} is in the vendor registry`);
    assert.deepEqual([entry.repo, entry.folder, entry.commit, entry.branch, entry.licence, entry.licenseFile], [
      `https://github.com/${item.repo}`, `vendor/${item.name}`, item.commit, item.branch, item.spdx, item.licenseFile,
    ]);
    assert.deepEqual([entry.optIn, entry.count, entry.bytes], [true, item.count, item.totalBytes]);
    assert.equal(entry.licenseSha256, row.licenseSha256);
    assert.match(entry.buildNote, /not installed|build skipped/i);
    assert.ok(existsSync(join(ROOT, entry.folder, "AVANTE-PROVENANCE.md")), `${item.name} has provenance`);
    assert.equal(readFileSync(join(ROOT, entry.folder, entry.licenseFile)).length, item.bytes);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
    const notice = licences.entries.find((noticeEntry) => noticeEntry.id === item.name);
    assert.ok(notice, `${item.name} has a licenses.json entry`);
    assert.deepEqual([notice.optIn, notice.licence, notice.licenceUrl, notice.paths, notice.modified], [
      true, item.spdx, row.licenseUrl, [`vendor/${item.name}/`], false,
    ]);
    assert.ok(existsSync(join(ROOT, entry.folder, ".gitignore")), `${item.name} keeps its upstream .gitignore`);
  }
  assert.equal(vendorRegistry.repos.some((entry) => entry.name === "twenty" || entry.repo.endsWith("/twenty")), false);
  assert.equal(licences.entries.some((entry) => entry.source === "https://github.com/twentyhq/twenty"), false);
<<<<<<< HEAD
  assert.equal(licences.entries.length, 102);
=======
  assert.equal(licences.entries.length, 103);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  assert.ok(!licences.entries.some((entry) => entry.id === "helio-sequencer"));
  for (const file of ["LICENCE.md", "LEGAL_NOTICE.md", "PRIVACY_NOTICE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor/openoutreach", file)), `openoutreach keeps ${file}`);
  }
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
  badLedger.rows.find((row) => row.link === 79).commit = "d8f56150214a";
  assert.throws(() => validateAbsorbLedger(badLedger), /full 40-character commit/);
  badLedger.rows.find((row) => row.link === 79).commit = VENDORED[0].commit;
  badLedger.rows.find((row) => row.link === 79).licenseSha256 = "not-a-sha";
  assert.throws(() => validateAbsorbLedger(badLedger), /invalid licenseSha256/);
  assert.equal(TWENTY.hash.length, 64);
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

test("invariant: no vendor file from chunk B is copied into Avante's MIT source tree", () => {
  assert.deepEqual(
    findVendorCopyFaults({ root: ROOT, folders: vendorRegistry.repos.map((entry) => entry.folder) }),
    [],
  );
  assert.deepEqual(checkAbsorb(), []);
  assert.equal(ledger.rows.filter((row) => VENDORED.some((item) => item.link === row.link)).every((row) => row.copied.length === 0), true);
  for (const item of VENDORED) {
    const root = mkdtempSync(join(tmpdir(), `avante-outreach-copy-${item.name}-`));
    mkdirSync(join(root, "vendor", "one"), { recursive: true });
    mkdirSync(join(root, "packages", "outreach"), { recursive: true });
    const bytes = readFileSync(join(ROOT, "vendor", item.name, item.licenseFile));
    writeFileSync(join(root, "vendor", "one", "LICENSE"), bytes);
    writeFileSync(join(root, "packages", "outreach", `${item.name}.txt`), bytes);
    const faults = findVendorCopyFaults({ root, folders: ["vendor/one"] });
    assert.ok(faults.some((fault) => fault.includes(`packages/outreach/${item.name}.txt`)), `${item.name} copy was not caught`);
    writeFileSync(join(root, "packages", "outreach", `${item.name}.txt`), Buffer.concat([bytes, Buffer.from("changed")]));
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/one"] }), []);
  }
});

test("missing optional tokens give one plain line and never crash (module + property + CLI)", () => {
  assert.deepEqual(OUTREACH_PART_IDS, ["laravel-crm", "outreach-wise", "quickly", "openprospect", "coldforge", "openoutreach", "campaigns"]);
  assert.equal(OUTREACH_PARTS.length, 7);
  assert.ok(OUTREACH_TOKEN_ENVS.length >= 8);

  const clean = outreachPartStatus({});
  assert.equal(clean.length, 7);
  for (const part of clean) {
    assert.equal(part.loaded, true);
    assert.equal(part.ready, true);
    assert.equal(part.tokenPresent, false);
    assert.match(part.line, /optional token missing; set /);
    assert.ok(!part.line.includes("\n"));
  }
  assert.equal(outreachStatusLines({}).length, 7);

  const rng = seeded(181);
  for (let i = 0; i < 120; i += 1) {
    const env = {};
    const secrets = [];
    for (const key of OUTREACH_TOKEN_ENVS) {
      const roll = Math.floor(rng() * 6);
      if (roll === 0) env[key] = "   ";
      else if (roll === 1) env[key] = "";
      else if (roll === 2) env[key] = null;
      else if (roll === 3) env[key] = undefined;
      else if (roll === 4) env[key] = 9;
      else {
        const value = `secret-${i}-${key}`;
        env[key] = value;
        secrets.push(value);
      }
    }
    for (const part of outreachPartStatus(env)) {
      const meta = OUTREACH_PARTS.find((item) => item.id === part.id);
      const presentKey = meta.tokenEnvs.find((key) => typeof env[key] === "string" && env[key].trim());
      assert.ok(!part.line.includes("\n"));
      for (const secret of secrets) assert.ok(!part.line.includes(secret), "token value is never leaked");
      if (presentKey) {
        assert.equal(part.tokenPresent, true);
        assert.match(part.line, /token present/i);
        assert.ok(part.line.includes(presentKey));
      } else {
        assert.equal(part.tokenPresent, false);
        assert.match(part.line, /optional token missing; set /);
      }
    }
  }

  const prefs = { GOOGLE_CLIENT_SECRET: "google-secret", IMAP_PASSWORD: "imap-secret" };
  assert.equal(findOptionalToken("outreach-wise", prefs).key, "GOOGLE_CLIENT_SECRET");
  assert.equal(findOptionalToken("laravel-crm", prefs).key, "IMAP_PASSWORD");
  const throwing = new Proxy({}, { get() { throw new Error("env boom"); } });
  const throwingGetter = Object.defineProperty({}, "SMTP_PASSWORD", { get() { throw new Error("getter boom"); } });
  for (const env of [null, "", 42, [], Object.create(null), throwing, throwingGetter]) {
    assert.doesNotThrow(() => outreachStatusLines(env));
    for (const partId of OUTREACH_PART_IDS) {
      const line = outreachTokenLine(partId, env);
      assert.match(line, /optional token missing; set /);
      assert.ok(!line.includes("\n"));
    }
  }
  // Undefined means the live process environment; it may have a token, but it never throws and stays one line.
  assert.doesNotThrow(() => outreachStatusLines(undefined));
  for (const line of outreachStatusLines(undefined)) {
    assert.match(line, /optional token missing; set |token present \(/);
    assert.ok(!line.includes("\n"));
  }
  assert.match(outreachTokenLine("not-a-part", {}), /unknown outreach part/);

  const env = { ...process.env };
  for (const key of OUTREACH_TOKEN_ENVS) delete env[key];
  const run = (...args) => spawnSync(process.execPath, ["scripts/ava-pipeline.mjs", ...args], { cwd: ROOT, encoding: "utf8", env });
  const status = run("status");
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.stderr, "");
  const lines = status.stdout.trimEnd().split("\n");
  assert.equal(lines.length, 7);
  for (const line of lines) assert.match(line, /optional token missing; set /);
  const token = run("token", "coldforge");
  assert.equal(token.status, 0, token.stderr);
  assert.equal(token.stdout.trimEnd().split("\n").length, 1);
  assert.match(token.stdout, /^coldforge: optional token missing; set /);
  assert.equal(token.stdout.trimEnd().includes("\n"), false);
  assert.equal(run("token", "nope").status, 2);
  const policy = run("policy");
  assert.equal(policy.status, 0, policy.stderr);
  for (const rule of PRIVACY_RULES) assert.ok(policy.stdout.includes(rule));
  assert.deepEqual(JSON.parse(run("stages").stdout), [...PIPELINE_STAGES]);
});

test("deal pipeline: stages, next-step date, due order and reply stop (property)", () => {
  assert.deepEqual(PIPELINE_STAGES, ["lead", "talked", "pitched", "won", "lost"]);
  assert.throws(() => createDeal({ id: "d1", name: "Creator" }), /next-step date/);
  assert.throws(() => createDeal({ id: "d1", name: "Creator", nextStep: "2026-02-30" }), /next-step date/);
  assert.throws(() => createDeal({ id: "d1", name: "Creator", stage: "maybe", nextStep: "2026-12-20" }), /stage must be one of/);
  const deal = createDeal({ id: "d1", name: "Creator One", nextStep: "2026-12-20", to: "creator@example.com", now: "2026-12-17T00:00Z" });
  assert.equal(deal.stage, "lead");
  assert.equal(deal.followUpsStopped, false);
  assert.equal(dealErrors(deal).length, 0);
  const talked = moveDeal(deal, "talked", { nextStep: "2026-12-22", now: "2026-12-18T00:00Z" });
  assert.equal(talked.stage, "talked");
  assert.equal(talked.history.length, 2);
  assert.throws(() => updateDeal(talked, { id: "other" }), /id cannot change/);
  const pitched = moveDeal(talked, "pitched", { nextStep: "2026-12-24" });
  const won = moveDeal(pitched, "won", { nextStep: null });
  assert.equal(won.followUpsStopped, true);
  assert.equal(canFollowUp(deal), true);
  assert.equal(canFollowUp(won), false);
  assert.equal(canFollowUp(handleReply(deal, { now: "2026-12-18T00:00Z" })), false);
  const replied = handleReply(deal, { now: "2026-12-18T00:00Z" });
  assert.equal(replied.replied, true);
  assert.equal(replied.followUpsStopped, true);
  assert.equal(replied.repliedAt, "2026-12-18T00:00Z");
  assert.equal(dealErrors(replied).length, 0);

  const deals = [
    createDeal({ id: "b", name: "B", nextStep: "2026-12-21" }),
    createDeal({ id: "a", name: "A", nextStep: "2026-12-21" }),
    createDeal({ id: "c", name: "C", nextStep: "2026-12-25" }),
    handleReply(createDeal({ id: "d", name: "D", nextStep: "2026-12-18" })),
    moveDeal(createDeal({ id: "e", name: "E", nextStep: "2026-12-18" }), "won", { nextStep: null }),
  ];
  assert.deepEqual(dueDeals(deals, "2026-12-21").map((item) => item.id), ["a", "b"]);
  assert.deepEqual(pipelineSummary(deals), { lead: 4, talked: 0, pitched: 0, won: 1, lost: 0 });
  assert.throws(() => dueDeals(deals, "2026-13-01"), /today must be/);

  const rng = seeded(193);
  for (let i = 0; i < 100; i += 1) {
    const stage = PIPELINE_STAGES[Math.floor(rng() * PIPELINE_STAGES.length)];
    const active = ["lead", "talked", "pitched"].includes(stage);
    const day = 1 + Math.floor(rng() * 28);
    const nextStep = rng() < 0.15 ? "2026-02-30" : `2026-12-${String(day).padStart(2, "0")}`;
    const input = { id: `p${i}`, name: "Creator", stage, nextStep };
    if (nextStep === "2026-02-30") {
      assert.throws(() => createDeal(input), /next-step date/);
    } else {
      const made = createDeal(input);
      assert.equal(dealErrors(made).length, 0);
      if (!active) assert.equal(canFollowUp(made), false);
      const nextStage = PIPELINE_STAGES[Math.floor(rng() * PIPELINE_STAGES.length)];
      const patchNext = ["lead", "talked", "pitched"].includes(nextStage) ? `2026-12-${String(1 + Math.floor(rng() * 28)).padStart(2, "0")}` : null;
      const moved = moveDeal(made, nextStage, { nextStep: patchNext });
      if (nextStage === "won" || nextStage === "lost") assert.equal(canFollowUp(moved), false);
      assert.equal(moved.followUpsStopped, nextStage === "won" || nextStage === "lost");
    }
  }
});

test("drafts: Ava voice, Andy approval gate, reply stop, one recipient and secret redaction", () => {
  const deal = createDeal({ id: "creator-1", name: "Creator One", nextStep: "2026-12-20", to: "creator@example.com" });
  const draft = draftOutreach({ deal, creatorName: "Creator One", context: { offer: "a paid Glitch Agency pilot", angle: "your short videos for SEA audiences; token=sk-live-secret123456" } });
  assert.equal(draft.status, "draft");
  assert.equal(draft.requiresApproval, true);
  assert.equal(draft.approved, false);
  assert.equal(draft.sent, false);
  assert.equal(draft.to, "creator@example.com");
  assert.match(draft.subject, /^Quick idea for Creator One from Glitch Agency$/);
  assert.match(draft.body, /^Hi Creator One,/);
  assert.match(draft.body, /Ava\nGlitch Agency/);
  assert.match(draft.body, /reply "no" and I will stop following up/i);
  assert.ok(!draft.subject.includes("\n") && !draft.body.includes("sk-live-secret123456"));
  const newlineName = draftOutreach({ deal, creatorName: "Creator\r\nInjected", context: { offer: "pilot" } });
  assert.ok(!newlineName.subject.includes("\n") && !newlineName.creatorName.includes("\n"));

  const followUp = draftFollowUp({ deal, creatorName: "Creator One", context: { offer: "the Glitch Agency pilot" } });
  assert.equal(followUp.kind, "follow-up");
  assert.match(followUp.subject, /^Following up:/);
  assert.match(followUp.body, /2026-12-20/);
  const replied = handleReply(deal, { now: "2026-12-18T00:00Z" });
  assert.throws(() => draftFollowUp({ deal: replied, creatorName: "Creator One" }), /follow-ups stopped/);
  assert.throws(() => draftOutreach({ deal: replied, creatorName: "Creator One", kind: "follow-up" }), /follow-ups stopped/);
  assert.equal(canFollowUp(replied), false);

  assert.throws(() => approveDraft(draft, { by: "Mallory" }), /only Andy/);
  assert.throws(() => approveDraft(draft, { by: "" }), /only Andy/);
  const approved = approveDraft(draft, { by: "andy", now: "2026-12-18T00:00Z" });
  assert.equal(approved.status, "approved");
  assert.equal(approved.approvedBy, "Andy");
  assert.throws(() => approveDraft(approved, { by: "Andy" }), /unsent draft/);
  assert.throws(() => sendDraft(draft, { send: () => { throw new Error("must not call"); } }), /Andy's yes/);
  assert.throws(() => sendDraft(approved, { send: null }), /no send transport/);
  const bulk = { ...approved, to: "a@example.com, b@example.com" };
  assert.throws(() => sendDraft(bulk, { send: () => { throw new Error("must not call"); } }), /one recipient/);
  assert.throws(() => sendDraft(approved, { by: "Mallory", send: () => { throw new Error("must not call"); } }), /only Andy can send/);
  let calls = 0;
  const sent = sendDraft(approved, { now: "2026-12-18T01:00Z", send: (message) => { calls += 1; assert.equal(message.to, "creator@example.com"); return { ok: true }; } });
  assert.equal(sent.status, "sent");
  assert.equal(sent.sent, true);
  assert.equal(calls, 1);
  assert.throws(() => sendDraft(sent, { send: () => { throw new Error("must not call"); } }), /already sent/);

  // Property: no combination of flags without Andy as approver reaches the transport.
  const rng = seeded(211);
  for (let i = 0; i < 100; i += 1) {
    const base = draftOutreach({ deal, creatorName: "Creator One", to: "creator@example.com", context: { offer: `offer ${i}` } });
    const approvedFlag = rng() < 0.5;
    const approver = ["Andy", "andy", "Mallory", "", null][Math.floor(rng() * 5)];
    const candidate = { ...base, approved: approvedFlag, approvedBy: approver, status: approvedFlag ? "approved" : "draft" };
    let sentCalls = 0;
    const payload = { ...candidate };
    if (approvedFlag && typeof approver === "string" && approver.toLowerCase() === "andy") {
      const out = sendDraft(payload, { send: () => { sentCalls += 1; return { ok: true }; } });
      assert.equal(out.sent, true);
      assert.equal(sentCalls, 1);
    } else {
      assert.throws(() => sendDraft(payload, { send: () => { sentCalls += 1; } }), /Andy's yes/);
      assert.equal(sentCalls, 0);
    }
  }

  assert.deepEqual(redactSecrets(redactSecrets("token=abc123 password: hunter2 Bearer abcdefghijk sk-live-secret123456")), redactSecrets("token=abc123 password: hunter2 Bearer abcdefghijk sk-live-secret123456"));
  const redacted = redactSecrets("api_key=abc123 password: hunter2 Authorization: Bearer abcdefghijk sk-live-secret123456");
  assert.ok(!redacted.includes("abc123") && !redacted.includes("hunter2") && !redacted.includes("abcdefghijk") && !redacted.includes("sk-live-secret123456"));
  assert.match(redacted, /\[redacted\]/);
  assert.ok(PRIVACY_RULES.some((rule) => /No scraping behind logins\./.test(rule)));
  assert.ok(PRIVACY_RULES.some((rule) => /No buying personal data\./.test(rule)));
  assert.ok(PRIVACY_RULES.some((rule) => /No bulk spam/.test(rule)));
  assert.ok(PRIVACY_RULES.some((rule) => /Redact secrets/.test(rule)));
});
