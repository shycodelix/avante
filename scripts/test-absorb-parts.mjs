#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-parts — Freemilk and Freebuff stay whole, separate and licensed.

   1. Each part folder is whole at its pinned commit, with its own LICENSE and
      AVANTE-PROVENANCE.md, matching the vendor registry file manifest.
   2. No file from a vendor part is copied into Avante's MIT source trees.
   3. Wiring is opt-in: off by default, on with its env flag, and a traversal
      path reads nothing.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { VENDOR_PARTS, isPartEnabled, partById, readPartFile } from "../packages/avante-engine/src/parts/vendor-parts.js";
import { readRegistry, vendorRepo, verifyRepo } from "./vendor-agents.mjs";

const ROOT = process.cwd();
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const registry = readRegistry(ROOT);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test("each absorbed part is whole, licensed and stamped in the vendor registry", () => {
  assert.deepEqual(VENDOR_PARTS.map((part) => part.id).sort(), ["cockatiel", "freebuff", "freemilk-bridge", "jsonrepair", "typechat"]);
  for (const part of VENDOR_PARTS) {
    const entry = registry.repos.find((row) => row.name === part.id);
    assert.ok(entry, `${part.id} has a vendor registry row`);
    assert.equal(entry.repo, part.repo);
    assert.equal(entry.commit, part.commit);
    assert.equal(entry.folder, part.folder);
    assert.equal(entry.licence, part.licence);
    if (["freebuff", "jsonrepair", "cockatiel", "typechat"].includes(part.id)) {
      assert.equal(entry.scope, "component", `${part.id} is component-scoped so the vendor workflow does not whole-vendor it`);
      assert.throws(
        () => vendorRepo({ entry, source: "/nonexistent" }),
        /component-scoped/,
        "vendorRepo refuses to replace the component manifest",
      );
    }
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), [], `${part.id} matches its pinned manifest`);
    const licence = readFileSync(join(ROOT, part.folder, entry.licenseFile || "LICENSE"));
    assert.equal(sha256(licence), entry.licenseSha256, `${part.id} keeps its own LICENSE`);
    const provenance = readFileSync(join(ROOT, part.folder, "AVANTE-PROVENANCE.md"), "utf8");
    for (const needle of [part.repo, part.commit, part.licence]) {
      assert.ok(provenance.includes(needle), `${part.id} provenance names ${needle}`);
    }
  }
});

test("no vendor part file is copied into Avante's MIT source trees", () => {
  const vendorHashes = new Map();
  for (const part of VENDOR_PARTS) {
    const entry = registry.repos.find((row) => row.name === part.id);
    for (const [path, digest] of Object.entries(entry.files)) vendorHashes.set(digest, `${part.folder}/${path}`);
  }
  const mitFiles = [
    ...walk(join(ROOT, "packages", "avante-engine-sdk", "src")),
    ...walk(join(ROOT, "packages", "avante-engine", "src")),
    ...walk(join(ROOT, "packages", "avante-motion", "src")),
  ];
  for (const file of mitFiles) {
    const digest = sha256(readFileSync(file));
    const copiedFrom = vendorHashes.get(digest);
    assert.equal(copiedFrom, undefined, `${file} is a byte copy of ${copiedFrom}`);
  }
});

test("part wiring is opt-in and refuses paths outside the part folder", () => {
  const part = partById("freebuff");
  assert.ok(part);
  const entry = registry.repos.find((row) => row.name === part.id);
  assert.equal(entry.files[part.entry] !== undefined, true, "entry file is in the manifest");
  assert.equal(isPartEnabled(part, {}), false, "off unless its own flag is set");
  assert.equal(readPartFile("freebuff", part.entry, { root: ROOT, env: {} }), null, "off part reads nothing");
  const content = readPartFile("freebuff", part.entry, { root: ROOT, env: { AVANTE_FREEBUFF_COMPONENT: "1" } });
  assert.ok(content && content.length > 0, "on part reads its whole entry file");
  assert.equal(sha256(Buffer.from(content, "utf8")), entry.files[part.entry], "the read is the pinned bytes");
  assert.equal(readPartFile("freebuff", "../../licenses.json", { root: ROOT, env: { AVANTE_FREEBUFF_COMPONENT: "1" } }), null);
  assert.equal(partById("missing"), null);
});
