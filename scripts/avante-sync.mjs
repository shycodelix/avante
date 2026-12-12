#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   avante-sync — every engine change reaches every repo (section 12.2).

   One job after each merge to `master` (and once per midnight run). It moves
   the three consumer pins to the same engine commit using the section 7
   matrix, then writes one ledger row per repo with its check and its deploy.

   The mechanics stay with each repository's own workflow, because they are the
   ones that can build and verify:

     shycodelix-site  build-engine.yml   revision=<sha>   (fetches the source, builds, stamps)
     clipfarm         avante-relock.yml  revision=<sha>   (Cargo.toml + Cargo.lock + manifest)
     avanteesports    no build            engine.lock.json  (a JSON file, written directly)

   Nothing here force-pushes and nothing skips CI. A red repository is named in
   the ledger and does not stop the others.

   Usage:
     node scripts/avante-sync.mjs --engine <sha>                  # dry run
     node scripts/avante-sync.mjs --engine <sha> --live           # needs GH_TOKEN
     node scripts/avante-sync.mjs --engine <sha> --live --ledger .internal/SYNC_LEDGER.md
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const API = "https://api.github.com";

/** The section 7 matrix, as data, so a sync cannot send a module nobody needs. */
export const CONSUMERS = [
  {
    key: "site",
    repo: "shycodelix/shycodelix-site",
    workflow: "build-engine.yml",
    deploy: "Vercel project shy/shycodelix-site, on push to main",
    modules: ["@avante/core", "@avante/async-io", "@avante/web", "@avante/ui-rune", "@avante/render", "@avante/physics-input", "@avante/ai-cli"],
  },
  {
    key: "clipfarm",
    repo: "shycodelix/clipfarm",
    workflow: "avante-relock.yml",
    deploy: "release workflow, on tag",
    modules: ["@avante/core", "@avante/async-io", "@avante/app", "@avante/web", "@avante/ui-rune", "@avante/media-compute", "@avante/ai-cli"],
  },
  {
    key: "esports",
    repo: "shycodelix/avanteesports",
    workflow: null,
    lock: "engine.lock.json",
    deploy: "Vercel project, on push to main",
    modules: ["@avante/core", "@avante/async-io", "@avante/web", "@avante/ui-rune"],
  },
];

/** The lock body for a repo with no workflow of its own. */
export function lockBody(sha) {
  return JSON.stringify({ repository: "shycodelix/avante", revision: sha }, null, 2) + "\n";
}

/** What a live run will do, in order. A dry run prints exactly this. */
export function syncPlan(sha, { consumers = CONSUMERS } = {}) {
  if (!/^[0-9a-f]{40}$/.test(String(sha || ""))) throw new Error("the engine revision must be a full 40-character sha");
  return consumers.map((consumer) =>
    consumer.workflow
      ? {
          key: consumer.key,
          repo: consumer.repo,
          action: "dispatch",
          workflow: consumer.workflow,
          inputs: { revision: sha },
          commit: `chore(engine): pin avante engine @ ${sha.slice(0, 7)}`,
        }
      : {
          key: consumer.key,
          repo: consumer.repo,
          action: "write-lock",
          path: consumer.lock,
          content: lockBody(sha),
          commit: `chore(engine): pin ${sha.slice(0, 7)}`,
        }
  );
}

/** One ledger row. Plain pipes, so the file reads as a table. */
export function ledgerLine({ day, engine, repo, pin, check, deploy }) {
  const cell = (value) => String(value || "—").replace(/\|/g, "/").replace(/\n/g, " ");
  return `| ${cell(day)} | ${cell(engine)} | ${cell(repo)} | ${cell(pin)} | ${cell(check)} | ${cell(deploy)} |`;
}

export const LEDGER_HEADER =
  "# Sync ledger\n\nOne row per repository per engine commit (section 12.2). Newest last.\n\n" +
  "| day | engine | repo | pin | check | deploy |\n| --- | --- | --- | --- | --- | --- |";

