/* ---------------------------------------------------------------------------
   The user's rules and preferences — one file, read on every turn.

   `docs/andrew-rules.md` is shared by Ava, Buffy and Freebuff so a lasting
   preference learned in one place is read in all of them. This module is pure:
   it parses the file, renders the block a prompt carries, and appends a learned
   rule without rewriting a line above it. Secrets are scrubbed before any text
   leaves, and a rule that holds a secret is refused.
   --------------------------------------------------------------------------- */

import { containsSecret, scrubSecrets } from "./ava-secrets.js";
import { utf8Length } from "./recall.js";
import { cutTextAt } from "./text-cut.js";
import { normalizeNewline } from "./normalize-newline.js";

export const ANDREW_RULES_PATH = "docs/andrew-rules.md";
export const RULES_SECTION = "## Rules";
export const PREFERENCES_SECTION = "## Preferences";
export const LEARNED_SECTION = "## Learned rules";
export const RULES_BLOCK_CAP = 16000;

function itemLines(body = "") {
  const out = [];
  for (const raw of String(body ?? "").split("\n")) {
    const line = raw.trim();
    const bullet = /^[-*]\s+(.+)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/.exec(line);
    const item = bullet ? bullet[1].trim() : numbered ? numbered[1].trim() : "";
    if (!item || /^\(none yet\)$/i.test(item)) continue;
    out.push(item);
  }
  return out;
}

function bulletLines(body = "") {
  return itemLines(body);
}

/** Split the file into its `## ` sections, keeping the text. */
export function rulesSections(text = "") {
  const sections = {};
  let current = "";
  for (const raw of normalizeNewline(String(text ?? "")).split("\n")) {
    const head = /^##\s+(.+)$/.exec(raw.trim());
    if (head) {
      current = head[1].trim();
      sections[current] = [];
      continue;
    }
    if (!current) continue;
    sections[current].push(raw);
  }
  const out = {};
  for (const [name, lines] of Object.entries(sections)) out[name] = lines.join("\n").trim();
  return out;
}

/** The rules, preferences and learned rules the file holds, plus every entry. */
export function parseRulesFile(text = "") {
  const raw = normalizeNewline(String(text ?? ""));
  const sections = rulesSections(raw);
  const rules = bulletLines(sections.Rules || "");
  const preferences = bulletLines(sections.Preferences || "");
  const learned = bulletLines(sections["Learned rules"] || "");
  const all = [];
  for (const [section, body] of Object.entries(sections)) {
    for (const item of itemLines(body)) all.push({ section, text: item });
  }
  return { raw, sections, rules, preferences, learned, all, count: all.length };
}

/**
 * The block a prompt carries every turn. Empty text (or a file with no rules)
 * gives the empty string, never a bare header.
 */
export function rulesBlock(text = "", { cap = RULES_BLOCK_CAP } = {}) {
  const parsed = parseRulesFile(text);
  if (!parsed.count) return "";
  const labelFor = (section) => {
    if (section === "Rules") return "rule";
    if (section === "Preferences") return "preference";
    if (section === "Learned rules") return "learned";
    return section;
  };
  const safe = [];
  for (const entry of parsed.all) {
    const clean = scrubSecrets(entry.text, []).replace(/\s+/g, " ").trim();
    if (clean) safe.push(`- ${labelFor(entry.section)}: ${clean}`);
  }
  let lines = safe;
  const head = "<andrew-rules>\nthe user's standing rules and preferences; read them every turn.\n";
  const tail = "\n</andrew-rules>";
  let block = `${head}${lines.join("\n")}${tail}`;
  while (utf8Length(block) > cap && lines.length > 1) {
    lines = lines.slice(0, -1);
    block = `${head}${lines.join("\n")}${tail}`;
  }
  return utf8Length(block) > cap ? "" : block;
}

/** The rules text `status.json` publishes, scrubbed and bounded. */
export function rulesForStatus(text = "", { cap = RULES_BLOCK_CAP } = {}) {
  const raw = normalizeNewline(String(text ?? "")).trim();
  if (!raw) return "";
  return cutTextAt(scrubSecrets(raw, []), cap);
}

/**
 * Append one learned rule to `docs/andrew-rules.md`.
 *
 * - One line, never a list inside a rule.
 * - Deduplicated case-insensitively against every rule already in the file.
 * - A rule that looks like a secret is refused, not stored.
 * - The bytes above the Learned rules section are never rewritten.
 */
