/* ---------------------------------------------------------------------------
   Watchers — a wake that comes from nothing at all.

   `memory/watchers.jsonl`, append-only, the same shape as reminders:

     {"kind":"order","id":"w-000001","label":"tell me when the deploy lands","prompt":"report the order's last reply","spec":"101","once":false,"created":"2026-12-14T09:00:00+08:00","stopped":false}
     {"kind":"schedule","id":"w-000002","label":"morning look","prompt":"say what moved","spec":"0 8 * * *","once":true,"created":"…","stopped":false}
     {"kind":"command","id":"w-000003","label":"tests","prompt":"report a red test","spec":"npm test","once":false,"created":"…","stopped":false}
     {"kind":"app","id":"w-000004","label":"mail","prompt":"say what arrived","spec":"gmail:new-mail","once":false,"created":"…","stopped":false}
     {"kind":"silence","id":"w-000005","label":"quiet days","prompt":"check in","spec":"3","once":true,"created":"…","stopped":false}
     {"kind":"fire","id":"w-000001","slot":"order:101","detail":"…","day":"2026-12-14"}
     {"kind":"stop","id":"w-000001","day":"2026-12-14"}

   - A watcher line is never rewritten; `stopped` on disk stays `false`. What
     ended it is the `stop` line, so a cancelled watcher can never fire again.
   - A wake is a real turn: `wakeText()` gives the run the watcher's `prompt` and
     what fired. The run decides whether to text, with one convention:
     a reply of exactly `NO_REPLY` sends nothing, any other reply is sent.
   - `once` watchers stop themselves after one fire, by writing a `stop` line of
     their own. Repeating ones keep going until stopped.
   - A schedule is judged in Asia/Manila, and its slot key is the watcher id plus
     the Manila minute, so two beats in one minute are one wake.
   - An order or command wake is keyed by what ended: the order id, or the exit
     code and a short hash of the tail, so the same result written twice is one
     wake.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";

import { fromManila, manilaMinute, manilaStamp, minuteFloor, nextCronSlot } from "./reminders.js";

/** Where the watchers live, relative to the repo root. */
export const WATCHERS_PATH = "memory/watchers.jsonl";

/** The five things that can wake a run. */
export const WATCH_KINDS = ["order", "schedule", "command", "app", "silence"];

/** The one convention: exactly this reply means "nothing to say". */
export const NO_REPLY = "NO_REPLY";

/** How much of a command or an order tail a wake carries. */
export const TAIL_CAP = 2000;

/** How many lines of output a wake carries at most. */
export const TAIL_LINES = 40;

/** A command watcher is killed after five minutes. */
export const COMMAND_CAP_MS = 5 * 60000;

const MINUTE_MS = 60000;
const DAY_MS = 86400000;

/* --------------------------------------------------------------- the cuts --- */

// Half a pair is either a high surrogate at the end or a low one at the start.
const isHigh = (code) => code >= 0xd800 && code <= 0xdbff;
const isLow = (code) => code >= 0xdc00 && code <= 0xdfff;

/** The last `n` lines of a text, as one string. */
export function lastLines(text, n = TAIL_LINES) {
  const lines = String(text ?? "").split(/\r?\n/);
  return lines.slice(Math.max(0, lines.length - n)).join("\n");
}

/**
 * The tail of an output, cut to `cap` characters, unicode intact.
 *
 * The newest words are the ones worth keeping, so the cut takes from the front.
 * A cut never splits a surrogate pair: half a letter is not a letter.
 */
export function cutTail(text, cap = TAIL_CAP) {
  const flat = String(text ?? "");
  if (flat.length <= cap) return flat;
  let start = flat.length - cap;
  // A low surrogate at the cut is the second half of a letter, so the cut moves
  // one character later and keeps the pair whole.
  if (isLow(flat.charCodeAt(start))) start += 1;
  else if (isHigh(flat.charCodeAt(start - 1))) start -= 1;
  return flat.slice(start);
}

/** A short stable hash of a text, for an event key. */
export function shortHash(text) {
  let hash = 0x811c9dc5;
  const body = String(text ?? "");
  for (let i = 0; i < body.length; i += 1) {
    hash ^= body.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 8);
}

/* ------------------------------------------------------------ the journal --- */

