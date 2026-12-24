#!/usr/bin/env node
/* One shared guard for licence-rejected projects.

   Reads registry/rejected-repos.json and proves, for every rejected repo:
   - the rejection records its licence, pinned commit and reason;
   - no entry for that repo exists in registry/vendor-repos.json;
   - no entry for that repo exists in licenses.json;
   - no vendor/<id> directory exists;
   - the licence allow-list refuses that licence now and for a future absorb.
*/

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  isPermissiveAbsorbLicence,
  isWholeVendorAbsorbLicence,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;

export function normalizeRepo(value) {
  let text = String(value || "").trim().toLowerCase();
  text = text.replace(/^git\+/, "").replace(/^git:\/\//, "https://");
  text = text.replace(/\.git$/, "").replace(/\/+$/, "");
  const m = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/.exec(text);
  return m ? `github.com/${m[1]}/${m[2]}` : text;
}

/** The licence allow-list decision for a future absorb attempt. */
export function isLicenceAllowedForAbsorb(licence, licencesDoc) {
  const id = String(licence || "").trim();
  const allowed = Array.isArray(licencesDoc?.allowed) ? licencesDoc.allowed : [];
  return allowed.includes(id) || isPermissiveAbsorbLicence(id) || isWholeVendorAbsorbLicence(id);
}

export function auditRejectedRepos({
  rejections,
  registry,
  licences,
  vendorDir = join(root, "vendor"),
}) {
  const faults = [];
  const list = Array.isArray(rejections?.rejections) ? rejections.rejections : null;
  if (!list || !list.length) faults.push("rejected-repos: rejections array is empty or missing");
  const repos = Array.isArray(registry?.repos) ? registry.repos : [];
  const entries = Array.isArray(licences?.entries) ? licences.entries : [];
  const seenIds = new Set();
  const seenRepos = new Set();

  for (const [index, item] of (list || []).entries()) {
    const where = `rejected-repos[${item?.id ?? index}]`;
    if (!item || typeof item !== "object") {
      faults.push(`${where}: entry is not an object`);
      continue;
    }
    if (!nonEmpty(item.id) || !/^[a-z0-9][a-z0-9-]*$/.test(item.id)) faults.push(`${where}: invalid id`);
    if (!nonEmpty(item.name)) faults.push(`${where}: missing name`);
    if (!nonEmpty(item.repo) || !/^https:\/\/github\.com\/[^/]+\/[^/]+/.test(item.repo)) faults.push(`${where}: invalid repo URL`);
    if (!/^[0-9a-f]{40}$/.test(item.commit || "")) faults.push(`${where}: commit is not a 40-character SHA`);
    if (!nonEmpty(item.licence)) faults.push(`${where}: missing licence`);
    if (!nonEmpty(item.reason) || !/commercial|noncommercial|NonCommercial/i.test(item.reason)) faults.push(`${where}: reason does not name the commercial-use restriction`);
    if (!Array.isArray(item.rows) || !item.rows.length || !item.rows.every((r) => /^R-\d{3}$/.test(r))) faults.push(`${where}: missing roadmap row references`);
    if (!nonEmpty(item.licenseFile)) faults.push(`${where}: missing licenseFile`);
    if (!/^[0-9a-f]{64}$/.test(item.licenseSha256 || "")) faults.push(`${where}: licenseSha256 is not a 64-character SHA-256`);
    if (seenIds.has(item.id)) faults.push(`${where}: duplicate id`);
    seenIds.add(item.id);
    const repoKey = normalizeRepo(item.repo);
    if (seenRepos.has(repoKey)) faults.push(`${where}: duplicate repo ${repoKey}`);
    seenRepos.add(repoKey);

    if (!isLicenceAllowedForAbsorb(item.licence, licences)) {
      // expected: the allow-list refuses this licence
    } else {
      faults.push(`${where}: licence "${item.licence}" is accepted by the allow-list; rejection cannot be enforced`);
    }

    const regMatch = repos.find((repo) => (
      normalizeRepo(repo.repo) === repoKey
      || repo.name === item.id
      || repo.name === item.name
      || repo.folder === `vendor/${item.id}`
    ));
    if (regMatch) faults.push(`${where}: rejected project is present in registry/vendor-repos.json as "${regMatch.name}"`);

    const licMatch = entries.find((entry) => (
      normalizeRepo(entry.source) === repoKey
      || entry.id === item.id
      || entry.name === item.name
      || entry.name === item.name
      || (entry.paths || []).includes(`vendor/${item.id}/`)
    ));
    if (licMatch) faults.push(`${where}: rejected project is present in licenses.json as "${licMatch.id}"`);

    if (existsSync(join(vendorDir, item.id))) faults.push(`${where}: rejected project has a vendor/${item.id} folder`);
  }
  return { total: list?.length || 0, faults };
}

export function loadRejectedDocs({
  registryPath = join(root, "registry", "vendor-repos.json"),
  licencesPath = join(root, "licenses.json"),
  rejectionsPath = join(root, "registry", "rejected-repos.json"),
} = {}) {
  return {
    registry: JSON.parse(readFileSync(registryPath, "utf8")),
    licences: JSON.parse(readFileSync(licencesPath, "utf8")),
    rejections: JSON.parse(readFileSync(rejectionsPath, "utf8")),
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const option = (name, fallback) => {
    const at = args.indexOf(name);
    return at >= 0 && args[at + 1] ? args[at + 1] : fallback;
  };
  const docs = loadRejectedDocs({
    registryPath: option("--registry", join(root, "registry", "vendor-repos.json")),
    licencesPath: option("--licences", join(root, "licenses.json")),
    rejectionsPath: option("--rejections", join(root, "registry", "rejected-repos.json")),
  });
  const result = auditRejectedRepos({
    ...docs,
    vendorDir: option("--vendor-dir", join(root, "vendor")),
  });
  if (result.faults.length) {
    for (const fault of result.faults) console.error(`check-rejected: ${fault}`);
    process.exit(1);
  }
  console.log(`check-rejected: ${result.total} rejected repos, none in registry or licences, all licences refused by allow-list`);
}