export function appendRule(text = "", { rule = "", source = "", day = "" } = {}) {
  const clean = scrubSecrets(String(rule ?? "").replace(/\s+/g, " ").trim(), []);
  if (!clean) throw new Error("rules: a learned rule needs words");
  if (containsSecret(String(rule ?? ""), [])) throw new Error("rules: a learned rule cannot hold a secret");
  const parsed = parseRulesFile(text);
  const fold = (value) => String(value).toLowerCase().replace(/\s+/g, " ").trim();
  const bare = (value) => fold(value).replace(/\s*\([^()]*\)\s*$/, "");
  const existing = parsed.all
    .map((entry) => entry.text)
    .find((entry) => bare(entry) === fold(clean));
  if (existing) return { text: String(text ?? ""), added: false, line: `- ${clean}`, rule: clean };
  const tail = source ? ` (${scrubSecrets(source, [])}${day ? `, ${day}` : ""})` : day ? ` (${day})` : "";
  const line = `- ${clean}${tail}`;
  let raw = normalizeNewline(String(text ?? ""));
  if (!raw.trim()) raw = "# Andrew's rules and preferences\n";
  const sectionRe = /^##\s+Learned rules\s*$/m;
  if (!sectionRe.test(raw)) {
    if (!raw.endsWith("\n")) raw += "\n";
    raw += `\n${LEARNED_SECTION}\n${line}\n`;
    return { text: raw, added: true, line, rule: clean };
  }
  const lines = raw.split("\n");
  let headAt = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^##\s+Learned rules\s*$/.test(lines[i].trim())) {
      headAt = i;
      break;
    }
  }
  let endAt = lines.length;
  for (let i = headAt + 1; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i].trim())) {
      endAt = i;
      break;
    }
  }
  const kept = [];
  for (let i = headAt + 1; i < endAt; i += 1) {
    if (/^-\s+\(none yet\)\s*$/i.test(lines[i].trim())) continue;
    kept.push(lines[i]);
  }
  while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
  const next = [
    ...lines.slice(0, headAt + 1),
    ...kept,
    line,
    ...(endAt < lines.length ? ["", ...lines.slice(endAt)] : []),
  ];
  return { text: `${next.join("\n").replace(/\n+$/, "")}\n`, added: true, line, rule: clean };
}

/** `/rules` or `/remember <text>`, or null for any other line. */
export function parseRulesCommand(input = "") {
  const text = String(input ?? "").trim();
  if (!text.startsWith("/")) return null;
  const match = /^\/(rules|remember)(?:\s+([\s\S]*))?$/.exec(text);
  if (!match) return null;
  return { command: match[1], arg: String(match[2] ?? "").trim() };
}

/**
 * The shared `/rules` and `/remember` handler. Pure: it returns the updated
 * rules text for the caller to write, and never writes a secret to the file.
 */
export function rulesCommand(input = "", { rulesText = "", secrets = [], day = "" } = {}) {
  const parsed = parseRulesCommand(input);
  const raw = String(rulesText ?? "");
  if (!parsed) return { handled: false, ok: false, command: "", reply: "", rulesText: raw, added: false };
  if (parsed.command === "rules") {
    const shown = raw.trim() ? scrubSecrets(raw, secrets).replace(/\s+$/, "") : "";
    return { handled: true, ok: true, command: "rules", reply: shown || "no rules file yet", rulesText: raw, added: false };
  }
  if (!parsed.arg) {
    return { handled: true, ok: false, command: "remember", reply: "usage: /remember <rule>", rulesText: raw, added: false };
  }
  if (containsSecret(parsed.arg, secrets)) {
    return { handled: true, ok: false, command: "remember", reply: "rules: a learned rule cannot hold a secret", rulesText: raw, added: false };
  }
  try {
    const out = appendRule(raw, { rule: parsed.arg, source: "remember", day });
    return {
      handled: true,
      ok: true,
      command: "remember",
      reply: out.added ? `Added to docs/andrew-rules.md: ${out.rule}` : `Already in docs/andrew-rules.md: ${out.rule}`,
      rulesText: out.text,
      added: out.added,
      rule: out.rule,
    };
  } catch (error) {
    return {
      handled: true,
      ok: false,
      command: "remember",
      reply: String(error?.message || error),
      rulesText: raw,
      added: false,
    };
  }
}
