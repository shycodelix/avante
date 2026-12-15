/* ---------------------------------------------------------------------------
   Follow-ups — a nudge for work left unfinished.

   `memory/followups.jsonl`, append-only, one line per event:

     {"kind":"seen","key":"task:t1","title":"give the worker a coding step","next":"dispatch one order","day":"2026-12-14"}
     {"kind":"close","key":"task:t1","day":"2026-12-16"}
     {"kind":"fire","key":"task:t1","slot":"followup:task:t1:2026-12-14","title":"…","day":"2026-12-16"}

   - A key is `task:<id>` or `order:<id>` from `status.json` (`openWorkFromStatus`).
   - A key starts its cycle the first Manila day it is seen open; after `days`
     days still open it earns exactly one follow-up for that cycle, then stops
     nagging until it is closed and reopened.
   - A closed key gets a `close` line and never fires. A reopened key starts a
     new cycle with a new first day.
   - One line is one event, never rewritten. The text is scrubbed of
     token-shaped strings before it is recorded.

   Pure: no filesystem, no network. The heartbeat and `ava-remind.mjs` own the
   file and the send.
   --------------------------------------------------------------------------- */

import { appendLine, oneLine } from "./store.js";
import { redactText } from "./apps.js";
import { manilaFields } from "./reminders.js";

export const FOLLOWUPS_PATH = "memory/followups.jsonl";
export const KINDS = Object.freeze(["seen", "close", "fire"]);
export const DEFAULT_DAYS = 2;
const DAY_MS = 86400000;

/** The Manila calendar day of an instant: `YYYY-MM-DD`. */
export function manilaDay(instant = Date.now()) {
  const f = manilaFields(instant);
  return `${f.year}-${String(f.month).padStart(2, "0")}-${String(f.day).padStart(2, "0")}`;
}

/** Whole Manila calendar days from `fromDay` to `toDay`. */
export function daysBetween(fromDay, toDay) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fromDay || ""));
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(toDay || ""));
  if (!a || !b) return 0;
  const start = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const end = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.max(0, Math.round((end - start) / DAY_MS));
}

/** Open tasks and orders from a status.json-shaped object. */
export function openWorkFromStatus(status = {}) {
  const out = [];
  const clean = (value) => oneLine(redactText(String(value ?? "")), "follow-up text").trim();
  for (const task of Array.isArray(status.tasks) ? status.tasks : []) {
    if (!task || ["done", "closed", "cancelled"].includes(String(task.state || "").toLowerCase())) continue;
    const title = clean(task.title || task.id);
    if (!title) continue;
    const key = `task:${clean(task.id || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))}`;
    out.push({ key, title, next: clean(task.next || "") });
  }
  for (const order of Array.isArray(status.orders) ? status.orders : []) {
    if (!order || ["done", "closed", "cancelled"].includes(String(order.state || "").toLowerCase())) continue;
    const title = clean(order.title || order.id);
    if (!title) continue;
    out.push({ key: `order:${clean(order.id || title)}`, title, next: clean(order.next || "") });
  }
  return out;
}

/** Replay the journal into one state per key. */
export function followupState(text = "") {
  const map = new Map();
  for (const line of String(text ?? "").split("\n")) {
    if (!line) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      throw new Error("followups: a line is not JSON");
    }
    if (!KINDS.includes(record.kind)) throw new Error("followups: a line has no known kind");
    const key = String(record.key || "");
    if (!key) throw new Error("followups: a line has no key");
    if (record.kind === "seen") {
      const previous = map.get(key);
      if (previous && previous.live) {
        previous.title = String(record.title ?? previous.title);
        previous.next = String(record.next ?? previous.next);
      } else {
        map.set(key, {
          key,
          title: String(record.title ?? ""),
          next: String(record.next ?? ""),
          cycleDay: String(record.day || ""),
          live: true,
          fired: false,
          firedSlot: "",
        });
      }
    } else if (record.kind === "close") {
      const entry = map.get(key);
      if (entry) entry.live = false;
      else map.set(key, { key, title: "", next: "", cycleDay: "", live: false, fired: false, firedSlot: "" });
    } else if (record.kind === "fire") {
      const entry = map.get(key);
      if (entry && entry.live) {
        entry.fired = true;
        entry.firedSlot = String(record.slot || "");
      }
    }
  }
  return map;
}

/** The one line a wake carries. */
export function followupText(item = {}) {
  const title = String(item.title || item.key || "unfinished work");
  const next = String(item.next || "").trim();
  return `Follow-up on work left unfinished: ${title} (open since ${item.firstDay}, ${item.days} days).${next ? ` Next: ${next}.` : ""}`;
}

