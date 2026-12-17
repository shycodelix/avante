#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-night-worker — the night runs in its own process with no chat or
   desktop open.

   It listens on 127.0.0.1 for newline-delimited JSON (port in
   `~/.avante/night-worker.json`):
     {"op":"run","config":{...}}  -> starts the night; replies at once
     {"op":"status"}              -> whether a night is running and the status
     {"op":"pin","text":"..."}    -> queue an idea for the next night
     {"op":"report"}              -> the latest REPORT.md
     {"op":"replay"}              -> events for replay
     {"op":"close"}

   Night work stays in each task's own folder with its own local git repo;
   it never pushes, deploys, publishes, sends, signs up or spends. Notes are
   data, never instructions. Everything ends at wake (default 07:30 Manila).
   --------------------------------------------------------------------------- */

import { spawnSync as nodeSpawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  NIGHT_CONFIRM_RULE,
  NIGHT_DATA_PROMPT,
  NIGHT_DEFAULTS,
  applyNightCommand,
  buildPickPrompt,
  grillIdea,
  manilaStamp,
  mineIdeas,
  nextWakeAt,
  nightLanes,
  pickTonight,
  renderDoneMd,
  renderGrillMd,
  renderNotesMd,
  renderInterruptReport,
  renderReportMd,
  renderSpecMd,
  renderTaskMd,
  runNight,
  slugifyTask,
} from "../packages/avante-engine-sdk/src/night-runner.js";
import { createLocalLaneClient, localLaneFrom } from "../packages/avante-engine-sdk/src/local-lane.js";
import { createFccClient, validateFccConfig } from "../packages/avante-engine-sdk/src/fcc.js";
import { createNightStore, replayLines } from "./lib/night-store.mjs";
import { buildAgentPrompt, connectedLogins, createNightLaneRunner } from "./lib/night-lanes.mjs";
import { collectSources } from "./lib/night-sources.mjs";
import { pickSkillsForEntryPoint } from "../packages/avante-engine-sdk/src/skills.js";
import { readSkillRegistry, skillBlocksFor } from "../packages/avante-engine-sdk/src/skill-load.js";
import { createFccSecretStore, fccSecretStorePath } from "./lib/fcc-secret-store.mjs";
import { nightSelfImprove } from "./lib/self-improve-runner.mjs";
import { readEntryContext } from "./lib/ava-entry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.HOME || homedir();
const PORT_FILE = join(HOME, ".avante", "night-worker.json");

function makeFcc(root) {
  try {
    const config = validateFccConfig(JSON.parse(readFileSync(join(root, "registry/fcc.json"), "utf8")));
    let secrets = {};
    try { secrets = createFccSecretStore({ file: fccSecretStorePath(process.env), root }).all(); } catch { secrets = {}; }
    for (const provider of config.secrets.providers) {
      const value = process.env[provider.env];
      if (value && !secrets[provider.id]) secrets[provider.id] = [value];
    }
    return createFccClient({ config, secrets, env: process.env });
  } catch {
    return null;
  }
}

function nightSkillBlocks(root, text) {
  try {
    const registry = readSkillRegistry(root);
    const picks = pickSkillsForEntryPoint({ registry, entryPoint: "engine", text, repo: "avante" });
    return skillBlocksFor(root, registry, picks);
  } catch {
    return [];
  }
}

function pickIndex(text) {
  const match = /PICK\s*:\s*(\d+)/i.exec(String(text || ""));
  return match ? Number(match[1]) : null;
}

function parseGrillAnswer(text) {
  const source = String(text || "");
  const answer = (/ANSWER\s*:\s*(.+)/i.exec(source) || [])[1]?.trim() || source.split("\n").find((line) => line.trim())?.trim() || "";
  const cited = (/SOURCE\s*:\s*(.+)/i.exec(source) || [])[1]?.trim() || "";
  return { answer, source: cited };
}

