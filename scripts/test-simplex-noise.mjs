#!/usr/bin/env node
/* R-256/R-258: whole MIT simplex-noise component, safe vendoring of tracked
   symlinks, and a deterministic adapter with no vendor code in MIT source. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, mkdtempSync, mkdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  SIMPLEX_NOISE,
  seededRandom,
  simplexFbm2D,
  simplexNoise2D,
  simplexNoise3D,
  simplexPermutation,
} from "../packages/avante-engine-sdk/src/simplex-noise.js";
import { readRegistry, vendorRepo, verifyRepo } from "./vendor-agents.mjs";

const PIN = "6bfff874f5f0efed6375a9bf27fbd39b3cec6b4e";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored simplex-noise keeps its MIT LICENSE, pin, provenance and whole tracked tree", () => {
  const root = new URL("../vendor/simplex-noise/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), "01951c4f7d8e7ce92540c4f575a2aec39738b39d25a06a96059d82ed83fb594e");
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /^MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "simplex-noise");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["simplex-noise.ts"], "vendored source file is in the manifest");
  assert.ok(entry.files["examples/node_modules/simplex-noise"], "tracked symlink is in the manifest");
  assert.equal(readlinkSync(`${root}examples/node_modules/simplex-noise`), "../..");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("vendorRepo keeps a self-referential symlink without ELOOP and verifyRepo detects changes or escapes", () => {
  const root = mkdtempSync(join(tmpdir(), "avante-symlink-vendor-"));
  const source = mkdtempSync(join(tmpdir(), "avante-symlink-source-"));
  try {
    const licence = Buffer.from("MIT License\n");
    writeFileSync(join(source, "LICENSE"), licence);
    mkdirSync(join(source, "examples", "node_modules"), { recursive: true });
    symlinkSync("../..", join(source, "examples", "node_modules", "simplex-noise"));
    symlinkSync("LICENSE", join(source, "LICENSE-LINK"));
    mkdirSync(join(source, "real"), { recursive: true });
    writeFileSync(join(source, "real", "item.txt"), "ordinary symlink target\n");
    symlinkSync("real", join(source, "alias"));
    const entry = {
      name: "symlink-probe",
      folder: "vendor/symlink-probe",
      repo: "https://github.com/example/symlink-probe",
      branch: "main",
      commit: "0123456789abcdef0123456789abcdef01234567",
      licence: "MIT",
      licenseFile: "LICENSE",
      licenseSha256: sha256(licence),
      date: "2026-12-22",
      note: "temp probe",
    };
    const next = vendorRepo({ root, entry, source });
    assert.equal(readlinkSync(join(root, entry.folder, "examples", "node_modules", "simplex-noise")), "../..");
    assert.equal(next.files["LICENSE-LINK"], sha256(licence), "a symlink to a real file hashes its bytes like the old manifest");
    assert.equal(lstatSync(join(root, entry.folder, "alias")).isDirectory(), true, "an ordinary directory symlink is still copied through");
    assert.equal(readFileSync(join(root, entry.folder, "alias", "item.txt"), "utf8"), "ordinary symlink target\n");
    assert.deepEqual(verifyRepo({ root, entry: next }), [], "a symlink loop inside the vendor folder verifies");

    const target = join(root, entry.folder, "examples", "node_modules", "simplex-noise");
    rmSync(target);
    symlinkSync("../../../outside", target);
    assert.ok(
      verifyRepo({ root, entry: next }).some((fault) => /escapes the vendor folder/.test(fault)),
      "a symlink outside the vendor folder is rejected",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(source, { recursive: true, force: true });
  }
});

test("adapter is deterministic, bounded and rejects invalid seed, octaves and coordinates", () => {
  assert.equal(SIMPLEX_NOISE.pin, PIN);
  assert.equal(SIMPLEX_NOISE.licence, "MIT");
  const a = seededRandom(24301);
  const b = seededRandom(24301);
  const c = seededRandom(24302);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()], "same seed gives byte-identical random values");
  assert.notDeepEqual([c(), c(), c()], [a(), a(), a()], "different seeds differ");
  assert.deepEqual(simplexPermutation(24301), simplexPermutation(24301));
  assert.notDeepEqual(simplexPermutation(24301), simplexPermutation(24302));
  for (const seed of [0, 1, 24301, 0x4b414e44]) {
    const noise2 = simplexNoise2D(seed);
    const noise3 = simplexNoise3D(seed);
    for (const [x, y] of [[0, 0], [0.25, -0.5], [4.2, 7.8], [-12.5, 3.25]]) {
      const value = noise2(x, y);
      assert.ok(value >= -1 && value <= 1, `2D noise stays in range: ${value}`);
      assert.equal(value, simplexNoise2D(seed)(x, y), "same seed and point give the same value");
      const value3 = noise3(x, y, 0.75);
      assert.ok(value3 >= -1 && value3 <= 1, `3D noise stays in range: ${value3}`);
    }
    const fbm = simplexFbm2D(seed, { octaves: 4 });
    const value = fbm(1.5, -2.25);
    assert.ok(value >= -1 && value <= 1, `FBM stays in range: ${value}`);
    assert.equal(value, fbm(1.5, -2.25), "FBM is deterministic");
  }
  assert.throws(() => seededRandom(Number.NaN), /seed/);
  assert.throws(() => simplexFbm2D(1, { octaves: 0 }), /octaves/);
  assert.throws(() => simplexFbm2D(1, { octaves: 9 }), /octaves/);
  assert.throws(() => simplexFbm2D(1, { lacunarity: 1 }), /lacunarity/);
  assert.throws(() => simplexFbm2D(1, { gain: 1 }), /gain/);
  assert.throws(() => simplexFbm2D(1)(Number.NaN, 0), /finite/);
});
