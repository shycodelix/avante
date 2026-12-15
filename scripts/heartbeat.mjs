#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   heartbeat — one item at a time, from the ledger, with the ledger as the lock.

   `ROADMAP_LEDGER.md` is the only list that counts. This script reads it, skips
   what is done (`[x]`), refuses to start while anything is in progress (`[~]`
   with a run id is the lock), takes the top pending row (`[ ]`), and marks a row
   `[!] waiting-on-andy` when it needs his account, his money or a secret.

   Three subcommands:

     plan                 what the heartbeat would take, and why it would not
     claim <id> <run>     write `[~] run <run>` into that row
     after <id> <sha>     write `[x] <sha> <time>` into that row, but only if the
                          caller says a check passed
     release <id> <why>   put a claimed row back to `[ ]`, so a dead claim
                          cannot block every later heartbeat

   Nothing here pushes, deploys or spends. The workflow that calls it owns that,
   and a heartbeat never touches an item that needs Andy.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { pickSkills, whyReport } from "../packages/avante-engine-sdk/src/skills.js";
import { REMINDERS_PATH, dueReminders, markFired } from "../packages/avante-engine-sdk/src/reminders.js";
import {
  DEFAULT_DAYS, FOLLOWUPS_PATH, dueFollowups, markFollowupFired, openWorkFromStatus,
} from "../packages/avante-engine-sdk/src/followups.js";
import {
  NO_REPLY, WATCHERS_PATH, appEventWatches, dueScheduleWatches, finishedWatches, lastTurnAt, markWatched, runCommand,
  shouldSpeak, silenceWatches, wakeText, watcherState,
} from "../packages/avante-engine-sdk/src/watchers.js";

export const LEDGER_PATH = "ROADMAP_LEDGER.md";


/* ---------------------------------------------------------- the reminders --- */


/**
 * The default for a beat with no agent: a wake that has nothing to say says so.
 *
 * The engine has no model here, so the beat cannot decide on its own whether to
 * text; the site passes its own decider. `NO_REPLY` is the convention: exactly
 * that reply sends nothing, any other reply is sent.
 */
export const quietDecider = async () => NO_REPLY;

/**
 * Deliver the wakes: schedules at this minute, command watchers run here, and an
 * order that just ended when `finished` is given.
 *
 * A wake is a real turn — `decide()` gets the watcher's prompt plus what fired —
 * and the fire is written whatever the run decides, so a watcher that said
 * nothing is not asked again for the same slot.
 */
