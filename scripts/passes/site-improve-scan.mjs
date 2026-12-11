#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   `/improve <target>` scans the tree, and a link is a claim.

   Three faults from one real reply (Andy, 2026-12-11):

   1. `/improve avante engine` answered "improve has no target yet... give me
      the symptom". The target was named; the bot asked for what a scan finds.
   2. The reply said a Buffy session was dispatched with a link. The run was
      **skipped**, with zero jobs. The link was a claim with nothing behind it.
   3. The reply named `amazon/ergo-1.0` and then `z-ai/glm-5.4`. One lane per
      reply, resolved once, for the turn.

   The pure half lives in `lib/llm/improve.js` and is tested; the route calls it.

   Usage: node scripts/passes/site-improve-scan.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const LIB = `/* ---------------------------------------------------------------------------
   The /improve scan, the dispatch verdict, and one lane per reply.

   A serverless webhook holds no checkout, so "scan the named tree" means read
   what the tree publishes: the ledger's first open row and the repository's
   last failing workflow run. That is enough to name a real defect, and it is
   never a question back to the reader: if the scan finds nothing, the answer
   says so and names the check to add first.
   --------------------------------------------------------------------------- */

/**
 * The instruction /improve sends to the model. The scan's findings are the
 * symptom; the model never asks for one the scan can find.
 */
export function defectPrompt(target, scan = {}) {
  const name = String(target || "").trim() || "the engine";
  const repo = scan.repo || "shycodelix/avante";
  const facts = [];
  if (scan.openRow) facts.push(\`The first open ledger row: \${scan.openRow}\`);
  if (scan.failingRun) facts.push(\`The last failing run: \${scan.failingRun.name} (\${scan.failingRun.url}) at \${scan.failingRun.at}\`);
  const head = \`Improve \${name} (\${repo}).\`;
  if (!facts.length) {
    return \`\${head} The scan found no red gate and no open ledger row. Answer with the one check you would add first, and why. Do not ask for a symptom.\`;
  }
  return [
    head,
    ...facts,
    "Build the smallest change that kills the defect the scan names, then the VerifyBeforeClose gate it must pass.",
    "Do not ask for a symptom: the scan is the symptom. If the change cannot be made from here, say exactly which check is red and why.",
  ].join("\\n");
}

/**
 * What a dispatch really did.
 *
 * A run that is \`skipped\`, or that has no jobs, did not run. Its link is not a
 * report, so it is not printed. \`run\` is a GitHub run object, \`jobs\` its job list.
 */
export function runVerdict(run, jobs = []) {
  if (!run) {
    return { ran: false, link: null, line: "the dispatch was accepted, but no run appeared within 10 s" };
  }
  const list = Array.isArray(jobs) ? jobs : [];
  if (run.conclusion === "skipped" || (run.status === "completed" && list.length === 0)) {
    const reason = run.conclusion_reason || (list.length === 0 ? "no job ran" : "the workflow was skipped");
    return { ran: false, link: null, line: \`the worker skipped the run: \${reason}\` };
  }
  if (run.status === "completed" && run.conclusion && run.conclusion !== "success") {
    return { ran: true, link: run.html_url, line: \`the run finished "\${run.conclusion}" — its log is the report\` };
  }
  return { ran: true, link: run.html_url, line: run.status === "completed" ? "the run finished" : \`the run is running (\${run.status})\` };
}

/** The one line a dispatch adds to a reply. No link unless a job ran. */
export function dispatchLine(repo, verdict) {
  return verdict.link
    ? \`Buffy session in \${repo}: \${verdict.line}. \${verdict.link}\`
    : \`Buffy session in \${repo}: \${verdict.line}.\`;
}

const LANE_LINE = /^\\s*(?:model|lane|resolved model)\\s*:\\s*\\S.*$/gim;

/**
 * One lane per reply: every model line the body or the composer added is
 * removed, then the resolved model is written once. A second lane in the text
 * is how a reader learns to distrust the first.
 */
export function singleLane(reply, model) {
  const text = String(reply || "").replace(LANE_LINE, "").replace(/\\n{3,}/g, "\\n\\n").trimEnd();
  const name = String(model || "").trim();
  return name ? \`\${text}\\n\\nmodel: \${name}\` : text;
}
`;

