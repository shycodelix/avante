#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-worker — what the listener workflow may do, and nothing more.

   The workflow is thin on purpose: it hands this script the dispatch payload
   and the ledger, and the script decides. There are four verbs:

     check    the payload names a row, and that row's claim is this run's claim
     brief    the row's item, repo and target files, for the log and the summary
     pass     run `scripts/passes/<id>.mjs`, the only place a patch may live
     release  put the row back to `[ ]`, with the reason, so a dead claim cannot
              block every later heartbeat

   A pass that is not written fails with exit 78 — "no pass for this item" — and
   the workflow releases the claim. A green run means something landed; there is
   no other way to be green.
   --------------------------------------------------------------------------- */

import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import { LEDGER_PATH, claimRun, parseLedger } from "./heartbeat.mjs";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** Exit code for "the item has no pass yet", which the workflow releases. */
export const NO_PASS = 78;

/** The row this dispatch is about, or a plain reason it cannot be worked. */
export function readClaim(text, item, runId) {
  if (!item) return { ok: false, reason: "the payload names no item" };
  if (!/^R-\d{3}$/.test(item)) return { ok: false, reason: `"${item}" is not an item id` };
  const row = parseLedger(text).find((entry) => entry.id === item);
  if (!row) return { ok: false, reason: `the ledger has no row ${item}` };
  if (row.mark === "x") return { ok: false, reason: `${item} is already done` };
  if (row.mark !== "~") return { ok: false, reason: `${item} is not claimed (status ${row.mark})` };
  const claimed = claimRun(row) || row.statusText.replace(/^run\s+/, "");
  if (runId && claimed !== runId) {
    // A later claim owns the row. Working it here would be two passes on one row.
    return { ok: false, reason: `${item} is claimed by run ${claimed}, not ${runId}` };
  }
  return { ok: true, row, runId: claimed };
}

/** The pass module for an item, if someone wrote one. */
export function passPath(item, root = ROOT) {
  return resolve(root, "scripts", "passes", `${item}.mjs`);
}

/**
 * A failure nobody can read costs a turn every time.
 *
 * The job log is cut before the real error often enough that this is the rule
 * now: the last 40 lines go to `pass-failure.log` and every line is printed as
 * an annotation, which GitHub keeps in the summary even when the log is short.
 */
export function reportFailure(item, error, { root = ROOT } = {}) {
  const text = [error?.stdout, error?.stderr, error?.message, String(error)]
    .filter(Boolean)
    .join("\n")
    .trim();
  const lines = text.split("\n").filter(Boolean);
  const tail = lines.slice(-40);
  try {
    writeFileSync(resolve(root, "pass-failure.log"), `${item} failed\n${text}\n`);
  } catch (writeError) {
    // A read-only tree must not hide the error either: say the file is missing.
    process.stdout.write(`::warning::could not write pass-failure.log: ${writeError?.message || writeError}\n`);
  }
  for (const line of tail) process.stdout.write(`::error::${line.replace(/[\r\n]+/g, " ")}\n`);
  return tail.join("\n");
}

async function runPass(item, root = ROOT) {
  const file = passPath(item, root);
  if (!existsSync(file)) return { ok: false, code: NO_PASS, reason: `no pass for ${item} at scripts/passes/${item}.mjs` };
  const mod = await import(pathToFileURL(file).href);
  if (typeof mod.default !== "function") {
    return { ok: false, code: 1, reason: `scripts/passes/${item}.mjs has no default export` };
  }
  try {
    const result = await mod.default({ root, item });
    if (!result || (!result.sha && !result.dryRun)) {
      reportFailure(item, new Error("the pass returned no commit"), { root });
      return { ok: false, code: 1, reason: `the pass for ${item} returned no commit` };
    }
    return { ok: true, ...result };
  } catch (error) {
    reportFailure(item, error, { root });
    return { ok: false, code: 1, reason: String(error?.message || error).split("\n")[0] };
  }
}

async function main(argv, env = process.env) {
  const [verb, ...rest] = argv;
  const item = env.AVA_ITEM;
  const runId = env.AVA_RUN;
  const { readFileSync } = await import("node:fs");
  const text = readFileSync(LEDGER_PATH, "utf8");
  const claim = readClaim(text, item, runId);

  if (verb === "check") {
    if (!claim.ok) {
      console.error(`ava-worker — refusing: ${claim.reason}`);
      return 1;
    }
    console.log(`ava-worker — ${claim.row.id} (${claim.row.repo}) claimed by run ${claim.runId}`);
    return 0;
  }

  if (verb === "brief") {
    if (!claim.ok) {
      console.error(`ava-worker — refusing: ${claim.reason}`);
      return 1;
    }
    const { row } = claim;
    console.log(`item:  ${row.id}`);
    console.log(`what:  ${row.item}`);
    console.log(`repo:  ${row.repo}`);
    console.log(`files: ${row.files}`);
    console.log(`needs: ${row.needs}`);
    return 0;
  }

  if (verb === "pass") {
    if (!claim.ok) {
      console.error(`ava-worker — refusing: ${claim.reason}`);
      return 1;
    }
    const result = await runPass(claim.row.id);
    if (!result.ok) {
      console.error(`ava-worker — ${result.reason}`);
      return result.code;
    }
    console.log(`ava-worker — ${claim.row.id} landed at ${result.sha} in ${result.repo || claim.row.repo}`);
    if (result.landed === false) {
      // A pass that prepared a patch but could not land it is not done, and the
      // workflow must not mark the row `[x]` for it.
      console.error("ava-worker — the pass says the change did not land; the row is not done");
      return 1;
    }
    // The workflow marks the row done with this commit, so the pass reports it.
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `sha=${result.sha}\n`);
    return 0;
  }

  if (verb === "release") {
    const why = rest.join(" ").trim() || "the worker failed with no reason in its log";
    // Release is `heartbeat.mjs release`, so there is one writer of the ledger.
    const { spawnSync } = await import("node:child_process");
    const done = spawnSync(process.execPath, ["scripts/heartbeat.mjs", "release", item || "", why], {
      stdio: "inherit",
    });
    return done.status ?? 1;
  }

  console.error("ava-worker — usage: check | brief | pass | release <why>  (env: AVA_ITEM, AVA_RUN)");
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
