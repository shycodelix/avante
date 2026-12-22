#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-webdesign — web design and creative-tool pass, links 92–109.

   Licence gate first. Seven repos have a clean permissive licence at a pinned
   commit and are vendored whole; eleven sites have no free/open-source code and
   are recorded as idea-only design notes with no code or assets.

   Invariants proved here:
   1. Every absorbed repo has its own licence file and pinned commit (42/42),
      and a missing licence or short commit is rejected.
   2. No vendor file is copied into Avante's MIT source tree; the copy guard
      passes over all 42 trees and a temp-root counterexample fails it.
   3. Untouched idea-only sites leave no vendor folder, licence entry or code.
   4. Status lines need no key, stay one line and never throw.
   5. Controls are deterministic, bounds-safe, HTML-escaped and keep motion on.
   6. The CLI works offline.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  ABSORB_LINK_COUNT,
  isPermissiveAbsorbLicence,
  validateAbsorbLedger,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { findVendorCopyFaults } from "./check-absorb.mjs";
import { ROOT, validateVendorRegistry, verifyRepo, verifyVendorRepos, walk } from "./vendor-agents.mjs";
import {
  ANIMATED_BACKGROUNDS,
  DESIGN_CONTROLS,
  DESIGN_SITES,
  ICON_SET,
  MOTION_POLICY,
  NO_CODE_COMMIT,
  SLIDE_PATTERNS,
  WEB_DESIGN_PARTS,
  WEB_DESIGN_PART_IDS,
  animatedBackgroundCss,
  animatedBackgroundHtml,
  asciiStudioHtml,
  designNotes,
  designSite,
  designSiteLine,
  dialAngle,
  dialErrors,
  dialFromPointer,
  dialStep,
  iconGridHtml,
  iconSvg,
  normalizeDial,
  renderDesktopControlsHtml,
  slidePatternHtml,
  textToAscii,
  webDesignPartLine,
  webDesignPartStatus,
  webDesignStatusLines,
} from "../packages/avante-engine-sdk/src/web-design-tools.js";

const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");

const VENDORED = [
  { link: 92, name: "ascii-magic-art", repo: "kailashsr38/ascii-magic-art", commit: "b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1", branch: "main", spdx: "MIT", licenseFile: "LICENSE", bytes: 1086, hash: "ab46447f1fe9f5e3c5f20367870a58997b2d0c85b2da34a877b4705196561a26", count: 752, totalBytes: 4366199 },
  { link: 99, name: "refero-skill", repo: "referodesign/refero_skill", commit: "89174b88275f271584e65c6ee121252de818e5a8", branch: "master", spdx: "MIT", licenseFile: "LICENSE", bytes: 1063, hash: "7b5d57a0e210289fa900a0e2ab0513442e439e9d20b96f0cf5cba0e1b31b665e", count: 31, totalBytes: 587467 },
  { link: 100, name: "vibrant-plugin", repo: "aceternity/vibrant-plugin", commit: "50b78da6c4b901f02e4ced165dd889cbbe9a1b4a", branch: "main", spdx: "MIT", licenseFile: "LICENSE", bytes: 1071, hash: "e4e162832bc212d00ac2cb14eb91601dad1ffd036a6f193475cdd5d058b1ec39", count: 18, totalBytes: 36182 },
  { link: 101, name: "inspicado-skills", repo: "inspicado/skills", commit: "5349506e7fae2178a90ee6159a7d957cc962a792", branch: "main", spdx: "MIT", licenseFile: "LICENSE", bytes: 1079, hash: "10b27e51a1c4205f80d7ed3e0cf98800f07d6e1d49e49dc06c580fee66a73260", count: 27, totalBytes: 92656 },
  { link: 106, name: "toolcraft", repo: "pixel-point/toolcraft", commit: "1c9e240c3487d9d8f70765d785f85b473235fb92", branch: "main", spdx: "MIT", licenseFile: "LICENSE.md", bytes: 1070, hash: "ce77c459913e3c284c9943a5dd7437245c72cd0ebafda8999efa7c166d9695a5", count: 30092, totalBytes: 637061122 },
  { link: 107, name: "dialkit", repo: "joshpuckett/dialkit", commit: "cb3eddeca28f1116dafeec4dab97700f37f13d07", branch: "main", spdx: "MIT", licenseFile: "LICENSE", bytes: 1069, hash: "1fbe8abbaf9585a35d30fee835a022445947064dd9ad1a0f22444f210b1283e0", count: 207, totalBytes: 3294780 },
  { link: 109, name: "ideogram4", repo: "ideogram-oss/ideogram4", commit: "990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2", branch: "main", spdx: "Apache-2.0", licenseFile: "LICENSE.md", bytes: 11356, hash: "43070e2d4e532684de521b885f385d0841030efa2b1a20bafb76133a5e1379c1", count: 38, totalBytes: 11205465 },
];