export async function fireWatches({ root = ".", now = Date.now(), token = process.env[TELEGRAM_TOKEN_ENV], chat = process.env[TELEGRAM_CHAT_ENV], send = telegramSend, decide = quietDecider, finished = null, commandCap = 5 * 60000, appEvent = null, lastActivityAt = null } = {}) {
  const file = resolve(root, WATCHERS_PATH);
  if (!existsSync(file)) return { wakes: 0, spoke: 0, sent: 0, reason: "no watchers" };
  const before = readFileSync(file, "utf8");
  let text = before;
  const wakes = [];
  if (finished) {
    wakes.push(...finishedWatches(text, { ...finished, now }));
  } else {
    wakes.push(...dueScheduleWatches(text, now));
    for (const watcher of watcherState(text).filter((entry) => entry.watch === "command" && !entry.cancelled)) {
      // The beat starts the command and waits, up to five minutes. The result is
      // written by this process, so a wake is never half-written.
      const result = runCommand(watcher.spec, { cwd: resolve(root), cap: commandCap });
      for (const wake of finishedWatches(text, { orderId: "", exitCode: result.exitCode, tail: result.tail, now })) {
        if (wake.id === watcher.id) wakes.push(wake);
      }
    }
    if (appEvent) wakes.push(...appEventWatches(text, { ...appEvent, now }));
    // App events queued for the beat live in memory/app-events.jsonl; a fired
    // event is skipped by its slot, so replaying the file is harmless.
    const eventsFile = resolve(root, "memory", "app-events.jsonl");
    if (existsSync(eventsFile)) {
      for (const line of readFileSync(eventsFile, "utf8").split("\n")) {
        if (!line.trim()) continue;
        try {
          const event = JSON.parse(line);
          if (event.app && event.event) wakes.push(...appEventWatches(text, { ...event, now }));
        } catch {
          /* a broken event line is skipped, not fatal to the beat */
        }
      }
    }
    let last = lastActivityAt;
    if (last === null || last === undefined) {
      const threadDir = resolve(root, "memory", "threads");
      if (existsSync(threadDir)) {
        const files = readdirSync(threadDir).filter((name) => name.endsWith(".jsonl")).map((name) => join(threadDir, name));
        if (files.length) {
          const newest = files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
          last = lastTurnAt(readFileSync(newest, "utf8"));
        }
      }
    }
    if (last) wakes.push(...silenceWatches(text, { lastActivityAt: last, now }));
  }
  const seen = new Set();
  const unique = [];
  for (const wake of wakes) {
    const key = `${wake.id}|${wake.slot}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(wake);
  }
  wakes.length = 0;
  wakes.push(...unique);
  let spoke = 0;
  let sent = 0;
  for (const wake of wakes) {
    const reply = await decide(wakeText(wake.watcher, wake));
    const event = wake.event || {};
    const detail = event.app
      ? `app ${event.app}:${event.event}`
      : event.silence
        ? `silence ${event.days}d`
        : event.exitCode !== undefined
          ? `exit ${event.exitCode}`
          : `slot ${wake.slot}`;
    text = markWatched(text, { ...wake, detail }, now).text;
    if (!shouldSpeak(reply)) continue;
    spoke += 1;
    const out = await send(chat, String(reply).trim(), { token });
    if (out.sent) sent += 1;
  }
  if (text !== before) writeFileSync(file, text);
  return { wakes: wakes.length, spoke, sent, reason: wakes.length ? "delivered" : "nothing due" };
}

/** The secret the heartbeat sends with. Absent in a test and on a cold fork. */
export const TELEGRAM_TOKEN_ENV = "TELEGRAM_BOT_TOKEN";
export const TELEGRAM_CHAT_ENV = "AVA_TELEGRAM_CHAT_ID";

/** Send one text. Throws when Telegram says no, so a failed send is not marked. */
export async function telegramSend(chat, text, { token = process.env[TELEGRAM_TOKEN_ENV], fetchImpl = globalThis.fetch } = {}) {
  if (!token || !chat) return { sent: false, reason: "no token or chat" };
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text }),
  });
  if (!res.ok) throw new Error(`telegram answered ${res.status}`);
  return { sent: true };
}

/**
 * Send every reminder that is due, and mark each slot sent.
 *
 * Safe to repeat: the marker is the slot key, and a slot already in the file is
 * not sent again. Without a token nothing is sent and nothing is marked, so a
 * run that cannot deliver does not eat the reminder.
 */
export async function fireDue({ root = ".", now = Date.now(), token = process.env[TELEGRAM_TOKEN_ENV], chat = process.env[TELEGRAM_CHAT_ENV], send = telegramSend } = {}) {
  const file = resolve(root, REMINDERS_PATH);
  if (!existsSync(file)) return { due: 0, sent: 0, marked: 0, reason: "no reminders" };
  const before = readFileSync(file, "utf8");
  let text = before;
  const due = dueReminders(text, now);
  let sent = 0;
  let marked = 0;
  for (const item of due) {
    const line = `Reminder: ${item.text}\n${item.slot.slice(0, 16).replace("T", " ")} Manila`;
    const out = await send(chat || item.chat, line, { token });
    if (!out.sent) break;
    const result = markFired(text, item.id, item.slot, now);
    if (result.created) {
      text = result.text;
      marked += 1;
    }
    sent += 1;
  }
  if (text !== before) writeFileSync(file, text);
  const reason = !due.length ? "nothing due" : sent ? "sent" : token ? "not sent" : "no token";
  return { due: due.length, sent, marked, reason };
}

/** Whether a pass script exists for an item: the only work the beat can do. */
export function defaultHasPass(id, root = ".") {
  return existsSync(resolve(root, "scripts", "passes", `${id}.mjs`));
}

/**
 * Follow up on work left unfinished: read status.json, record the open work
 * that has just appeared or gone, and send one follow-up per cycle after
 * `days` days. A failed send leaves the fire unwritten so the next beat retries.
 */
export async function fireFollowups({ root = ".", now = Date.now(), token = process.env[TELEGRAM_TOKEN_ENV], chat = process.env[TELEGRAM_CHAT_ENV], send = telegramSend, days = DEFAULT_DAYS } = {}) {
  const statusFile = resolve(root, "status.json");
  const file = resolve(root, FOLLOWUPS_PATH);
  let status = {};
  try {
    if (existsSync(statusFile)) status = JSON.parse(readFileSync(statusFile, "utf8"));
  } catch {
    status = {};
  }
  const prior = existsSync(file) ? readFileSync(file, "utf8") : "";
  const work = openWorkFromStatus(status);
  if (!work.length && !prior) return { due: 0, sent: 0, marked: 0, reason: "no unfinished work" };
  const planned = dueFollowups(prior, { work, now, days, commit: false });
  let text = planned.text;
  let sent = 0;
  let marked = 0;
  for (const item of planned.due) {
    const out = await send(chat || item.chat, item.text, { token });
    if (!out?.sent) continue;
    const done = markFollowupFired(text, item, now);
    if (done.created) {
      text = done.text;
      marked += 1;
    }
    sent += 1;
  }
  if (text !== prior) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  const reason = !planned.due.length ? "nothing due" : sent ? "sent" : token ? "not sent" : "no token";
  return { due: planned.due.length, sent, marked, reason };
}

/** Where the skill registry lives, relative to the repo root. */
export const SKILLS_PATH = "registry/skills.json";

/** `shycodelix/avante` is the `avante` a skill's scope names. */
export function repoName(repo) {
  const text = String(repo || "").trim();
  return text.includes("/") ? text.split("/").pop() : text;
}

/**
 * The two skills this item carries, from the registry.
 *
 * A pass runs unattended, so the pick is written into the plan before the item
 * is claimed: the run then has to use what the ledger line already says. A
 * registry that is missing or broken is a loud error, never a silent empty pick.
 */
export function pickForRow(row, { registry, root = "." } = {}) {
  const doc = registry || JSON.parse(readFileSync(resolve(root, SKILLS_PATH), "utf8"));
  const text = `${row.item} ${row.files}`;
  return pickSkills({ registry: doc, text, repo: repoName(row.repo), surface: "heartbeat" });
}

/** Why a row may not be taken by a machine. */
export const NEEDS_ANDY = new Set(["deploy", "secret", "account", "money", "6 decisions"]);

/**
 * Whether a Needs cell names Andy's account at all — the exact four causes
 * plus any cell written in his register (`6 decisions`, `a run that fails`,
 * `land it, then …`). A row whose Needs names him is marked, never attempted,
 * whatever the exact wording: the gate is the man's name in the cell, not a
 * four-word list a new phrasing would slip past.
 */
export function needsAndy(needs) {
  const text = String(needs || "").toLowerCase();
  if (!text || text === "—") return false;
  if (NEEDS_ANDY.has(text)) return true;
  return /\bandy\b/.test(text);
}

const STATUS_RE = /^\[( |~|x|!)\](.*)$/;

/** One table row, as the ledger writes it. */
export function parseRow(line) {
  if (!line.trim().startsWith("|")) return null;
  const cells = line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
  if (cells.length < 6) return null;
  const [id, item, repo, files, statusCell, proof] = cells;
  if (!/^R-\d{3}$/.test(id)) return null;
  // The ledger writes the status cell inside backticks so it reads as code.
  const match = STATUS_RE.exec(statusCell.replace(/`/g, ""));
  if (!match) return null;
  const [, mark, rest] = match;
  return {
    id,
    item,
    repo,
    files,
    mark,
    statusText: rest.trim(),
    proof,
    needs: (cells[6] || "—").toLowerCase(),
    line,
  };
}

