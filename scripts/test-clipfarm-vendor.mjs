#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-clipfarm-vendor — clipfarm stays whole, in its own folder, under MIT,
   and no paid or licence-barred dependency enters the build.

   Also proves the move fix: check-licences --media now reads the vendored
   clipfarm research record at vendor/clipfarm/docs/RESEARCH.md instead of
   skipping it because no sibling checkout exists.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { MANIFEST_PATH, readManifest, vendor, verifyVendor } from "./vendor-clipfarm.mjs";
import { VIDEO_CATEGORIES, VIDEO_REJECTED } from "../packages/avante-engine-sdk/src/video-edit.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MIT_LICENCE = [
  "MIT License",
  "",
  "Copyright (c) 2026 clipfarm",
  "",
  "Permission is hereby granted, free of charge, to any person obtaining a copy",
  "of this software and associated documentation files (the \"Software\"), to deal",
  "in the Software without restriction.",
].join("\n");

function tempRoot() {
  const root = mkdtempSync(join(tmpdir(), "avante-clipfarm-vendor-"));
  mkdirSync(join(root, "registry"), { recursive: true });
  return root;
}

function writeMinimalClipfarm(dir) {
  mkdirSync(join(dir, "crates", "clipfarm-core", "src"), { recursive: true });
  mkdirSync(join(dir, "crates", "clipfarm-cli", "src"), { recursive: true });
  writeFileSync(join(dir, "LICENSE"), MIT_LICENCE);
  writeFileSync(join(dir, "Cargo.toml"), "[workspace]\nmembers = [\"crates/clipfarm-core\", \"crates/clipfarm-cli\"]\n");
  writeFileSync(join(dir, "Cargo.lock"), "version = 3\n");
  writeFileSync(join(dir, "crates", "clipfarm-core", "src", "lib.rs"), "pub fn core() {}\n");
  writeFileSync(join(dir, "crates", "clipfarm-cli", "src", "main.rs"), "fn main() {}\n");
}

test("the vendored clipfarm tree matches its pinned manifest, file for file", () => {
  const manifest = readManifest(ROOT);
  assert.match(manifest.commit, /^[0-9a-f]{40}$/, "the pin is a full commit sha");
  assert.equal(manifest.folder, "vendor/clipfarm");
  assert.equal(manifest.licence, "MIT");
  assert.match(manifest.repo, /^https:\/\/github\.com\/shycodelix\/clipfarm$/);
  const faults = verifyVendor({ root: ROOT, manifest });
  assert.deepEqual(faults, [], `vendor/clipfarm is whole:\n${faults.join("\n")}`);
  assert.ok(manifest.count > 100, `clipfarm has many files, got ${manifest.count}`);
  assert.equal(manifest.count, Object.keys(manifest.files).length);
  assert.equal(Object.keys(manifest.files).some((path) => path === ".git" || path.startsWith(".git/")), false, "no .git directory travels");
  assert.equal(Object.keys(manifest.files).some((path) => path.startsWith("../") || path.startsWith("/")), false, "every path stays inside its own folder");
  const licence = readFileSync(join(ROOT, manifest.folder, "LICENSE"), "utf8");
  assert.match(licence, /MIT License/);
  assert.match(licence, /Permission is hereby granted/);
  // It never leaks into Avante's own crates: no clipfarm crate at the root.
  assert.equal(existsSync(join(ROOT, "crates", "clipfarm-core")), false);
  assert.equal(existsSync(join(ROOT, "crates", "clipfarm-cli")), false);
});