const IDEA_ONLY = [
  [93, "backgrounds.supply/tools/animated-background", NO_CODE_COMMIT],
  [94, "whirrls.com", NO_CODE_COMMIT],
  [95, "profiles.gallery", NO_CODE_COMMIT],
  [96, "designbookmark.com", NO_CODE_COMMIT],
  [97, "neaticons.com", NO_CODE_COMMIT],
  [98, "shotreel.app", NO_CODE_COMMIT],
  [102, "readymag/readymag.github.io", "4b34ae173f3d74c2392edbd580231c8201f5d462"],
  [103, "sceneries.ai", NO_CODE_COMMIT],
  [104, "premotio.com", NO_CODE_COMMIT],
  [105, "dotforge.vercel.app", NO_CODE_COMMIT],
  [108, "slidshift.com", NO_CODE_COMMIT],
];

test("licence gate: links 92–109 exact metadata, permissive whole trees and idea-only rows", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ABSORB_LINK_COUNT, 111);
  assert.equal(ledger.rows.length, 111);
  assert.match(ledger.brief, /web design and creative-tool sites absorb pass \(links 92–109/);
  assert.deepEqual(ledger.rows.filter((row) => row.link >= 92 && row.link <= 109).map((row) => row.link), Array.from({ length: 18 }, (_, i) => 92 + i));

  for (const item of VENDORED) {
    const row = ledger.rows.find((entry) => entry.link === item.link);
    assert.ok(row, `link ${item.link} exists`);
    assert.deepEqual([row.repo, row.url, row.commit, row.spdx, row.vendored, row.optIn], [
      item.repo, `https://github.com/${item.repo}`, item.commit, item.spdx, `vendor/${item.name}`, true,
    ]);
    assert.ok(isPermissiveAbsorbLicence(row.spdx), `${item.repo} is permissive`);
    assert.equal(row.licenseFile, item.licenseFile);
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${item.repo}/${item.commit}/${item.licenseFile}`);
    assert.deepEqual([row.licenseBytes, row.licenseSha256], [item.bytes, item.hash]);
    assert.match(row.taken, /no vendor code copied into Avante MIT files/i);
    assert.ok(row.build && row.build.length > 10);
    const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
    assert.equal(raw.length, item.bytes);
    assert.equal(sha256(raw), item.hash);
  }

  for (const [link, repo, commit] of IDEA_ONLY) {
    const row = ledger.rows.find((entry) => entry.link === link);
    assert.ok(row, `idea link ${link} exists`);
    assert.deepEqual([row.repo, row.commit, row.spdx], [repo, commit, "NOASSERTION"]);
    assert.equal(row.licenseFile, null);
    assert.equal(row.licenseUrl, null);
    assert.equal(row.licenseBytes, null);
    assert.equal(row.licenseSha256, null);
    assert.ok(!row.vendored, `idea link ${link} has no vendor folder`);
    assert.ok(row.url.startsWith("https://"), `idea link ${link} has a URL`);
    assert.match(row.taken, /^Idea only, no code:/);
    assert.match(row.taken, /docs\/absorb-webdesign\.md/);
    assert.ok(row.skipped && row.skipped.length > 20, `idea link ${link} records why`);
    assert.deepEqual(row.copied ?? [], []);
  }

  // A vendored row without a licence file or full commit is rejected.
  const badLicence = structuredClone(ledger);
  badLicence.rows.find((row) => row.link === 92).licenseFile = null;
  assert.throws(() => validateAbsorbLedger(badLicence));
  const badCommit = structuredClone(ledger);
  badCommit.rows.find((row) => row.link === 92).commit = "main";
  assert.throws(() => validateAbsorbLedger(badCommit));

  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync(join(ROOT, "docs/ABSORB-LEDGER.md"), "utf8"));
  assert.match(generated, /- Links: 111/);
  // Helio is reference-only; keep all per-tree licence checks below.
  assert.match(generated, /^- Whole vendor trees: 37$/m);
  for (const item of VENDORED) {
    assert.ok(generated.includes(`https://github.com/${item.repo}`));
    assert.ok(generated.includes(item.commit));
  }
  for (const [, repo] of IDEA_ONLY) assert.ok(generated.includes(repo) || generated.includes(`https://${repo}`));
});

