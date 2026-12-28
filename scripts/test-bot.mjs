/* ---------------------------------------------------------------------------
   test-bot — section 12 and 13, held to the files they read.

   The 00:15 bug was not a lane failing; the bot answered with no facts and sent
   Andy to email himself. These tests pin the facts path: the state question is
   recognised, the answer comes from the run's own files, and the banned lines
   cannot come back. The other half covers the two guards that make a bot-made
   change safe (owner, protected paths, rate, one at a time) and the sync plan
   that carries an engine commit to the consumers.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";

import {
  BOT_OWNER,
  greetingFor,
  thanksFor,
  BOT_PERSONA,
  botSystemPrompt,
  budgetLine,
  budgetPlan,
  contextFromSources,
  dailyCap,
  isStateQuestion,
  statusBrief,
  BUDGET_HEADER,
  BITS,
  PERSONALITY,
  VOICE_RULES,
  ackFor,
  applyJobCommand,
  composeReply,
  cronMatches,
  cronValid,
  dueJobs,
  jobCommand,
  jobNotice,
  jobsFrom,
  memoryFrom,
  nextRun,
  quipFor,
  stripMarkup,
  taskFrom,
} from "../packages/avante-engine-sdk/src/ai-cli.js";
import { appendTurn } from "../packages/avante-engine-sdk/src/thread.js";
import { saveFact } from "../packages/avante-engine-sdk/src/recall.js";
import { collect, jobsIn, orderFrom, ordersIn, render, tasksIn, STATUS_NAME } from "./bot-status.mjs";
import { appendLedger, ledgerIn, orderFile, orderReply, planOrder, slugOf } from "./bot-order.mjs";
import { dueRun, githubDispatch, loadSchedule } from "./bot-jobs.mjs";
import { CONSUMERS, ledgerLine, lockBody, runSync, syncPlan } from "./avante-sync.mjs";

const HANDOVER = `# Handover summary

## Pass 19 — the host drops its second bus

- something older

## Pass 20 — the master merge, the lane's answer shape

- replyText shipped at bff944e
`;
const QUEUE = "- [ ] site: apply patches/telegram-bridge\n- [ ] avante: fix buffy.yml\n";
const LEDGER = "| 2026-12-10 | 96f50bb | site | 96f50bb | ok | pending |\n| 2026-12-11 | abcd123 | clipfarm | abcd123 | red: HTTP 500 | not deployed |";

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "avante-bot-"));
  mkdirSync(join(root, ".internal", "ORDERS"), { recursive: true });
  mkdirSync(join(root, "plans"), { recursive: true });
  mkdirSync(join(root, ".internal", "TASKS"), { recursive: true });
  writeFileSync(join(root, ".internal", "HANDOVER_SUMMARY.md"), HANDOVER);
  writeFileSync(join(root, ".internal", "SYNC_LEDGER.md"), LEDGER);
  // What she remembers is the fact journal, not a hand-written list.
  mkdirSync(join(root, "memory"), { recursive: true });
  writeFileSync(
    join(root, "memory", "facts.jsonl"),
    `${JSON.stringify({ op: "save", id: "f-0001", day: "2026-12-11", who: "repo", text: "the site deploys on Vercel" })}\n` +
      `${JSON.stringify({ op: "save", id: "f-0002", day: "2026-12-11", who: "repo", text: "the engine default branch is master" })}\n`,
  );
  writeFileSync(join(root, ".internal", "TASKS", "t1.md"), "state: open\nid: t1\ntitle: give the worker a coding step\nnext: land one patch\n");
  writeFileSync(join(root, "plans", "jobs.json"), JSON.stringify({ jobs: [{ id: "1", cron: "0 8 * * *", prompt: "check the repos", paused: false }] }));
  writeFileSync(join(root, "plans", "nightly-queue.md"), QUEUE);
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "0.1.0" }));
  writeFileSync(
    join(root, ".internal", "ORDERS", "2026-12-11T00-42Z-bot-context.md"),
    "state: running\nid: 2026-12-11T00-42Z-bot-context\ntitle: teach the bot the run's facts\ncreated: 2026-12-11T00:42:00.000Z\n"
  );
  return root;
}

test("Andy's two questions are state questions; a code request is not", () => {
  assert.equal(isStateQuestion("are you doing the updates"), true);
  assert.equal(isStateQuestion("is this being worked on now"), true);
  assert.equal(isStateQuestion("what's the status"), true);
  assert.equal(isStateQuestion("what changed tonight"), true);
  assert.equal(isStateQuestion("what is next"), true);
  assert.equal(isStateQuestion("add a bench row for query_aabb"), false);
  assert.equal(isStateQuestion(""), false);
});

test("the facts come from the files: last run, open orders, queue tail, ledger", () => {
  const context = contextFromSources({
    handover: HANDOVER,
    queue: QUEUE,
    orders: [
      { id: "a", title: "open one", state: "open" },
      { id: "b", title: "done one", state: "closed" },
    ],
    ledger: LEDGER,
    head: "c2564eb",
    subject: "the merge",
    generated: "2026-12-11T00:30:00.000Z",
  });
  assert.equal(context.run.last, "Pass 20 — the master merge, the lane's answer shape", "the last heading, not the first");
  assert.deepEqual(context.orders.map((order) => order.id), ["a"], "a closed order is not open work");
  assert.equal(context.queue.length, 2);
  assert.match(context.sync.line, /abcd123/, "the last ledger line is the sync");
  assert.equal(context.engine.head, "c2564eb");
});

test("the brief answers the question and never sends Andy to email himself", () => {
  const context = contextFromSources({ handover: HANDOVER, head: "c2564eb", subject: "the merge", orders: [{ title: "bot context", state: "open" }], ledger: LEDGER, generated: "2026-12-11T00:30:00.000Z" });
  const brief = statusBrief(context);
  assert.match(brief, /Engine master: c2564eb/);
  assert.match(brief, /Last recorded run: Pass 20/);
  assert.match(brief, /Open work orders: 1 — bot context \(open\)/);
  assert.match(brief, /Last sync: \| 2026-12-11/);
  assert.equal(/email/i.test(brief), false, "no email address, no 'email us to check'");
  assert.equal(/isn't on the system|not on the system|no information/i.test(brief), false, "the facts are the system");
});

test("an empty context is honest about what it does not know, and still not a brush-off", () => {
  const brief = statusBrief(contextFromSources({}));
  assert.match(brief, /not recorded yet/);
  assert.match(brief, /none right now/);
  assert.equal(/email/i.test(brief), false);
});

test("a lane's prompt carries the persona and the facts, and the ban on referrals", () => {
  const prompt = botSystemPrompt(contextFromSources({ handover: HANDOVER, head: "c2564eb" }));
  assert.match(prompt, new RegExp(BOT_PERSONA.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(prompt, /Engine master: c2564eb/);
  assert.match(prompt, /Never tell the reader to email anyone/);
});

test("the status file is collected from a checkout and is stable enough to diff", () => {
  const root = fixture();
  const status = collect(root, { generated: "2026-12-11T00:30:00.000Z" });
  assert.equal(status.schema, 1);
  assert.equal(status.version, "0.1.0");
  assert.equal(status.run.last, "Pass 20 — the master merge, the lane's answer shape");
  assert.equal(status.orders[0].state, "running");
  assert.match(status.sync.line, /abcd123/);
  assert.equal(render(status), render(collect(root, { generated: "2026-12-11T00:30:00.000Z" })), "same facts, same bytes");
  assert.equal(STATUS_NAME, "status.json");
});

test("the public writer emits only version, commit and timestamp", () => {
  const root = fixture();
  const marker = "SYNTHETIC_INNER_STATUS_SENTINEL";
  mkdirSync(join(root, "memory", "threads"), { recursive: true });
  const day = "2026-12-17";
  writeFileSync(join(root, "memory", "threads", "main.jsonl"), appendTurn("", { day, who: "andy", role: "user", text: marker }).text);
  writeFileSync(join(root, "memory", "facts.jsonl"), saveFact("", { day, who: "andy", text: marker }).text);
  assert.equal(collect(root).thread.at(-1)?.text, marker);
  assert.ok(collect(root).memory.includes(marker));
  const git = (args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  git(["init", "-q"]);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-qm", marker]);
  const cli = (...args) => spawnSync(process.execPath, ["scripts/bot-status.mjs", "--root", root, ...args], { encoding: "utf8" });
  const write = cli("--write");
  assert.equal(write.status, 0, write.stderr);
  const path = join(root, STATUS_NAME);
  const raw = readFileSync(path, "utf8");
  const status = JSON.parse(raw);
  assert.equal(raw.includes(marker), false);
  assert.deepEqual(status, { version: "0.1.0", engine: { head: git(["rev-parse", "HEAD"]) }, generated: status.generated });
  assert.equal(new Date(status.generated).toISOString(), status.generated);
  assert.deepEqual(Object.keys(JSON.parse(cli().stdout)), ["version", "engine", "generated"]);
  assert.equal(cli("--check").status, 0);
  writeFileSync(path, JSON.stringify({ ...status, thread: [{ text: marker }] }));
  const bad = cli("--check");
  assert.equal(bad.status, 1);
  assert.equal((bad.stdout + bad.stderr).includes(marker), false);
});

test("an order file reads its state, title and creation time", () => {
  const root = fixture();
  const orders = ordersIn(join(root, ".internal", "ORDERS"));
  assert.equal(orders.length, 1);
  assert.equal(orders[0].state, "running");
  assert.equal(orders[0].title, "teach the bot the run's facts");
  assert.equal(orders[0].created, "2026-12-11T00:42:00.000Z");
  assert.equal(orderFrom("no fields here", "fallback").id, "fallback");
});

test("only the owner may start an order", () => {
  const plan = planOrder("fix buffy.yml", { owner: "1111" });
  assert.equal(plan.allowed, false);
  assert.match(plan.reason, /owner/);
  assert.equal(planOrder("fix buffy.yml", { owner: BOT_OWNER.id }).allowed, true);
});

test("a protected path, a second running order and the hourly cap are refused", () => {
  const protectedPlan = planOrder("edit .github/workflows/ci.yml to skip tests", { owner: BOT_OWNER.id });
  assert.equal(protectedPlan.allowed, false);
  assert.match(protectedPlan.reason, /protected path/);

  const running = planOrder("add a bench row", { owner: BOT_OWNER.id, orders: [{ id: "x", state: "running" }] });
  assert.equal(running.allowed, false);
  assert.match(running.reason, /one at a time/);

  const now = new Date("2026-12-11T01:00:00.000Z");
  const orders = [0, 10, 20].map((minutes) => ({ id: `o${minutes}`, state: "open", created: new Date(now.getTime() - minutes * 60_000).toISOString() }));
  const capped = planOrder("add a test", { owner: BOT_OWNER.id, orders, now });
  assert.equal(capped.allowed, false);
  assert.match(capped.reason, /cap is 3/);

  const old = orders.map((order) => ({ ...order, created: "2026-12-10T00:00:00.000Z" }));
  assert.equal(planOrder("add a test", { owner: BOT_OWNER.id, orders: old, now }).allowed, true, "yesterday's orders do not spend today's cap");
});

test("an accepted order names its branch, its check and its revert", () => {
  const plan = planOrder("Teach the bot the run's facts!", { owner: BOT_OWNER.id });
  assert.match(plan.branch, /^bot\/teach-the-bot-the-run-s-facts-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}$/, "a branch per order, so two orders never collide");
  assert.match(plan.path, /^\.internal\/ORDERS\/.+\.md$/);
  const file = orderFile(plan, "Teach the bot the run's facts!");
  assert.match(file, /state: open/);
  assert.match(file, /## Check that proves it/);
  assert.match(file, /npm test/);
  const reply = orderReply(plan);
  assert.match(reply, /revert:/);
  assert.match(reply, /branch: bot\//);
  assert.equal(slugOf(""), "order");
});

test("the sync plan sends each consumer only its own workflow or lock", () => {
  assert.throws(() => syncPlan("96f50bb"), /40-character/);
  const sha = "a".repeat(40);
  const plan = syncPlan(sha);
  assert.equal(plan.length, 2);
  const site = plan.find((step) => step.key === "site");
  assert.equal(site.workflow, "build-engine.yml");
  assert.equal(site.inputs.revision, sha);
  const esports = plan.find((step) => step.key === "esports");
  assert.equal(esports.action, "write-lock");
  assert.deepEqual(JSON.parse(esports.content), { repository: "shycodelix/avante", revision: sha });
  assert.equal(lockBody(sha), esports.content);
  assert.equal(CONSUMERS.length, 2);
});

test("a sync reports every repo, and a red one does not stop the others", async () => {
  const sha = "b".repeat(40);
  const seen = [];
  const good = await runSync(sha, {
    day: "2026-12-11",
    dispatch: async (repo) => {
      seen.push(repo);
      return { ok: true };
    },
    putLock: async (repo) => {
      seen.push(repo);
      return { ok: true };
    },
  });
  assert.equal(good.ok, true);
  assert.equal(good.lines.length, 2);
  assert.ok(seen.includes("shycodelix/shycodelix-site"));
  assert.ok(good.lines.every((line) => line.includes("bbbbbbb")));

  const mixed = await runSync(sha, {
    day: "2026-12-11",
    dispatch: async (repo) => (repo.includes("shycodelix-site") ? { ok: false, status: 500, detail: "boom" } : { ok: true }),
    putLock: async () => ({ ok: true }),
  });
  assert.equal(mixed.ok, false);
  assert.match(mixed.lines.join("\n"), /shycodelix-site .* red: boom/);
  assert.match(mixed.lines.join("\n"), /avanteesports .* workflow dispatched/);
  assert.match(ledgerLine({ day: "d", engine: "e", repo: "r", pin: "p", check: "a|b", deploy: "" }), /\| a\/b \| — \|/);
});

test("the budget is the sponsor's money, free lanes come first, long jobs never spend it", () => {
  assert.equal(dailyCap({ impressions: 2000, cpmCents: 500, clicks: 4, cpcCents: 25 }), 1100);
  assert.equal(dailyCap({}), 0);
  const rich = budgetPlan({ incomeCents: 500, spendCents: 100 });
  assert.equal(rich.paidAllowed, true);
  assert.equal(rich.remainingCents, 400);
  assert.match(rich.line, /free lanes first/);
  const spent = budgetPlan({ incomeCents: 500, spendCents: 500 });
  assert.equal(spent.paidAllowed, false);
  assert.match(spent.line, /spent for today/);
  assert.equal(budgetPlan({ incomeCents: 9_999, task: "long-job" }).paidAllowed, false, "a long job runs free at night");
  assert.equal(budgetLine({ day: "2026-12-11", spendCents: 120, impressions: 4000, clicks: 2, lanes: ["kimi-k3.1-pro"] }), "| 2026-12-11 | 120 | 4000 | 2 | kimi-k3.1-pro |");
  assert.match(BUDGET_HEADER, /\| day \| spend \(cents\)/);
});

test("the voice is short, the reply opens with an ack and holds one bit", () => {
  assert.ok(VOICE_RULES.length >= 4);
  assert.equal(VOICE_RULES.join(" ").includes("email"), true, "the ban is written into the voice rules");
  assert.ok(PERSONALITY.some((rule) => /never Andy's money/.test(rule)));
  const reply = composeReply({ ack: "on it", body: "# done\n**all green**", quip: "we are so back" });
  assert.equal(reply.split("\n")[0], "on it", "the ack is the first line");
  assert.equal(reply.includes("#"), false, "no heading markers");
  assert.equal(reply.includes("**"), false, "no bold in a chat reply");
  assert.ok(reply.endsWith("we are so back"));
  const once = composeReply({ ack: "on it", body: "we are so not back", quip: "this is fine" });
  assert.equal(once.includes("this is fine"), false, "one joke per reply, never two");
  assert.equal(stripMarkup("```js\nx\n```"), "x", "the fence and its language go, the code stays");
});

test("the running bits are the ones Andy asked for, and the pick is deterministic", () => {
  assert.equal(BITS.green[0], "we are so back");
  assert.equal(BITS.red[0], "we are so not back");
  // Andy asked for the filler gone: nothing-to-say is an empty bit, not a phrase.
  assert.equal(BITS.none.length, 0, "nothing to say says nothing");
  assert.equal(quipFor("none", { seed: 3 }), "");
  assert.equal(quipFor("green", { seed: 7 }), quipFor("green", { seed: 7 }));
  assert.equal(quipFor("red", { seed: 0 }), "we are so not back");
  assert.equal(quipFor("red", { seed: 1 }), "this is fine");
  assert.equal(quipFor("unknown-kind"), quipFor("none"), "an unknown kind follows the same rule");
  assert.equal(ackFor("hi"), "", "a greeting gets no ack");
  assert.equal(greetingFor("hi"), "hey");
  assert.equal(thanksFor("thanks"), "any time");
  assert.equal(ackFor("is the engine up?"), "one sec, checking that");
  assert.equal(ackFor("add a bench row"), "on it");
  assert.equal(ackFor(""), "on it");
});

test("memory and tasks are read at the start of the turn, and open work is named", () => {
  assert.deepEqual(memoryFrom("- repo: site\n- deploy: vercel\nprose"), ["repo: site", "deploy: vercel"]);
  const task = taskFrom("state: running\nid: t9\ntitle: ship it\nnext: run the gate", "t9");
  assert.deepEqual(task, { id: "t9", title: "ship it", state: "running", next: "run the gate" });
  const context = contextFromSources({
    memory: "- the site deploys on Vercel",
    tasks: [{ id: "a", title: "open task", state: "open", next: "do it" }, { id: "b", title: "old", state: "done" }],
  });
  assert.deepEqual(context.memory, ["the site deploys on Vercel"]);
  assert.deepEqual(context.tasks.map((entry) => entry.id), ["a"], "a done task is not open work");
  const prompt = botSystemPrompt(context);
  assert.match(prompt, /What you already know/);
  assert.match(prompt, /the site deploys on Vercel/);
  assert.match(prompt, /Voice:/);
  assert.match(prompt, /Personality:/);
  assert.match(statusBrief(context), /Open tasks: open task \(open\), next: do it/);
});

test("collect() carries the memory, the tasks and the jobs", () => {
  const status = collect(fixture(), { generated: "2026-12-11T00:30:00.000Z" });
  assert.deepEqual(status.memory, ["the site deploys on Vercel", "the engine default branch is master"]);
  assert.equal(status.tasks[0].title, "give the worker a coding step");
  assert.equal(status.jobs[0].cron, "0 8 * * *");
  assert.equal(tasksIn(join(fixture(), ".internal", "TASKS")).length, 1);
  assert.equal(jobsIn(fixture())[0].prompt, "check the repos");
});

test("a cron line is parsed and a job is only due at its own minute", () => {
  assert.equal(cronValid("0 8 * * *"), true);
  assert.equal(cronValid("*/15 * * * *"), true);
  assert.equal(cronValid("0 8 * *"), false, "five fields");
  assert.equal(cronValid("99 8 * * *"), false);
  const at = new Date("2026-12-11T08:00:00Z");
  assert.equal(cronMatches("0 8 * * *", at), true);
  assert.equal(cronMatches("0 8 * * *", new Date("2026-12-11T08:01:00Z")), false);
  assert.equal(nextRun("0 8 * * *", new Date("2026-12-11T00:10:00Z")), "2026-12-11T08:00:00.000Z");
  const schedule = { jobs: [{ id: "1", cron: "0 8 * * *", prompt: "check", paused: false }] };
  assert.equal(dueJobs(schedule, at).length, 1);
  const ran = { jobs: [{ ...schedule.jobs[0], lastRun: "2026-12-11T08:00:00.000Z" }] };
  assert.equal(dueJobs(ran, at).length, 0, "one run per minute, even on two passes");
  assert.equal(dueJobs({ jobs: [{ ...schedule.jobs[0], paused: true }] }, at).length, 0);
  assert.equal(jobsFrom({ jobs: [{ id: "x" }] }).length, 0, "a job without a cron is not a job");
});

