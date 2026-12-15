/* ---------------------------------------------------------------------------
   The engine's own secret store for connected apps.

   Default: `~/.avante/secrets/apps.json`, mode 0600, directory mode 0700. It is
   never inside the repository: a configured path that resolves under the repo
   is refused before any secret is read or written. Values are never printed by
   this module or passed in a URL.
   --------------------------------------------------------------------------- */

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function secretStorePath(env = process.env) {
  if (env.AVANTE_APP_SECRETS) return resolve(env.AVANTE_APP_SECRETS);
  return join(env.HOME || homedir(), ".avante", "secrets", "apps.json");
}

/** Refuse a secret file inside the repository. */
export function assertOutsideRepo(file, root = ROOT) {
  const target = resolve(file);
  const rel = relative(resolve(root), target);
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`app secrets: refusing ${target} because it is inside the repository; use the engine secret store outside the repo`);
  }
  return target;
}

function normalizeSecret(secret) {
  const input = typeof secret === "string" ? { token: secret } : { ...(secret || {}) };
  const token = String(input.token ?? input.accessToken ?? "").trim();
  if (!token) throw new Error("app secrets: a token is required");
  if (/[\r\n]/.test(token)) throw new Error("app secrets: a token is one line");
  const out = { token };
  if (input.refreshToken) out.refreshToken = String(input.refreshToken);
  if (input.expiresAt !== undefined && input.expiresAt !== null && input.expiresAt !== "") out.expiresAt = input.expiresAt;
  return out;
}

/**
 * One file, one reader, one writer. `get` is safe to call when the file does
 * not exist yet: an absent file is an empty store, not an error.
 */
export function createSecretStore({ file = secretStorePath(), root = ROOT } = {}) {
  const path = assertOutsideRepo(file, root);

  function readAll() {
    if (!existsSync(path)) return { version: 1, apps: {} };
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.apps || typeof parsed.apps !== "object") {
      throw new Error(`app secrets: ${path} is not a secret store`);
    }
    return { version: 1, apps: { ...parsed.apps } };
  }

  function writeAll(doc) {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    try { chmodSync(dirname(path), 0o700); } catch { /* best effort on a filesystem without modes */ }
    writeFileSync(path, `${JSON.stringify({ version: 1, apps: doc.apps }, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    try { chmodSync(path, 0o600); } catch { /* best effort */ }
  }

  return {
    path,
    list() {
      const doc = readAll();
      return Object.fromEntries(Object.entries(doc.apps).map(([app, secret]) => [app, { ...secret }]));
    },
    get(app) {
      const doc = readAll();
      return doc.apps[app] ? { ...doc.apps[app] } : null;
    },
    set(app, secret) {
      const id = String(app || "").trim();
      if (!/^[a-z][a-z0-9]*$/.test(id)) throw new Error("app secrets: an app id is lowercase letters and digits");
      const doc = readAll();
      doc.apps[id] = normalizeSecret(secret);
      writeAll(doc);
      return { app: id, stored: true, path };
    },
    remove(app) {
      const doc = readAll();
      if (!(app in doc.apps)) return { app, removed: false };
      delete doc.apps[app];
      writeAll(doc);
      return { app, removed: true };
    },
  };
}
