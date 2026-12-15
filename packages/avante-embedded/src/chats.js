/* ---------------------------------------------------------------------------
   Chats — the smallest store that can stop, rename and archive.

   The repo has no chat store of its own: a chat is a journal file under
   `memory/threads/`. That is not enough to rename one or to put one away, so this
   is the smallest store that is: `memory/chats.jsonl`, append-only, one line per
   event.

     {"kind":"chat","chat":"main","title":"the port","day":"2026-12-14"}
     {"kind":"rename","chat":"main","title":"the Ava port","day":"2026-12-14"}
     {"kind":"stop","chat":"main","reason":"the gate failed","day":"2026-12-14"}
     {"kind":"resume","chat":"main","day":"2026-12-14"}
     {"kind":"archive","chat":"main","day":"2026-12-14"}
     {"kind":"restore","chat":"main","day":"2026-12-14"}

   - No line is rewritten. A rename, a stop, a resume and an archive are lines.
   - A stopped chat keeps its journal and stays in the live list with a
     `stopped` marker; a resume line makes it work again. The reason is
     scrubbed of token-shaped strings before it is written.
   - An archived chat is out of `--list` unless `--all`, and its journal is still
     readable: archiving hides a chat, it does not delete one word.
   --------------------------------------------------------------------------- */

import { appendLine, oneLine, replayLines } from "./store.js";
import { redactText } from "./apps.js";

/** Where the chat store lives, relative to the repo root. */
export const CHATS_PATH = "memory/chats.jsonl";

const KINDS = ["chat", "rename", "archive", "restore", "stop", "resume"];

/** One line of the store, fields in one order. */
export function renderChat(event = {}) {
  const kind = String(event.kind || "chat");
  if (!KINDS.includes(kind)) throw new Error("chats: a kind is chat, rename, archive, restore, stop or resume");
  const record = { kind, chat: oneLine(event.chat, "chats: a chat"), title: oneLine(event.title, "chats: a title"), day: oneLine(event.day, "chats: a day") };
  if ((kind === "stop" || kind === "resume") && event.reason !== undefined && event.reason !== "") {
    record.reason = oneLine(redactText(String(event.reason)), "chats: a reason");
  }
  if (!record.chat) throw new Error("chats: an event needs a chat");
  return JSON.stringify(record);
}

/** Every chat in the store, in the order it was first seen. */
export function chatState(text = "") {
  const chats = new Map();
  for (const record of replayLines(text, KINDS, "chats")) {
    if (!record.chat) throw new Error("chats: a line has no chat");
    const entry = chats.get(record.chat) || { chat: record.chat, title: record.chat, archived: false, renamed: 0, stopped: false, stopReason: "" };
    if (record.kind === "rename" && record.title) {
      entry.title = record.title;
      entry.renamed += 1;
    }
    if (record.kind === "chat" && record.title && !entry.renamed) entry.title = record.title;
    if (record.kind === "archive") entry.archived = true;
    if (record.kind === "restore") entry.archived = false;
    if (record.kind === "stop") {
      entry.stopped = true;
      entry.stopReason = String(record.reason || "");
    }
    if (record.kind === "resume") {
      entry.stopped = false;
      entry.stopReason = "";
    }
    chats.set(record.chat, entry);
  }
  return [...chats.values()];
}

/** The chats to show: archived ones only when asked for. */
export function liveChats(text = "", { all = false } = {}) {
  const state = chatState(text);
  return all ? state : state.filter((entry) => !entry.archived);
}

/** Rename a chat: one line. */
export function renameChat(text, chat, title, now = Date.now()) {
  const body = String(text ?? "");
  const name = String(chat || "").trim();
  const next = String(title || "").trim();
  if (!name || !next) return { text: body, created: false, reason: "a rename needs a chat and a title" };
  const entry = chatState(body).find((item) => item.chat === name);
  if (entry && entry.title === next) return { text: body, created: false, reason: "already called that" };
  const line = renderChat({ kind: "rename", chat: name, title: next, day: new Date(now).toISOString().slice(0, 10) });
  return { text: appendLine(body, line), created: true, reason: "renamed" };
}