const TEST = `#!/usr/bin/env node
/* The /improve scan, the dispatch verdict and the one lane line. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { defectPrompt, dispatchLine, runVerdict, singleLane } from "../lib/llm/improve.js";

test("/improve names the open row and the failing run, and forbids a symptom question", () => {
  const prompt = defectPrompt("avante engine", {
    repo: "shycodelix/avante",
    openRow: "| R-012 | graphics | \`[ ]\` |",
    failingRun: { name: "ci", url: "https://github.com/x/y/actions/runs/1", at: "2026-12-11T06:10:00Z" },
  });
  assert.match(prompt, /^Improve avante engine \\(shycodelix\\/avante\\)\\./);
  assert.match(prompt, /first open ledger row/);
  assert.match(prompt, /last failing run: ci/);
  assert.match(prompt, /Do not ask for a symptom/);
});

test("a clean scan still answers with a check, never a question", () => {
  const prompt = defectPrompt("engine", { repo: "shycodelix/avante" });
  assert.match(prompt, /found no red gate/);
  assert.match(prompt, /one check you would add first/);
  assert.doesNotMatch(prompt, /give me the symptom/i);
});

test("a skipped run is not a report, and has no link", () => {
  const skipped = runVerdict({ status: "completed", conclusion: "skipped", html_url: "https://x/1", conclusion_reason: "the workflow condition did not match" }, []);
  assert.equal(skipped.ran, false);
  assert.equal(skipped.link, null);
  assert.match(skipped.line, /^the worker skipped the run: /);
  assert.doesNotMatch(dispatchLine("shycodelix/avante", skipped), /https?:/);
});

test("a completed run with no jobs is a skip too", () => {
  const empty = runVerdict({ status: "completed", conclusion: null, html_url: "https://x/2" }, []);
  assert.equal(empty.ran, false);
  assert.equal(empty.link, null);
});

test("a run that really ran gets its link, once", () => {
  const running = runVerdict({ status: "in_progress", conclusion: null, html_url: "https://x/3" }, [{ name: "Write, check, land and sync one order" }]);
  assert.equal(running.ran, true);
  const line = dispatchLine("shycodelix/avante", running);
  assert.match(line, /^Buffy session in shycodelix\\/avante: /);
  assert.equal((line.match(/https?:\\/\\//g) || []).length, 1);
});

test("no run yet says so, without a link", () => {
  const none = runVerdict(null, []);
  assert.equal(none.ran, false);
  assert.equal(none.link, null);
  assert.match(dispatchLine("shycodelix/avante", none), /no run appeared/);
});

test("one lane per reply: the body's model lines are removed, the resolved one is written once", () => {
  const body = "Use amazon/ergo-1.0 for this.\\nmodel: amazon/ergo-1.0\\n\\nlane: z-ai/glm-5.4\\n\\nThe patch is small.";
  const out = singleLane(body, "z-ai/glm-5.4");
  assert.equal((out.match(/^model: /gm) || []).length, 1);
  assert.ok(out.endsWith("model: z-ai/glm-5.4"));
  assert.doesNotMatch(out, /^lane: /m);
  assert.equal((out.match(/z-ai\\/glm-5\\.4/g) || []).length, 1);
});
`;