test("/jobs adds, pauses, resumes and removes, and says one line each time", () => {
  const add = jobCommand("/jobs add 0 8 * * * check the repos");
  assert.deepEqual(add, { action: "add", id: "", cron: "0 8 * * *", prompt: "check the repos" });
  const added = applyJobCommand({ jobs: [] }, add);
  assert.match(added.reply, /job 1 set: 0 8 \* \* \* — check the repos/);
  assert.equal(added.schedule.jobs[0].cron, "0 8 * * *");
  assert.match(applyJobCommand(added.schedule, jobCommand("/jobs pause 1")).reply, /paused/);
  assert.equal(applyJobCommand(added.schedule, jobCommand("/jobs pause 1")).schedule.jobs[0].paused, true);
  assert.match(applyJobCommand(added.schedule, jobCommand("/jobs resume 1")).reply, /running again/);
  assert.match(applyJobCommand(added.schedule, jobCommand("/jobs rm 1")).reply, /removed/);
  assert.equal(applyJobCommand(added.schedule, jobCommand("/jobs rm 1")).schedule.jobs.length, 0);
  assert.match(applyJobCommand(added.schedule, jobCommand("/jobs rm 9")).reply, /no job 9/);
  assert.match(applyJobCommand({ jobs: [] }, jobCommand("/jobs add nope")).reply, /does not name a real minute/);
  assert.match(applyJobCommand({ jobs: [] }, jobCommand("/jobs")).reply, /no jobs yet/);
  assert.equal(jobCommand("check the repos"), null, "a plain prompt is not a jobs command");
  assert.equal(jobNotice({ prompt: "check" }, { ok: true, line: "all green" }), "done: check\nall green");
  assert.equal(jobNotice({ prompt: "check" }, { ok: false }), "failed: check");
  assert.equal(jobNotice(null), "", "nothing to say is no message");
});

