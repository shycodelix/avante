/* R-539 (pass 67): the vendored MIT rfdc part backs the artifact and EDL deep clones. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import rfdc from "../vendor/rfdc/index.js";
import { deepClone } from "../packages/avante-engine-sdk/src/rfdc.js";
import { normalizeArtifactData } from "../packages/avante-engine-sdk/src/artifacts.js";
import { createEdlHistory } from "../packages/avante-engine-sdk/src/edl.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const registry = JSON.parse(read("registry", "vendor-repos.json"));
const licences = JSON.parse(read("licenses.json"));

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function jsonValue(rng, depth = 0) {
  const pick = Math.floor(rng() * (depth >= 3 ? 5 : 7));
  if (pick === 0) return null;
  if (pick === 1) return rng() < 0.5;
  if (pick === 2) return Math.floor(rng() * 1e6) - 5e5;
  if (pick === 3) return `s${Math.floor(rng() * 1e6)}`;
  if (pick === 4) return rng() * 100 - 50;
  if (pick === 5) return Array.from({ length: Math.floor(rng() * 5) }, () => jsonValue(rng, depth + 1));
  const out = {};
  const count = Math.floor(rng() * 5);
  for (let i = 0; i < count; i += 1) out[`k${i}`] = jsonValue(rng, depth + 1);
  return out;
}

test("R-539 absorb: rfdc is whole at the pinned MIT commit and licence", () => {
  const entry = registry.repos.find((repo) => repo.name === "rfdc");
  assert.ok(entry, "registry has rfdc");
  assert.equal(entry.repo, "https://github.com/davidmarkclements/rfdc");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "4336f6a3ddeb8473c040a7bee516604a8fabf16f");
  assert.equal(entry.version, "1.4.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "1ce941682a96c7b898ecd125d0f2e22319758ea6f3adbf498a65d649b0f3f7dd");
  assert.equal(entry.folder, "vendor/rfdc");
  assert.equal(entry.count, 17);
  assert.equal(entry.bytes, 36493);
  assert.ok(existsSync(join(root, "vendor", "rfdc", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "rfdc", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "rfdc", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "rfdc", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT|Permission is hereby granted/);
  const pkg = JSON.parse(read("vendor", "rfdc", "package.json"));
  assert.equal(pkg.name, "rfdc");
  assert.equal(pkg.version, "1.4.1");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.postinstall, undefined);
  const provenance = read("vendor", "rfdc", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "rfdc", file))), digest, `${file} hash`);
  }
  assert.ok(licences.entries.some((item) => item.id === "rfdc" && item.licence === "MIT" && item.paths.includes("vendor/rfdc/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("rfdc 1.4.1"));
  assert.ok(read("docs", "absorb-rfdc.md").includes("vendor/rfdc"));
});

test("R-539 property: deepClone matches vendored rfdc on 500 seeded JSON values and the old JSON clone on JSON-safe data", () => {
  const rng = seeded(539);
  const direct = rfdc();
  for (let i = 0; i < 500; i += 1) {
    const value = jsonValue(rng);
    const got = deepClone(value);
    assert.deepEqual(got, direct(value), `sample ${i} matches vendored rfdc`);
    assert.deepEqual(got, JSON.parse(JSON.stringify(value)), `sample ${i} matches the old JSON clone`);
    if (value && typeof value === "object") assert.notEqual(got, value, `sample ${i} is a new reference`);
  }
  assert.equal(deepClone(null), null);
  assert.equal(deepClone(undefined), undefined);
});

test("R-539 property: cloned nested data shares no reference with its source", () => {
  const rng = seeded(67);
  for (let i = 0; i < 120; i += 1) {
    const source = jsonValue(rng);
    const copy = deepClone(source);
    const before = JSON.stringify(source);
    if (copy && typeof copy === "object") {
      if (Array.isArray(copy)) {
        copy.push({ injected: i });
        if (copy[0] && typeof copy[0] === "object") copy[0].injected = i;
      } else {
        copy.injected = { nested: [i] };
      }
    }
    assert.equal(JSON.stringify(source), before, `sample ${i} clone mutation leaves source unchanged`);
    const sourceBefore = JSON.stringify(copy);
    if (source && typeof source === "object") {
      if (Array.isArray(source)) source.push("source-change");
      else source.sourceChange = true;
    }
    assert.equal(JSON.stringify(copy), sourceBefore, `sample ${i} source mutation leaves clone unchanged`);
  }
});

test("R-539 call sites: artifacts and EDL import the adapter and keep the old clone cases", () => {
  for (const file of ["artifacts.js", "edl.js"]) {
    const source = read("packages", "avante-engine-sdk", "src", file);
    assert.match(source, /import \{ deepClone \} from "\.\/rfdc\.js";/, `${file} imports adapter`);
    assert.match(source, /deepClone\(/, `${file} calls deepClone`);
    assert.doesNotMatch(source, /JSON\.parse\(JSON\.stringify/, `${file} has no hand-written JSON clone`);
    assert.doesNotMatch(source, /function clone\s*\(/, `${file} has no clone helper`);
    assert.doesNotMatch(source, /clonePlan/, `${file} has no clonePlan helper`);
  }
  const adapter = read("packages", "avante-engine-sdk", "src", "rfdc.js");
  assert.match(adapter, /import rfdc from "\.\.\/\.\.\/\.\.\/vendor\/rfdc\/index\.js";/);

  const slideInput = { pages: [{ id: "p1", title: "One", text: "hello", images: [] }], images: [], extra: { nested: [1, 2] } };
  const normalized = normalizeArtifactData("slides", slideInput);
  assert.notEqual(normalized, slideInput);
  assert.notEqual(normalized.pages[0], slideInput.pages[0]);
  normalized.pages[0].title = "changed";
  assert.equal(slideInput.pages[0].title, "One", "editing a normalized artifact does not touch the input");

  const plan = { schema: "edit-plan-v1", shots: [{ id: "s1", startS: 0, endS: 1 }] };
  const history = createEdlHistory({ limit: 2, initial: plan });
  plan.shots[0].endS = 99;
  assert.equal(history.current().shots[0].endS, 1, "EDL history keeps its own snapshot");
  const current = history.current();
  current.shots[0].endS = 5;
  assert.equal(history.current().shots[0].endS, 1, "mutating the returned plan does not corrupt the snapshot");
});
