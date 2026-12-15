/* ---------------------------------------------------------------------------
   Node-side skill loader.

   The router stays pure so a browser can import it; this file is the one place
   that reads `registry/skills.json` and the Markdown a skill points at. Vendor
   skills are read from their own `vendor/<name>/.../SKILL.md` path as-is — no
   copy is ever written into Avante's MIT source tree.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveSkill, skillPromptBlock, validateRegistry } from "./skills.js";

export const DEFAULT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");

export function readSkillRegistry(root = DEFAULT_ROOT) {
  const doc = JSON.parse(readFileSync(join(root, "registry/skills.json"), "utf8"));
  return validateRegistry(doc);
}

/** Read a skill's Markdown exactly as it sits on disk. */
export function loadSkillMarkdown(registry, name, { root = DEFAULT_ROOT } = {}) {
  const skill = resolveSkill(registry, name);
  if (!skill) throw new Error(`skill ${name} is not registered`);
  const path = resolve(root, skill.path);
  if (!path.startsWith(resolve(root))) throw new Error(`skill ${name} path escapes the repository`);
  if (!existsSync(path)) throw new Error(`skill ${name} file is missing at ${skill.path}`);
  return { skill, markdown: readFileSync(path, "utf8") };
}

/** The prompt block for one or more picked skills, Markdown unchanged. */
export function skillBlocksFor(root, registry, picks = []) {
  const blocks = [];
  for (const pick of picks) {
    const { skill, markdown } = loadSkillMarkdown(registry, pick.name, { root });
    blocks.push(skillPromptBlock(skill, markdown));
  }
  return blocks;
}
