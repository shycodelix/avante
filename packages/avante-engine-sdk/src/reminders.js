/* ---------------------------------------------------------------------------
   Reminders that fire on his clock.

   `memory/reminders.jsonl`, append-only, one line per thing that happened:

     {"kind":"remind","id":"r-000001","chat":"main","text":"call mum","when":"2026-12-14T15:00:00+08:00","repeat":"none","created":"2026-12-14T09:00:00+08:00","fired":[]}
     {"kind":"fire","id":"r-000001","slot":"2026-12-14T15:00+08:00","day":"2026-12-14"}
     {"kind":"cancel","id":"r-000001","day":"2026-12-14"}
     {"kind":"edit","id":"r-000001","text":"call dad","when":"2026-12-14T16:00:00+08:00","day":"2026-12-14"}

   - A reminder line is never rewritten, so `fired` is always `[]` on disk. What
     was sent is the `fire` lines below it, one per slot, which is why a second
     fire of the same slot writes nothing: the slot key is already there.
   - A cancel is a line too, so the file keeps what was asked and what was
     stopped.
   - An edit is a line too: it keeps the original reminder and previous edits,
     and the latest field value wins.
   - Every time is Manila. `2026-12-14 15:00` is 15:00 in Asia/Manila, never
     15:00 UTC, and the answer does not move when the machine's `TZ` does:
     the wall clock is computed from the instant, not from the machine.
   - A repeat is the same five-field cron the jobs use, matched against the
     Manila wall clock.
   --------------------------------------------------------------------------- */

import { cronFieldMatches, cronValid } from "./ai-cli.js";
import fecha from "./fecha.js";
import { parseDuration } from "./parse-duration.js";
import { createBoundedCache } from "./quick-lru.js";

/** Where the reminders live, relative to the repo root. */
export const REMINDERS_PATH = "memory/reminders.jsonl";

/** The lifecycle states a reminder list can filter by. */
export const REMINDER_STATUSES = Object.freeze(["active", "snoozed", "done", "cancelled"]);

/** Manila, for a name in a message. The offset is fixed: no daylight saving. */
export const MANILA = "Asia/Manila";
export const MANILA_OFFSET_MINUTES = 8 * 60;
const OFFSET_MS = MANILA_OFFSET_MINUTES * 60000;
const MINUTE_MS = 60000;
const DAY_MS = 86400000;

/** The cron ranges, in field order: minute, hour, day, month, weekday. */
const RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];

/** A repeat must be five cron fields and each field must name a real value. */
function checkRepeat(value) {
  const text = String(value ?? "").trim();
  if (!/^\S+(?:\s+\S+){4}$/.test(text)) throw new Error("reminders: a repeat is five cron fields");
  if (!cronValid(text)) throw new Error("reminders: a repeat must name a real minute");
}

/* --------------------------------------------------------- Manila time --- */

/** The Manila wall clock of an instant, read off a shifted epoch. */
export function manilaFields(instant) {
  const d = new Date(Number(instant) + OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  };
}

/** A shifted instant whose local fields are the Manila wall clock. */
function manilaWall(instant) {
  const d = new Date(Number(instant) + OFFSET_MS);
  for (const [local, utc] of [["getFullYear", "getUTCFullYear"], ["getMonth", "getUTCMonth"], ["getDate", "getUTCDate"], ["getHours", "getUTCHours"], ["getMinutes", "getUTCMinutes"], ["getSeconds", "getUTCSeconds"]]) d[local] = d[utc].bind(d);
  return d;
}

/** An instant as `2026-12-14T15:00:00+08:00`. */
export function manilaStamp(instant) {
  return `${fecha.format(manilaWall(instant), "YYYY-MM-DDTHH:mm:ss")}+08:00`;
}

/** The slot key of an instant: its Manila minute, to the minute. */
export function manilaMinute(instant) {
  return `${fecha.format(manilaWall(instant), "YYYY-MM-DDTHH:mm")}+08:00`;
}

/** The instant of a Manila wall clock. Never the machine's zone. */
export function fromManila(year, month, day, hour = 0, minute = 0, second = 0) {
  return Date.UTC(year, month - 1, day, hour, minute, second) - OFFSET_MS;
}

/** The Manila minute an instant sits in, as an instant. */
export function minuteFloor(instant) {
  return Math.floor(instant / MINUTE_MS) * MINUTE_MS;
}

