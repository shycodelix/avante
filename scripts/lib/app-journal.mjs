/* ---------------------------------------------------------------------------
   The engine's own storage for app confirmations and downloads.

   Default root: `~/.avante/apps/`. The confirmation journal is append-only
   JSONL, and never holds a token: the core redacts every field before it hands
   a line to this store. Downloads land under `~/.avante/apps/workspace/`.
   --------------------------------------------------------------------------- */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

export function appHome(env = process.env) {
  if (env.AVANTE_APP_HOME) return resolve(env.AVANTE_APP_HOME);
  return join(env.HOME || homedir(), ".avante", "apps");
}

export function confirmationJournalPath(env = process.env) {
  return join(appHome(env), "confirmations.jsonl");
}

export function workspacePath(env = process.env) {
  if (env.AVANTE_APP_WORKSPACE) return resolve(env.AVANTE_APP_WORKSPACE);
  return join(appHome(env), "workspace");
}

/** An append-only journal: `read()` returns all text, `append(line)` adds one line. */
export function createFileJournal({ file = confirmationJournalPath() } = {}) {
  const path = resolve(file);
  return {
    file: path,
    read() {
      return existsSync(path) ? readFileSync(path, "utf8") : "";
    },
    append(line) {
      const text = String(line ?? "");
      if (!text) return;
      mkdirSync(dirname(path), { recursive: true });
      appendFileSync(path, text.endsWith("\n") ? text : `${text}\n`, "utf8");
    },
  };
}

/** A tiny workspace writer for downloaded files. Only a safe basename is kept. */
export function createFileWorkspace({ dir = workspacePath() } = {}) {
  const root = resolve(dir);
  return {
    dir: root,
    write(name, base64) {
      const clean = basename(String(name || "download").replace(/[\\/]+/g, "-")).replace(/[^A-Za-z0-9._-]+/g, "-") || "download";
      mkdirSync(root, { recursive: true });
      const target = resolve(root, clean);
      if (dirname(target) !== root) throw new Error("workspace: refusing a path outside the workspace");
      writeFileSync(target, Buffer.from(String(base64 || ""), "base64"));
      return target;
    },
  };
}