test("whole vendor trees: 51 repos, manifests, licences, notices and non-commercial weights excluded", () => {
  validateVendorRegistry(vendorRegistry);
<<<<<<< HEAD
  assert.equal(vendorRegistry.repos.length, 55);
  assert.equal(licences.entries.length, 102);
=======
  assert.equal(vendorRegistry.repos.length, 56);
  assert.equal(licences.entries.length, 103);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  assert.ok(!licences.entries.some((entry) => entry.id === "helio-sequencer"));
  const notices = readFileSync(join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf8");
  const doc = readFileSync(join(ROOT, "docs/absorb-webdesign.md"), "utf8");

  for (const item of VENDORED) {
    const entry = vendorRegistry.repos.find((repo) => repo.name === item.name);
    assert.ok(entry, `${item.name} is in the vendor registry`);
    assert.deepEqual([entry.repo, entry.folder, entry.commit, entry.branch, entry.licence, entry.licenseFile, entry.licenseSha256], [
      `https://github.com/${item.repo}`, `vendor/${item.name}`, item.commit, item.branch, item.spdx, item.licenseFile, item.hash,
    ]);
    assert.deepEqual([entry.count, entry.bytes, entry.optIn], [item.count, item.totalBytes, true]);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);

    const licence = licences.entries.find((row) => row.id === item.name);
    assert.ok(licence, `${item.name} has a licence entry`);
    assert.equal(licence.licence, item.spdx);
    assert.equal(licence.source, `https://github.com/${item.repo}`);
    assert.equal(licence.licenceUrl, `https://raw.githubusercontent.com/${item.repo}/${item.commit}/${item.licenseFile}`);
    assert.deepEqual(licence.paths, [`vendor/${item.name}/`]);
    assert.equal(licence.optIn, true);
    assert.ok(notices.includes(item.repo), `${item.repo} is in THIRD_PARTY_NOTICES.md`);
    assert.ok(doc.includes(`vendor/${item.name}`), `${item.name} is in docs/absorb-webdesign.md`);

    // The whole tree must be git-tracked, with its own licence and provenance.
    const tracked = spawnSync("git", ["ls-files", "--", entry.folder], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    assert.equal(tracked.status, 0);
    const trackedPaths = tracked.stdout.split("\n").filter(Boolean);
    assert.equal(trackedPaths.length, item.count, `${item.name} tracked files match the manifest`);
    assert.ok(trackedPaths.includes(`${entry.folder}/${entry.licenseFile}`), `${item.name} licence is tracked`);
    assert.ok(trackedPaths.includes(`${entry.folder}/AVANTE-PROVENANCE.md`), `${item.name} provenance is tracked`);
    assert.ok(!trackedPaths.some((path) => path.includes("/.git/") || path.endsWith("/.git")), `${item.name} has no .git`);
  }

  assert.deepEqual(verifyVendorRepos({ root: ROOT, registry: vendorRegistry }), []);

  // A short commit, unknown licence or mutated licence hash is refused.
  const shortCommit = structuredClone(vendorRegistry);
  shortCommit.repos.at(-1).commit = "main";
  assert.throws(() => validateVendorRegistry(shortCommit));
  const badLicence = structuredClone(vendorRegistry);
  badLicence.repos.at(-1).licence = "Proprietary";
  assert.throws(() => validateVendorRegistry(badLicence));
  const badHash = structuredClone(vendorRegistry.repos.at(-1));
  badHash.licenseSha256 = "0".repeat(64);
  assert.ok(verifyRepo({ root: ROOT, entry: badHash }).length > 0);

  // Upstream notices and bundled third-party licences stay whole.
  assert.ok(existsSync(join(ROOT, "vendor/ascii-magic-art/NOTICE")));
  assert.ok(existsSync(join(ROOT, "vendor/toolcraft/starter/LICENSE.md")));
  assert.ok(existsSync(join(ROOT, "vendor/toolcraft/starter/NOTICE.md")));
  assert.ok(existsSync(join(ROOT, "vendor/ideogram4/model_licenses/LICENSE-IDEOGRAM-4-NON-COMMERCIAL")));
  const ideogramFiles = walk(join(ROOT, "vendor/ideogram4"));
  assert.ok(!ideogramFiles.some((path) => /\.(safetensors|pt|pth|bin|ckpt|gguf)$/i.test(path)), "ideogram4 ships no model weights");
  assert.match(doc, /non-commercial weights are gated on Hugging Face and are not downloaded or used/i);
});

test("no-copy guard: all 42 trees clean, counterexample fails, untouched sites leave no code", () => {
  const folders = vendorRegistry.repos.map((entry) => entry.folder);
  assert.deepEqual(findVendorCopyFaults({ root: ROOT, folders }), []);

  // Counterexample: an Avante file copied from a vendor file must be found.
  const temp = mkdtempSync(join(tmpdir(), "avante-copy-guard-"));
  try {
    mkdirSync(join(temp, "vendor/demo"), { recursive: true });
    mkdirSync(join(temp, "src"), { recursive: true });
    writeFileSync(join(temp, "vendor/demo/part.js"), "export const vendorPart = 1;\n");
    writeFileSync(join(temp, "src/copied.js"), "export const vendorPart = 1;\n");
    const faults = findVendorCopyFaults({ root: temp, folders: ["vendor/demo"] });
    assert.equal(faults.length, 1);
    assert.match(faults[0], /src\/copied\.js is a copy of vendor\/demo\/part\.js/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  // New module must be Avante-owned: it does not contain vendor code markers.
  const moduleSource = readFileSync(join(ROOT, "packages/avante-engine-sdk/src/web-design-tools.js"), "utf8");
  assert.ok(moduleSource.length < 100_000);
  assert.ok(!moduleSource.includes("prefers-reduced-motion"), "no reduced-motion rule in the control module");

  // Idea-only sites: no vendor folder, no licence entry, no manifest; notes only in docs.
  const byId = new Map(DESIGN_SITES.map((site) => [site.link, site]));
  assert.equal(designNotes().length, 11);
  const doc = readFileSync(join(ROOT, "docs/absorb-webdesign.md"), "utf8");
  for (const [link] of IDEA_ONLY) {
    const site = byId.get(link);
    assert.equal(site.status, "idea-only");
    assert.equal(site.partId, null);
    assert.equal(site.licence, "NOASSERTION");
    assert.ok(!existsSync(join(ROOT, "vendor", site.id)), `${site.id} has no vendor folder`);
    assert.ok(!licences.entries.some((entry) => entry.id === site.id || entry.name === site.repo), `${site.id} has no licence entry`);
    assert.ok(!vendorRegistry.repos.some((entry) => entry.name === site.id || entry.repo.endsWith(`/${site.repo}`)), `${site.id} has no vendor manifest`);
    assert.ok(doc.includes(`**${site.site}**`), `${site.site} has a design note`);
    assert.ok(designNotes().some((note) => note.id === site.id && note.idea.length > 20));
  }
  assert.match(doc, /no code\/assets|no code or assets/i);
  assert.ok(!moduleSource.includes("prefers-reduced-motion"));
});

test("parts need no key: plain lines, missing folders never crash, site metadata complete", () => {
  assert.equal(WEB_DESIGN_PARTS.length, 7);
  assert.deepEqual(WEB_DESIGN_PART_IDS, ["ascii-magic-art", "refero-skill", "vibrant-plugin", "inspicado-skills", "toolcraft", "dialkit", "ideogram4"]);
  const lines = webDesignStatusLines();
  assert.equal(lines.length, 7);
  for (const line of lines) {
    assert.match(line, /^[a-z0-9-]+: ready; no key needed$/);
    assert.equal(line.split("\n").length, 1);
  }
  assert.equal(webDesignPartLine("dotforge"), "dotforge: unknown web design part");
  for (const item of webDesignPartStatus()) {
    assert.deepEqual([item.loaded, item.ready, item.keyNeeded, item.keyPresent], [true, true, false, false]);
  }
  for (const part of WEB_DESIGN_PARTS) {
    assert.equal(part.keyEnvs.length, 0);
    assert.ok(existsSync(join(ROOT, part.folder)), `${part.folder} exists`);
    assert.ok(designSiteLine(part.id.replace(/-/g, "").includes("ascii") ? "ascii-magic" : DESIGN_SITES.find((site) => site.partId === part.id).id).split("\n").length === 1);
  }
  assert.equal(DESIGN_SITES.length, 18);
  assert.deepEqual(DESIGN_SITES.map((site) => site.link), Array.from({ length: 18 }, (_, i) => 92 + i));
  assert.equal(DESIGN_SITES.filter((site) => site.status === "vendored").length, 7);
  assert.equal(DESIGN_SITES.filter((site) => site.status === "idea-only").length, 11);
  for (const site of DESIGN_SITES) {
    assert.ok(site.id && site.site && site.url && site.idea);
    const line = designSiteLine(site.id);
    assert.equal(line.split("\n").length, 1);
    if (site.status === "vendored") {
      assert.ok(line.includes(site.repo) && line.includes(site.commit.slice(0, 12)) && line.includes(site.licence));
    } else {
      assert.match(line, /^.+: idea only, no code; /);
    }
  }
  assert.equal(designSiteLine("not-a-site"), "not-a-site: unknown design site");
  assert.equal(designSite("ascii-magic").status, "vendored");
  assert.equal(designSite("constructor"), null);
  assert.match(MOTION_POLICY, /motion stays on/i);
});

test("dial/knob controls: angles, snapping, bounds and pointer maths are deterministic and safe", () => {
  assert.deepEqual(dialErrors({ value: 50, min: 0, max: 100, step: 1 }), []);
  assert.ok(dialErrors({ value: "x", min: 0, max: 100, step: 1 }).length > 0);
  assert.ok(dialErrors({ value: 5, min: 10, max: 10, step: 1 }).length > 0);
  assert.ok(dialErrors({ value: 5, min: 0, max: 10, step: 0 }).length > 0);
  assert.ok(dialErrors(null).length > 0);
  assert.throws(() => normalizeDial({ value: 0, min: 0, max: 100, step: -1 }));

  assert.equal(dialAngle(0, { min: 0, max: 100 }), -135);
  assert.equal(dialAngle(100, { min: 0, max: 100 }), 135);
  assert.equal(dialAngle(50, { min: 0, max: 100 }), 0);
  assert.equal(dialAngle(-999, { min: 0, max: 100 }), -135);
  assert.equal(dialAngle(999, { min: 0, max: 100 }), 135);
  assert.throws(() => dialAngle(1, { min: 5, max: 5 }));

  const dial = normalizeDial({ id: "gain", label: "Gain", unit: "%", min: 0, max: 100, step: 5, value: 62 });
  assert.deepEqual([dial.id, dial.label, dial.unit, dial.value, dial.min, dial.max, dial.step], ["gain", "Gain", "%", 60, 0, 100, 5]);
  assert.equal(normalizeDial({ value: 200, min: 0, max: 100, step: 1 }).value, 100);
  assert.equal(normalizeDial({ value: -20, min: 0, max: 100, step: 1 }).value, 0);
  assert.equal(normalizeDial({ value: 1.24, min: 0, max: 2, step: 0.25 }).value, 1.25);
  assert.equal(normalizeDial({ value: 72, min: 50, max: 50.1, step: 0.1 }).value, 50.1);

  assert.equal(dialStep(100, { min: 0, max: 100, step: 10 }, 1), 100);
  assert.equal(dialStep(0, { min: 0, max: 100, step: 10 }, -1), 0);
  assert.equal(dialStep(47, { min: 0, max: 100, step: 10 }, 1), 60);
  assert.equal(dialStep(47, { min: 0, max: 100, step: 10 }, -1), 40);
  assert.throws(() => dialStep(47, { min: 0, max: 100, step: 10 }, 0));
  assert.throws(() => dialStep(Number.NaN, { min: 0, max: 100, step: 10 }, 1));

  assert.equal(dialFromPointer({ x: 0, y: -1, cx: 0, cy: 0, config: { min: 0, max: 100, step: 1 } }), 50);
  assert.equal(dialFromPointer({ x: 1, y: 0, cx: 0, cy: 0, config: { min: 0, max: 100, step: 1 } }), 83);
  assert.equal(dialFromPointer({ x: -1, y: 0, cx: 0, cy: 0, config: { min: 0, max: 100, step: 1 } }), 17);
  assert.equal(dialFromPointer({ x: 0, y: 1, cx: 0, cy: 0, config: { min: 0, max: 100, step: 1 } }), 100);
  assert.equal(dialFromPointer({ x: 2, y: -3, cx: 1, cy: 1, config: { min: 0, max: 10, step: 1 } }), 6);
  assert.throws(() => dialFromPointer({ x: "left", y: 0 }));
  assert.throws(() => dialFromPointer({ x: 0, y: 0, config: { min: 1, max: 1 } }));
});

test("ASCII studio: deterministic 3×5 output, ramp fallback and escaped HTML", () => {
  const art = textToAscii("AB");
  assert.equal(art.split("\n").length, 5);
  assert.deepEqual(art.split("\n").map((line) => line.length), [7, 7, 7, 7, 7]);
  const rampChars = new Set(" .:-=+*#%@".split(""));
  for (const char of art.replace(/\n/g, "")) assert.ok(rampChars.has(char), `unexpected char ${JSON.stringify(char)}`);
  assert.equal(textToAscii("ab"), art);
  assert.equal(textToAscii("a b").split("\n")[0], " @      @@ ");

  const custom = textToAscii("A", { ramp: " .#" });
  assert.equal(custom.split("\n").length, 5);
  assert.ok(custom.includes("#"));
  const inverted = textToAscii("A", { ramp: " .#", invert: true });
  assert.notEqual(inverted, custom);
  const swapped = custom.split("").map((char) => (char === "#" ? " " : char === " " ? "#" : char)).join("");
  assert.equal(inverted, swapped);

  assert.equal(textToAscii("é"), textToAscii("?"), "unknown characters fall back to ?");
  assert.throws(() => textToAscii(""));
  assert.throws(() => textToAscii("   "));
  assert.throws(() => textToAscii("A".repeat(41)));
  assert.throws(() => textToAscii("A", { ramp: "x" }));
  assert.throws(() => textToAscii("A", { ramp: "ab\ncd" }));
  assert.throws(() => textToAscii("A", { maxChars: 0 }));
  assert.throws(() => textToAscii(42));

  assert.match(asciiStudioHtml("AVANTE"), /^<pre class="wd-ascii" aria-label="ASCII art">[^<]*<\/pre>$/);
  const escaped = asciiStudioHtml("A", { ramp: "<>" });
  assert.ok(escaped.includes("&lt;") && escaped.includes("&gt;"));
  assert.ok(!/<(?!\/?pre\b)/.test(escaped), "ASCII HTML has no unescaped markup");
});

test("animated backgrounds, icon set and slide patterns keep motion on and escape content", () => {
  assert.equal(ANIMATED_BACKGROUNDS.length, 4);
  for (const preset of ANIMATED_BACKGROUNDS) {
    const css = animatedBackgroundCss(preset.id);
    assert.ok(css.includes("@keyframes"), `${preset.id} has keyframes`);
    assert.match(css, /animation:\s*wd-[a-z-]+\s+\d+s/);
    assert.ok(!css.includes("prefers-reduced-motion"));
    assert.ok(!css.includes("animation: none") && !css.includes("animation:none"));
    assert.ok(css.includes("#ff5a00"));
    const html = animatedBackgroundHtml(preset.id);
    assert.ok(html.includes(`class="wd-bg-${preset.id}"`));
    assert.ok(!html.includes("prefers-reduced-motion"));
  }
  assert.equal(animatedBackgroundCss("aurora-orange", { duration: 30 }).includes("30s"), true);
  assert.throws(() => animatedBackgroundCss("nope"));
  assert.throws(() => animatedBackgroundCss("aurora-orange", { duration: 1 }));
  assert.throws(() => animatedBackgroundCss("aurora-orange", { duration: 121 }));
  assert.throws(() => animatedBackgroundCss("aurora-orange", { duration: Number.NaN }));

  assert.equal(ICON_SET.length, 8);
  const icons = ICON_SET.map((icon) => iconSvg(icon.id));
  assert.equal(new Set(icons).size, 8, "every icon has its own geometry");
  for (const svg of icons) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" width="24" height="24"/);
    assert.ok(svg.includes('aria-hidden="true"'));
    assert.ok(!/<(script|image|use|foreignObject)\b/i.test(svg));
  }
  assert.ok(iconSvg("spark", { size: 96, title: '<Trade "desk">' }).includes('aria-label="&lt;Trade &quot;desk&quot;&gt;"'));
  assert.ok(iconSvg("spark", { size: 16 }).includes('width="16" height="16"'));
  for (const bad of [15, 97, 24.5, "24"]) assert.throws(() => iconSvg("spark", { size: bad }));
  assert.throws(() => iconSvg("not-an-icon"));
  const grid = iconGridHtml({ selected: "dial" });
  assert.equal((grid.match(/<button /g) || []).length, 8);
  assert.ok(grid.includes('class="wd-icon is-active" data-icon="dial"'));
  assert.ok(iconGridHtml({ selected: "missing" }).includes('data-icon="spark"'));

  assert.equal(SLIDE_PATTERNS.length, 5);
  for (const pattern of SLIDE_PATTERNS) {
    const html = slidePatternHtml(pattern.id, { title: '<b>Title</b>', body: "<img src=x onerror=alert(1)>", meta: '"quote"' });
    assert.ok(html.includes(`data-pattern="${pattern.id}"`));
    assert.ok(html.includes(`data-columns="${pattern.columns}"`));
    assert.ok(!html.includes("<b>") && !html.includes("<img") && !html.includes('"quote"'));
    assert.ok(html.includes("&lt;b&gt;Title&lt;/b&gt;"));
    assert.ok(!html.includes("prefers-reduced-motion"));
  }
  assert.throws(() => slidePatternHtml("unknown"));

  assert.deepEqual(DESIGN_CONTROLS, ["dial", "ascii", "background", "icons", "slides"]);
  const page = renderDesktopControlsHtml({ dialConfig: { value: 70, label: "Drive" }, asciiText: "AVANTE" });
  assert.match(page, /^<!doctype html>/);
  for (const control of DESIGN_CONTROLS) assert.ok(page.includes(`data-control="${control}"`));
  for (const preset of ANIMATED_BACKGROUNDS) assert.ok(page.includes(`.wd-bg-${preset.id}`));
  assert.ok(page.includes("Drive") && page.includes("Value 70"));
  assert.ok(page.includes("@keyframes") && page.includes("animation:"));
  assert.ok(!page.includes("prefers-reduced-motion"), "page has no reduced-motion query");
  assert.ok(!page.includes("animation: none") && !page.includes("animation:none"));
  assert.ok(!/<script\b/i.test(page) && !/<link\b/i.test(page) && !/\bsrc=/i.test(page), "page is self-contained");
  assert.ok(page.includes("#ff5a00") && page.includes("#0b0b0b") && page.includes("#ffffff"));
  assert.throws(() => renderDesktopControlsHtml({ dialConfig: { value: "bad" } }));
  assert.throws(() => renderDesktopControlsHtml({ asciiText: "" }));
  assert.ok(renderDesktopControlsHtml({ background: "unknown" }).includes("wd-bg-aurora-orange"));
});

test("CLI works offline: status, part, site, notes, ascii and desktop page", () => {
  const run = (args) => spawnSync(process.execPath, [join(ROOT, "scripts/ava-webdesign.mjs"), ...args], { cwd: ROOT, encoding: "utf8" });
  const status = run(["status"]);
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.stdout.trim().split("\n").length, 7);
  assert.ok(status.stdout.includes("dialkit: ready; no key needed"));

  const part = run(["part", "ideogram4"]);
  assert.equal(part.status, 0);
  assert.equal(part.stdout.trim(), "ideogram4: ready; no key needed");
  assert.notEqual(run(["part", "missing"]).status, 0);

  const sites = run(["sites"]);
  assert.equal(sites.status, 0);
  assert.equal(JSON.parse(sites.stdout).length, 18);

  const notes = run(["notes"]);
  assert.equal(notes.status, 0);
  assert.equal(JSON.parse(notes.stdout).length, 11);

  const idea = run(["site", "dotforge"]);
  const ideaSite = designSite("dotforge");
  assert.equal(idea.status, 0);
  assert.equal(idea.stdout.trim(), designSiteLine(ideaSite.id));
  assert.match(idea.stdout, /idea only, no code/);
  assert.match(run(["site", "ascii-magic"]).stdout, /vendored kailashsr38\/ascii-magic-art@b324cb0c60b3/);
  assert.notEqual(run(["site", "unknown-site"]).status, 0);

  const ascii = run(["ascii", "AVANTE"]);
  assert.equal(ascii.status, 0);
  assert.equal(ascii.stdout.trimEnd().split("\n").length, 5);
  assert.notEqual(run(["ascii"]).status, 0);
  assert.notEqual(run(["not-a-command"]).status, 0);

  const temp = mkdtempSync(join(tmpdir(), "avante-webdesign-cli-"));
  try {
    const out = join(temp, "controls.html");
    const desktop = run(["desktop", "--out", out]);
    assert.equal(desktop.status, 0, desktop.stderr);
    assert.equal(JSON.parse(desktop.stdout).motion, MOTION_POLICY);
    const html = readFileSync(out, "utf8");
    assert.ok(html.includes('data-control="dial"') && html.includes("wd-icon-grid"));
    assert.ok(!html.includes("prefers-reduced-motion"));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