test("without the private folder the bot still remembers, from the fact journal", () => {
  // CI has no `.internal`: the folder is not committed. The journal and the
  // queue must be enough for collect() to carry memory and tasks.
  const dir = mkdtempSync(join(tmpdir(), "avante-bot-"));
  writeFileSync(join(dir, "package.json"), '{"version":"0.1.0"}');
  mkdirSync(join(dir, "memory"), { recursive: true });
  writeFileSync(
    join(dir, "memory", "facts.jsonl"),
    `${JSON.stringify({ op: "save", id: "f-0001", day: "2026-12-11", who: "repo", text: "the site deploys on Vercel" })}\n` +
      `${JSON.stringify({ op: "save", id: "f-0002", day: "2026-12-11", who: "repo", text: "the engine default branch is master" })}\n`,
  );
  mkdirSync(join(dir, "plans"), { recursive: true });
  writeFileSync(join(dir, "plans", "nightly-queue.md"), "- [ ] ship the voice\n- [x] landed already\n- [ ] apply the patch\n");
  const status = collect(dir);
  assert.deepEqual(status.memory, ["the site deploys on Vercel", "the engine default branch is master"]);
  assert.deepEqual(status.tasks.map((task) => task.title), ["ship the voice", "apply the patch"]);
});

test("the order caps read the committed ledger, so they hold on CI", () => {
  // `.internal/ORDERS/` is not in git. The ledger is, so a runner counts the
  // orders that came before it instead of starting from zero every time.
  const dir = mkdtempSync(join(tmpdir(), "avante-ledger-"));
  writeFileSync(join(dir, "package.json"), '{"version":"0.1.0"}');
  const now = new Date("2026-12-11T01:00:00Z");
  const rows = [0, 10, 20].map((minutes) => ({
    id: `2026-12-11T00-${String(minutes).padStart(2, "0")}Z-order`,
    created: new Date(now.getTime() - minutes * 60 * 1000).toISOString(),
    state: "open",
    branch: "bot/order",
    title: "order",
  }));
  mkdirSync(join(dir, "plans"), { recursive: true });
  writeFileSync(join(dir, "plans", "orders.json"), JSON.stringify({ orders: rows }));
  assert.equal(ledgerIn(dir).length, 3, "the ledger is read");
  const plan = planOrder("a fourth order", { owner: "8576940346", orders: ledgerIn(dir), now });
  assert.equal(plan.allowed, false);
  assert.match(plan.reason, /3 orders in the last hour/);

  const older = rows.map((row) => ({ ...row, created: new Date(now.getTime() - 90 * 60 * 1000).toISOString() }));
  assert.equal(planOrder("a later order", { owner: "8576940346", orders: older, now }).allowed, true);
});

