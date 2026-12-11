#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-017: a lane's budget covers its reasoning and its reply.

   Measured 2026-12-11: `openrouter/free` and `muse-ember` answered `200` with
   empty `content` at 800 and at 300 tokens (`finish_reason: length`), and
   answered in about a second at 2000, with 272 and 395 reasoning tokens. The
   planning is spent from the same budget as the answer, so an 800-token budget
   is a lane that looks dead without being dead.

   The site's pool asked for 400 tokens per lane. This pass raises every lane's
   budget to 2000 and leaves nothing else changed.

   Usage: node scripts/passes/R-017-budget.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");
const BUDGET = 2000;

const result = await publishPatchSet({
  name: "lane-budget-2000",
  slug: "lane-token-budget",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    const path = join(dir, "lib/llm/router.js");
    const before = readFileSync(path, "utf8");
    const after = before
      .replace(/maxTokens: 400,/g, `maxTokens: ${BUDGET},`)
      .replace(/maxTokens: 180,/g, `maxTokens: ${BUDGET},`)
      .replace(/maxTokens: provider\.tokens\?\.\[model\] \|\| 400,/g, `maxTokens: provider.tokens?.[model] || ${BUDGET},`)
      .replace(/max_tokens: lane\.maxTokens \|\| 400,/g, `max_tokens: lane.maxTokens || ${BUDGET},`)
      // The one provider table entry that named 800. It is raised with the rest:
      // a per-model budget under 2000 is the same cut-off fault at a new number.
      .replace(/(tokens: \{[^}]*?): 800/g, "$1: 2000");
    if (after === before) throw new Error("the router already asks for the new budget, or the line moved");
    writeFileSync(path, after);
  },
  gate: (dir) => {
    execFileSync(process.execPath, ["--check", "lib/llm/router.js"], { cwd: dir, stdio: "inherit" });
    // The pool is pure: build it from a fake environment and read the budget.
    const probe = `
      import { buildPool } from "./lib/llm/router.js";
      const pool = buildPool({ OPENROUTER_API_KEY: "x" });
      if (!pool.length) throw new Error("no lane was built");
      const wrong = pool.filter((lane) => lane.maxTokens < ${BUDGET});
      if (wrong.length) throw new Error("a lane still asks for " + wrong[0].maxTokens);
      console.log("budget: " + pool.length + " lanes at " + pool[0].maxTokens);
    `;
    execFileSync(process.execPath, ["--input-type=module", "-e", probe], { cwd: dir, stdio: "inherit" });
  },
  readme: baseReadme({
    title: "A lane's budget covers its reasoning and its reply",
    body:
      "Every lane in `lib/llm/router.js` now asks for 2000 tokens instead of 400 (and\n" +
      "the keyless lane's 180). The measurement that decided it is in the ledger: at\n" +
      "800 the same lanes answered `finish_reason: length` with empty `content`; at\n" +
      "2000 they answered in about a second with 272 and 395 reasoning tokens. An\n" +
      "empty reply from those lanes is the budget, not the lane.\n\n" +
      "The gate builds the pool from a fake environment and fails if any lane asks\n" +
      "for less than 2000.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