const CLOCK = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i;
const RELATIVE = /^(?:in|after)\s+(.+)$/i;
const WEEKDAYS = new Map([
  ["sun", 0], ["sunday", 0], ["mon", 1], ["monday", 1], ["tue", 2], ["tues", 2], ["tuesday", 2],
  ["wed", 3], ["wednesday", 3], ["thu", 4], ["thur", 4], ["thurs", 4], ["thursday", 4],
  ["fri", 5], ["friday", 5], ["sat", 6], ["saturday", 6],
]);
const NAMED_DAY = /^(tomorrow|(?:next\s+)?([a-z]+))(?:\s+(.+))?$/i;
const MONTHS = new Map([
  ["jan", 1], ["january", 1], ["feb", 2], ["february", 2], ["mar", 3], ["march", 3],
  ["apr", 4], ["april", 4], ["may", 5], ["jun", 6], ["june", 6], ["jul", 7], ["july", 7],
  ["aug", 8], ["august", 8], ["sep", 9], ["september", 9], ["oct", 10], ["october", 10],
  ["nov", 11], ["november", 11], ["dec", 12], ["december", 12],
]);
const MONTH_DATE = /^(?:([a-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?|(\d{1,2})\s+([a-z]+)(?:,?\s+(\d{4}))?)(?:\s+(.+))?$/i;

function clockParts(clock) {
  let hour = Number(clock[1]);
  const minute = Number(clock[2] || 0);
  const half = (clock[3] || "").toLowerCase();
  if (minute > 59 || hour > 23) return null;
  if (half) {
    if (hour > 12) return null;
    hour = (hour % 12) + (half === "pm" ? 12 : 0);
  }
  return { hour, minute };
}

function namedDayParts(text) {
  const match = NAMED_DAY.exec(text);
  if (!match) return null;
  const head = match[1].toLowerCase();
  const weekday = head === "tomorrow" ? null : WEEKDAYS.get((match[2] || head).toLowerCase());
  if (head !== "tomorrow" && weekday === undefined) return null;
  return { tomorrow: head === "tomorrow", weekday, rest: match[3] };
}

function isBareNamedDay(text) {
  const named = namedDayParts(String(text ?? "").trim().replace(/\s+/g, " "));
  return Boolean(named && !named.rest);
}

function looksLikeClockToken(token) {
  return /[\d:]/.test(token) || /\b(?:am|pm)\b/i.test(token);
}

/** The longest leading words that parse as a Manila time, and the remaining text. */
export function splitReminderTime(words, { now = Date.now(), max = 3 } = {}) {
  const parts = Array.isArray(words) ? words : [];
  for (let take = Math.min(parts.length - 1, max); take >= 1; take -= 1) {
    const phrase = parts.slice(0, take).join(" ");
    if (!phrase.trim()) continue;
    const at = parseManila(phrase, now);
    if (at) return { at, time: phrase, text: parts.slice(take).join(" ") };
    if (take > 1) {
      const prefix = parts.slice(0, take - 1).join(" ");
      if (isBareNamedDay(prefix) && looksLikeClockToken(parts[take - 1])) return null;
    }
  }
  return null;
}

/** A named Manila day (tomorrow or a weekday) as an instant, or null when not a named day. */
function parseNamedDay(text, now) {
  const named = namedDayParts(text);
  if (!named) return null;
  let hour = 9;
  let minute = 0;
  if (named.rest) {
    const clock = CLOCK.exec(named.rest);
    const parts = clock && clockParts(clock);
    if (!parts) return 0;
    ({ hour, minute } = parts);
  }
  const here = manilaFields(now);
  const instant = fromManila(here.year, here.month, here.day, hour, minute);
  if (named.tomorrow) return instant + DAY_MS;
  if (named.weekday === here.weekday && instant > now) return instant;
  let delta = (named.weekday - here.weekday + 7) % 7;
  if (delta === 0) delta = 7;
  return instant + delta * DAY_MS;
}

/** A month-name date as a Manila instant; null when the text is not one, 0 when impossible. */
function parseMonthDate(text, now) {
  const match = MONTH_DATE.exec(text);
  if (!match) return null;
  const month = MONTHS.get((match[1] || match[5] || "").toLowerCase());
  if (!month) return null;
  const day = Number(match[2] || match[4]);
  const yearText = match[3] || match[6];
  let hour = 9;
  let minute = 0;
  if (match[7] !== undefined) {
    const clock = CLOCK.exec(match[7]);
    const parts = clock && clockParts(clock);
    if (!parts) return 0;
    ({ hour, minute } = parts);
  }
  const year = yearText ? Number(yearText) : manilaFields(now).year;
  if (!validWallClock(year, month, day, hour, minute)) return 0;
  let instant = fromManila(year, month, day, hour, minute);
  if (!yearText && instant <= now) {
    if (!validWallClock(year + 1, month, day, hour, minute)) return 0;
    instant = fromManila(year + 1, month, day, hour, minute);
  }
  return instant;
}

/** True when every word is a number, a known duration unit, or `and`. */
function validRelative(raw) {
  const parts = raw.split(/[\s,]+/).filter(Boolean);
  if (!parts.length) return false;
  for (const part of parts) {
    if (/^and$/i.test(part) || /^\d+(?:\.\d+)?$/.test(part)) continue;
    if (/\d/.test(part)) {
      if (!(parseDuration(part) > 0)) return false;
    } else if (!(parseDuration(`1 ${part}`) > 0)) {
      return false;
    }
  }
  return true;
}

/** A relative duration as Manila now plus that duration, or 0. */
function parseRelative(text, now) {
  const raw = (RELATIVE.exec(text)?.[1] ?? text).trim();
  if (!raw || raw.length > 100 || CLOCK.test(raw) || /\b(?:am|pm)\b/i.test(raw)) return 0;
  if (!/\d/.test(raw) || !/\p{L}/u.test(raw) || !validRelative(raw)) return 0;
  const ms = parseDuration(raw);
  if (ms === null || ms <= 0) return 0;
  return Math.round(now + ms);
}

/** True only when the written wall clock names a real calendar instant. */
function validWallClock(year, month, day, hour = 0, minute = 0, second = 0) {
  if (![year, month, day, hour, minute, second].every(Number.isInteger)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return false;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function utcWallClock(year, month, day, hour, minute, second) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getTime();
}

/**
 * Read a time the way he says it, as a Manila instant.
 *
 *   `2026-12-14 15:00`   that Manila wall clock
 *   `2026-12-14T15:00`   the same
 *   `15:00` / `8:00pm`   the next time that clock shows it, Manila
 *   `…+08:00` / `…Z`     an explicit offset is honoured as written
 *   `in 2 hours`         now plus that duration, Manila
 *   `2h 30m`             the same, without the word `in`
 *   `tomorrow 9am`       the next Manila day at 09:00 when no clock is given
 *   `friday 8:00pm`      the next matching Manila weekday after now
 *   `Dec 31 9am`         that month-name day, this year or next, Manila
 *   `31 Dec 09:30`       the same, day-first; no clock means 09:00 Manila
 *   `December 31 2026`   an explicit year with no clock means 09:00 Manila
 *
 * Returns 0 when the text is not a time or names an impossible date.
 */
export function parseManila(input, now = Date.now()) {
  const text = String(input ?? "").trim().replace(/\s+/g, " ");
  if (!text) return 0;
  const explicit = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?$/.exec(text);
  if (explicit) {
    const [, y, mo, d, h, mi, s, zone] = explicit;
    const parts = [Number(y), Number(mo), Number(d), Number(h), Number(mi), Number(s || 0)];
    if (!validWallClock(...parts)) return 0;
    if (zone) {
      if (zone === "Z") return utcWallClock(...parts);
      const [hours, minutes] = zone.slice(1).split(":").map(Number);
      const sign = zone[0] === "-" ? -1 : 1;
      if (hours > 23 || minutes > 59) return 0;
      // An offset written out is honoured as written, so +08:00 means Manila.
      if (zone === "+08:00") return fromManila(...parts);
      return utcWallClock(...parts) - sign * (hours * 60 + minutes) * MINUTE_MS;
    }
    return fromManila(...parts);
  }
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (day) {
    const parts = [Number(day[1]), Number(day[2]), Number(day[3]), 9, 0, 0];
    if (!validWallClock(...parts)) return 0;
    return fromManila(...parts);
  }
  const monthDate = parseMonthDate(text, now);
  if (monthDate !== null) return monthDate;
  const named = parseNamedDay(text, now);
  if (named !== null) return named;
  const clock = CLOCK.exec(text);
  if (!clock) return parseRelative(text, now);
  const parts = clockParts(clock);
  if (!parts) return 0;
  // The next time that clock shows it: strictly after now, so "at 3pm" said at
  // 3pm sharp is tomorrow, not a fire in the past.
  const here = manilaFields(now);
  let instant = fromManila(here.year, here.month, here.day, parts.hour, parts.minute);
  if (instant <= now) instant += DAY_MS;
  return instant;
}

/* ------------------------------------------------------------ the cron --- */

/**
 * A cron line as five sets of values, built once.
 *
 * A repeat is matched a minute at a time, and a minute at a time over a day is
 * 1 440 matches: parsing the fields with a regular expression on each one is what
 * made a 10 000-watcher beat crawl. The line is parsed once, then it is a lookup.
 */
const CRON_SETS = createBoundedCache(500);

export function cronSets(expression) {
  const key = String(expression || "").trim().replace(/\s+/g, " ");
  if (CRON_SETS.has(key)) return CRON_SETS.get(key);
  const fields = key.split(" ");
  let sets = null;
  if (fields.length === 5) {
    sets = fields.map((field, index) => {
      const [min, max] = RANGES[index];
      const values = new Set();
      for (let value = min; value <= max; value += 1) if (cronFieldMatches(field, value, [min, max])) values.add(value);
      return values;
    });
    if (sets.some((set) => set.size === 0)) sets = null;
  }
  CRON_SETS.set(key, sets);
  return sets;
}

/** True when a five-field cron line names this Manila minute. */
export function cronMatchesManila(expression, instant) {
  const sets = cronSets(expression);
  if (!sets) return false;
  const f = manilaFields(instant);
  return sets[0].has(f.minute) && sets[1].has(f.hour) && sets[2].has(f.day) && sets[3].has(f.month) && sets[4].has(f.weekday);
}

/** The first Manila minute a cron line names at or after `instant`. */
export function nextCronSlot(expression, instant, limitDays = 400) {
  const sets = cronSets(expression);
  if (!sets) return 0;
  let at = minuteFloor(instant);
  const end = at + limitDays * DAY_MS;
  while (at <= end) {
    const f = manilaFields(at);
    const dayMatches = sets[2].has(f.day) && sets[3].has(f.month) && sets[4].has(f.weekday);
    // A day the line does not name is skipped whole, an hour it does not name is
    // skipped whole: only the minutes inside a named hour are looked at one by one.
    if (!dayMatches) {
      at += DAY_MS - ((at + OFFSET_MS) % DAY_MS);
      continue;
    }
    if (!sets[1].has(f.hour)) {
      let nextHour = -1;
      for (let hour = f.hour + 1; hour < 24; hour += 1) {
        if (sets[1].has(hour)) {
          nextHour = hour;
          break;
        }
      }
      at += ((nextHour === -1 ? 24 : nextHour) - f.hour) * 3600000 - f.minute * MINUTE_MS;
      continue;
    }
    if (!sets[0].has(f.minute)) {
      let nextMinute = -1;
      for (let minute = f.minute + 1; minute < 60; minute += 1) {
        if (sets[0].has(minute)) {
          nextMinute = minute;
          break;
        }
      }
      at += ((nextMinute === -1 ? 60 : nextMinute) - f.minute) * MINUTE_MS;
      continue;
    }
    return at;
  }
  return 0;
}

/* ---------------------------------------------------------- the journal --- */

/** One reminder line, written with its fields in one order. */
export function renderReminder(reminder = {}) {
  const record = {
    kind: "remind",
    id: String(reminder.id || ""),
    chat: String(reminder.chat || "main"),
    text: String(reminder.text ?? ""),
    ...(reminder.prompt ? { prompt: String(reminder.prompt) } : {}),
    when: String(reminder.when || ""),
    repeat: String(reminder.repeat || "none"),
    created: String(reminder.created || ""),
    fired: [],
  };
  if (!record.id) throw new Error("reminders: a reminder needs an id");
  if (!record.text.trim()) throw new Error("reminders: a reminder needs words");
  if (/[\r\n]/.test(record.text)) throw new Error("reminders: one reminder is one line");
  if (record.prompt && /[\r\n]/.test(record.prompt)) throw new Error("reminders: the prompt is one line");
  return JSON.stringify(record);
}

const appendLine = (text, line) => {
  const body = String(text ?? "");
  const prefix = body && !body.endsWith("\n") ? `${body}\n` : body;
  return `${prefix}${line}\n`;
};

/** The `id` and `when` of a line without parsing it, when the line has them. */
function peek(line, key) {
  const at = line.indexOf(`"${key}":"`);
  if (at < 0) return "";
  const from = at + key.length + 4;
  const to = line.indexOf('"', from);
  return to < 0 ? "" : line.slice(from, to);
}

/**
 * The reminders in the journal, oldest first, each with what was sent.
 *
 * A line is read by its prefix first: only a `remind` line is parsed, and only
 * when it can still matter. That is what keeps `--due` cheap at 10 000 lines.
 */
export function reminderState(text = "") {
  return foldReminderState(text);
}

// Mutations can request the receipt count at the latest actual repeat → once
// transition without changing the public reminderState records or journal.
function foldReminderState(text, beforeConversion) {
  const body = String(text ?? "");
  const raw = body ? body.split("\n") : [];
  const live = new Map();
  const firedBy = new Map();
  const cancelled = new Set();
  const snoozedUntil = new Map();
  const edits = new Map();
  for (const line of raw) {
    if (!line) continue;
    if (line.startsWith('{"kind":"fire"')) {
      const id = peek(line, "id");
      const slot = peek(line, "slot");
      if (id && slot) {
        if (!firedBy.has(id)) firedBy.set(id, []);
        firedBy.get(id).push(slot);
      }
    } else if (line.startsWith('{"kind":"cancel"')) {
      cancelled.add(peek(line, "id"));
    } else if (line.startsWith('{"kind":"snooze"')) {
      const record = JSON.parse(line);
      snoozedUntil.set(record.id, Number(record.until) || 0);
    } else if (line.startsWith('{"kind":"edit"')) {
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        throw new Error("reminders: an edit line is not JSON");
      }
      const current = edits.get(record.id) || {};
      if (beforeConversion && record.repeat === "none") {
        const prior = Object.hasOwn(current, "repeat") ? current.repeat : live.get(record.id)?.repeat;
        if (prior && prior !== "none") beforeConversion.set(record.id, firedBy.get(record.id)?.length || 0);
      }
      for (const key of ["text", "prompt", "when", "repeat", "chat"]) {
        if (Object.hasOwn(record, key)) current[key] = record[key];
      }
      edits.set(record.id, current);
    } else if (line.startsWith('{"kind":"remind"')) {
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        throw new Error("reminders: a reminder line is not JSON");
      }
      live.set(record.id, record);
    } else {
      throw new Error("reminders: a line is not a reminder, a fire, a cancel, a snooze or an edit");
    }
  }
  return [...live.values()].map((record) => ({
    ...record,
    ...(edits.get(record.id) || {}),
    fired: firedBy.get(record.id) || [],
    cancelled: cancelled.has(record.id),
    snoozedUntil: snoozedUntil.get(record.id) || 0,
  }));
}

/** True when the reminder is live: not cancelled, and not already sent now. */
export function isLive(reminder) {
  return Boolean(reminder) && !reminder.cancelled;
}

/** A one-off is terminal after its own fire, not an earlier recurring slot. */
function oneOffFired(reminder, beforeConversion = 0) {
  if (reminder.repeat !== "none" || !Array.isArray(reminder.fired) || !reminder.fired.length) return false;
  if (reminder.fired.length > beforeConversion) return true;
  // A previously receipted slot still cannot be reopened by reusing its time.
  const when = Date.parse(reminder.when);
  const effective = Math.max(when, Number(reminder.snoozedUntil) || 0);
  return Number.isFinite(effective) && reminder.fired.includes(manilaMinute(effective));
}

/* ------------------------------------------------------------- the fire --- */

/**
 * When a reminder next fires, strictly after `after`.
 *
 * `none` fires at its one `when`; a repeat fires at the next cron slot. A
 * cancelled reminder never fires, and a slot already sent is not a slot again.
 */
export function nextSlot(reminder, after = Date.now()) {
  if (!isLive(reminder)) return 0;
  const hold = Number(reminder.snoozedUntil) || 0;
  if (reminder.repeat && reminder.repeat !== "none") {
    let at = nextCronSlot(reminder.repeat, hold > after ? minuteFloor(hold) : after + MINUTE_MS);
    for (let i = 0; i < 8 && at; i += 1) {
      if (!reminder.fired.includes(manilaMinute(at))) return at;
      at = nextCronSlot(reminder.repeat, at + MINUTE_MS);
    }
    return 0;
  }
  const when = Date.parse(reminder.when);
  if (!Number.isFinite(when)) return 0;
  const at = Math.max(when, hold);
  if (at <= after) return 0;
  return reminder.fired.includes(manilaMinute(at)) ? 0 : at;
}

/**
 * The reminders due at `now`: each with the slot key to write.
 *
 * A repeat can have missed several slots (a heartbeat that waited), so every
 * slot at or before now and after the last one sent is returned, newest last,
 * capped so one long gap cannot empty a whole day of texts.
 */
export function dueReminders(text, now = Date.now(), { cap = 12, lookBackDays = 1 } = {}) {
  const body = String(text ?? "");
  if (!body) return [];
  const nowMinute = manilaMinute(now);
  const fired = new Set();
  const cancelled = new Set();
  const snoozedUntil = new Map();
  const edits = new Map();
  const remindLines = [];
  // One pass, by prefix. A `when` in Manila text sorts as text, so a line that
  // cannot be due is skipped without a parse; only the due ones are read in full.
  for (const line of body.split("\n")) {
    if (!line) continue;
    if (line.startsWith('{"kind":"fire"')) {
      const id = peek(line, "id");
      const slot = peek(line, "slot");
      if (id && slot) fired.add(`${id}|${slot}`);
    } else if (line.startsWith('{"kind":"cancel"')) {
      cancelled.add(peek(line, "id"));
    } else if (line.startsWith('{"kind":"snooze"')) {
      const record = JSON.parse(line);
      snoozedUntil.set(record.id, Number(record.until) || 0);
    } else if (line.startsWith('{"kind":"edit"')) {
      const record = JSON.parse(line);
      const current = edits.get(record.id) || {};
      for (const key of ["text", "prompt", "when", "repeat", "chat"]) {
        if (Object.hasOwn(record, key)) current[key] = record[key];
      }
      edits.set(record.id, current);
    } else if (line.startsWith('{"kind":"remind"')) {
      remindLines.push(line);
    }
  }
  const flat = [];
  const repeats = [];
  for (const line of remindLines) {
    const id = peek(line, "id");
    const edit = (id && edits.get(id)) || {};
    const repeat = Object.hasOwn(edit, "repeat") ? edit.repeat : peek(line, "repeat");
    if (repeat && repeat !== "none") repeats.push({ line, id, edit });
    else flat.push({ line, id, edit });
  }
  const due = [];
  for (const { line, id, edit } of flat) {
    const when = Object.hasOwn(edit, "when") ? edit.when : peek(line, "when");
    if (!when) continue;
    if (when.slice(0, 16) > nowMinute.slice(0, 16)) continue;
    if (!id || cancelled.has(id)) continue;
    const record = { ...JSON.parse(line), ...edit };
    const at = Math.max(Date.parse(when), snoozedUntil.get(id) || 0);
    if (!Number.isFinite(at) || at > now) continue;
    const slot = manilaMinute(at);
    if (fired.has(`${id}|${slot}`)) continue;
    due.push({ id, chat: record.chat, text: record.text, prompt: record.prompt || "", slot, at });
  }
  for (const { line, id, edit } of repeats) {
    if (!id || cancelled.has(id)) continue;
    const hold = snoozedUntil.get(id) || 0;
    if (hold > now) continue;
    const base = JSON.parse(line);
    const record = { ...base, ...edit };
    const repeat = Object.hasOwn(edit, "repeat") ? edit.repeat : base.repeat;
    if (!repeat || repeat === "none") continue;
    const from = Math.max(
      minuteFloor(Date.parse(base.created) || 0),
      minuteFloor(now) - lookBackDays * DAY_MS,
      hold > 0 ? minuteFloor(hold) : 0,
    );
    let at = nextCronSlot(repeat, from);
    let taken = 0;
    while (at && at <= now && taken < cap) {
      const slot = manilaMinute(at);
      if (!fired.has(`${id}|${slot}`)) {
        due.push({ id, chat: record.chat, text: record.text, prompt: record.prompt || "", slot, at });
        taken += 1;
      }
      at = nextCronSlot(repeat, at + MINUTE_MS);
    }
  }
  return due.sort((a, b) => a.at - b.at);
}

/**
 * Mark a slot sent: one `fire` line, and nothing when the slot is already
 * there. This is what a heartbeat that runs twice in one minute relies on.
 */
export function markFired(text, id, slot, now = Date.now()) {
  const body = String(text ?? "");
  const state = reminderState(body);
  const reminder = state.find((entry) => entry.id === id);
  if (!reminder) return { text: body, created: false, reason: "no such reminder" };
  if (reminder.cancelled) return { text: body, created: false, reason: "cancelled" };
  if (reminder.fired.includes(slot)) return { text: body, created: false, reason: "already sent" };
  const line = JSON.stringify({ kind: "fire", id, slot, day: manilaMinute(now).slice(0, 10) });
  return { text: appendLine(body, line), created: true, reason: "sent" };
}

/** Add a reminder: one line, its id, and the Manila instant it fires next. */
export function addReminder(text, { text: words, when, prompt = "", chat = "main", repeat = "none", now = Date.now() } = {}) {
  const body = String(text ?? "");
  const state = reminderState(body);
  const top = state.reduce((max, entry) => Math.max(max, Number(String(entry.id).replace(/\D/g, "")) || 0), 0);
  const at = typeof when === "number" ? when : parseManila(when, now);
  if (!at) throw new Error("reminders: that time is not a time");
  if (repeat && repeat !== "none") checkRepeat(repeat);
  const id = `r-${String(top + 1).padStart(6, "0")}`;
  const line = renderReminder({ id, chat, text: words, prompt, when: manilaStamp(at), repeat: repeat || "none", created: manilaStamp(now) });
  const record = { kind: "remind", id, chat, text: words, prompt, when: manilaStamp(at), repeat: repeat || "none", created: manilaStamp(now), fired: [], cancelled: false };
  return { text: appendLine(body, line), id, at, next: nextSlot(record, now) };
}

/** When this reminder fires next, after `after`; 0 when none is left. */
export function nextFire(reminder, after = Date.now()) {
  return nextSlot(reminder, after);
}

/**
 * What a due reminder sends. With a prompt written when it was set, the wake
 * is that prompt followed by the reminder's words and Manila time, so Ava can
 * act on it; a reminder without a prompt keeps the plain one-line text.
 */
export function reminderWakeText(item = {}) {
  const when = String(item.slot || "").slice(0, 16).replace("T", " ");
  if (item.prompt && String(item.prompt).trim()) {
    return `${String(item.prompt).trim()}\n\nReminder: ${item.text || ""}${when ? `\n${when} Manila` : ""}`;
  }
  return `Reminder: ${item.text || ""}${when ? `\n${when} Manila` : ""}`;
}

/** Cancel a reminder: one line. The reminder stays, so the file keeps both. */
export function cancelReminder(text, id, now = Date.now()) {
  const body = String(text ?? "");
  const state = reminderState(body);
  const reminder = state.find((entry) => entry.id === id);
  if (!reminder) return { text: body, created: false, reason: "no such reminder" };
  if (reminder.cancelled) return { text: body, created: false, reason: "already cancelled" };
  return { text: appendLine(body, JSON.stringify({ kind: "cancel", id, day: manilaMinute(now).slice(0, 10) })), created: true, reason: "cancelled" };
}

/** Snooze a reminder until a Manila instant: one line, appended. */
export function snoozeReminder(text, id, until, now = Date.now()) {
  const body = String(text ?? "");
  const beforeConversion = new Map();
  const reminder = foldReminderState(body, beforeConversion).find((entry) => entry.id === id);
  if (!reminder) return { text: body, created: false, reason: "no such reminder" };
  if (reminder.cancelled) return { text: body, created: false, reason: "cancelled" };
  const target = typeof until === "number" ? until : parseManila(until, now);
  if (!Number.isFinite(target) || !target) throw new Error("reminders: snooze needs a time such as 15:00 or in 10 minutes");
  if (target <= now) throw new Error("reminders: a snooze must end in the future");
  if (oneOffFired(reminder, beforeConversion.get(id))) {
    return { text: body, created: false, reason: "already fired" };
  }
  if ((Number(reminder.snoozedUntil) || 0) === target) return { text: body, created: false, reason: "already snoozed until then" };
  return { text: appendLine(body, JSON.stringify({ kind: "snooze", id, until: target, day: manilaMinute(now).slice(0, 10) })), created: true, reason: "snoozed", until: target };
}

/** Edit a reminder's text, prompt, time, repeat or chat: one line, appended. */
export function editReminder(text, id, changes = {}, now = Date.now()) {
  const body = String(text ?? "");
  const beforeConversion = new Map();
  const reminder = foldReminderState(body, beforeConversion).find((entry) => entry.id === id);
  if (!reminder) return { text: body, created: false, reason: "no such reminder" };
  if (reminder.cancelled) return { text: body, created: false, reason: "cancelled" };
  if (oneOffFired(reminder, beforeConversion.get(id))) {
    return { text: body, created: false, reason: "already fired" };
  }
  if (!changes || typeof changes !== "object") throw new Error("reminders: edit needs a change");
  const has = (key) => Object.hasOwn(changes, key) && changes[key] !== undefined;
  const patch = {};
  if (has("text")) {
    const value = String(changes.text ?? "");
    if (!value.trim()) throw new Error("reminders: a reminder needs words");
    if (/[\r\n]/.test(value)) throw new Error("reminders: one reminder is one line");
    patch.text = value;
  }
  if (has("prompt")) {
    const value = String(changes.prompt ?? "");
    if (/[\r\n]/.test(value)) throw new Error("reminders: the prompt is one line");
    patch.prompt = value;
  }
  if (has("chat")) {
    const value = String(changes.chat ?? "").trim();
    if (!value) throw new Error("reminders: a reminder needs a chat");
    if (/[\r\n]/.test(value)) throw new Error("reminders: the chat is one line");
    patch.chat = value;
  }
  if (has("when")) {
    const at = typeof changes.when === "number" ? changes.when : parseManila(changes.when, now);
    if (!at) throw new Error("reminders: that time is not a time");
    patch.when = manilaStamp(at);
  }
  if (has("repeat")) {
    const value = String(changes.repeat ?? "").trim();
    if (value && value !== "none") checkRepeat(value);
    patch.repeat = value || "none";
  }
  if (!Object.keys(patch).length) throw new Error("reminders: edit needs at least one of text, prompt, when or repeat, or chat");
  const unchanged = Object.entries(patch).every(([key, value]) => String(reminder[key] ?? "") === String(value));
  if (unchanged) return { text: body, created: false, reason: "no change" };
  const line = JSON.stringify({ kind: "edit", id, ...patch, day: manilaMinute(now).slice(0, 10) });
  const nextText = appendLine(body, line);
  const updated = reminderState(nextText).find((entry) => entry.id === id);
  return { text: nextText, id, created: true, reason: "edited", next: nextSlot(updated, now) };
}

/** Every problem with the journal, or none. `--check` is this function. */
export function checkReminders(text = "") {
  const problems = [];
  const seen = new Set();
  const ids = new Set();
  const lines = String(text ?? "").split("\n");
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
    if (record.kind === "remind") {
      if (!record.id || !record.text || !record.when) problems.push(`line ${at + 1} is missing a field`);
      if (ids.has(record.id)) problems.push(`line ${at + 1} repeats id ${record.id}`);
      ids.add(record.id);
      if (Number.isNaN(Date.parse(record.when))) problems.push(`line ${at + 1} has no readable when`);
      continue;
    }
    if (record.kind === "fire") {
      const key = `${record.id}|${record.slot}`;
      if (seen.has(key)) problems.push(`line ${at + 1} fires ${key} twice`);
      seen.add(key);
      continue;
    }
    if (record.kind === "snooze") {
      if (!ids.has(record.id)) problems.push(`line ${at + 1} snoozes a reminder that has no line`);
      if (!Number.isFinite(record.until) || record.until <= 0) problems.push(`line ${at + 1} snoozes with no valid until`);
      continue;
    }
    if (record.kind === "edit") {
      if (!record.id || !ids.has(record.id)) problems.push(`line ${at + 1} edits a reminder that has no line`);
      if (!["text", "prompt", "when", "repeat", "chat"].some((key) => Object.hasOwn(record, key))) problems.push(`line ${at + 1} edits nothing`);
      if (Object.hasOwn(record, "text") && (typeof record.text !== "string" || !record.text.trim() || /[\r\n]/.test(record.text))) problems.push(`line ${at + 1} edits with bad text`);
      if (Object.hasOwn(record, "prompt") && (typeof record.prompt !== "string" || /[\r\n]/.test(record.prompt))) problems.push(`line ${at + 1} edits with bad prompt`);
      if (Object.hasOwn(record, "chat") && (typeof record.chat !== "string" || !record.chat.trim() || /[\r\n]/.test(record.chat))) problems.push(`line ${at + 1} edits with bad chat`);
      if (Object.hasOwn(record, "when") && (typeof record.when !== "string" || Number.isNaN(Date.parse(record.when)))) problems.push(`line ${at + 1} edits with no readable when`);
      if (Object.hasOwn(record, "repeat") && record.repeat !== "none" && !/^\s*\S+\s+\S+\s+\S+\s+\S+\s+\S+\s*$/.test(String(record.repeat))) problems.push(`line ${at + 1} edits with bad repeat`);
      continue;
    }
    if (record.kind !== "cancel") problems.push(`line ${at + 1} has no known kind`);
  }
  return problems;
}