test("an accepted order is written to the ledger with its branch", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-ledger-"));
  const plan = planOrder("write the notes", { owner: "8576940346" });
  const rows = appendLedger(plan, dir);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].branch, plan.branch);
  assert.equal(rows[0].state, "open");
  assert.equal(ledgerIn(dir)[0].id, plan.id);
});

test("a due job is sent once, and only a sent job is stamped", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-jobs-"));
  mkdirSync(join(dir, "plans"), { recursive: true });
  writeFileSync(join(dir, "plans", "jobs.json"), JSON.stringify({ jobs: [{ id: "1", cron: "* * * * *", prompt: "check the repos", paused: false, lastRun: "" }] }));

  const refused = await dueRun({ root: dir, dispatch: () => ({ ok: false, why: "no token" }) });
  assert.equal(refused.sent.length, 1);
  assert.equal(loadSchedule(dir).jobs[0].lastRun, "", "a job that was not sent is not stamped");

  const sent = await dueRun({ root: dir, dispatch: () => ({ ok: true, why: "dispatched" }) });
  assert.equal(sent.sent[0].ok, true);
  assert.notEqual(loadSchedule(dir).jobs[0].lastRun, "", "a sent job is stamped");

  const again = await dueRun({ root: dir, dispatch: () => ({ ok: true }) });
  assert.equal(again.due.length, 0, "the same minute does not send it twice");
});

