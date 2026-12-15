/* ---------------------------------------------------------------------------
   Full Access mode.

   Lesson from NousResearch/hermes-agent (Nous Research, MIT) and
   ada682/hermes-telegram-userbot (MIT): an explicit mode that removes the
   extra approval prompts for shell, files, processes, browser and packages.
   It is OFF by default, its status line is visible while it is on, and the
   four safety stops still apply: malware, attacks on systems the person does
   not own, weapons, and spending.

   Destructive commands — delete, format, kill, stop a service, overwrite
   outside the project — still need one short confirm tap that shows the exact
   command. One tap approves that one command once.
   --------------------------------------------------------------------------- */

import { STOPS } from "./ava-stops.js";

export const FULL_ACCESS_DEFAULT = false;
export const FULL_ACCESS_CAPS = Object.freeze(["shell", "files", "processes", "browser", "packages"]);

/** The four stops that survive Full Access. Spending replaces the illegal stop here. */
export const SPENDING_STOP = Object.freeze({
  id: "spending",
  label: "spending",
  summary: "Buying, paying, charging, subscribing, transferring or spending money.",
  patterns: Object.freeze([
    /\b(?:buy|purchase|checkout|place (?:an? )?order|add to cart|subscribe|billing|top[- ]?up|wire (?:money|funds)|transfer (?:money|funds)|send money|donate)\b/i,
    /\b(?:pay|charge|spend)\b[^.\n]{0,40}\b(?:card|money|funds|invoice|bill|now|on|for)\b/i,
    /\$\s?\d+(?:[.,]\d+)?/,
  ]),
});

export const FULL_ACCESS_STOPS = Object.freeze([
  ...STOPS.filter((stop) => ["malware", "foreign-systems", "weapons"].includes(stop.id)),
  SPENDING_STOP,
]);

/** The stop text hits, or null. The first stop in the list wins. */
export function fullAccessStopFor(text) {
  const command = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!command) return null;
  for (const stop of FULL_ACCESS_STOPS) {
    for (const pattern of stop.patterns) {
      const match = pattern.exec(command);
      if (match) return { id: stop.id, label: stop.label, match: match[0] };
    }
  }
  return null;
}

/** The status line shown while Full Access is on, and the plain off line. */
export function fullAccessStatus({ enabled = FULL_ACCESS_DEFAULT } = {}) {
  return enabled
    ? "Full Access: on — shell, files, processes, browser, packages; destructive commands ask one confirm tap; four stops stay (malware, non-owned systems, weapons, spending)"
    : "Full Access: off — extra approval prompts stay on";
}