/** One lifecycle state per reminder: cancelled, then snoozed (until > now), then active with a slot, else done. */
export function reminderStatus(reminder, now = Date.now()) {
  if (!reminder || reminder.cancelled) return "cancelled";
  const hold = Number(reminder.snoozedUntil) || 0;
  if (hold > now) return "snoozed";
  return nextSlot(reminder, now) ? "active" : "done";
}

/** Filter reminders by one lifecycle status; blank keeps the list in saved order. */
export function filterReminders(reminders, { status = "", now = Date.now() } = {}) {
  const wanted = String(status ?? "").trim().toLowerCase();
  if (!wanted) return [...(reminders || [])];
  if (!REMINDER_STATUSES.includes(wanted)) throw new Error("status must be active, snoozed, done or cancelled");
  return (reminders || []).filter((reminder) => reminderStatus(reminder, now) === wanted);
}

/** A reminder as one line of a list: the next fire in Manila, said plainly. */
export function describeReminder(reminder, now = Date.now()) {
  const at = nextSlot(reminder, now);
  const hold = Number(reminder.snoozedUntil) || 0;
  const status = reminderStatus(reminder, now);
  const state = status === "cancelled" ? "cancelled" : status === "snoozed" ? `snoozed until ${manilaStamp(hold).slice(0, 16).replace("T", " ")} Manila` : status === "active" ? `next ${manilaStamp(at).slice(0, 16).replace("T", " ")} Manila` : "done — no slot left";
  return `${reminder.id} · ${reminder.text} · ${reminder.repeat === "none" ? "once" : reminder.repeat} · ${state}`;
}