test("the runner names the missing token instead of eating the job", async () => {
  const out = await githubDispatch({ id: "1", prompt: "check the repos" }, { token: "" });
  assert.equal(out.ok, false);
  assert.match(out.why, /GH_DISPATCH_TOKEN is not set/);
});

test("a greeting is a hello, not a task: no ack, no echo, no bit (Andy, 07:22)", () => {
  const status = statusBrief(contextFromSources({ queue: "- [ ] ship the bench row" }));
  const cases = [
    { text: "hi", want: "hey", body: "on it.hi." },
    { text: "hey", want: "hey", body: "on it.hey." },
    { text: "thanks", want: "any time", body: "on it.thanks." },
    { text: "are you doing the updates", want: "one sec, checking that", body: status },
  ];
  for (const { text, want, body } of cases) {
    const reply = composeReply({ ack: ackFor(text, { seed: 4 }), body, quip: quipFor("none", { seed: 4 }), prompt: text });
    const lines = reply.split("\n").filter(Boolean);
    if (want === "hey" || want === "any time") {
      // A greeting answers a hello with a hello: one line, no ack, no bit.
      assert.equal(reply, want, `${text}: one warm line, no ack and no bit`);
      assert.equal(lines.length, 1, `${text}: one line only`);
    } else {
      assert.equal(reply.toLowerCase().includes(text.toLowerCase()), false, `${text}: the reply echoes his own words`);
      assert.equal(lines[0], want, `${text}: the ack opens the reply`);
      assert.equal(lines.filter((line) => line === want).length, 1, `${text}: one ack, not two`);
    }
    assert.equal(/on it\.[a-z]/i.test(reply), false, `${text}: the ack is never glued to the text`);
  }
  // the bit that restated the ack cannot come back
  assert.equal(Object.values(BITS).flat().join(" ").includes("it's giving"), false);
  // a real task report leads with the outcome, not an ack, and never echoes the ask
  const task = composeReply({ ack: ackFor("add the bench row please"), body: "the bench row is in", quip: "", prompt: "add the bench row please" });
  assert.equal(task.split("\n")[0], "the bench row is in");
  assert.equal(task.includes("on it"), false);
  assert.equal(task.includes("add the bench row please"), false);
});