/** One watcher line, fields in one order. */
export function renderWatcher(watcher = {}) {
  const kind = String(watcher.kind || "");
  if (!WATCH_KINDS.includes(kind)) throw new Error("watchers: a kind is order, schedule, command, app or silence");
  const record = {
    kind,
    id: String(watcher.id || ""),
    label: String(watcher.label || ""),
    prompt: String(watcher.prompt || ""),
    spec: String(watcher.spec ?? ""),
    once: Boolean(watcher.once),
    created: String(watcher.created || ""),
    stopped: false,
  };
  if (!record.id) throw new Error("watchers: a watcher needs an id");
  if (!record.prompt.trim()) throw new Error("watchers: a watcher needs a prompt");
  if (!record.spec.trim()) throw new Error("watchers: a watcher needs a spec");
  if (kind === "app" && !/^[a-z0-9_*-]+:[a-z0-9_*-]+$/i.test(record.spec.trim())) throw new Error("watchers: an app watcher's spec is app:event");
  if (kind === "silence" && !/^\d+$/.test(record.spec.trim())) throw new Error("watchers: a silence watcher's spec is whole days");
  for (const value of Object.values(record)) {
    if (typeof value === "string" && /[\r\n]/.test(value)) throw new Error("watchers: one watcher is one line");
  }
  return JSON.stringify(record);
}

const appendLine = (text, line) => {
  const body = String(text ?? "");
  const prefix = body && !body.endsWith("\n") ? `${body}\n` : body;
  return `${prefix}${line}\n`;
};

/** A field of a line, without parsing it. */
function peek(line, key) {
  const at = line.indexOf(`"${key}":"`);
  if (at < 0) return "";
  const from = at + key.length + 4;
  const to = line.indexOf('"', from);
  return to < 0 ? "" : line.slice(from, to);
}

/** The watchers in the journal, oldest first, each with what fired and the stop. */
export function watcherState(text = "") {
  const body = String(text ?? "");
  const live = new Map();
  const firedBy = new Map();
  const stopped = new Set();
  for (const line of body ? body.split("\n") : []) {
    if (!line) continue;
    if (line.startsWith('{"kind":"fire"')) {
      const id = peek(line, "id");
      if (!id) continue;
      if (!firedBy.has(id)) firedBy.set(id, []);
      firedBy.get(id).push({ slot: peek(line, "slot"), detail: peek(line, "detail"), day: peek(line, "day") });
    } else if (line.startsWith('{"kind":"stop"')) {
      stopped.add(peek(line, "id"));
    } else if (line.startsWith('{"kind":"order"') || line.startsWith('{"kind":"schedule"') || line.startsWith('{"kind":"command"') || line.startsWith('{"kind":"app"') || line.startsWith('{"kind":"silence"')) {
      const record = JSON.parse(line);
      live.set(record.id, record);
    } else {
      throw new Error("watchers: a line is not a watcher, a fire or a stop");
    }
  }
  return [...live.values()].map((record) => ({
    ...record,
    watch: record.kind,
    fired: (firedBy.get(record.id) || []).map((entry) => entry.slot),
    cancelled: stopped.has(record.id),
  }));
}

/** True when the watcher can still fire. */
export function isLiveWatch(watcher) {
  return Boolean(watcher) && !watcher.cancelled;
}

/* ------------------------------------------------------------- the keys --- */

/**
 * The key of one fire, so a second write of the same event is nothing.
 *
 * An order arrives once, by its id. A command arrives with an exit code and a
 * tail, so the key is that pair, hashed short. A schedule arrives at a minute.
 */
export function eventKey(watcher, event = {}) {
  if (watcher.watch === "order") return `order:${String(event.orderId || "")}`;
  if (watcher.watch === "command") return `cmd:${Number(event.exitCode ?? 0)}:${shortHash(cutTail(event.tail, TAIL_CAP))}`;
  if (watcher.watch === "app") return `app:${String(event.app || "")}:${String(event.event || "")}:${String(event.eventId || "")}`;
  if (watcher.watch === "silence") return `silence:${String(event.lastDay || "")}:${String(watcher.spec || "")}`;
  return manilaMinute(Number(event.at ?? Date.now()));
}

/* ------------------------------------------------------------ the journal --- */

/** Add a watcher: one line, and its id. */
export function addWatcher(text, { kind, spec, prompt, label = "", once = false, now = Date.now() } = {}) {
  const body = String(text ?? "");
  const top = watcherState(body).reduce((max, entry) => Math.max(max, Number(String(entry.id).replace(/\D/g, "")) || 0), 0);
  const id = `w-${String(top + 1).padStart(6, "0")}`;
  const line = renderWatcher({ kind, id, label: label || String(prompt || "").slice(0, 60), prompt, spec, once, created: manilaStamp(now) });
  return { text: appendLine(body, line), id };
}