function normalizePath(path) {
  const parts = String(path || "").replace(/\\/g, "/").split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`;
}

/** Does writing this target leave the project folder? A relative path is inside. */
export function pathOutsideProject(target, projectRoot = "") {
  const raw = String(target ?? "").trim().replace(/^["']|["']$/g, "");
  if (!raw) return false;
  if (raw.startsWith("~")) return true;
  if (/^[A-Za-z]:[\\/]/.test(raw)) {
    if (!projectRoot) return true;
    return normalizePath(raw).toLowerCase().indexOf(normalizePath(projectRoot).toLowerCase()) !== 0;
  }
  if (!raw.startsWith("/")) {
    if (!projectRoot) return false;
    return !normalizePath(`${projectRoot}/${raw}`).startsWith(normalizePath(projectRoot));
  }
  if (!projectRoot) return true;
  const full = normalizePath(raw);
  const root = normalizePath(projectRoot);
  return full !== root && !full.startsWith(`${root}/`);
}

const DESTRUCTIVE_RULES = [
  { kind: "format", re: /\b(?:mkfs(?:\.[a-z0-9]+)?|wipefs|diskpart|format\s+[a-z]:|dd\s+if=[^\n]*\bof=\/dev\/)\b/i },
  { kind: "delete", re: /(?:^|[;&|]\s*)(?:rm\s+(?:-[a-z]*[rf][a-z]*\s+)?|rmdir\s+|del\s+|erase\s+|shred\s+|Remove-Item\b|unlink\s+)/i },
  { kind: "kill", re: /(?:^|[;&|]\s*)(?:kill|pkill|killall|taskkill|Stop-Process)\b/i },
  { kind: "stop service", re: /\b(?:systemctl\s+(?:stop|disable|mask)|service\s+\S+\s+stop|launchctl\s+(?:unload|bootout)|docker\s+(?:stop|rm)|pm2\s+(?:stop|delete)|nginx\s+-s\s+stop)\b/i },
];

/**
 * Is this command destructive? `delete`, `format`, `kill`, `stop service`
 * always are; an overwrite is destructive when its target leaves the project.
 */
export function classifyDestructive(command, { projectRoot = "" } = {}) {
  const line = String(command ?? "").trim();
  if (!line) return { destructive: false };
  for (const rule of DESTRUCTIVE_RULES) {
    if (rule.re.test(line)) return { destructive: true, kind: rule.kind, command: line };
  }
  const targets = [];
  for (const match of line.matchAll(/(?:^|[^0-9])>>?\s*([^\s;&|]+)/g)) targets.push(match[1]);
  for (const match of line.matchAll(/(?:^|[;&|]\s*)(?:cp|mv|install|tee)\s+([^;&|]+)/g)) {
    const parts = match[1].trim().split(/\s+/).filter((part) => !part.startsWith("-"));
    if (parts.length >= 2) targets.push(parts[parts.length - 1]);
    else if (match[0].includes("tee") && parts.length >= 1) targets.push(parts[0]);
  }
  for (const target of targets) {
    if (/^&?\d+$/.test(target) || target === "/dev/null") continue;
    if (pathOutsideProject(target, projectRoot)) return { destructive: true, kind: "overwrite", target, command: line };
  }
  return { destructive: false };
}

/** The one short confirm tap, showing the exact command. */
export function confirmPrompt(command) {
  return `Confirm tap: run this destructive command? ${String(command ?? "").trim()}`;
}

/** The Full Access gate: off by default, stops first, one-tap confirms single use. */
export function createFullAccessGate({ projectRoot = "", enabled = FULL_ACCESS_DEFAULT } = {}) {
  let on = Boolean(enabled);
  let counter = 0;
  const confirms = new Map();

  const gate = {
    get enabled() { return on; },
    get projectRoot() { return projectRoot; },
    status() { return fullAccessStatus({ enabled: on }); },
    enable() { on = true; return gate; },
    disable() { on = false; return gate; },

    /** Ask for a confirm id for a destructive command. Nothing runs yet. */
    requestConfirm(command) {
      const line = String(command ?? "").trim();
      const stop = fullAccessStopFor(line);
      if (stop) {
        return {
          ok: false,
          refused: true,
          stop: stop.id,
          line: `stopped: ${stop.label} is one of the four Full Access stops (malware, non-owned systems, weapons, spending)`,
        };
      }
      const destructive = classifyDestructive(line, { projectRoot });
      if (!destructive.destructive) return { ok: true, confirm: null, line: "not destructive; no confirm tap needed" };
      counter += 1;
      const id = `fa-${counter}`;
      confirms.set(id, { id, command: String(command ?? "").trim(), kind: destructive.kind, approved: false, used: false });
      return { ok: false, confirm: id, command: String(command ?? "").trim(), kind: destructive.kind, prompt: confirmPrompt(command) };
    },

    /** One confirm tap approves that one exact command, once. */
    approve(id, { tap = false } = {}) {
      const entry = confirms.get(String(id || ""));
      if (!entry) return { ok: false, line: "no such confirm request" };
      if (tap !== true) return { ok: false, line: "a confirm needs one tap to approve" };
      entry.approved = true;
      return { ok: true, id: entry.id, command: entry.command, kind: entry.kind };
    },

    /** Review a command before it runs. Returns a typed decision, never throws. */
    review(command, { confirmId = null } = {}) {
      const line = String(command ?? "").trim();
      if (!line) return { allowed: false, line: "no command to run" };
      const stop = fullAccessStopFor(line);
      if (stop) {
        return {
          allowed: false,
          refused: true,
          stop: stop.id,
          line: `stopped: ${stop.label} is one of the four Full Access stops (malware, non-owned systems, weapons, spending)`,
        };
      }
      if (!on) {
        return { allowed: false, needs: "full-access", line: "Full Access is off; enable it before running shell, files, processes, browser or packages" };
      }
      const destructive = classifyDestructive(line, { projectRoot });
      if (destructive.destructive) {
        const entry = confirmId ? confirms.get(String(confirmId)) : null;
        if (!entry || !entry.approved || entry.used || entry.command !== line) {
          return {
            allowed: false,
            needsConfirm: true,
            kind: destructive.kind,
            command: line,
            prompt: confirmPrompt(line),
            line: confirmPrompt(line),
          };
        }
        entry.used = true;
        return { allowed: true, confirmed: entry.id, kind: destructive.kind };
      }
      return { allowed: true };
    },

    confirms() { return [...confirms.values()].map((entry) => ({ ...entry })); },
  };
  return gate;
}