test("R-386: roadmap and done-row questions are state questions, task commands are not", () => {
  for (const q of ["What did Buffy ship today?", "Which roadmap items did Hosh complete?", "Show the roadmap"]) {
    assert.equal(isStateQuestion(q), true, q);
  }
  for (const q of ["Update the Ava task parser", "How do I update Node.js?", "Fix the progress indicator"]) {
    assert.equal(isStateQuestion(q), false, q);
  }
});

test("R-386: the engine prompt carries current roadmap facts and states when unavailable", () => {
  const roadmap = {
    ok: true, sourceSha: "a".repeat(40), observedAt: "2026-12-23T16:00:00.000Z",
    counts: { total: 3, done: 1, claimed: 1, pending: 1 },
    owners: { buffy: { done: 1, claimed: 0, pending: 0, total: 1 }, hosanna: { done: 0, claimed: 1, pending: 0, total: 1 } },
    doneIdsByOwner: [{ owner: "buffy", ids: ["R-405"] }], claimedIds: ["R-408 hosanna"], pendingIds: ["R-407"],
  };
  const context = contextFromSources({ head: "c2564eb", roadmap });
  const brief = statusBrief(context);
  assert.match(brief, new RegExp("a".repeat(40)));
  assert.match(brief, /3 total — 1 done, 1 claimed, 1 pending/);
  assert.match(brief, /R-405/);
  assert.match(brief, /R-407/);
  const prompt = botSystemPrompt(context);
  assert.match(prompt, /cannot read the current state/i);
  assert.match(prompt, /R-408 hosanna/);
  const unavailable = statusBrief(contextFromSources({ roadmap: { ok: false, reason: "bad-pin" } }));
  assert.match(unavailable, /Current roadmap state is unavailable \(bad-pin\)/);
  assert.match(unavailable, /cannot claim current roadmap status from an older snapshot/i);
});