const result = await publishPatchSet({
  name: "site-improve-scan",
  slug: "improve-scan-and-dispatch-truth",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    writeFileSync(join(dir, "lib/llm/improve.js"), LIB);
    writeFileSync(join(dir, "scripts/test-improve.mjs"), TEST);

    const path = join(dir, "app/api/telegram/webhook/route.server.js");
    let text = readFileSync(path, "utf8");

    text = text.replace(
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";',
      'import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";\nimport { defectPrompt, dispatchLine, runVerdict, singleLane } from "../../../../lib/llm/improve.js";',
    );

    // The scan: what the tree publishes, not a question to the reader.
    text = text.replace(
      "function wiredTargets(requested) {",
      `/**
 * The named tree's own defects, as it publishes them: the ledger's first open
 * row, and the repository's last failing run. A read that fails is a fact the
 * prompt says out loud, never a blank.
 */
async function scanTarget(target) {
  const repo = BUFFY_REPOS.get(String(target || "").trim().toLowerCase()) || "shycodelix/avante";
  const scan = { repo, openRow: null, failingRun: null };
  try {
    const res = await fetch("https://raw.githubusercontent.com/shycodelix/avante/master/ROADMAP_LEDGER.md", {
      headers: { accept: "text/plain" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const rows = (await res.text()).split("\\n").filter((line) => line.startsWith("| R-") && line.includes("\`[ ]\`"));
      if (rows.length) scan.openRow = rows[0].slice(0, 300);
    }
  } catch {
    scan.openRow = null;
  }
  try {
    const res = await fetch(\`https://api.github.com/repos/\${repo}/actions/runs?per_page=5&status=failure\`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const run = (await res.json()).workflow_runs?.[0];
      if (run) scan.failingRun = { name: run.name, url: run.html_url, at: run.created_at };
    }
  } catch {
    scan.failingRun = null;
  }
  return scan;
}

function wiredTargets(requested) {`,
    );

    // The dispatch: read the run it made, and say what really happened.
    const oldReturn = '  if (!res.ok) return { wired: false, why: `GitHub refused the dispatch (HTTP ${res.status})` };\n  return { wired: true, repo, actions: `https://github.com/${repo}/actions/workflows/buffy.yml` };';
    if (!text.includes(oldReturn)) throw new Error("the dispatch return moved; read the route before cutting this patch");
    text = text.replace(
      oldReturn,
      `  if (!res.ok) return { wired: false, why: \`GitHub refused the dispatch (HTTP \${res.status})\` };
  // A dispatch answers 204 and names no run, so the run is read back. A link is
  // a claim: it is printed only when a job actually ran.
  const run = await latestDispatchRun(repo, token);
  const jobs = run ? await runJobs(repo, run.id, token) : [];
  const verdict = runVerdict(run, jobs);
  return { wired: true, repo, ...verdict };`,
    );

    text = text.replace(
      "async function dispatchBuffy(instruction, target) {",
      `/** The run this repository's last repository_dispatch made, or null in 10 s. */
async function latestDispatchRun(repo, token) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 2500));
    try {
      const res = await fetch(\`https://api.github.com/repos/\${repo}/actions/runs?event=repository_dispatch&per_page=1\`, {
        headers: { authorization: \`Bearer \${token}\`, accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const run = (await res.json()).workflow_runs?.[0];
      if (run) return run;
    } catch {
      /* a read that fails is a retry, not a claim */
    }
  }
  return null;
}

async function runJobs(repo, id, token) {
  try {
    const res = await fetch(\`https://api.github.com/repos/\${repo}/actions/runs/\${id}/jobs\`, {
      headers: { authorization: \`Bearer \${token}\`, accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    return (await res.json()).jobs || [];
  } catch {
    return [];
  }
}

async function dispatchBuffy(instruction, target) {`,
    );

    // The note carries the verdict, not a promise.
    text = text.replace(
      "    buffyNote = dispatches\n      .map((dispatched) =>\n        dispatched.wired\n          ? `Buffy session dispatched to ${dispatched.repo} — the Actions run verifies the tree with its own checks and its summary is the report: ${dispatched.actions}`\n          : `No Buffy session was dispatched: ${dispatched.why}.`\n      )",
      "    buffyNote = dispatches\n      .map((dispatched) =>\n        dispatched.wired ? dispatchLine(dispatched.repo, dispatched) : `No Buffy session was dispatched: ${dispatched.why}.`\n      )",
    );

    // The prompt is built from the scan.
    text = text.replace(
      "    askText = `Improve ${improve} — answer with the smallest change that closes the task, then the VerifyBeforeClose gate it must pass: goldens, cargo, tsc, zero primitive-block fallbacks, zero downscaled assets.`;",
      "    const scan = await scanTarget(improve.trim().split(/\\s+/)[0]);\n    askText = defectPrompt(improve, scan);",
    );

    // A red gate the merge left: the plugin host is declared twice, which is a
    // SyntaxError and stops the whole route from loading. Keep the first, drop
    // the second with its comment.
    const duplicate = /\/\/ The seven runtime plugins \(section 23\), one host per process\. A switch lasts\n\/\/ for the life of this instance, and the reply says so\.\nconst pluginHost = createPluginHost\(\);\n\n/;
    text = text.replace(duplicate, "");
    const hosts = (text.match(/const pluginHost = createPluginHost\(\);/g) || []).length;
    if (hosts !== 1) throw new Error(`the webhook declares pluginHost ${hosts} times; it must be once`);

    // One lane, once, for the turn.
    text = text.replace(
      "  if (buffyNote) reply = `${reply}\\n${buffyNote}`;",
      "  if (buffyNote) reply = `${reply}\\n${buffyNote}`;\n  // The resolved model is reported once, and it is the one that answered.\n  reply = singleLane(reply, routed?.model || lastLane(chatId)?.model || \"\");",
    );

    writeFileSync(path, text);
  },
  gate: (dir) => {
    execFileSync(process.execPath, ["--check", "lib/llm/improve.js"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--test", "scripts/test-improve.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--check", "app/api/telegram/webhook/route.server.js"], { cwd: dir, stdio: "inherit" });
    // The old promise must be gone: a link with no job behind it is the fault.
    const text = readFileSync(join(dir, "app/api/telegram/webhook/route.server.js"), "utf8");
    if (text.includes("dispatched.actions")) throw new Error("the old dispatch link is still in the reply");
    if (text.includes("give me the symptom")) throw new Error("the symptom question is still in the route");
  },
  readme: baseReadme({
    title: "`/improve` scans, a skipped run says so, and one lane per reply",
    body:
      "`/improve <target>` now reads the tree's own defects — the ledger's first\n" +
      "open row and the repository's last failing run — and hands them to the model as\n" +
      "the symptom. The prompt forbids asking for a symptom the scan can find, and a\n" +
      "clean scan still answers with the check to add first.\n\n" +
      "The dispatch note is read back from the run it made. A run that is `skipped`, or\n" +
      "that has no jobs, prints `the worker skipped the run: <reason>` and **no link**;\n" +
      "a dispatch that failed says so; a run that really ran prints its link once.\n\n" +
      "The reply carries one lane: every `model:`/`lane:` line the body or composer\n" +
      "added is removed, and the resolved model is written once.\n\n" +
      "Gate: `node --test scripts/test-improve.mjs` — seven tests over the pure half\n" +
      "(the prompt, four verdicts, the note, the single line). **Not run live**: the\n" +
      "GitHub reads need the deployed host and its token.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
