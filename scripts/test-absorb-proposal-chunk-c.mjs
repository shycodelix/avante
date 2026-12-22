#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-proposal-chunk-c — links 86–91: pitch decks and proposals.

   Licence gate first. All six repos have a clean MIT or Apache-2.0 licence at
   their pinned commit and are vendored whole. Invariants proved here:
   1. Every absorbed repo has its own licence file and pinned commit.
   2. No vendor file is copied into Avante's MIT source tree.
   3. A missing optional key gives one plain line and never crashes.
   4. A client brief builds a proposal with creator proof numbers and recent
      posts, package tiers, reach estimate, timeline, price options and one
      self-contained deck in the Glitch/Shy black, white and orange style.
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
  DEFAULT_PACKAGE_TIERS,
  GLITCH_STYLE,
  PROPOSAL_KEY_ENVS,
  PROPOSAL_PARTS,
  PROPOSAL_PART_IDS,
  PROPOSAL_SLIDES,
  briefErrors,
  buildProposal,
  buildTimeline,
  creatorErrors,
  findOptionalKey,
  normalizeTiers,
  proposalKeyLine,
  proposalPartStatus,
  proposalStatusLines,
  reachEstimate,
  renderProposalHtml,
  shortlistCreators,
} from "../packages/avante-engine-sdk/src/proposal-tools.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { checkAbsorb, findVendorCopyFaults } from "./check-absorb.mjs";
import { validateVendorRegistry, verifyRepo, verifyVendorRepos } from "./vendor-agents.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");