test("R-387: Ava voice carries original irreverent banter with strict limits", () => {
  const rules = [...VOICE_RULES, ...PERSONALITY].join(" ");
  assert.match(rules, /irreverent|warm sarcasm|playful banter|fourth-wall/i);
  assert.match(rules, /original|no copied character|never copy/i);
  assert.match(rules, /insult|sexual|cruel/i);
  assert.match(rules, /code|patch/);
  assert.match(rules, /money|financial/);
  assert.match(rules, /quality|critical/i);
  assert.match(rules, /mild language/i);
  assert.match(rules, /outcome/i);
  assert.match(rules, /commit/i);
  assert.match(rules, /resolved model/i);
  assert.match(rules, /next checkbox|next:/i);
  const prompt = botSystemPrompt({});
  assert.equal((prompt.match(/irreverent/gi) || []).length, 1, "engine prompt carries the Ava voice once");
});

test("R-387: task reports lead with outcome, skip banter on code or financial work, and never echo the ask", () => {
  const report = composeReply({
    ack: "on it",
    prompt: "fix the parser",
    body: "Fixed the parser. commit d401882c4\nnext: [ ] verify on CI",
    quip: "we are so back",
    model: "recursive/flint-v1.1:free",
  });
  assert.match(report.split("\n")[0], /^Fixed the parser\./, "outcome leads, not the ack");
  assert.doesNotMatch(report, /^on it/m);
  assert.doesNotMatch(report, /we are so back/, "banter stays out of a task report");
  assert.match(report, /commit d401882c4/);
  assert.match(report, /next: \[ \]/);
  assert.match(report, /model: recursive\/flint-v1\.1:free/);
  for (const ask of ["fix the payment budget code", "review the security patch"]) {
    const reply = composeReply({ ack: "", prompt: ask, body: "Patch ready.", quip: "we are so back" });
    assert.equal(reply.includes("we are so back"), false, `no banter on ${ask}`);
  }
  const echo = composeReply({ ack: "on it", prompt: "fix the parser", body: "fix the parser fix the parser done", quip: "" });
  assert.doesNotMatch(echo, /fix the parser/i, "the user's words are never repeated or concatenated");
  assert.match(echo, /^done$/m);
});

test("R-387: ordinary chat keeps provenance internal, quips stay optional, and outages get facts only", () => {
  const ordinary = composeReply({
    ack: "on it", prompt: "what's the weather?", body: "Warm, light wind.", quip: "", model: "recursive/flint-v1.1:free",
  });
  assert.match(ordinary, /^on it/m);
  assert.doesNotMatch(ordinary, /model:|recursive\/|OpenRouter|lane:/i, "ordinary chat has no model or lane footer");
  assert.doesNotMatch(ordinary, /we are so back/);
  const optional = composeReply({
    ack: "on it", prompt: "what's the weather?", body: "Warm, light wind.", quip: "we are so back", model: "recursive/flint-v1.1:free",
  });
  assert.equal((optional.match(/we are so back/g) || []).length, 1, "one optional quip at most");
  assert.doesNotMatch(optional, /recursive\/|model:/i);
  const outage = composeReply({
    ack: "on it", prompt: "what happened?",
    body: "No model lane answered. No free lane is available: a provider hit its rate limit.",
    quip: "we are so back", model: "recursive/flint-v1.1:free",
  });
  assert.match(outage, /No model lane answered/);
  assert.doesNotMatch(outage, /we are so back|recursive\/flint|model:/i, "an outage gets plain facts, no joke or model footer");
  const prompt = botSystemPrompt({});
  assert.match(prompt, /no model-name or lane footer/i);
  assert.doesNotMatch(prompt, /Name the lane and the model that answered/);
});

test("R-593: the existing shared voice recipe carries style and professional drafting once", () => {
  const prompt = botSystemPrompt({});
  assert.equal((prompt.match(/Avoid unnecessary dashes or hyphens/g) || []).length, 1);
  assert.match(prompt, /preserve necessary compounds, literal quotes, names, URLs, code, commands, dates, identifiers and numbers/);
  assert.match(prompt, /Banter stays out of professional emails, client or partner work/);
  assert.equal((prompt.match(/irreverent/gi) || []).length, 1);
  assert.match(prompt, /no model-name or lane footer/i);
});

test("R-593: explicit professional writing, review and status get the supplied answer without banter", () => {
  const body = "Draft: Hello Alex, the proposal is attached for review.";
  const quip = "we are so back";
  const model = "fixture/model:free";
  const prompts = [
    "Draft a professional email to the sponsor",
    "Can you draft an email to the sponsor?",
    "Could you help write a formal client follow-up?",
    "What is our client deliverables status?",
    "Can you review the partner proposal?",
    "Write a business report for the client",
    "Can you send a contract update?",
    "Create a professional email for the sponsor",
    "Create a client report",
    "Make an email draft for the sponsor",
    "Please help me draft an email",
    "Help me draft a professional email",
    "I need you to please draft a sponsor email",
    "Would you mind reviewing the partner proposal?",
    "What’s our client deliverables status?",
    "Draft a formal apology for a client",
    "Prepare a response to the sponsor",
  ];
  for (const prompt of prompts) {
    const reply = composeReply({ ack: "", prompt, body, quip, model });
    assert.equal(reply, body, prompt);
  }
});

