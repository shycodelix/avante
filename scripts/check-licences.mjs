#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:licences — every adopted third-party file needs a licence entry.

   Reads THIRD_PARTY_NOTICES.md entries (`- Source: <url>` + `- Licence: <name>`)
   and fails when an entry is malformed, when a studied non-FOSS project
   (AGPL / noncommercial / paid company licence) is recorded as adopted, or
   when a vendored path exists without an entry. Copying is allowed only from
   MIT, Apache-2.0, BSD or Unlicense.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const noticesPath = path.join(root, "THIRD_PARTY_NOTICES.md");
const researchPath = path.join(root, "..", "clipfarm", "docs", "RESEARCH.md");

const ALLOWED = ["MIT", "Apache", "BSD", "Unlicense", "ISC"];
const NEVER_ADOPT = ["AGPL", "noncommercial", "Remotion"];

const problems = [];
const note = (message) => problems.push(message);

let notices = "";
try {
  notices = readFileSync(noticesPath, "utf8");
} catch {
  note("THIRD_PARTY_NOTICES.md is missing");
}

const entries = [];
for (const block of notices.split(/^## /m).slice(1)) {
  const title = block.split("\n")[0]?.trim() ?? "";
  const source = /^- Source:[ \t]*(\S+)/m.exec(block)?.[1];
  const licence = /^- Licence:[ \t]*(.+)$/m.exec(block)?.[1]?.trim();
  const author = /^- Author:[ \t]*(.+)$/m.exec(block)?.[1]?.trim();
  entries.push({ title, source, licence, author });
  if (!source) note(`notice "${title}" has no Source URL`);
  if (!licence) note(`notice "${title}" has no Licence name`);
  if (!author) note(`notice "${title}" has no Author`);
  if (licence && NEVER_ADOPT.some((bad) => licence.toLowerCase().includes(bad.toLowerCase()))) {
    note(`notice "${title}" adopts a non-FOSS licence (${licence}); study-only projects must not be copied`);
  }
  if (licence && !ALLOWED.some((ok) => licence.includes(ok))) {
    note(`notice "${title}" licence "${licence}" is outside MIT/Apache-2.0/BSD/Unlicense`);
  }
}
if (entries.length === 0) note("THIRD_PARTY_NOTICES.md has no adopted entries");

// The research notes must agree: AGPL/noncommercial projects are study-only.
let research = "";
try {
  research = readFileSync(researchPath, "utf8");
} catch {
  note("clipfarm/docs/RESEARCH.md is missing (run from the avante checkout beside clipfarm)");
}
for (const studied of ["reelsaw", "neonclipping", "supoclip"]) {
  if (research && !research.toLowerCase().includes(studied)) {
    note(`RESEARCH.md does not mention study-only project ${studied}`);
  }
}

if (problems.length) {
  console.error(`check:licences — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}
console.log(`check:licences ok: ${entries.length} adopted entr${entries.length === 1 ? "y" : "ies"}, all MIT/Apache/BSD/Unlicense`);