async function call(token, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "user-agent": "avante-sync",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return res.ok ? { ok: true, status: res.status, body: text ? JSON.parse(text) : null } : { ok: false, status: res.status, detail: text.slice(0, 200) };
}

/**
 * Run the plan. `dispatch` and `putLock` are injected so a test can answer
 * without a network and without a token.
 */
export async function runSync(sha, { day = new Date().toISOString().slice(0, 10), consumers = CONSUMERS, dispatch, putLock } = {}) {
  const plan = syncPlan(sha, { consumers });
  const rows = [];
  for (const step of plan) {
    let result;
    try {
      result =
        step.action === "dispatch"
          ? await dispatch(step.repo, step.workflow, step.inputs)
          : await putLock(step.repo, step.path, step.content, step.commit);
    } catch (error) {
      result = { ok: false, detail: error?.message || "the call threw" };
    }
    rows.push({
      ...step,
      ok: Boolean(result?.ok),
      check: result?.ok ? "workflow dispatched; the run is the check" : `red: ${result?.detail || `HTTP ${result?.status || "?"}`}`,
      deploy: result?.ok ? "pending the run" : "not deployed",
    });
  }
  const lines = rows.map((row) =>
    ledgerLine({ day, engine: sha.slice(0, 7), repo: row.repo, pin: sha.slice(0, 7), check: row.check, deploy: row.deploy })
  );
  return { day, engine: sha, plan, rows, lines, ok: rows.every((row) => row.ok) };
}

/** Append rows to the ledger, creating it with its header when absent. */
export function writeLedger(path, lines) {
  const current = existsSync(path) ? readFileSync(path, "utf8").trimEnd() : LEDGER_HEADER;
  writeFileSync(path, `${current}\n${lines.join("\n")}\n`);
}

async function main(argv) {
  const args = argv.slice(2);
  const engineIndex = args.indexOf("--engine");
  const sha = engineIndex >= 0 ? args[engineIndex + 1] : "";
  const ledgerIndex = args.indexOf("--ledger");
  const ledger = ledgerIndex >= 0 ? args[ledgerIndex + 1] : ".internal/SYNC_LEDGER.md";
  let plan;
  try {
    plan = syncPlan(sha.replace(/^--engine$/, ""));
  } catch (error) {
    console.error(`avante-sync: ${error.message}`);
    process.exit(1);
  }
  if (!args.includes("--live")) {
    console.log(JSON.stringify(plan, null, 2));
    console.log("avante-sync: dry run; nothing was dispatched and nothing was written");
    return;
  }
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";
  if (!token) {
    console.error("avante-sync: --live needs GH_TOKEN (a token that can dispatch workflows in the three repos)");
    process.exit(1);
  }
  const result = await runSync(sha, {
    dispatch: (repo, workflow, inputs) => call(token, "POST", `/repos/${repo}/actions/workflows/${workflow}/dispatches`, { ref: "main", inputs }),
    putLock: async (repo, path, content, message) => {
      const owner = repo.split("/")[0];
      const name = repo.split("/")[1];
      const current = await call(token, "GET", `/repos/${repo}/contents/${path}?ref=main`);
      return call(token, "PUT", `/repos/${repo}/contents/${path}`, {
        message,
        content: Buffer.from(content, "utf8").toString("base64"),
        branch: "main",
        sha: current.ok ? current.body.sha : undefined,
        committer: { name: "avante sync", email: "actions@users.noreply.github.com" },
      });
    },
  });
  writeLedger(ledger, result.lines);
  for (const line of result.lines) console.log(line);
  console.log(`avante-sync: wrote ${result.lines.length} ledger row(s) to ${ledger}`);
  if (!result.ok) process.exit(1);
}

if (process.argv[1] && process.argv[1].endsWith("avante-sync.mjs")) {
  main(process.argv).catch((error) => {
    console.error(`avante-sync: ${error.message}`);
    process.exit(1);
  });
}