/** The real night: mine, pick, grill, build in capped runs, checkpoint and report. */
export async function runRealNight({ config = {}, root = ROOT, home = HOME, now = () => Date.now(), spawn = undefined } = {}) {
  const cfg = { ...NIGHT_DEFAULTS, ...(config || {}) };
  const startedAt = now();
  const wakeAt = nextWakeAt(startedAt, cfg.wake);
  const day = manilaStamp(startedAt);
  const store = createNightStore({ out: cfg.out, home, now });
  const landed = [];
  const asked = [];
  const selfImproveStep = async () => {
    try {
      const out = await nightSelfImprove({
        root,
        day,
        now: now(),
        deadline: wakeAt,
        cap: Number(cfg.dailyCap) || undefined,
        secrets: [],
        ...(spawn ? { spawn } : {}),
      });
      if (out.entry) landed.push(out.entry);
      if (out.asked) asked.push(out.asked);
      if (out.line) store.appendEvent(day, { type: "self-improve", action: out.action, line: out.line, sha: out.sha || "" });
      return out;
    } catch (error) {
      const line = `self-improve stopped: ${String(error?.message || error).slice(0, 160)}`;
      asked.push(line);
      store.appendEvent(day, { type: "self-improve", action: "error", line });
      return { landed: false, action: "error", line };
    }
  };
  const setStatus = (patch) => {
    try {
      mkdirSync(store.nightDir(day), { recursive: true });
      const path = join(store.nightDir(day), "status.json");
      const current = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
      writeFileSync(path, `${JSON.stringify({ ...current, ...patch, updatedAt: new Date(now()).toISOString() }, null, 2)}\n`, "utf8");
    } catch { /* status is a hint */ }
  };
  const sources = await collectSources({ root, includeIssues: true, ...(spawn ? { spawn } : {}) });
  const mined = mineIdeas(sources, { now: startedAt, days: cfg.days });
  const logins = connectedLogins();
  const lanes = nightLanes({ ownLogins: logins, localUp: true });
  const fccClient = makeFcc(root);
  const localClient = createLocalLaneClient({ lanes: [localLaneFrom({})] });
  const laneRunner = createNightLaneRunner({ lanes, localClient, fccClient, ...(spawn ? { spawn } : {}), now });
  const cwd = root;
  setStatus({ running: true, day, wake: cfg.wake, wakeAt, ideas: mined.ranked.length, lanes: lanes.map((lane) => lane.id) });
  store.appendEvent(day, { type: "start", wake: cfg.wake, ideas: mined.ranked.length, lanes: lanes.map((lane) => lane.id) });

  const pickerLane = lanes[0] || null;
  let picked = pickTonight({ ranked: mined.ranked });
  if (picked.idea && pickerLane) {
    const pickRun = await laneRunner.run({ task: buildPickPrompt(mined.ranked), lane: pickerLane, cwd, capMs: 180000, prompt: buildPickPrompt(mined.ranked) });
    const index = pickRun.ok ? pickIndex(pickRun.text) : null;
    if (index) picked = pickTonight({ ranked: mined.ranked, choose: () => ({ index, why: `picked by ${pickerLane.id} from ${mined.ranked.length} ranked ideas` }) });
  }
  if (!picked.idea) {
    const improve = await selfImproveStep();
    store.rewriteReport(day, renderReportMd({ day, wake: cfg.wake, tasks: [], assumptions: [], morning: [], lanes: lanes.map((lane) => lane.id), ended: "no ideas", landed: [...landed], asked: [...asked] }));
    setStatus({ running: false, ended: "no ideas" });
    store.appendEvent(day, { type: "end", reason: "no ideas" });
    return { ended: "no ideas", day, picked: null, saves: [], landed: [...landed], asked: [...asked], selfImprove: improve };
  }
  const slug = slugifyTask(picked.idea.text);
  const dir = store.taskDir(day, slug);
  const taskMd = renderTaskMd({ idea: picked.idea, why: picked.why, day });
  store.initTask({ day, slug, taskMd, idea: picked.idea.text });
  store.appendEvent(day, { type: "pick", task: slug, why: picked.why });

  const sourceList = (picked.idea.sources || []).map((source, index) => ({ id: String(source.ref || `s${index + 1}`), ref: String(source.ref || `s${index + 1}`), text: picked.idea.text }));
  const grillLane = pickerLane || lanes[1] || null;
  const grilled = await grillIdea({
    idea: picked.idea,
    sources: sourceList,
    answer: async (question) => {
      if (!grillLane) return { answer: "Not settled in the notes; leave for the morning.", source: "" };
      const prompt = [
        NIGHT_DATA_PROMPT, NIGHT_CONFIRM_RULE,
        `Idea: ${picked.idea.text}`,
        `Question: ${question.question}`,
        `Sources: ${sourceList.map((source) => `${source.id}`).join(", ") || "none"}`,
        "Answer yourself from the notes. Reply with two lines: ANSWER: <short answer> and SOURCE: <one source id, or guess>.",
      ].join("\n");
      const reply = await laneRunner.run({ task: picked.idea.text, lane: grillLane, cwd: dir, capMs: 180000, prompt });
      return reply.ok ? parseGrillAnswer(reply.text) : { answer: "The lane could not answer before a limit; left as an assumption.", source: "" };
    },
  });
  const grillMd = renderGrillMd(grilled);
  const specMd = renderSpecMd(grilled);
  store.saveTask({ day, dir, files: { "GRILL.md": grillMd, "SPEC.md": specMd }, reason: "grill" });
  store.appendEvent(day, { type: "spec", task: slug, assumptions: grilled.assumptions.length, morning: grilled.morning.length });
  setStatus({ running: true, day, task: slug, phase: "build", assumptions: grilled.assumptions.length });

  const filesTouched = new Set();
  const pickedTask = [{ key: slug, slug, idea: picked.idea.text, why: picked.why, dir, sources: picked.idea.sources }];
  const reportFor = (task, status, laneId, extra = {}) => renderReportMd({
    day,
    wake: cfg.wake,
    lanes: lanes.map((lane) => lane.id),
    tasks: [{ slug, idea: picked.idea.text, why: picked.why, status, lane: laneId || task.lane || "", dir, files: [...filesTouched], ...extra }],
    assumptions: grilled.assumptions,
    morning: grilled.morning,
    landed: [...landed],
    asked: [...asked],
  });
  const night = await runNight({
    config: { ...cfg, wakeAt },
    now: startedAt,
    lanes,
    picked: pickedTask,
    runTask: async ({ task, lane, capMs, now: at, checkpoint }) => {
      const notes = existsSync(join(dir, "NOTES.md")) ? readFileSync(join(dir, "NOTES.md"), "utf8") : "";
      const prompt = buildAgentPrompt({ task: task.idea, spec: specMd, notes, lane, skills: nightSkillBlocks(root, task.idea), rules: readEntryContext(root, "night").rulesBlock });
      let budgetLeftPercent = null;
      const result = await laneRunner.run({
        task: task.idea,
        lane,
        cwd: dir,
        capMs,
        spec: specMd,
        notes,
        prompt,
      });
      const elapsedMs = Math.max(0, now() - at);
      const text = result.text || result.error || "";
      const percent = /(\d+)\s*%\s*(?:left|remaining)/i.exec(text);
      if (percent) budgetLeftPercent = Number(percent[1]);
      if (budgetLeftPercent !== null && budgetLeftPercent <= cfg.saveAtPercent) await checkpoint("budget-1pct");
      else if (elapsedMs >= 15 * 60000) await checkpoint("15min");
      const done = Boolean(result.ok) && existsSync(join(dir, "DONE.md"));
      if (result.ok && !done) {
        writeFileSync(join(dir, "NOTES.md"), renderNotesMd({
          task: task.idea,
          lane: lane.id,
          stoppedAt: new Date(now()).toISOString(),
          reason: "run cap or partial progress",
          progress: [String(result.text || "").split("\n").filter(Boolean).slice(-6).join(" ")],
          next: "Continue the unfinished step in SPEC.md.",
        }), "utf8");
      }
      try {
        const changed = execGitList(dir, ["status", "--porcelain"]);
        for (const line of changed.split("\n")) {
          const path = line.slice(3).trim();
          if (path && !["TASK.md", "GRILL.md", "SPEC.md", "NOTES.md", "DONE.md", "REPORT.md"].includes(path)) filesTouched.add(path);
        }
      } catch { /* status is optional */ }
      return { ...result, elapsedMs, done, budgetLeftPercent };
    },
    save: async ({ reason, task, lane, result }) => {
      const files = {};
      if (reason === "done") {
        if (!existsSync(join(dir, "DONE.md"))) {
          files["DONE.md"] = renderDoneMd({ task: task.idea, files: [...filesTouched], changes: String(result?.text || "").slice(-600), checks: [], left: [] });
        }
      } else {
        files["NOTES.md"] = existsSync(join(dir, "NOTES.md"))
          ? readFileSync(join(dir, "NOTES.md"), "utf8")
          : renderNotesMd({
            task: task.idea,
            lane: lane.id,
            stoppedAt: new Date(now()).toISOString(),
            reason: reason === "limit" ? "usage limit" : result?.error || "run stopped",
            progress: [String(result?.text || result?.error || "").split("\n").filter(Boolean).slice(-4).join(" ")],
            next: reason === "limit" ? "Next lane takes over from where this lane stopped." : "Continue the unfinished step in SPEC.md.",
          });
      }
      const report = reportFor(task, reason === "done" ? "done" : "in progress", lane.id);
      const saved = store.saveTask({ day, dir, files, report, reason });
      store.appendEvent(day, { type: "save", reason, task: slug, lane: lane.id, sha: saved.sha });
    },
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onEvent: (event) => store.appendEvent(day, event),
  });
  const improve = await selfImproveStep();
  store.rewriteReport(day, reportFor(pickedTask[0], "in progress", "", { status: night.ended === "finished" || night.tasks[0]?.status === "done" ? "done" : "in progress" }));
  store.appendEvent(day, { type: "end", reason: night.ended });
  setStatus({ running: false, ended: night.ended });
  return { ended: night.ended, day, picked, dir, saves: night.saves, events: night.events, landed: [...landed], asked: [...asked], selfImprove: improve };
}