/** Stop a watcher: one line. The watcher line stays, so the file keeps both. */
export function stopWatcher(text, id, now = Date.now()) {
  const body = String(text ?? "");
  const watcher = watcherState(body).find((entry) => entry.id === id);
  if (!watcher) return { text: body, created: false, reason: "no such watcher" };
  if (watcher.cancelled) return { text: body, created: false, reason: "already stopped" };
  return { text: appendLine(body, JSON.stringify({ kind: "stop", id, day: manilaMinute(now).slice(0, 10) })), created: true, reason: "stopped" };
}

/* ------------------------------------------------------------- the fires --- */

/**
 * The schedules due at `now`: each with its slot key.
 *
 * Read by prefix, like the reminders: a watcher that cannot be due is not
 * parsed. The slot is the Manila minute the schedule names.
 */
export function dueScheduleWatches(text, now = Date.now(), { cap = 12, lookBackDays = 1 } = {}) {
  const body = String(text ?? "");
  if (!body) return [];
  const nowMinute = manilaMinute(now);
  const fired = new Set();
  const stopped = new Set();
  const rows = [];
  for (const line of body.split("\n")) {
    if (!line) continue;
    if (line.startsWith('{"kind":"fire"')) {
      const id = peek(line, "id");
      if (id) fired.add(`${id}|${peek(line, "slot")}`);
    } else if (line.startsWith('{"kind":"stop"')) {
      stopped.add(peek(line, "id"));
    } else if (line.startsWith('{"kind":"schedule"')) {
      rows.push(line);
    }
  }
  const due = [];
  for (const line of rows) {
    const id = peek(line, "id");
    if (!id || stopped.has(id)) continue;
    const record = JSON.parse(line);
    const from = Math.max(minuteFloor(Date.parse(record.created) || 0), minuteFloor(now) - lookBackDays * DAY_MS);
    let at = nextCronSlot(record.spec, from);
    let taken = 0;
    while (at && at <= now && taken < cap) {
      const slot = manilaMinute(at);
      if (!fired.has(`${id}|${slot}`)) {
        due.push({ id, watcher: record, slot, at, now: nowMinute });
        taken += 1;
      }
      at = nextCronSlot(record.spec, at + MINUTE_MS);
    }
  }
  return due.sort((a, b) => a.at - b.at);
}

/**
 * The watchers an end wakes: an order by its id, a command by its result.
 *
 * Called by the beat, and by the order finish path, so an order watcher fires
 * the moment its order ends rather than on the next beat.
 */
export function finishedWatches(text, { orderId = "", exitCode = 0, tail = "", now = Date.now() } = {}) {
  const body = String(text ?? "");
  if (!body) return [];
  const fired = new Set();
  const stopped = new Set();
  const rows = [];
  for (const line of body.split("\n")) {
    if (!line) continue;
    if (line.startsWith('{"kind":"fire"')) {
      const id = peek(line, "id");
      if (id) fired.add(`${id}|${peek(line, "slot")}`);
    } else if (line.startsWith('{"kind":"stop"')) {
      stopped.add(peek(line, "id"));
    } else if (line.startsWith('{"kind":"order"') || line.startsWith('{"kind":"command"')) {
      rows.push(line);
    }
  }
  const wakes = [];
  for (const line of rows) {
    const id = peek(line, "id");
    if (!id || stopped.has(id)) continue;
    const record = JSON.parse(line);
    const isOrder = line.startsWith('{"kind":"order"');
    if (isOrder && String(record.spec) !== String(orderId)) continue;
    const key = isOrder ? `order:${orderId}` : `cmd:${Number(exitCode)}:${shortHash(cutTail(tail, TAIL_CAP))}`;
    if (fired.has(`${id}|${key}`)) continue;
    wakes.push({ id, watcher: record, slot: key, at: now, event: { orderId, exitCode, tail } });
  }
  return wakes;
}

function watchSpecMatches(spec, app, event) {
  const [wantApp, wantEvent] = String(spec || "").toLowerCase().split(":");
  const a = String(app || "").toLowerCase();
  const e = String(event || "").toLowerCase();
  return (wantApp === "*" || wantApp === a) && (wantEvent === "*" || wantEvent === e);
}

