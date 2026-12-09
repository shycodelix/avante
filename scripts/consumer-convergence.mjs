#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   consumer-convergence — are the three consumers on the same engine?

   Every consumer pins this repository in its own file, and the question that
   matters after a release is one question about all of them: is the revision
   each one names a commit on `master`, and how far back is it? Answering that
   used to need three checkouts and a night of waiting, so nobody asked it.

     node scripts/consumer-convergence.mjs            table
     node scripts/consumer-convergence.mjs --json     the same rows, for a script
     node scripts/consumer-convergence.mjs --strict   exit 1 on a pin that is not
                                                      on master at all

   Everything here is a public read: the pin files come from raw.githubusercontent
   .com and the distance from the compare API, so a run needs no token and no
   checkout of any consumer. `--strict` fails on a pin no branch serves and on a
   pin that does not sit on `master` — a side branch disappears at the next
   rebase — and never on a pin that is merely behind, because being behind is
   what a scheduled relock is for.
   --------------------------------------------------------------------------- */

const API = "https://api.github.com";
const RAW = "https://raw.githubusercontent.com";
const ENGINE = "shycodelix/avante";
const BRANCH = "master";
const TOKEN = (process.env.GITHUB_TOKEN || "").trim();
const JSON_OUT = process.argv.includes("--json");
const STRICT = process.argv.includes("--strict");
// `--max-age N` (or MAX_AGE_HOURS): in --strict mode, a pin whose commit is
// older than N hours fails as well. Off by default — behind is what a
// scheduled relock is for — so only a caller that opts in treats a stale
// cadence as a failure.
const maxAgeArg = process.argv.findIndex((arg) => arg === "--max-age");
const MAX_AGE = Number(
  maxAgeArg >= 0 ? process.argv[maxAgeArg + 1] : process.env.MAX_AGE_HOURS || "",
);

/** Where each consumer keeps its pin, and how to read the revision out of it. */
const CONSUMERS = [
  {
    id: "shycodelix-site",
    repo: "shycodelix/shycodelix-site",
    branch: "main",
    file: "engine.lock.json",
    read: (json) => json?.revision,
  },
  {
    id: "clipfarm",
    repo: "shycodelix/clipfarm",
    branch: "main",
    file: "avante.manifest.json",
    read: (json) => json?.engine?.revision,
  },
  {
    id: "avanteesports",
    repo: "shycodelix/avanteesports",
    branch: "main",
    file: "engine.lock.json",
    read: (json) => json?.revision,
  },
];

const headers = {
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
};

async function get(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) return null;
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The revision a consumer pins now, read from the file its own CI reads. */
async function pinnedRevision(consumer) {
  const url = `${RAW}/${consumer.repo}/${consumer.branch}/${consumer.file}`;
  const response = await fetch(url, { headers: { "cache-control": "no-cache" } });
  if (!response.ok) {
    return { revision: null, problem: `${consumer.file} could not be read (HTTP ${response.status})` };
  }
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    return { revision: null, problem: `${consumer.file} is not JSON` };
  }
  const revision = consumer.read(json);
  if (!/^[0-9a-f]{40}$/.test(String(revision))) {
    return { revision: null, problem: `${consumer.file} pins no full revision` };
  }
  return { revision, problem: null };
}

/** How far a pin sits from `master`, whether it sits on it at all, and how old it is. */
async function distance(revision) {
  const compare = await get(`${API}/repos/${ENGINE}/compare/${revision}...${BRANCH}`);
  if (!compare) return { state: "unreachable", behind: null, pinnedAt: null };
  // "behind" is the pin's own word for it: the base is the pin and the head is
  // master, so `behind_by` is how many commits the pin does not have yet.
  if (compare.status === "behind" || compare.status === "identical") {
    return {
      state: compare.status === "identical" ? "current" : "behind",
      behind: compare.behind_by ?? 0,
      pinnedAt: compare.base_commit?.commit?.committer?.date ?? null,
    };
  }
  // "ahead" means the pin carries commits master does not: a side branch, which
  // the next rebase drops. "diverged" is the same problem in both directions.
  return { state: compare.status === "ahead" ? "on a side branch" : "diverged", behind: null, pinnedAt: null };
}

