/* ---------------------------------------------------------------------------
   `/selfcheck <manifest.json> [--out <dir>]` for chat surfaces.

   One parser and one runner serve the bot CLI, the desktop command bar and
   Telegram, so all three answer the same way. The manifest path and output
   directory stay inside the workspace root; an absolute path or `..` escape
   is refused before any file is read or any check command can run.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { runSelfCheck, selfCheckLines } from "./self-check.js";

export const SELF_CHECK_COMMAND = "selfcheck";

/** Parse `/selfcheck <manifest.json> [--out <dir>]`; null for any other text. */
export function parseSelfCheckCommand(text = "") {
  const raw = String(text ?? "").trim();
  const match = /^\/selfcheck(?:\s+|$)/i.exec(raw);
  if (!match) return null;
  const tokens = raw.slice(match[0].length).trim().split(/\s+/).filter(Boolean);
  let manifestPath = "";
  let out = "";
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === "--out") {
      out = tokens[index + 1] || "";
      index += 1;
    } else if (!manifestPath) {
      manifestPath = token;
    }
  }
  return { manifestPath, out };
}

/** One usage line shared by bot, desktop and Telegram. */
export function selfCheckCommandLine(surface = "chat") {
  return `usage: /selfcheck <manifest.json> [--out <dir>]`;
}

function insideRoot(root, path) {
  if (!path) return false;
  if (isAbsolute(path)) return false;
  const full = resolve(root, path);
  const rel = relative(resolve(root), full);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

function replyFor(parsed, status, lines) {
  return {
    handled: true,
    ok: false,
    done: false,
    status,
    attempts: 0,
    limit: 2,
    checks: [],
    reply: lines.join("\n"),
  };
}

/**
 * Run a self-check from a chat command. The manifest must be a version 1
 * allowlist manifest inside `root`. A failed check never claims done; chat
 * passes no fix callback, so a failure stops after one bounded attempt.
 */
export async function runSelfCheckCommand({
  text = "",
  root = process.cwd(),
  out = "",
  surface = "chat",
  fix = null,
} = {}) {
  const parsed = parseSelfCheckCommand(text);
  if (!parsed) return null;
  if (!parsed.manifestPath) {
    return replyFor(parsed, "usage", [selfCheckCommandLine(surface)]);
  }
  if (!insideRoot(root, parsed.manifestPath)) {
    return replyFor(parsed, "refused", [
      `selfcheck: refused; the manifest path must stay inside the workspace root`,
      selfCheckCommandLine(surface),
    ]);
  }
  const manifestFile = resolve(root, parsed.manifestPath);
  if (!existsSync(manifestFile)) {
    return replyFor(parsed, "missing", [`selfcheck: manifest not found: ${parsed.manifestPath}`]);
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  } catch (error) {
    return replyFor(parsed, "invalid", [`selfcheck: manifest is not valid JSON: ${error?.message || String(error)}`]);
  }
  const requestedOut = parsed.out || out;
  if (requestedOut && !insideRoot(root, requestedOut)) {
    return replyFor(parsed, "refused", [
      `selfcheck: refused; the output directory must stay inside the workspace root`,
      selfCheckCommandLine(surface),
    ]);
  }
  try {
    const result = await runSelfCheck(manifest, {
      cwd: root,
      out: requestedOut || "",
      fix,
    });
    return {
      handled: true,
      surface,
      ok: result.ok,
      done: result.done,
      status: result.status,
      attempts: result.attempts,
      limit: result.limit,
      disallowed: result.disallowed,
      checks: result.checks,
      result,
      reply: selfCheckLines(result).join("\n"),
    };
  } catch (error) {
    return replyFor(parsed, "invalid", [`selfcheck: ${error?.message || String(error)}`]);
  }
}

/** Desktop command surface helper: same bounds, surface tagged `desktop`. */
export function runDesktopSelfCheck(options = {}) {
  return runSelfCheckCommand({ ...options, surface: "desktop" });
}