/**
 * Connected-app event watchers: an app event (`gmail:new-mail`, `github:push`,
 * …) wakes every live watcher whose spec matches, once per event id.
 */
export function appEventWatches(text, { app = "", event = "", eventId = "", id = "", detail = "", now = Date.now() } = {}) {
  const a = String(app || "").trim();
  const e = String(event || "").trim();
  if (!a || !e) return [];
  const idKey = String(eventId || id || shortHash(detail || `${a}:${e}`));
  const slot = `app:${a}:${e}:${idKey}`;
  const wakes = [];
  for (const watcher of watcherState(String(text ?? ""))) {
    if (watcher.watch !== "app" || watcher.cancelled) continue;
    if (!watchSpecMatches(watcher.spec, a, e)) continue;
    if (watcher.fired.includes(slot)) continue;
    wakes.push({ id: watcher.id, watcher, slot, at: now, event: { app: a, event: e, eventId: idKey, detail: String(detail ?? "") } });
  }
  return wakes;
}

/**
 * Follow-up after days of silence: `lastActivityAt` is the last message's
 * instant and the spec is whole days. One wake per silent stretch: the slot
 * carries the last active Manila day and the watcher's own days.
 */
export function silenceWatches(text, { lastActivityAt = 0, now = Date.now() } = {}) {
  const last = Number(lastActivityAt);
  if (!Number.isFinite(last) || last <= 0) return [];
  const quiet = now - last;
  const lastDay = manilaMinute(last).slice(0, 10);
  const wakes = [];
  for (const watcher of watcherState(String(text ?? ""))) {
    if (watcher.watch !== "silence" || watcher.cancelled) continue;
    const days = Number(watcher.spec);
    if (!Number.isFinite(days) || days < 1) continue;
    if (quiet < days * DAY_MS) continue;
    const slot = `silence:${lastDay}:${days}`;
    if (watcher.fired.includes(slot)) continue;
    wakes.push({
      id: watcher.id,
      watcher,
      slot,
      at: now,
      event: { silence: true, lastActivityAt: last, lastDay, days, quietDays: Math.floor(quiet / DAY_MS) },
    });
  }
  return wakes;
}

/** The instant of the last turn in a thread journal, or 0 when there is none. */
export function lastTurnAt(journalText = "") {
  let day = "";
  for (const line of String(journalText ?? "").split("\n")) {
    if (!line.startsWith('{"kind":"turn"')) continue;
    const found = /"day":"(\d{4}-\d{2}-\d{2})"/.exec(line);
    if (found) day = found[1];
  }
  if (!day) return 0;
  const [year, month, date] = day.split("-").map(Number);
  // End of that Manila day, so a whole quiet day is counted after it.
  return fromManila(year, month, date, 23, 59, 59);
}

/** Append one fire, and a stop when the watcher is `once`. */export function markWatched(text, wake, now = Date.now()) {
  const body = String(text ?? "");
  const watcher = wake.watcher || {};
  const slot = String(wake.slot || "");
  const detail = String(wake.detail ?? "");
  const fire = JSON.stringify({ kind: "fire", id: watcher.id || wake.id, slot, detail, day: manilaMinute(now).slice(0, 10) });
  let out = appendLine(body, fire);
  let stopped = false;
  // A `once` watcher writes its own stop line: one fire, then nothing.
  if (watcher.once) {
    out = appendLine(out, JSON.stringify({ kind: "stop", id: watcher.id || wake.id, day: manilaMinute(now).slice(0, 10) }));
    stopped = true;
  }
  return { text: out, stopped };
}

/* ---------------------------------------------------------------- the wake --- */