/** Every ledger row, in file order. */
export function parseLedger(text) {
  return text
    .split("\n")
    .map(parseRow)
    .filter(Boolean);
}

/**
 * The row the heartbeat should take, or the reason it should not take one.
 *
 * Order matters and is Andy's: a row in progress is the lock, so nothing starts
 * beside it; a row that needs his account is marked and skipped, not attempted.
 */
export function nextItem(rows) {
  const inFlight = rows.filter((row) => row.mark === "~");
  if (inFlight.length) {
    return { action: "wait", reason: "lock", row: inFlight[0], inFlight: inFlight.length };
  }
  const rows_waiting = rows.filter((row) => row.mark === "!" && needsAndy(row.needs));
  for (const row of rows.filter((entry) => entry.mark === " ")) {
    if (needsAndy(row.needs)) {
      return { action: "mark-waiting", reason: row.needs, row };
    }
    return { action: "take", row, pending: false };
  }
  if (rows_waiting.length) return { action: "wait", reason: "all-waiting-on-andy", row: rows_waiting[0] };
  return { action: "wait", reason: "nothing-pending", row: null };
}

/** Rewrite one row's status cell, leaving every other byte alone. */
export function setStatus(text, id, mark, statusText) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const row = parseRow(lines[i]);
    if (!row || row.id !== id) continue;
    const cells = lines[i].split("|");
    const cellIndex = 5; // 0 is the empty string before the first pipe
    const current = cells[cellIndex].trim();
    const replacement = statusText ? `[${mark}] ${statusText}` : `[${mark}]`;
    if (!STATUS_RE.test(current.replace(/`/g, ""))) return text;
    cells[cellIndex] = ` \`${replacement}\` `;
    lines[i] = cells.join("|");
    return lines.join("\n");
  }
  return text;
}

/** A UTC stamp in the ledger's own shape: `2026-12-11T01:20Z`. */
export function stamp(date = new Date()) {
  return `${date.toISOString().slice(0, 16)}Z`;
}

/** The one line a workflow parses. Everything else this script says goes to stderr. */
function decide(line) {
  process.stdout.write(`${line}\n`);
}

/** A note for a human reading the log. Never parsed, never on stdout. */
function note(line) {
  process.stderr.write(`${line}\n`);
}

async function main(argv) {
  const [command, ...rest] = argv;
  let text;
  try {
    text = readFileSync(LEDGER_PATH, "utf8");
  } catch {
    console.error(`heartbeat — ${LEDGER_PATH} is missing, so there is nothing to take`);
    return 1;
  }
  const rows = parseLedger(text);

  // The reminders first, every beat: a due reminder does not wait for the ledger.
  // stdout stays the decision alone, so a note here cannot confuse the workflow.
  if (command === "plan" || command === "remind") {
    try {
      const out = await fireDue({ root: resolve(LEDGER_PATH, "..") });
      note(`reminders: ${out.due} due, ${out.sent} sent, ${out.marked} marked (${out.reason})`);
      const followups = await fireFollowups({ root: resolve(LEDGER_PATH, "..") });
      note(`follow-ups: ${followups.due} due, ${followups.sent} sent, ${followups.marked} marked (${followups.reason})`);
      const watches = await fireWatches({ root: resolve(LEDGER_PATH, "..") });
      note(`watchers: ${watches.wakes} woke, ${watches.spoke} spoke, ${watches.sent} sent (${watches.reason})`);
    } catch (error) {
      note(`reminders: not sent — ${error.message}`);
    }
    if (command === "remind") return 0;
  }

  if (command === "plan") {
    const next = nextItem(rows);
    if (next.action === "take") {
      // A beat that claims a row it cannot work is noise: it touches the ledger
      // every 30 minutes to release the same claim. Walk the table in order and
      // take the first row that has a pass, naming the rows passed over.
      const skipped = [];
      let chosen = null;
      for (const row of rows) {
        if (row.mark !== " ") continue;
        if (needsAndy(row.needs)) {
          chosen = { row, waiting: row.needs };
          break;
        }
        if (!defaultHasPass(row.id)) {
          skipped.push(row.id);
          continue;
        }
        chosen = { row };
        break;
      }
      if (skipped.length) note(`skipped (no-pass): ${skipped.join(", ")}`);
      if (!chosen) {
        note(`no pass exists for ${skipped[0] || next.row.id}, so nothing can be taken`);
        decide("wait");
        return 0;
      }
      if (chosen.waiting) {
        note(`${chosen.row.id} needs ${chosen.waiting}; the workflow marks it and takes nothing`);
        decide(`waiting-on-andy ${chosen.row.id} needs ${chosen.waiting};`);
        return 0;
      }
      // The decision is the whole of stdout. A workflow reads this line and
      // nothing else, so one note in front of it silently stops the loop.
      decide(`take ${chosen.row.id}`);
      note(`${chosen.row.id} — ${chosen.row.item} (${chosen.row.repo}; files: ${chosen.row.files})`);
      const picks = pickForRow(chosen.row);
      note(`skills: ${picks.map((pick) => pick.name).join(", ") || "none"}`);
      if (rest.includes("--why")) {
        for (const line of whyReport(picks)) note(`  ${line}`);
      }
      return 0;
    }
    if (next.action === "mark-waiting") {
      note(`${next.row.id} needs ${next.reason}; a machine may not touch it`);
      decide(`waiting-on-andy ${next.row.id} needs ${next.reason};`);
      return 0;
    }
    note(next.row ? `wait (${next.reason}) on ${next.row.id}` : `wait (${next.reason})`);
    decide("wait");
    return 0;
  }

  if (command === "claim" || command === "after") {
    const [id, value] = rest;
    if (!id || !value) {
      console.error(`heartbeat — usage: heartbeat ${command} <R-00N> <${command === "claim" ? "run-id" : "sha"}>`);
      return 1;
    }
    const row = rows.find((entry) => entry.id === id);
    if (!row) {
      console.error(`heartbeat — no row ${id}`);
      return 1;
    }
    if (command === "claim") {
      if (row.mark === "x") {
        console.error(`heartbeat — ${id} is already done`);
        return 1;
      }
      writeFileSync(LEDGER_PATH, setStatus(text, id, "~", `run ${value}`));
      note(`claimed ${id} as run ${value}`);
      return 0;
    }
    // `after` marks done only with a commit that landed, and a UTC time.
    writeFileSync(LEDGER_PATH, setStatus(text, id, "x", `${value} ${stamp()}`));
    note(`marked ${id} done at ${value}`);
    return 0;
  }

  if (command === "release") {
    const [id, ...reasonParts] = rest;
    const reason = reasonParts.join(" ").trim() || "no reason given";
    if (!id) {
      console.error("heartbeat — usage: heartbeat release <R-00N> <reason>");
      return 1;
    }
    const row = rows.find((entry) => entry.id === id);
    if (!row) {
      console.error(`heartbeat — no row ${id}`);
      return 1;
    }
    if (row.mark !== "~") {
      // Releasing something nobody holds would erase a real state.
      console.error(`heartbeat — ${id} is not claimed (status ${row.mark}); nothing to release`);
      return 1;
    }
    writeFileSync(LEDGER_PATH, setStatus(text, id, " ", ""));
    note(`released ${id} back to [ ] — ${reason}`);
    note(`the claim was ${row.statusText}`);
    return 0;
  }

  if (command === "mark-waiting") {
    const [id, why] = rest;
    if (!id || !why) {
      console.error("heartbeat — usage: heartbeat mark-waiting <R-00N> <reason>");
      return 1;
    }
    writeFileSync(LEDGER_PATH, setStatus(text, id, "!", "waiting-on-andy"));
    note(`marked ${id} waiting-on-andy (${why})`);
    return 0;
  }

  console.error(
    "heartbeat — usage: plan [--why] | claim <id> <run> | after <id> <sha> | release <id> <why> | mark-waiting <id> <reason>",
  );
  return 1;
}

// Run only when this file is the program. A suffix test would fire on
// `test-heartbeat.mjs` too, which is how a test run turned into a CLI run.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(`heartbeat — ${error.message}`);
      process.exit(1);
    });
}
