#!/usr/bin/env node
/* R-452 (pass 56): the shared rejection guard proves the licence-rejection rows. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditRejectedRepos,
  isLicenceAllowedForAbsorb,
  loadRejectedDocs,
  normalizeRepo,
} from "./check-rejected.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGINAL = loadRejectedDocs();
const clean = () => structuredClone(ORIGINAL);

test("R-452: shared rejection data covers Silero and SteerTTS with licence and reason", () => {
  const ids = ORIGINAL.rejections.rejections.map((r) => r.id);
  assert.ok(ids.includes("silero-models"), "Silero is in the shared rejection file");
  assert.ok(ids.includes("steer-tts"), "SteerTTS is in the shared rejection file");
  const silero = ORIGINAL.rejections.rejections.find((r) => r.id === "silero-models");
  assert.equal(silero.repo, "https://github.com/snakers4/silero-models");
  assert.equal(silero.commit, "e382298387332f2bf461fe6eadfde99104611b0c");
  assert.equal(silero.licence, "CC-BY-NC-SA-4.0");
  assert.match(silero.reason, /NonCommercial/);
  assert.deepEqual(silero.rows, ["R-414"]);
  const steer = ORIGINAL.rejections.rejections.find((r) => r.id === "steer-tts");
  assert.equal(steer.repo, "https://github.com/WhissleAI/steer-tts");
  assert.equal(steer.licence, "CC-BY-NC-4.0");
  assert.match(steer.reason, /Whissle terms/);
  assert.deepEqual(steer.rows, ["R-417"]);
  assert.equal(ORIGINAL.rejections.rejections.length, 7, "every rejected repo already listed is guarded");
});

test("R-452: the current registry and licence inventory contain no rejected project", () => {
  const result = auditRejectedRepos(clean());
  assert.deepEqual(result.faults, []);
  assert.equal(result.total, 7);
  const registryRepos = new Set(ORIGINAL.registry.repos.map((r) => normalizeRepo(r.repo)));
  const licenceSources = new Set(ORIGINAL.licences.entries.map((e) => normalizeRepo(e.source)));
  for (const item of ORIGINAL.rejections.rejections) {
    assert.equal(registryRepos.has(normalizeRepo(item.repo)), false, `${item.id} is not in the vendor registry`);
    assert.equal(licenceSources.has(normalizeRepo(item.repo)), false, `${item.id} is not in licenses.json`);
    assert.equal(existsSync(join(root, "vendor", item.id)), false, `${item.id} has no vendor folder`);
  }
});

test("R-452 property: every rejected licence is refused by the allow-list and a future absorb", () => {
  for (const item of ORIGINAL.rejections.rejections) {
    assert.equal(isLicenceAllowedForAbsorb(item.licence, ORIGINAL.licences), false, `${item.id} licence ${item.licence} must be refused`);
  }
  const widened = clean();
  widened.licences.allowed.push("CC-BY-NC-SA-4.0");
  const result = auditRejectedRepos(widened);
  assert.ok(result.faults.some((f) => /silero-models.*allow-list/.test(f)), result.faults.join("\n"));
});

test("R-452 fail-before: a rejected project present in the registry is refused", () => {
  for (const item of ORIGINAL.rejections.rejections) {
    const doc = clean();
    doc.registry.repos.push({
      name: item.id,
      repo: item.repo,
      folder: `vendor/${item.id}`,
      commit: item.commit,
    });
    const result = auditRejectedRepos(doc);
    assert.ok(
      result.faults.some((f) => f.includes("rejected project is present in registry/vendor-repos.json")),
      `${item.id} injection must fail: ${result.faults.join("\n")}`,
    );
  }
});

test("R-452 fail-before: a rejected project present in licenses.json is refused", () => {
  for (const item of ORIGINAL.rejections.rejections) {
    const doc = clean();
    doc.licences.entries.push({
      id: item.id,
      name: item.name,
      source: item.repo,
      licence: item.licence,
      paths: [`vendor/${item.id}/`],
    });
    const result = auditRejectedRepos(doc);
    assert.ok(
      result.faults.some((f) => f.includes("rejected project is present in licenses.json")),
      `${item.id} licence injection must fail: ${result.faults.join("\n")}`,
    );
  }
});

test("R-452 fail-before: a rejected vendor folder on disk is refused", () => {
  const doc = clean();
  doc.rejections.rejections[0].id = "fuzzyset";
  const fakeVendor = join(root, "vendor");
  const result = auditRejectedRepos({ ...doc, vendorDir: fakeVendor });
  assert.deepEqual(result.faults, [], "no rejected vendor folder exists today");
  const item = ORIGINAL.rejections.rejections[0];
  const bad = auditRejectedRepos({
    rejections: { rejections: [{ ...item, id: "is-url-superb" }] },
    registry: { repos: [] },
    licences: { allowed: ORIGINAL.licences.allowed, entries: [] },
    vendorDir: fakeVendor,
  });
  assert.ok(bad.faults.some((f) => /vendor\/is-url-superb folder/.test(f)), bad.faults.join("\n"));
});

test("R-452: rejection data shape faults are reported", () => {
  const doc = clean();
  delete doc.rejections.rejections[0].reason;
  delete doc.rejections.rejections[0].licence;
  const result = auditRejectedRepos(doc);
  assert.ok(result.faults.some((f) => /missing licence/.test(f)), result.faults.join("\n"));
  assert.ok(result.faults.some((f) => /reason/.test(f)), result.faults.join("\n"));
});

test("R-452 CLI: the check fails on a registry copy with a rejected project and passes on clean data", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-rejected-"));
  const bad = structuredClone(ORIGINAL.registry);
  bad.repos.push({ name: "fuzzyset", repo: "https://github.com/Glench/fuzzyset.js", folder: "vendor/fuzzyset" });
  const badPath = join(dir, "bad-registry.json");
  writeFileSync(badPath, JSON.stringify(bad));
  const failed = spawnSync(process.execPath, ["scripts/check-rejected.mjs", "--registry", badPath], { cwd: root, encoding: "utf8" });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /fuzzyset.*present in registry/);
  const passed = spawnSync(process.execPath, ["scripts/check-rejected.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /7 rejected repos, none in registry or licences, all licences refused by allow-list/);
});