/** What a wake carries: the watcher's prompt, then what fired. */
export function wakeText(watcher, wake = {}) {
  const lines = [String(watcher.prompt || "").trim() || "Say what happened."];
  if (wake.event && wake.event.app) {
    const { app, event, eventId, detail } = wake.event;
    lines.push("", `What fired: app event ${app}:${event}${eventId ? ` (${eventId})` : ""}.`);
    if (detail) lines.push("Detail:", cutTail(String(detail), TAIL_CAP));
  } else if (wake.event && wake.event.silence) {
    const { lastDay, days, quietDays } = wake.event;
    lines.push("", `What fired: no message for ${days} day${Number(days) === 1 ? "" : "s"} (${quietDays} quiet day${quietDays === 1 ? "" : "s"} since ${lastDay} Manila).`);
  } else if (wake.event && Object.prototype.hasOwnProperty.call(wake.event, "orderId") && wake.event.orderId) {
    const { orderId, exitCode, tail } = wake.event;
    lines.push("", `What fired: order ${orderId} ended with exit code ${exitCode}.`);
    const cut = cutTail(lastLines(tail, TAIL_LINES), TAIL_CAP);
    if (cut.trim()) lines.push("Last lines:", cut);
  } else if (wake.event && Object.prototype.hasOwnProperty.call(wake.event, "exitCode")) {
    const { exitCode, tail } = wake.event;
    lines.push("", `What fired: the command ended with exit code ${exitCode}.`);
    const cut = cutTail(lastLines(tail, TAIL_LINES), TAIL_CAP);
    if (cut.trim()) lines.push("Last lines:", cut);
  } else {
    lines.push("", `What fired: the schedule's slot ${wake.slot} in Manila.`);
  }
  lines.push("", `If there is nothing worth saying, reply exactly ${NO_REPLY} and I will stay quiet.`);
  return lines.join("\n");
}

/** The one convention: exactly `NO_REPLY` is nothing to say. */
export function shouldSpeak(reply) {
  return String(reply ?? "").trim() !== NO_REPLY;
}

/* --------------------------------------------------------------- the check --- */

/** Every problem with the journal, or none. `--check` is this function. */
export function checkWatches(text = "") {
  const problems = [];
  const lines = String(text ?? "").split("\n");
  const ids = new Set();
  const stoppedAt = new Map();
  const fires = new Set();
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    if (!line) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      problems.push(`line ${at + 1} is not JSON`);
      continue;
    }
    if (WATCH_KINDS.includes(record.kind)) {
      if (!record.id || !record.prompt || !record.spec) problems.push(`line ${at + 1} is missing a field`);
      if (ids.has(record.id)) problems.push(`line ${at + 1} repeats id ${record.id}`);
      ids.add(record.id);
      continue;
    }
    if (record.kind === "stop") {
      if (!ids.has(record.id)) problems.push(`line ${at + 1} stops a watcher that has no line`);
      if (!stoppedAt.has(record.id)) stoppedAt.set(record.id, at);
      continue;
    }
    if (record.kind === "fire") {
      // Every fire names a watcher with a line, and no fire comes after its stop.
      if (!ids.has(record.id)) problems.push(`line ${at + 1} fires a watcher that has no line`);
      const stop = stoppedAt.get(record.id);
      if (stop !== undefined && at > stop) problems.push(`line ${at + 1} fires after ${record.id} was stopped`);
      const key = `${record.id}|${record.slot}`;
      if (fires.has(key)) problems.push(`line ${at + 1} fires ${key} twice`);
      fires.add(key);
      continue;
    }
    problems.push(`line ${at + 1} has no known kind`);
  }
  return problems;
}

/** A watcher as one line of a list. */
export function describeWatcher(watcher) {
  const state = watcher.cancelled ? "stopped" : watcher.once ? "once" : "repeating";
  const fires = watcher.fired.length;
  return `${watcher.id} · ${watcher.watch} · ${watcher.spec} · ${state} · ${fires} fire(s) · ${watcher.prompt}`;
}

/* ------------------------------------------------------------- the command --- */

/**
 * Run a watcher's command, once, with a five-minute cap.
 *
 * The result is written by the same process that started the command, so a wake
 * is never half-written: either the child ends (with its code and tail) or the
 * cap kills it and the code is 124. A command that outlives the beat is killed
 * by the cap, not left running behind a fire line.
 */
export function runCommand(spec, { cap = COMMAND_CAP_MS, cwd = process.cwd() } = {}) {
  const started = Date.now();
  const result = spawnSync(String(spec), { shell: true, cwd, encoding: "utf8", timeout: cap, maxBuffer: 8 * 1024 * 1024 });
  const timedOut = result.error && result.error.code === "ETIMEDOUT";
  const output = `${result.stdout || ""}${result.stderr || ""}`;
  return {
    exitCode: timedOut ? 124 : Number.isFinite(result.status) ? result.status : 1,
    tail: cutTail(lastLines(output, TAIL_LINES), TAIL_CAP),
    ms: Date.now() - started,
    timedOut: Boolean(timedOut),
  };
}