test("clipfarm keeps its own workspace and build, separate from the engine workspace", () => {
  const rootCargo = readFileSync(join(ROOT, "Cargo.toml"), "utf8");
  assert.match(rootCargo, /exclude\s*=\s*\[[^\]]*"vendor\/clipfarm"/, "the engine workspace excludes vendor/clipfarm");
  assert.doesNotMatch(rootCargo, /members\s*=\s*\[[^\]]*clipfarm/, "clipfarm is not a member of the engine workspace");
  const clipCargo = readFileSync(join(ROOT, "vendor", "clipfarm", "Cargo.toml"), "utf8");
  assert.match(clipCargo, /^\[workspace\]/m);
  assert.match(clipCargo, /license\s*=\s*"MIT"/);
  for (const crate of ["crates/clipfarm-core", "crates/clipfarm-cli"]) {
    assert.ok(clipCargo.includes(crate), `clipfarm's workspace still names ${crate}`);
  }
  assert.ok(existsSync(join(ROOT, "vendor", "clipfarm", "crates", "clipfarm-core", "src", "lib.rs")));
  assert.ok(existsSync(join(ROOT, "vendor", "clipfarm", "crates", "clipfarm-cli", "src", "main.rs")));
  assert.ok(existsSync(join(ROOT, "vendor", "clipfarm", "licenses", "FFMPEG-LICENSE.md")), "the FFmpeg licence notice travels in clipfarm's own folder");
});