test("R-593: mixed courtesy preserves the actual task or inquiry; social-only still gets one line", () => {
  const body = "Draft: Hello Alex, the proposal is attached for review.";
  const quip = "we are so back";
  const prompts = [
    "Hi. Can you draft an email to the sponsor?",
    "Hello, Hosh, could you help write a formal client follow-up?",
    "thanks hosh, please review the partner proposal",
    "Hi, thanks, can you draft an email for review?",
    "Thanks! Hey, can you review the partner proposal?",
    "Good morning. What is our client deliverables status?",
    "nice one, could you review the proposal?",
    "THANKS for the update. Could you draft a sponsor email?",
  ];
  for (const prompt of prompts) {
    assert.equal(greetingFor(prompt), "", prompt);
    assert.equal(thanksFor(prompt), "", prompt);
    assert.ok(ackFor(prompt), prompt);
    const reply = composeReply({ ack: "", prompt, body, quip });
    assert.equal(reply, body, prompt);
  }
  for (const [prompt, expected] of [
    ["Hi", "hey"], ["Thanks", "any time"], ["Good evening", "evening"],
    ["Hello, Hosh", "hey"], ["thanks hosh", "any time"], ["Hi there!", "hey"],
    ["Hi, thanks", "hey"], ["Thanks! Hey", "any time"],
    ["  THANK YOU SO MUCH, Ava!  ", "any time"],
  ]) {
    assert.equal(ackFor(prompt), "", prompt);
    assert.equal(composeReply({ ack: "on it", prompt, body, quip }), expected, prompt);
  }
});

test("R-593: casual language, substantive greeting and hyphenated words are not mistaken for social-only or business work", () => {
  const body = "Here is the answer.";
  const quip = "we are so back";
  for (const prompt of [
    "What is email?",
    "Can you tell me a joke about office life?",
    "Can you write a joke about emails?",
    "That client meeting was exhausting, anyway how are you?",
    "What's the weather?",
    "Thanks, what is the weather?",
    "Hello world",
    "Hi-fi headphones are my favourite.",
    "Hi, can you explain the word email?",
    "Yo-yo tricks are fun.",
  ]) {
    assert.equal(greetingFor(prompt), "", prompt);
    assert.equal(thanksFor(prompt), "", prompt);
    assert.equal(composeReply({ ack: "", prompt, body, quip, model: "fixture/model:free" }), body + "\n\n" + quip, prompt);
  }
  assert.equal(composeReply({ ack: "", prompt: "Hi, what's the weather?", body, quip: "" }), body);
});

test("R-593: professional and courtesy-prefixed drafting preserves literal names, commands, URLs, numbers, dates and quoted punctuation", () => {
  const body = 'Draft: Room-03, --dry-run, https://example.invalid/a-b?x=1-2, 2026-12-28, a1b2c3d, -5°C, 12–14, client-facing; "Keep the hyphen - and em dash — as written."';
  for (const prompt of ["Draft a professional email to the sponsor", "Hi, thanks, can you draft an email for review?"]) {
    assert.equal(composeReply({ ack: "", prompt, body, quip: "we are so back", model: "fixture/model:free" }), body, prompt);
  }
  const artifact = "Subject: Product specs\nModel: X-120\nLane: testing";
  for (const prompt of ["Write a professional email to the sponsor", "Create a business report for the client"]) {
    assert.equal(composeReply({ ack: "on it", prompt, body: artifact, quip: "we are so back", model: "fixture/model:free" }), artifact, prompt);
  }
  const report = composeReply({
    ack: "on it", prompt: "Hi, thanks, please fix the parser",
    body: "Fixed the parser. commit d401882c4\nnext: [ ] verify on CI",
    quip: "we are so back", model: "fixture/model:free",
  });
  assert.equal(report, "Fixed the parser. commit d401882c4\nnext: [ ] verify on CI\n\nmodel: fixture/model:free");
  const mixedEcho = composeReply({
    ack: "on it", prompt: "Hi, thanks, please fix the parser",
    body: "on it.\nplease fix the parser\nFixed the parser.",
    quip: "we are so back", model: "fixture/model:free",
  });
  assert.equal(mixedEcho, "Fixed the parser.\n\nmodel: fixture/model:free");
  const quotedDraft = 'Subject: Review\nThe customer wrote: "Draft a professional email to the sponsor".';
  const draftPrompt = "Draft a professional email to the sponsor";
  assert.equal(composeReply({ prompt: draftPrompt, body: quotedDraft, quip: "we are so back" }), quotedDraft);
  assert.equal(composeReply({ prompt: draftPrompt, body: draftPrompt + "\n" + quotedDraft, quip: "we are so back" }), quotedDraft);
});