/**
 * Work through the journal once: record newly open work, close keys no longer
 * open, and return the keys that have been open `days` days with one follow-up
 * each. With `commit: false`, fire lines are left to the caller (so a send that
 * fails is retried on the next beat).
 */
export function dueFollowups(text = "", { work = [], now = Date.now(), days = DEFAULT_DAYS, commit = true, chat = "main" } = {}) {
  const body = String(text ?? "");
  const state = followupState(body);
  const today = manilaDay(now);
  const threshold = Math.max(1, Math.trunc(Number(days) || DEFAULT_DAYS));
  let out = body;
  const clean = (value) => oneLine(redactText(String(value ?? "")), "follow-up text").trim();
  const wanted = new Map();
  for (const item of Array.isArray(work) ? work : []) {
    const key = clean(item?.key);
    const title = clean(item?.title || key);
    if (!key || !title) continue;
    wanted.set(key, { key, title, next: clean(item?.next || "") });
  }

  for (const entry of [...state.values()]) {
    if (entry.live && !wanted.has(entry.key)) {
      out = appendLine(out, JSON.stringify({ kind: "close", key: entry.key, day: today }));
      entry.live = false;
    }
  }

  for (const item of wanted.values()) {
    let entry = state.get(item.key);
    if (!entry || !entry.live) {
      out = appendLine(out, JSON.stringify({ kind: "seen", key: item.key, title: item.title, next: item.next, day: today }));
      entry = { key: item.key, title: item.title, next: item.next, cycleDay: today, live: true, fired: false, firedSlot: "" };
      state.set(item.key, entry);
    } else if (entry.title !== item.title || entry.next !== item.next) {
      out = appendLine(out, JSON.stringify({ kind: "seen", key: item.key, title: item.title, next: item.next, day: today }));
      entry.title = item.title;
      entry.next = item.next;
    }
  }

  const due = [];
  for (const item of wanted.values()) {
    const entry = state.get(item.key);
    if (!entry || !entry.live) continue;
    const age = daysBetween(entry.cycleDay, today);
    if (age < threshold || entry.fired) continue;
    const slot = `followup:${item.key}:${entry.cycleDay}`;
    const record = { key: item.key, title: entry.title, next: entry.next, days: age, firstDay: entry.cycleDay, slot, chat };
    record.text = followupText(record);
    due.push(record);
    if (commit) {
      out = appendLine(out, JSON.stringify({ kind: "fire", key: item.key, slot, title: entry.title, day: today }));
      entry.fired = true;
      entry.firedSlot = slot;
    }
  }
  return { text: out, due, changed: out !== body };
}

/** Append the fire line after a successful send. Idempotent per slot. */
export function markFollowupFired(text, item, now = Date.now()) {
  const body = String(text ?? "");
  const slot = String(item?.slot || "");
  if (!slot) return { text: body, created: false, reason: "no slot" };
  if (body.includes(`"slot":${JSON.stringify(slot)}`)) return { text: body, created: false, reason: "already fired" };
  const line = JSON.stringify({ kind: "fire", key: String(item.key || ""), slot, title: String(item.title || ""), day: manilaDay(now) });
  return { text: appendLine(body, line), created: true, reason: "fired" };
}

/** Every problem with the journal, or none. `--check` is this. */
export function checkFollowups(text = "") {
  const problems = [];
  const lines = String(text ?? "").split("\n");
  const seen = new Set();
  const live = new Map();
  const fires = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      problems.push(`line ${i + 1} is not JSON`);
      continue;
    }
    if (!KINDS.includes(record.kind)) {
      problems.push(`line ${i + 1} has no known kind`);
      continue;
    }
    if (!record.key) {
      problems.push(`line ${i + 1} has no key`);
      continue;
    }
    if (record.kind === "seen") {
      if (!record.title) problems.push(`line ${i + 1} is missing a title`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(record.day || ""))) problems.push(`line ${i + 1} has no Manila day`);
      seen.add(record.key);
      live.set(record.key, true);
      continue;
    }
    if (record.kind === "close") {
      if (!seen.has(record.key)) problems.push(`line ${i + 1} closes a key that was never seen`);
      live.set(record.key, false);
      continue;
    }
    if (!seen.has(record.key)) problems.push(`line ${i + 1} fires a key that was never seen`);
    else if (!live.get(record.key)) problems.push(`line ${i + 1} fires ${record.key} after it was closed`);
    if (!String(record.slot || "").startsWith(`followup:${record.key}:`)) problems.push(`line ${i + 1} has a slot that does not name its key`);
    if (fires.has(record.slot)) problems.push(`line ${i + 1} fires ${record.slot} twice`);
    fires.add(record.slot);
  }
  return problems;
}
