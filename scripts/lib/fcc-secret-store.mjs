/* ---------------------------------------------------------------------------
   The engine's secret store for the Free Claude Code router.

   Default: `~/.avante/secrets/fcc.json`, mode 0600, directory mode 0700. It is
   never inside the repository: a path that resolves under the repo is refused
   before any secret is read or written. A provider holds an ordered list of
   keys, so several keys per provider work. This module never prints a value.
   --------------------------------------------------------------------------- */

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function fccSecretStorePath(env = process.env) {
  if (env.AVANTE_FCC_SECRETS) return resolve(env.AVANTE_FCC_SECRETS);
  return join(env.HOME || homedir(), ".avante", "secrets", "fcc.json");
}

export function assertOutsideRepo(file, root = ROOT) {
  const target = resolve(file);
  const rel = relative(resolve(root), target);
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`fcc secrets: refusing ${target} because it is inside the repository; use the engine secret store outside the repo`);
  }
  return target;
}

function normalizeKeys(value) {
  const list = Array.isArray(value) ? value : value && Array.isArray(value.keys) ? value.keys : [value];
  const keys = list.map((key) => String(key ?? "").trim()).filter(Boolean);
  if (!keys.length) throw new Error("fcc secrets: at least one key is required");
  for (const key of keys) {
    if (/[\r\n]/.test(key)) throw new Error("fcc secrets: a key is one line");
    if (key.length < 4) throw new Error("fcc secrets: a key is too short to be real");
  }
  if (new Set(keys).size !== keys.length) throw new Error("fcc secrets: a key is repeated");
  return keys;
}

export function createFccSecretStore({ file = fccSecretStorePath(), root = ROOT } = {}) {
  const path = assertOutsideRepo(file, root);

  function readAll() {
    if (!existsSync(path)) return { version: 1, providers: {} };
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.providers || typeof parsed.providers !== "object") {
      throw new Error(`fcc secrets: ${path} is not a secret store`);
    }
    return { version: 1, providers: { ...parsed.providers } };
  }

  function writeAll(doc) {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    try { chmodSync(dirname(path), 0o700); } catch { /* best effort */ }
    writeFileSync(path, `${JSON.stringify({ version: 1, providers: doc.providers }, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    try { chmodSync(path, 0o600); } catch { /* best effort */ }
  }

  return {
    path,
    /** Provider id -> ordered keys. Only for the router process, never for print. */
    all() {
      const doc = readAll();
      return Object.fromEntries(Object.entries(doc.providers).map(([id, keys]) => [id, normalizeKeys(keys)]));
    },
    keys(provider) {
      const doc = readAll();
      return doc.providers[provider] ? normalizeKeys(doc.providers[provider]) : [];
    },
    /** Counts only: safe to print. */
    list() {
      const doc = readAll();
      return Object.entries(doc.providers).map(([id, keys]) => ({ id, keys: normalizeKeys(keys).length }));
    },
    set(provider, keys) {
      const id = String(provider || "").trim();
      if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error("fcc secrets: a provider id is lowercase letters, digits and underscore");
      const doc = readAll();
      doc.providers[id] = normalizeKeys(keys);
      writeAll(doc);
      return { provider: id, keys: doc.providers[id].length, path };
    },
    remove(provider) {
      const doc = readAll();
      if (!(provider in doc.providers)) return { provider, removed: false };
      delete doc.providers[provider];
      writeAll(doc);
      return { provider, removed: true };
    },
  };
}
