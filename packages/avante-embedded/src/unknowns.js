/* ---------------------------------------------------------------------------
   What Ava does not know yet.

   `knowledge/UNKNOWN.md` lists open questions. An item closes only when a
   source was read or a number was measured, and the closing line names that
   proof. The helpers are pure: the caller owns the file.
   --------------------------------------------------------------------------- */

import { normalizeNewline } from "./normalize-newline.js";

export const UNKNOWNS_PATH = "knowledge/UNKNOWN.md";

export const UNKNOWN_PREAMBLE = `# what ava doesn't know yet

one line per open item. an item closes when a source was read or a number
was measured — the closing line names it.`;

const CLOSED = /^- \[x\] (.*?) — closed (\d{4}-\d{2}-\d{2}): (.+)$/;
const OPEN = /^- (.*)$/;

/** Parse the list into items; continuation lines fold into one item. */
export function parseUnknowns(text = "") {
  const items = [];
  let current = null;
  for (const raw of normalizeNewline(String(text ?? "")).split("\n")) {
    const closed = raw.match(CLOSED);
    if (closed) {
      if (current) items.push(current);
      current = { text: closed[1].trim(), closed: true, closedDay: closed[2], proof: closed[3].trim() };
      continue;
    }
    const open = raw.match(OPEN);
    if (open) {
      if (current) items.push(current);
      current = { text: open[1].trim(), closed: false, closedDay: "", proof: "" };
      continue;
    }
    if (current && raw.trim()) current.text = `${current.text} ${raw.trim()}`.trim();
  }
  if (current) items.push(current);
  for (const item of items) {
    if (!item.text) throw new Error("unknowns: an item has no text");
    if (item.closed && !item.proof) throw new Error("unknowns: a closed item names no proof");
  }
  return items;
}

/** The whole file, deterministically rendered from the items. */
export function renderUnknowns(items = [], { preamble = UNKNOWN_PREAMBLE } = {}) {
  const lines = items.map((item) =>
    item.closed
      ? `- [x] ${item.text} — closed ${item.closedDay}: ${item.proof}`
      : `- ${item.text}`,
  );
  return `${String(preamble).trim()}\n\n${lines.join("\n")}${lines.length ? "\n" : ""}`;
}

/** Only the items still unknown, in file order. */
export function openUnknowns(items = []) {
  return items.filter((item) => !item.closed);
}

/**
 * Close one item by matching its text. Proof is required: an item without a
 * source or a measured number cannot close. Ambiguous matches are refused.
 */
export function closeUnknown(items = [], query = "", { proof = "", day = "" } = {}) {
  const cleanProof = String(proof ?? "").trim();
  const needle = String(query ?? "").trim().toLowerCase();
  if (!cleanProof) throw new Error("unknowns: closing an item needs a proof (source or measured number)");
  if (!needle) throw new Error("unknowns: closing an item needs its text");
  const closedDay = String(day || new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closedDay)) throw new Error("unknowns: closed day must be yyyy-mm-dd");
  const matches = items.filter((item) => item.text.toLowerCase().includes(needle));
  if (matches.length === 0) throw new Error(`unknowns: no item matches "${query}"`);
  if (matches.length > 1) throw new Error(`unknowns: "${query}" is ambiguous (${matches.length} items)`);
  const target = matches[0];
  if (target.closed) throw new Error(`unknowns: "${target.text}" is already closed`);
  const nextItem = { ...target, closed: true, closedDay, proof: cleanProof };
  const nextItems = items.map((item) => (item === target ? nextItem : item));
  return { items: nextItems, item: nextItem, changed: true };
}