const VENDORED = [
  { link: 86, repo: "FluidForm-ai/fluiddocs-deck-builder", commit: "cf389f8694b01e8d55350afb5497b1961283b5c7", spdx: "MIT", bytes: 1069, hash: "44fa52a09bb2130b845a736279d4bb951519068023b90efa497d5944e61945b1", name: "fluiddocs-deck-builder", count: 117, totalBytes: 10504966 },
  { link: 87, repo: "isatimur/presentation-md", commit: "4f9edcc9d0fcf46b15cccdb64314d80c0fe11ee3", spdx: "MIT", bytes: 1072, hash: "4200544a4d86b07bc3a0740d4f8efc7859b008f11df35d11daa574dc2be1f036", name: "presentation-md", count: 1509, totalBytes: 88800604 },
  { link: 88, repo: "NaimiAI/presentation-kit", commit: "e4af50fc46542dee861ab8ba667d33e9b55bfc00", spdx: "MIT", bytes: 1062, hash: "d394990e69c141be8831cba2a7215d55c3e2f9be2a17d3092a4da759f1d87edc", name: "presentation-kit", count: 511, totalBytes: 18698797 },
  { link: 89, repo: "presenton/presenton", commit: "607944d4594112b339018805ebde073e2ed5be93", spdx: "Apache-2.0", bytes: 11340, hash: "23d6fd64bfcbd46b331098ed89454717fd1719faccbf632f8234b962aa43ed1a", name: "presenton", count: 11693, totalBytes: 416240487 },
  { link: 90, repo: "SlideSpeak/slide-design-skill", commit: "5e87d8ae71f6306e0c88f4910e6c09114581d91b", spdx: "MIT", bytes: 1067, hash: "31d4022a125428a89eaca0da0832d6d5e2563b8d1ea5cb5f972feacb49f280fc", name: "slide-design-skill", count: 181, totalBytes: 10329630 },
  { link: 91, repo: "zwayth/pitchlab", commit: "ff703852b54651cb7b11b8137ca1d92945df6477", spdx: "MIT", bytes: 1066, hash: "1e3061c84161a577634e913afeee870b2c0b1460a991551b7ca7fd2c9af68db8", name: "pitchlab", count: 12, totalBytes: 599316 },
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

const BRIEF = {
  client: "Acme Coffee",
  goal: "Launch the iced latte line with creator short videos.",
  budget: 5000,
  currency: "USD",
  weeks: 4,
  shortlistLimit: 2,
};
const CREATORS = [
  {
    handle: "@slowbrew", platform: "YouTube", followers: 120000,
    recentPosts: [
      { title: "Cold brew at home", views: 50000, likes: 2000, comments: 150, date: "2026-12-10", url: "https://example.com/slowbrew-1" },
      { title: "Cafe vlog", views: 30000, likes: 900, comments: 60, date: "2026-12-05" },
    ],
  },
  {
    handle: "@quickcuts", platform: "TikTok", followers: 80000, engagementRate: 5,
    recentPosts: [{ title: "Coffee hack", views: 25000, likes: 1000, comments: 100, date: "2026-12-12" }],
  },
  {
    handle: "@tiny", platform: "Shorts", followers: 1000,
    recentPosts: [{ title: "First cup", views: 100, likes: 1, comments: 0, date: "2026-12-01" }],
  },
];

test("licence gate: chunk C URLs, full commits and pinned licences verify offline", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ABSORB_LINK_COUNT, 111);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.match(ledger.brief, /growth-repo pitch decks and proposals chunk C \(links 86–91, 2026-12-17\)/);
  assert.match(ledger.brief, /growth-repo outreach and pipeline chunk B \(links 78–85, 2026-12-17\)/);
  assert.match(ledger.brief, /creator discovery and analytics chunk A \(links 71–77/);

  for (const item of VENDORED) {
    const row = ledger.rows.find((entry) => entry.link === item.link);
    assert.ok(row, `link ${item.link} is in the ledger`);
    assert.deepEqual([row.link, row.repo, row.url, row.commit, row.spdx, row.copied], [
      item.link, item.repo, `https://github.com/${item.repo}`, item.commit, item.spdx, [],
    ]);
    assert.ok(isPermissiveAbsorbLicence(row.spdx), `${item.repo} is permissive`);
    assert.equal(row.licenseFile, "LICENSE");
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${item.repo}/${item.commit}/LICENSE`);
    assert.deepEqual([row.licenseBytes, row.licenseSha256], [item.bytes, item.hash]);
    assert.equal(row.vendored, `vendor/${item.name}`);
    assert.equal(row.optIn, true);
    assert.match(row.build, /not installed|build skipped/i);
    assert.match(row.taken, /no vendor code copied into Avante MIT files/i);
    assert.match(row.skipped, /skipped|not used|not wired|not needed/i);
    assert.equal(row.speed, "Not about speed; no before/after claim.");
    const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
    assert.equal(raw.length, item.bytes);
    assert.equal(sha256(raw), item.hash);
  }
  const presentationKit = ledger.rows.find((row) => row.link === 88);
  assert.match(presentationKit.skipped, /hosted publishing/i);
  assert.match(presentationKit.skipped, /local static build path is taken|only the local static build path/i);

  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.match(generated, /- Links: 111/);
  // Helio is reference-only; keep all per-tree licence checks below.
  assert.match(generated, /^- Whole vendor trees: 36$/m);
  for (const item of VENDORED) {
    assert.ok(generated.includes(`https://github.com/${item.repo}`), `${item.repo} URL is in the generated doc`);
    assert.ok(generated.includes(item.commit), `${item.repo} full commit is in the generated doc`);
  }
});

test("whole vendor trees: six MIT/Apache parts keep own licences, provenance and notices", () => {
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
      `https://github.com/${item.repo}`, `vendor/${item.name}`, item.commit, "main", item.spdx, "LICENSE",
    ]);
    assert.deepEqual([entry.optIn, entry.count, entry.bytes], [true, item.count, item.totalBytes]);
    assert.equal(entry.licenseSha256, row.licenseSha256);
    assert.match(entry.buildNote, /not installed|build skipped/i);
    assert.ok(existsSync(join(ROOT, entry.folder, "AVANTE-PROVENANCE.md")), `${item.name} has provenance`);
    assert.equal(readFileSync(join(ROOT, entry.folder, entry.licenseFile)).length, item.bytes);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
    const notice = licences.entries.find((noticeEntry) => noticeEntry.id === item.name);
    assert.ok(notice, `${item.name} has a licenses.json entry`);
    assert.deepEqual([notice.optIn, notice.licence, notice.licenceUrl, notice.paths, notice.modified, notice.source], [
      true, item.spdx, row.licenseUrl, [`vendor/${item.name}/`], false, `https://github.com/${item.repo}`,
    ]);
    assert.ok(existsSync(join(ROOT, entry.folder, ".gitignore")), `${item.name} keeps its upstream .gitignore`);
  }