/**
 * A Telegram command, as text in and text out.
 *
 *   /remind 2026-12-14 15:00 call mum
 *   /remind 8:00pm standup
 *   /remind in 2h check the oven
 *   /remind tomorrow 9am water plants
 *   /remind next friday 8:00pm call mum
 *   /remind every 0 9 * * * check the repos
 *   /reminders
 *   /reminders snoozed
 *   /remind off r-000001
 *   /remind snooze r-000001 in 10 minutes
 *   /remind edit r-000001 text call dad
 *   /remind edit r-000001 at 15:30
 *   /remind edit r-000001 repeat 0 9 * * *
 *   /remind edit r-000001 prompt say happy birthday
 *   /remind edit r-000001 chat work
 *
 * The site calls this with the journal it holds; the reply already says the next
 * fire in Manila time.
 */
export function remindCommand(input, { text = "", now = Date.now(), chat = "main" } = {}) {
  const line = String(input ?? "").trim();
  const listed = /^\/reminders\b/i.exec(line);
  if (listed) {
    if (!text) return { reply: "No reminders yet. Add one like /remind 8:00pm standup.", text };
    const state = reminderState(text);
    const wanted = line.slice(listed[0].length).trim().toLowerCase();
    if (wanted && !REMINDER_STATUSES.includes(wanted)) {
      return { reply: "Unknown status. Say /reminders or /reminders active|snoozed|done|cancelled.", text };
    }
    const shown = wanted ? filterReminders(state, { status: wanted, now }) : state;
    const lines = shown.map((reminder) => describeReminder(reminder, now));
    const header = wanted ? `${shown.length} of ${state.length} reminder(s) match status ${wanted}, Manila time:` : `${state.length} reminder(s), Manila time:`;
    return { reply: [header, ...lines].join("\n"), text };
  }
  const command = /^\/remind\b\s*(.*)$/i.exec(line);
  if (!command) return { reply: "That was not a /remind command.", text };
  const rest = (command[1] || "").trim();
  if (!rest) return { reply: "Say it like /remind 8:00pm standup, /remind in 2h check the oven, /remind tomorrow 9am water plants, or /reminders.", text };
  const off = /^(?:off|stop|cancel)\s+(\S+)$/i.exec(rest);
  if (off) {
    const out = cancelReminder(text, off[1], now);
    return { reply: out.created ? `${off[1]} is off. It will not fire again.` : `No change: ${out.reason}.`, text: out.text };
  }
  const snooze = /^snooze\s+(\S+)\s+(.+)$/i.exec(rest);
  if (snooze) {
    try {
      const out = snoozeReminder(text, snooze[1], snooze[2], now);
      if (!out.created) return { reply: `No change: ${out.reason}.`, text: out.text };
      const reminder = reminderState(out.text).find((entry) => entry.id === snooze[1]);
      const next = nextSlot(reminder, now);
      return { reply: `${snooze[1]} snoozed until ${manilaStamp(out.until).slice(0, 16).replace("T", " ")} Manila${next ? `; next ${manilaStamp(next).slice(0, 16).replace("T", " ")} Manila` : ""}.`, text: out.text };
    } catch (error) {
      return { reply: error.message.replace(/^reminders: /, ""), text };
    }
  }
  if (/^edit\b/i.test(rest)) {
    const match = /^edit\s+(\S+)\s+(\S+)(?:\s+([\s\S]+))?$/i.exec(rest);
    const usage = "Say it like /remind edit <id> text|at|prompt|repeat|chat <value>.";
    if (!match) return { reply: usage, text };
    const [, id, rawField, rawValue = ""] = match;
    const field = rawField.toLowerCase();
    const value = rawValue.trim();
    if (!value) return { reply: usage, text };
    const changes = {};
    if (field === "text") changes.text = value;
    else if (field === "at" || field === "when") changes.when = value;
    else if (field === "prompt") changes.prompt = value === "-" ? "" : value;
    else if (field === "repeat") changes.repeat = value;
    else if (field === "chat") changes.chat = value;
    else return { reply: usage, text };
    try {
      const out = editReminder(text, id, changes, now);
      if (!out.created) return { reply: `No change: ${out.reason}.`, text: out.text };
      const reminder = reminderState(out.text).find((entry) => entry.id === id);
      const next = nextSlot(reminder, now);
      return { reply: `${id} edited: ${reminder.text}${next ? `; next ${manilaStamp(next).slice(0, 16).replace("T", " ")} Manila` : ""}.`, text: out.text };
    } catch (error) {
      return { reply: error.message.replace(/^reminders: /, ""), text };
    }
  }
  const repeat = /^every\s+((?:\S+\s+){4}\S+)\s+(.+)$/i.exec(rest);
  if (repeat) {
    try {
      const out = addReminder(text, { text: repeat[2], when: now + MINUTE_MS, repeat: repeat[1].trim(), now, chat });
      const reminder = reminderState(out.text).find((entry) => entry.id === out.id);
      const next = nextSlot(reminder, now);
      return { reply: `${out.id} set: ${repeat[2]}, ${repeat[1].trim()} Manila.${next ? ` Next ${manilaStamp(next).slice(0, 16).replace("T", " ")} Manila.` : ""}`, text: out.text };
    } catch (error) {
      return { reply: error.message.replace(/^reminders: /, ""), text };
    }
  }
  // The time is the longest prefix that reads as a time; the words are the rest.
  const picked = splitReminderTime(rest.split(" "), { now });
  if (!picked) return { reply: "I need a time first: /remind 8:00pm standup, /remind in 2h check the oven, or /remind tomorrow 9am water plants.", text };
  const out = addReminder(text, { text: picked.text, when: picked.at, now, chat });
  return { reply: `${out.id} set: ${picked.text}, ${manilaStamp(picked.at).slice(0, 16).replace("T", " ")} Manila.`, text: out.text };
}