/** Put a chat away: one line. Its journal stays where it is. */
export function archiveChat(text, chat, now = Date.now()) {
  const body = String(text ?? "");
  const name = String(chat || "").trim();
  const entry = chatState(body).find((item) => item.chat === name);
  if (!entry) return { text: body, created: false, reason: "no such chat" };
  if (entry.archived) return { text: body, created: false, reason: "already archived" };
  return { text: appendLine(body, renderChat({ kind: "archive", chat: name, day: new Date(now).toISOString().slice(0, 10) })), created: true, reason: "archived" };
}

/** Bring a chat back: one line. */
export function restoreChat(text, chat, now = Date.now()) {
  const body = String(text ?? "");
  const name = String(chat || "").trim();
  const entry = chatState(body).find((item) => item.chat === name);
  if (!entry) return { text: body, created: false, reason: "no such chat" };
  if (!entry.archived) return { text: body, created: false, reason: "not archived" };
  return { text: appendLine(body, renderChat({ kind: "restore", chat: name, day: new Date(now).toISOString().slice(0, 10) })), created: true, reason: "restored" };
}

/** Stop a chat's running work: one line, with a scrubbed reason. */
export function stopChat(text, chat, reason = "", now = Date.now()) {
  const body = String(text ?? "");
  const name = String(chat || "").trim();
  const entry = chatState(body).find((item) => item.chat === name);
  if (!entry) return { text: body, created: false, reason: "no such chat" };
  if (entry.stopped) return { text: body, created: false, reason: "already stopped" };
  const line = renderChat({ kind: "stop", chat: name, title: "", reason: String(reason ?? ""), day: new Date(now).toISOString().slice(0, 10) });
  return { text: appendLine(body, line), created: true, reason: "stopped" };
}

/** Let a stopped chat work again: one line. */
export function resumeChat(text, chat, now = Date.now()) {
  const body = String(text ?? "");
  const name = String(chat || "").trim();
  const entry = chatState(body).find((item) => item.chat === name);
  if (!entry) return { text: body, created: false, reason: "no such chat" };
  if (!entry.stopped) return { text: body, created: false, reason: "not stopped" };
  return { text: appendLine(body, renderChat({ kind: "resume", chat: name, title: "", day: new Date(now).toISOString().slice(0, 10) })), created: true, reason: "resumed" };
}

/** `/stop <chat> [reason]` and `/resume <chat>` as text in and text out. */
export function chatCommand(input, { text = "", now = Date.now() } = {}) {
  const raw = String(input ?? "").trim();
  const stop = /^\/stop(?:\s+(\S+))?(?:\s+([\s\S]*))?$/i.exec(raw);
  if (stop) {
    const chat = stop[1] || "main";
    const why = String(stop[2] || "").trim();
    const out = stopChat(text, chat, why, now);
    if (!out.created) return { reply: `No change: ${out.reason}.`, chat, text: out.text, created: false };
    return { reply: `${chat} is stopped.${why ? ` (${redactText(why)})` : ""} Its journal stays; /resume ${chat} starts it again.`, chat, text: out.text, created: true };
  }
  const resume = /^\/resume(?:\s+(\S+))?$/i.exec(raw);
  if (resume) {
    const chat = resume[1] || "main";
    const out = resumeChat(text, chat, now);
    if (!out.created) return { reply: `No change: ${out.reason}.`, chat, text: out.text, created: false };
    return { reply: `${chat} is back. It can work again.`, chat, text: out.text, created: true };
  }
  return { reply: "That was not a /stop or /resume command.", chat: "", text, created: false };
}

/** A chat as one line of a list. */
export function describeChat(entry) {
  return `${entry.chat} · ${entry.title}${entry.archived ? " · archived" : ""}${entry.stopped ? " · stopped" : ""}`;
}