<<<<<<< HEAD
  assert.equal(licences.entries.length, 102);
=======
  assert.equal(licences.entries.length, 103);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  assert.ok(!licences.entries.some((entry) => entry.id === "helio-sequencer"));
  for (const file of ["LICENSE", "NOTICE", "servers/fastapi/LICENSE"]) {
    assert.ok(existsSync(join(ROOT, "vendor/presenton", file)), `presenton keeps ${file}`);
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
  badLedger.rows.find((row) => row.link === 89).commit = "607944d45941";
  assert.throws(() => validateAbsorbLedger(badLedger), /full 40-character commit/);
  badLedger.rows.find((row) => row.link === 89).commit = VENDORED[3].commit;
  badLedger.rows.find((row) => row.link === 89).licenseSha256 = "not-a-sha";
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

test("invariant: no vendor file from chunk C is copied into Avante's MIT source tree", () => {
  assert.deepEqual(
    findVendorCopyFaults({ root: ROOT, folders: vendorRegistry.repos.map((entry) => entry.folder) }),
    [],
  );
  assert.deepEqual(checkAbsorb(), []);
  assert.equal(ledger.rows.filter((row) => VENDORED.some((item) => item.link === row.link)).every((row) => row.copied.length === 0), true);
  for (const item of VENDORED) {
    const root = mkdtempSync(join(tmpdir(), `avante-proposal-copy-${item.name}-`));
    mkdirSync(join(root, "vendor", "one"), { recursive: true });
    mkdirSync(join(root, "packages", "proposal"), { recursive: true });
    const bytes = readFileSync(join(ROOT, "vendor", item.name, "LICENSE"));
    writeFileSync(join(root, "vendor", "one", "LICENSE"), bytes);
    writeFileSync(join(root, "packages", "proposal", `${item.name}.txt`), bytes);
    const faults = findVendorCopyFaults({ root, folders: ["vendor/one"] });
    assert.ok(faults.some((fault) => fault.includes(`packages/proposal/${item.name}.txt`)), `${item.name} copy was not caught`);
    writeFileSync(join(root, "packages", "proposal", `${item.name}.txt`), Buffer.concat([bytes, Buffer.from("changed")]));
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/one"] }), []);
  }
});

test("missing optional keys give one plain line and never crash (module + property + CLI)", () => {
  assert.deepEqual(PROPOSAL_PART_IDS, ["fluiddocs-deck-builder", "presentation-md", "presentation-kit", "presenton", "slide-design-skill", "pitchlab"]);
  assert.equal(PROPOSAL_PARTS.length, 6);
  assert.ok(PROPOSAL_KEY_ENVS.length >= 8);

  const clean = proposalPartStatus({});
  assert.equal(clean.length, 6);
  for (const part of clean) {
    const meta = PROPOSAL_PARTS.find((item) => item.id === part.id);
    assert.equal(part.loaded, true);
    assert.equal(part.ready, true);
    assert.ok(!part.line.includes("\n"));
    if (meta.keyEnvs.length === 0) {
      assert.equal(part.line, "presentation-md: ready; no key needed");
    } else {
      assert.equal(part.keyPresent, false);
      assert.match(part.line, /optional key missing; set /);
    }
  }
  assert.equal(proposalStatusLines({}).length, 6);

  const rng = seeded(223);
  for (let i = 0; i < 120; i += 1) {
    const env = {};
    const secrets = [];
    for (const key of PROPOSAL_KEY_ENVS) {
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
    for (const part of proposalPartStatus(env)) {
      const meta = PROPOSAL_PARTS.find((item) => item.id === part.id);
      const presentKey = meta.keyEnvs.find((key) => typeof env[key] === "string" && env[key].trim());
      assert.ok(!part.line.includes("\n"));
      for (const secret of secrets) assert.ok(!part.line.includes(secret), "key value is never leaked");
      if (meta.keyEnvs.length === 0) {
        assert.equal(part.line, `${part.id}: ready; no key needed`);
      } else if (presentKey) {
        assert.equal(part.keyPresent, true);
        assert.match(part.line, /key present/i);
        assert.ok(part.line.includes(presentKey));
      } else {
        assert.equal(part.keyPresent, false);
        assert.match(part.line, /optional key missing; set /);
      }
    }
  }

  assert.equal(findOptionalKey("pitchlab", { ANTHROPIC_API_KEY: "x" }).key, "ANTHROPIC_API_KEY");
  assert.equal(findOptionalKey("presentation-md", {}), null);
  const throwing = new Proxy({}, { get() { throw new Error("env boom"); } });
  const throwingGetter = Object.defineProperty({}, "FAL_KEY", { get() { throw new Error("getter boom"); } });
  for (const env of [null, "", 42, [], Object.create(null), throwing, throwingGetter]) {
    assert.doesNotThrow(() => proposalStatusLines(env));
    for (const partId of PROPOSAL_PART_IDS) {
      const line = proposalKeyLine(partId, env);
      assert.match(line, /ready; no key needed|optional key missing; set /);
      assert.ok(!line.includes("\n"));
    }
  }
  assert.doesNotThrow(() => proposalStatusLines(undefined));
  for (const line of proposalStatusLines(undefined)) {
    assert.match(line, /ready; no key needed|optional key missing; set |key present \(/);
    assert.ok(!line.includes("\n"));
  }
  assert.match(proposalKeyLine("not-a-part", {}), /unknown proposal part/);

  const env = { ...process.env };
  for (const key of PROPOSAL_KEY_ENVS) delete env[key];
  const run = (...args) => spawnSync(process.execPath, ["scripts/ava-proposal.mjs", ...args], { cwd: ROOT, encoding: "utf8", env });
  const status = run("status");
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.stderr, "");
  const lines = status.stdout.trimEnd().split("\n");
  assert.equal(lines.length, 6);
  assert.ok(lines.includes("presentation-md: ready; no key needed"));
  for (const line of lines.filter((item) => !item.startsWith("presentation-md:"))) assert.match(line, /optional key missing; set /);
  const key = run("key", "pitchlab");
  assert.equal(key.status, 0, key.stderr);
  assert.equal(key.stdout.trimEnd().split("\n").length, 1);
  assert.match(key.stdout, /^pitchlab: optional key missing; set /);
  const noKey = run("key", "presentation-md");
  assert.equal(noKey.status, 0, noKey.stderr);
  assert.equal(noKey.stdout.trim(), "presentation-md: ready; no key needed");
  assert.equal(run("key", "nope").status, 2);
  const parts = JSON.parse(run("parts").stdout);
  assert.equal(parts.length, 6);
  assert.equal(parts.every((part) => part.folderPresent === true && part.status && part.status.loaded === true), true);
  assert.equal(JSON.parse(run("tiers").stdout).length, 3);
  assert.equal(JSON.parse(run("style").stdout).orange, "#ff5a00");
});

test("proposal builder: proof shortlist, reach, tiers, price options, timeline and validation", () => {
  assert.deepEqual(PROPOSAL_SLIDES, ["cover", "brief", "creators", "reach", "packages", "timeline", "next-step"]);
  assert.deepEqual([GLITCH_STYLE.ink, GLITCH_STYLE.paper, GLITCH_STYLE.orange], ["#0b0b0b", "#ffffff", "#ff5a00"]);
  assert.equal(DEFAULT_PACKAGE_TIERS.length, 3);

  assert.deepEqual(briefErrors(BRIEF), []);
  assert.ok(briefErrors({ client: "", goal: "x" }).some((fault) => /client name/.test(fault)));
  assert.ok(briefErrors({ client: "A", goal: "" }).some((fault) => /goal/.test(fault)));
  assert.ok(briefErrors({ client: "A", goal: "G", budget: -1 }).some((fault) => /budget/.test(fault)));
  assert.ok(briefErrors({ client: "A", goal: "G", weeks: 0 }).some((fault) => /weeks/.test(fault)));
  assert.ok(briefErrors({ client: "A", goal: "G", tiers: [] }).some((fault) => /tiers/.test(fault)));
  assert.equal(creatorErrors(CREATORS[0]).length, 0);
  assert.ok(creatorErrors({ handle: "@x", followers: 10, recentPosts: [] }).some((fault) => /recentPosts/.test(fault)));
  assert.ok(creatorErrors({ handle: "@x", followers: 10, recentPosts: [{ title: "p", views: 1, url: "javascript:alert(1)" }] }).some((fault) => /http\(s\)/.test(fault)));
  assert.ok(creatorErrors({ handle: "@x", followers: 10, recentPosts: [{ title: "p", views: 1, url: "https://user:pass@example.com" }] }).some((fault) => /http\(s\)/.test(fault)));
  assert.ok(creatorErrors({ handle: "@x", followers: 10, recentPosts: [{ title: "p", views: 0 }] }).some((fault) => /positive proof number/.test(fault)));
  assert.throws(() => buildProposal({ brief: { client: "", goal: "x" }, creators: CREATORS }), /client name/);
  assert.throws(() => buildProposal({ brief: BRIEF, creators: [] }), /at least one creator/);
  assert.throws(() => buildProposal({ brief: BRIEF, creators: [{ handle: "@bad", followers: 1, recentPosts: [] }] }), /creator\[0\].*recentPosts/);

  const shortlist = shortlistCreators(CREATORS, { limit: 2 });
  assert.deepEqual(shortlist.map((creator) => creator.handle), ["@slowbrew", "@quickcuts"]);
  assert.equal(shortlist[0].proof.followers, 120000);
  assert.equal(shortlist[0].proof.avgViews, 40000);
  assert.equal(shortlist[0].proof.engagementRate, 3.89);
  assert.equal(shortlist[0].proof.recentPostCount, 2);
  assert.equal(shortlist[0].proof.score, 41556);
  assert.equal(shortlist[0].recentPosts.length, 2);
  assert.equal(shortlist[0].recentPosts[0].title, "Cold brew at home");
  assert.equal(shortlist[0].recentPosts[0].url, "https://example.com/slowbrew-1");
  assert.equal(shortlist[1].proof.avgViews, 25000);
  assert.equal(shortlist[1].proof.engagementRate, 5);
  assert.equal(shortlist[1].proof.score, 26250);
  assert.equal(shortlistCreators(CREATORS, { limit: 1 }).length, 1);

  const reach = reachEstimate(shortlist);
  assert.equal(reach.creators, 2);
  assert.equal(reach.followers, 200000);
  assert.equal(reach.avgViews, 65000);
  assert.equal(reach.lowViews, Math.floor(65000 * 0.6));
  assert.equal(reach.highViews, Math.ceil(65000 * 1.3));
  assert.ok(reach.lowViews <= reach.avgViews && reach.avgViews <= reach.highViews);
  assert.equal(reach.engagementRate, 4.32);

  const tiers = normalizeTiers(DEFAULT_PACKAGE_TIERS, "USD");
  assert.deepEqual(tiers.map((tier) => tier.priceLabel), ["$1,500", "$4,200", "$8,500"]);
  assert.throws(() => normalizeTiers([{ id: "x", name: "X", price: -5 }]), /non-negative price/);
  assert.throws(() => normalizeTiers([{ id: "x", name: "X", price: 1 }, { id: "x", name: "Y", price: 2 }]), /repeats id/);
  assert.throws(() => buildTimeline({ weeks: 0 }), /integer from 1 to 52/);

  const proposal = buildProposal({ brief: BRIEF, creators: CREATORS, now: "2026-12-17T02:00Z" });
  assert.equal(proposal.client, "Acme Coffee");
  assert.equal(proposal.title, "Acme Coffee × Glitch Agency proposal");
  assert.equal(proposal.shortlist.length, 2);
  assert.equal(proposal.recommendedTierId, "growth");
  assert.deepEqual(proposal.tiers.map((tier) => tier.withinBudget), [true, true, false]);
  assert.equal(proposal.priceOptions.length, 3);
  for (const optionSet of proposal.priceOptions) {
    assert.equal(optionSet.options.length, 3);
    assert.equal(optionSet.options[0].amount, optionSet.price);
    assert.equal(optionSet.options[1].amount, Math.round((optionSet.price / 2) * 100) / 100);
  }
  assert.equal(proposal.timeline.weeks, 4);
  assert.equal(proposal.timeline.phases.length, 5);
  for (const phase of proposal.timeline.phases) {
    assert.ok(phase.startWeek >= 1 && phase.endWeek <= 4 && phase.startWeek <= phase.endWeek);
    assert.ok(phase.weekLabel && phase.title && phase.detail);
  }
  assert.equal(proposal.slides.length, 7);
  assert.equal(proposal.generatedAt, "2026-12-17T02:00Z");
  assert.equal(proposal.style.orange, "#ff5a00");
  const noBudget = buildProposal({ brief: { client: "B", goal: "G" }, creators: CREATORS.slice(0, 1) });
  assert.equal(noBudget.recommendedTierId, "growth");
  assert.equal(noBudget.tiers[0].withinBudget, null);
  assert.equal(noBudget.budgetLabel, "Not set");
  const poorBudget = buildProposal({ brief: { client: "C", goal: "G", budget: 500 }, creators: CREATORS.slice(0, 1) });
  assert.equal(poorBudget.recommendedTierId, null);
  const custom = buildProposal({ brief: { client: "D", goal: "G", currency: "PHP" }, creators: CREATORS.slice(0, 1), tiers: [{ id: "one", name: "One", price: 90000 }] });
  assert.equal(custom.tiers[0].priceLabel, "₱90,000");
  assert.throws(() => buildProposal({ brief: { ...BRIEF, tiers: [{ id: "a", name: "A", price: 1 }] }, creators: CREATORS, tiers: [{ id: "b", name: "B", price: 2 }] }), /either in the brief or as a separate list/);

  const rng = seeded(227);
  for (let i = 0; i < 70; i += 1) {
    const creators = [];
    const count = 1 + Math.floor(rng() * 5);
    for (let n = 0; n < count; n += 1) {
      const views = 100 + Math.floor(rng() * 50000);
      creators.push({
        handle: `@creator${i}-${n}`,
        followers: Math.floor(rng() * 500000),
        recentPosts: [{ title: `Post ${n}`, views, likes: Math.floor(rng() * 500), comments: Math.floor(rng() * 50) }],
      });
    }
    const limit = 1 + Math.floor(rng() * 3);
    const picked = shortlistCreators(creators, { limit });
    assert.equal(picked.length, Math.min(limit, creators.length));
    assert.ok(picked.every((creator) => creator.proof.followers >= 0 && creator.proof.avgViews > 0 && creator.proof.engagementRate >= 0 && creator.recentPosts.length >= 1));
    for (let n = 1; n < picked.length; n += 1) assert.ok(picked[n - 1].score >= picked[n].score);
    const estimated = reachEstimate(picked);
    assert.ok(estimated.followers >= 0 && estimated.avgViews > 0 && estimated.lowViews <= estimated.avgViews && estimated.avgViews <= estimated.highViews);
  }
});

test("deck: Glitch/Shy black-white-orange, escaped user text, single-file HTML and CLI build", () => {
  const proposal = buildProposal({ brief: BRIEF, creators: CREATORS, now: "2026-12-17T02:00Z" });
  const html = renderProposalHtml(proposal);
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /--ink:#0b0b0b;--paper:#ffffff;--orange:#ff5a00/);
  assert.match(html, /background:var\(--ink\);color:var\(--ink\)/);
  assert.equal((html.match(/<section class="slide/g) || []).length, 7);
  assert.ok(!/<script/i.test(html));
  assert.ok(!/<link\b/i.test(html));
  assert.ok(!/<style[^>]*src=|<img\b/i.test(html));
  assert.ok(html.includes("Glitch Agency proposal"));
  assert.ok(html.includes("Acme Coffee"));
  assert.ok(html.includes("@slowbrew"));
  assert.ok(html.includes("40000 average views"));
  assert.ok(html.includes("Cold brew at home"));
  assert.ok(html.includes("https://example.com/slowbrew-1"));
  assert.ok(html.includes("$4,200"));
  assert.ok(html.includes("Weeks 1–2"));
  assert.ok(html.includes("recommended") || html.includes(">Recommended<"));
  assert.throws(() => renderProposalHtml(null), /proposal must be an object/);

  const rng = seeded(229);
  const badBits = ["<script>alert(1)</script>", '"><img src=x onerror=alert(1)>', "A & B 'quoted'", "\n</section>"];
  for (let i = 0; i < 60; i += 1) {
    const snippet = badBits[Math.floor(rng() * badBits.length)];
    const brief = { client: `Client ${i} ${snippet}`, goal: `Goal ${i} ${snippet}`, budget: 4000 };
    const creators = [{
      handle: `@safe${i}`,
      platform: "YouTube",
      followers: 1000 + i,
      recentPosts: [{ title: `Post ${i} ${snippet}`, views: 500 + i, likes: 10, comments: 2, date: "2026-12-01" }],
    }];
    const built = buildProposal({ brief, creators });
    const out = renderProposalHtml(built);
    assert.ok(!out.includes("<script>alert(1)</script>"), "raw script tag leaked into the deck");
    assert.ok(!out.includes("<img src=x"), "raw image tag leaked into the deck");
    assert.ok(!out.includes(`Client ${i} ${snippet}`), "raw client text leaked into the deck");
    assert.ok(!out.includes(`Goal ${i} ${snippet}`), "raw goal text leaked into the deck");
    assert.ok(!out.includes(`Post ${i} ${snippet}`), "raw post text leaked into the deck");
    assert.ok(out.includes("&lt;script&gt;alert(1)&lt;/script&gt;") || !snippet.includes("script") || out.includes("&lt;"));
    assert.equal((out.match(/<section class="slide/g) || []).length, 7);
  }

  const dir = mkdtempSync(join(tmpdir(), "avante-proposal-cli-"));
  const inputPath = join(dir, "brief.json");
  const outPath = join(dir, "deck.html");
  writeFileSync(inputPath, JSON.stringify({ brief: BRIEF, creators: CREATORS }));
  const run = (...args) => spawnSync(process.execPath, ["scripts/ava-proposal.mjs", ...args], { cwd: ROOT, encoding: "utf8" });
  const built = run("build", inputPath, "--out", outPath);
  assert.equal(built.status, 0, built.stderr);
  const summary = JSON.parse(built.stdout);
  assert.equal(summary.client, "Acme Coffee");
  assert.equal(summary.creators, 2);
  assert.equal(summary.recommendedTierId, "growth");
  assert.equal(summary.slides, 7);
  const deck = readFileSync(outPath, "utf8");
  assert.equal(deck, renderProposalHtml(buildProposal({ brief: BRIEF, creators: CREATORS })));
  assert.match(deck, /--orange:#ff5a00/);

  const badOut = join(dir, "bad.html");
  writeFileSync(inputPath, "{not json");
  const badJson = run("build", inputPath, "--out", badOut);
  assert.equal(badJson.status, 2);
  assert.match(badJson.stderr, /not valid JSON/);
  assert.equal(existsSync(badOut), false);
  assert.equal(badJson.stderr.trim().split("\n").length, 1);
  writeFileSync(inputPath, JSON.stringify({ brief: { client: "", goal: "" }, creators: CREATORS }));
  const badBrief = run("build", inputPath, "--out", badOut);
  assert.equal(badBrief.status, 2);
  assert.match(badBrief.stderr, /client name/);
  assert.equal(badBrief.stderr.trim().split("\n").length, 1);
});
