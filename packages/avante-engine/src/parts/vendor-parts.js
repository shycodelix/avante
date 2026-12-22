/* ---------------------------------------------------------------------------
   Separate absorbed parts: Freemilk, Freebuff, jsonrepair, cockatiel and TypeChat.

   Each upstream part stays whole in its own folder under vendor/ with its own
   licence and AVANTE-PROVENANCE.md. Nothing here copies a byte of their source
   into Avante's MIT files; this module is the wiring only: a registry of part
   folders, an opt-in gate (off unless the caller asks) and a bounded read that
   refuses paths outside the part folder.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export const VENDOR_PARTS = Object.freeze([
  Object.freeze({
    id: "freemilk-bridge",
    name: "FreeMilk (Milq) bridge for 9Router",
    repo: "https://github.com/keicodex/freemilk-bridge",
    commit: "5b62c7651d9e609a70ce6b9c27ec5f5278008008",
    folder: "vendor/freemilk-bridge",
    licence: "MIT",
    entry: "bridge.py",
    env: "AVANTE_FREEMILK_BRIDGE",
    note: "Whole repository, separate opt-in part. Pooled account login stays Python; Avante never imports it into the MIT tree.",
  }),
  Object.freeze({
    id: "freebuff",
    name: "Freebuff limit nudge and session components",
    repo: "https://github.com/CodebuffAI/freebuff",
    commit: "503f89ba972e323f738608ec6e0d9be67bb01032",
    folder: "vendor/freebuff",
    licence: "Apache-2.0",
    entry: "common/src/util/freebuff-limit-nudge.ts",
    env: "AVANTE_FREEBUFF_COMPONENT",
    note: "Whole component files, separate opt-in part. The nudge and session types stay in their own folder, never copied into Avante source.",
  }),
  Object.freeze({
    id: "jsonrepair",
    name: "jsonrepair for Ava tool-call JSON",
    repo: "https://github.com/josdejong/jsonrepair",
    commit: "4a80ed87fb1155db064945bc2aa4f6b4f4e89c27",
    folder: "vendor/jsonrepair",
    licence: "ISC",
    entry: "lib/esm/index.js",
    env: "AVANTE_JSONREPAIR",
    note: "Published jsonrepair@3.15.0 package files, separate part. Imported from vendor only by parseModelToolCalls; never copied into Avante source.",
  }),
  Object.freeze({
    id: "cockatiel",
    name: "cockatiel retry for the local lane",
    repo: "https://github.com/connor4312/cockatiel",
    commit: "90457f5f066de747f70c3df89d897b23ef11195e",
    folder: "vendor/cockatiel",
    licence: "MIT",
    entry: "dist/index.js",
    env: "AVANTE_COCKATIEL",
    note: "Published cockatiel@4.0.0 package files, separate part. Imported from vendor only by the local lane retry; never copied into Avante source.",
  }),
  Object.freeze({
    id: "typechat",
    name: "TypeChat typed action for the CLI agent",
    repo: "https://github.com/microsoft/TypeChat",
    commit: "1d86acc1c0579197487588f9823b81a75d56588d",
    folder: "vendor/typechat",
    licence: "MIT",
    entry: "dist/esm/index.js",
    env: "AVANTE_TYPECHAT",
    note: "Whole TypeChat typescript/ component with its core dist/esm, separate part. Imported from vendor only by typed-action.js; never copied into Avante source.",
  }),
]);

export function partById(id) {
  return VENDOR_PARTS.find((part) => part.id === id) ?? null;
}

/** Opt-in: a part runs only when its own env flag is exactly "1". */
export function isPartEnabled(part, env = process.env) {
  return Boolean(part && env && env[part.env] === "1");
}

/**
 * Read one file from inside a part folder. Returns null when the part is off,
 * missing, or the requested path would escape the part folder.
 */
export function readPartFile(id, path = "", { root = process.cwd(), env = process.env } = {}) {
  const part = partById(id);
  if (!part || !isPartEnabled(part, env)) return null;
  const base = resolve(root, part.folder);
  const target = resolve(base, path || part.entry);
  const rel = relative(base, target);
  if (rel.startsWith("..") || rel.startsWith("/") || rel.includes(`..${"/"}..`)) return null;
  if (!existsSync(target)) return null;
  return readFileSync(target, "utf8");
}