test("the verifier catches a changed, missing or extra file", () => {
  const root = tempRoot();
  const source = join(root, "source");
  try {
    writeMinimalClipfarm(source);
    writeFileSync(join(root, MANIFEST_PATH), JSON.stringify({
      schema: 1,
      repo: "https://github.com/shycodelix/clipfarm",
      commit: "0".repeat(40),
      folder: "vendor/clipfarm",
      licence: "MIT",
      files: {},
    }));
    vendor({ root, source, manifest: readManifest(root) });
    assert.deepEqual(verifyVendor({ root }), []);

    const target = join(root, "vendor", "clipfarm");
    writeFileSync(join(target, "Cargo.toml"), "[workspace]\nmembers = [\"changed\"]\n");
    let faults = verifyVendor({ root });
    assert.ok(faults.some((fault) => /changed after it was vendored/.test(fault)), faults.join("; "));
    writeFileSync(join(target, "Cargo.toml"), "[workspace]\nmembers = [\"crates/clipfarm-core\", \"crates/clipfarm-cli\"]\n");
    assert.deepEqual(verifyVendor({ root }), []);

    writeFileSync(join(target, "extra.txt"), "not in the pin");
    faults = verifyVendor({ root });
    assert.ok(faults.some((fault) => /extra\.txt is not in the pinned manifest/.test(fault)), faults.join("; "));
    unlinkSync(join(target, "extra.txt"));

    unlinkSync(join(target, "Cargo.lock"));
    faults = verifyVendor({ root });
    assert.ok(faults.some((fault) => /Cargo\.lock is missing/.test(fault)), faults.join("; "));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("no paid or licence-barred dependency enters the build", () => {
  const rootPackage = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(rootPackage.dependencies, undefined, "the engine has no runtime npm dependencies");
  assert.deepEqual(Object.keys(rootPackage.devDependencies || {}), ["@types/node", "typescript"]);
  assert.doesNotMatch(JSON.stringify(rootPackage), /remotion/i);
  const clipPackage = JSON.parse(readFileSync(join(ROOT, "vendor", "clipfarm", "package.json"), "utf8"));
  assert.equal(clipPackage.dependencies, undefined, "clipfarm's node tools are dependency-free");
  assert.doesNotMatch(JSON.stringify(clipPackage), /remotion/i);

  const rootCargo = readFileSync(join(ROOT, "Cargo.toml"), "utf8");
  assert.doesNotMatch(rootCargo, /remotion/i);
  const clipCargo = readFileSync(join(ROOT, "vendor", "clipfarm", "Cargo.toml"), "utf8");
  assert.doesNotMatch(clipCargo, /remotion/i);
  assert.match(clipCargo, /license\s*=\s*"MIT"/);
  const allowedCrates = new Set(["anyhow", "avante-engine", "serde", "serde_json", "chrono", "uuid", "clap", "dirs", "regex", "ureq", "egui", "eframe", "image", "tempfile"]);
  const workspaceDeps = /(?:^|\n)\[workspace\.dependencies\]([\s\S]*?)(?=\n\[|$)/.exec(clipCargo);
  assert.ok(workspaceDeps, "clipfarm declares its dependencies in one table");
  const names = [...workspaceDeps[1].matchAll(/^\s*([a-zA-Z0-9_-]+)\s*=/gm)].map((match) => match[1]);
  assert.ok(names.length >= 8, `expected clipfarm dependencies, got ${names.join(", ")}`);
  for (const name of names) assert.ok(allowedCrates.has(name), `${name} is on the reviewed free/open-source dependency list`);
  const clipLock = readFileSync(join(ROOT, "vendor", "clipfarm", "Cargo.lock"), "utf8");
  assert.doesNotMatch(clipLock, /name = "(?:remotion|.*paid.*)"/i);

  const licences = JSON.parse(readFileSync(join(ROOT, "licenses.json"), "utf8"));
  const allowed = new Set(licences.allowed);
  for (const entry of licences.entries) {
    if (allowed.has(entry.licence)) continue;
    const separateAgpl = entry.separateProcess === true && /AGPL/i.test(entry.licence) && (entry.paths || []).every((path) => path.startsWith("vendor/free-claude-code/"));
    const optInGpl = entry.optIn === true && entry.licence === "GPL-3.0" && (entry.paths || []).length > 0 && (entry.paths || []).every((path) => path.startsWith("vendor/"));
    assert.ok(separateAgpl || optInGpl, `${entry.id} uses ${entry.licence}, which is neither allowed nor an opt-in separate vendor exception`);
    if (/noncommercial|remotion/i.test(entry.licence)) assert.match(entry.note || "", /study-only/i, `${entry.id} must be study-only`);
  }
  const clipEntry = licences.entries.find((entry) => entry.id === "clipfarm");
  assert.ok(clipEntry, "licenses.json records clipfarm");
  assert.equal(clipEntry.licence, "MIT");
  assert.ok(clipEntry.paths.includes("vendor/clipfarm/"));
  assert.match(clipEntry.licenceUrl, /shycodelix\/clipfarm/);

  const rejected = Object.fromEntries(VIDEO_REJECTED.map((entry) => [entry.name, entry]));
  assert.ok(rejected.Remotion, "Remotion is recorded as rejected");
  assert.match(rejected.Remotion.reason, /paid|commercial/i);
  assert.match(rejected.Remotion.licence, /paid|commercial|Remotion License/i);
  for (const category of VIDEO_CATEGORIES) assert.doesNotMatch(category.tool, /remotion/i);
});

test("the move fix: check-licences --media reads vendor/clipfarm/docs/RESEARCH.md", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-licence-move-"));
  try {
    writeFileSync(join(root, "licenses.json"), JSON.stringify({
      allowed: ["MIT"],
      entries: [{
        id: "fixture",
        name: "Fixture",
        kind: "libraries",
        licence: "MIT",
        licenceUrl: "https://example.com/LICENSE",
        source: "https://example.com/fixture",
        copyright: "fixture",
        modified: false,
        added: "2026-12-16",
        note: "",
      }],
    }, null, 2));
    mkdirSync(join(root, "public", "assets"), { recursive: true });
    writeFileSync(join(root, "THIRD_PARTY_NOTICES.md"), [
      "# Third-party notices",
      "",
      "## Media pipeline (clipfarm autoclipper work, 2026-12-12)",
      "",
      "reelsaw, neonclipping, supoclip are study-only.",
      "",
    ].join("\n"));
    mkdirSync(join(root, "vendor", "clipfarm", "docs"), { recursive: true });
    const research = join(root, "vendor", "clipfarm", "docs", "RESEARCH.md");
    writeFileSync(research, "# Research\n\nOnly one project is named here: reelsaw.\n");
    const failing = spawnSync(process.execPath, [join(ROOT, "scripts", "check-licences.mjs"), "--media", "--root", root], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failing.status, 1, `a vendored RESEARCH.md missing study-only projects must fail:\n${failing.stdout}\n${failing.stderr}`);
    assert.match(failing.stderr, /RESEARCH\.md does not mention study-only project neonclipping/);
    assert.match(failing.stderr, /RESEARCH\.md does not mention study-only project supoclip/);

    writeFileSync(research, "# Research\n\nreelsaw, neonclipping and supoclip. supoclip bans commercial use.\n");
    const passing = spawnSync(process.execPath, [join(ROOT, "scripts", "check-licences.mjs"), "--media", "--root", root], { cwd: ROOT, encoding: "utf8" });
    assert.equal(passing.status, 0, `a complete vendored research record passes:\n${passing.stdout}\n${passing.stderr}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
