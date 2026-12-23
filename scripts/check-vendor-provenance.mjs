#!/usr/bin/env node
/* R-299: recompute every registry provenance hash from the vendor files on
   disk. Covers whole-tree and component-scoped parts. A vendor bot that
   rewrites a provenance file without staging the folder, or a hand edit that
   leaves the registry stale, fails here. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

export function checkVendorProvenance({
  root = ROOT,
  registryPath = join(root, "registry", "vendor-repos.json"),
  registry = null,
} = {}) {
  const doc = registry ?? JSON.parse(readFileSync(registryPath, "utf8"));
  if (!doc || !Array.isArray(doc.repos) || doc.repos.length === 0) {
    throw new Error("vendor-provenance: registry has no repos array");
  }
  const faults = [];
  let wholeTree = 0;
  let componentScoped = 0;
  for (const entry of doc.repos) {
    const scope = entry && entry.scope === "component" ? "component-scoped" : "whole-tree";
    if (scope === "component-scoped") componentScoped += 1;
    else wholeTree += 1;
    const name = entry && entry.name ? entry.name : "(unnamed)";
    const files = entry && entry.files && typeof entry.files === "object" ? entry.files : {};
    const keys = Object.keys(files).filter(
      (key) => key === "AVANTE-PROVENANCE.md" || key.endsWith("/AVANTE-PROVENANCE.md"),
    );
    if (keys.length !== 1) {
      faults.push(`${name} (${scope}): registry lists ${keys.length} provenance hashes, expected 1`);
      continue;
    }
    const key = keys[0];
    const expected = files[key];
    const folder = typeof entry.folder === "string" ? entry.folder : "";
    const full = join(root, folder, key);
    if (!folder || !existsSync(full)) {
      faults.push(`${name} (${scope}): ${key} is missing from ${folder || "(no folder)"}`);
      continue;
    }
    const actual = sha256(readFileSync(full));
    if (typeof expected !== "string" || actual !== expected) {
      faults.push(`${name} (${scope}): ${key} sha256 ${actual} does not match registry ${String(expected)}`);
    }
  }
  return { total: doc.repos.length, wholeTree, componentScoped, faults };
}

function cli(argv) {
  const at = argv.indexOf("--registry");
  const registryPath = at >= 0 ? resolve(argv[at + 1] || "") : undefined;
  const result = checkVendorProvenance(registryPath ? { registryPath } : {});
  if (result.faults.length) {
    for (const fault of result.faults) console.error(`vendor-provenance: ${fault}`);
    console.error(`vendor-provenance: ${result.faults.length} fault(s) across ${result.total} repos`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `vendor-provenance: ${result.total} repos (${result.wholeTree} whole-tree, ${result.componentScoped} component-scoped), every provenance sha256 matches disk`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  cli(process.argv.slice(2));
}
