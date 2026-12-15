/* ---------------------------------------------------------------------------
   The chat secret store, outside the chat and outside the repo.

   Default: `~/.avante/secrets/chat.json`, mode 0600, directory mode 0700.
   A path under this repository is refused before any secret is read or
   written. Values are never printed by this module. The pure rule for
   scrubbing and resolve lives in `packages/avante-engine-sdk/src/ava-secrets.js`.
   --------------------------------------------------------------------------- */

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function chatSecretStorePath(env = process.env) {
  if (env.AVANTE_CHAT_SECRETS) return resolve(env.AVANTE_CHAT_SECRETS);
  return join(env.HOME || homedir(), ".avante", "secrets", "chat.json");
}

export function assertOutsideRepo(file, root = ROOT) {
  const target = resolve(file);
  const rel = relative(resolve(root), target);
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`chat secrets: refusing ${target} because it is inside the repository; use the engine secret store outside the repo`);
  }
  return target;
}

export function createChatSecretFileStore({ file = chatSecretStorePath(), root = ROOT } = {}) {
  const path = assertOutsideRepo(file, root);
  const readAll = () => {
    if (!existsSync(path)) return { version: 1, secrets: {} };
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.secrets || typeof parsed.secrets !== "object") {
      throw new Error(`chat secrets: ${path} is not a secret store`);
    }
    return { version: 1, secrets: { ...parsed.secrets } };
  };
  const writeAll = (doc) => {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    try { chmodSync(dirname(path), 0o700); } catch { /* filesystem without modes */ }
    writeFileSync(path, `${JSON.stringify({ version: 1, secrets: doc.secrets }, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    try { chmodSync(path, 0o600); } catch { /* filesystem without modes */ }
  };
  return {
    path,
    get(name) {
      const doc = readAll();
      return Object.prototype.hasOwnProperty.call(doc.secrets, name) ? String(doc.secrets[name]) : null;
    },
    set(name, value) {
      const id = String(name || "").trim();
      if (!/^[a-z][a-z0-9_-]*$/.test(id)) throw new Error("chat secrets: a name is lowercase letters, digits, - or _");
      const secret = String(value ?? "");
      if (!secret || /[\r\n]/.test(secret)) throw new Error("chat secrets: a one-line value is required");
      const doc = readAll();
      doc.secrets[id] = secret;
      writeAll(doc);
      return { name: id, stored: true };
    },
    remove(name) {
      const doc = readAll();
      if (!(name in doc.secrets)) return { name, removed: false };
      delete doc.secrets[name];
      writeAll(doc);
      return { name, removed: true };
    },
    list() { return { ...readAll().secrets }; },
  };
}