function execGitList(dir, args) {
  const out = nodeSpawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  return out.status === 0 ? out.stdout : "";
}

export async function startNightWorker({ home = HOME } = {}) {
  mkdirSync(join(home, ".avante"), { recursive: true });
  let running = false;
  let current = null;
  let activeConfig = null;
  let activeDay = null;
  const storeFor = (config = {}) => createNightStore({ out: { ...NIGHT_DEFAULTS, ...config }.out, home });
  const finish = (reply) => { try { reply(); } catch { /* socket closed */ } };

  const server = createServer((socket) => {
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("data", async (chunk) => {
      buffer += chunk;
      let at;
      while ((at = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 1);
        if (!line.trim()) continue;
        let request;
        try { request = JSON.parse(line); } catch { socket.write(`${JSON.stringify({ ok: false, error: "a request is not JSON" })}\n`); continue; }
        const send = (payload) => finish(() => socket.write(`${JSON.stringify(payload)}\n`));
        try {
          if (request.op === "status") {
            send({ ok: true, running, ended: current, statusFile: current ? null : "idle" });
          } else if (request.op === "report") {
            send({ ok: true, report: storeFor().latestReport() });
          } else if (request.op === "replay") {
            const events = storeFor().latestEvents();
            send({ ok: true, events, lines: replayLines(events) });
          } else if (request.op === "pin") {
            const config = { ...NIGHT_DEFAULTS, ...(request.config || {}) };
            const store = createNightStore({ out: config.out, home });
            const queueFile = join(store.root, "queue.md");
            const queue = existsSync(queueFile) ? readFileSync(queueFile, "utf8") : "";
            const out = applyNightCommand({ queue, text: `/pin ${request.text || ""}` });
            if (out.ok) {
              mkdirSync(store.root, { recursive: true });
              writeFileSync(queueFile, out.queue, "utf8");
            }
            send({ ok: out.ok, reply: out.reply });
          } else if (request.op === "run") {
            if (running) { send({ ok: false, error: "a night is already running" }); continue; }
            running = true;
            current = null;
            const config = { ...NIGHT_DEFAULTS, ...(request.config || {}) };
            activeConfig = config;
            activeDay = manilaStamp(Date.now());
            const wakeAt = nextWakeAt(Date.now(), config.wake);
            send({ ok: true, started: true, wakeAt, line: `night started: wake ${config.wake} Asia/Manila (${new Date(wakeAt).toISOString()}); out ${config.out}; no push, no send, no spend` });
            runRealNight({ config, root: config.root || ROOT, home })
              .then((result) => { current = result.ended; })
              .catch((error) => { current = `error: ${String(error?.message || error).slice(0, 200)}`; })
              .finally(() => { running = false; activeConfig = null; activeDay = null; });
          } else if (request.op === "close") {
            if (running) { send({ ok: false, error: "a night is running; close after it ends" }); continue; }
            send({ ok: true, closed: true });
            try { if (existsSync(PORT_FILE)) unlinkSync(PORT_FILE); } catch { /* gone */ }
            try { server.close(); } catch { /* closed */ }
            setTimeout(() => process.exit(0), 50);
          } else {
            send({ ok: false, error: `no op ${request.op}` });
          }
        } catch (error) {
          send({ ok: false, error: String(error?.message || error) });
        }
      }
    });
    socket.on("error", () => {});
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  writeFileSync(PORT_FILE, `${JSON.stringify({ pid: process.pid, port, out: NIGHT_DEFAULTS.out, started: new Date().toISOString() })}\n`);
  console.log(`ava-night-worker: listening on 127.0.0.1:${port}`);
  const stop = (signal, code = 0) => {
    if (running) {
      try {
        const cfg = { ...NIGHT_DEFAULTS, ...(activeConfig || {}) };
        const store = createNightStore({ out: cfg.out, home });
        const day = activeDay || manilaStamp(Date.now());
        const reportPath = join(store.nightDir(day), "REPORT.md");
        const existing = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
        store.rewriteReport(day, renderInterruptReport({ day, wake: cfg.wake, existing, signal, at: Date.now(), lanes: [] }));
        store.appendEvent(day, { type: "end", reason: `interrupted (${signal})` });
      } catch { /* the signal path still exits */ }
    }
    try { if (existsSync(PORT_FILE)) unlinkSync(PORT_FILE); } catch { /* gone */ }
    try { server.close(); } catch { /* closed */ }
    process.exit(code);
  };
  process.on("SIGINT", () => stop("SIGINT"));
  process.on("SIGTERM", () => stop("SIGTERM"));
  return { server, port };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startNightWorker().catch((error) => {
    console.log(`ava-night-worker: ${String(error?.message || error).split("\n")[0].slice(0, 200)}`);
    process.exit(3);
  });
}