const rows = [];
const head = await get(`${API}/repos/${ENGINE}/commits/${BRANCH}?per_page=1`);

/** The pin's age in whole hours, from the commit the pin names. */
const ageHours = (pinnedAt) => {
  if (!pinnedAt) return null;
  const then = Date.parse(pinnedAt);
  if (!Number.isFinite(then)) return null;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
};

for (const consumer of CONSUMERS) {
  const { revision, problem } = await pinnedRevision(consumer);
  if (problem) {
    rows.push({ id: consumer.id, revision: "-", state: problem, behind: null, pinnedAt: null, ageH: null });
    continue;
  }
  const { state, behind, pinnedAt } = await distance(revision);
  rows.push({ id: consumer.id, revision, state, behind, pinnedAt, ageH: ageHours(pinnedAt) });
}

const width = Math.max(4, ...rows.map((row) => row.id.length));
const short = (sha) => (sha ? String(sha).slice(0, 12) : "-");
// With MAX_AGE set, a pin older than that is flagged — in every output, not
// only when --strict would fail. The schedule-only convergence job runs with
// MAX_AGE_HOURS so a stalled cadence is loud in the nightly summary without
// turning an informative job into a red one.
const stale = (row) =>
  Number.isFinite(MAX_AGE) && MAX_AGE > 0 && row.ageH !== null && row.ageH > MAX_AGE;

if (JSON_OUT) {
  console.log(JSON.stringify({ engine: `${ENGINE}@${BRANCH}`, head: head?.sha ?? null, staleAfterHours: Number.isFinite(MAX_AGE) && MAX_AGE > 0 ? MAX_AGE : null, consumers: rows }, null, 2));
} else {
  console.log(`${ENGINE}@${BRANCH}: ${short(head?.sha)}`);
  for (const row of rows) {
    const behind = typeof row.behind === "number" ? `  ${row.behind} behind` : "";
    const age = row.ageH === null ? "" : `  pinned ${row.ageH}h ago${stale(row) ? "  ⚠ stale" : ""}`;
    console.log(`  ${row.id.padEnd(width)}  ${short(row.revision)}  ${row.state}${behind}${age}`);
  }
}

const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) {
  const { appendFileSync } = await import("node:fs");
  const table = [
    "## Consumer convergence",
    "",
    `Engine \`${ENGINE}\` @ \`${BRANCH}\`: \`${short(head?.sha)}\``,
    "",
    "| consumer | pinned | state | behind | pin age |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| \`${row.id}\` | \`${short(row.revision)}\` | ${row.state} | ${row.behind ?? "-"} | ${
          row.ageH === null ? "-" : `${row.ageH} h${stale(row) ? " ⚠ stale" : ""}`
        } |`,
    ),
    "",
  ];
  try {
    appendFileSync(summary, `${table.join("\n")}\n`);
  } catch {
    // A missing summary is a missing table, not a missing answer.
  }
}

if (STRICT) {
  // Behind is not a failure: that is what a scheduled relock is for. A pin that
  // is not on `master` at all is, because no release will ever carry it — and,
  // with --max-age, a pin older than the cadence allows is too.
  const diverged = rows.filter((row) => row.state !== "current" && row.state !== "behind");
  const stale = Number.isFinite(MAX_AGE) && MAX_AGE > 0
    ? rows.filter((row) => row.ageH !== null && row.ageH > MAX_AGE)
    : [];
  if (diverged.length || stale.length) {
    const parts = [];
    if (diverged.length) parts.push(`${diverged.length} pin(s) not on ${BRANCH}`);
    if (stale.length) parts.push(`${stale.length} pin(s) older than ${MAX_AGE}h`);
    console.error(`consumer-convergence — ${parts.join(", ")}:`);
    for (const row of [...diverged, ...stale]) {
      console.error(`  ✖ ${row.id}: ${row.state}${row.ageH === null ? "" : `, ${row.ageH}h old`}`);
    }
    process.exit(1);
  }
}
