#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   skill-route — the CLI face of the shared skill router.

   The CLI, the Ava bot (bot-task) and heartbeats all call `pickSkills` in
   `packages/avante-engine-sdk/src/skills.js`. This wrapper is the command
   line's way in; it reads the same `registry/skills.json` and prints one or
   two picks, never more.

     node scripts/skill-route.mjs --text "a Rust and WASM change" --repo avante --surface command
     node scripts/skill-route.mjs --json --text "local whisper voice note" --surface chat
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { pickSkills, pickSkillsForEntryPoint, skillListFor, skillsLine, surfaceForEntryPoint, whyReport } from "../packages/avante-engine-sdk/src/skills.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The one router call every surface shares; no surface gets its own copy. */
export function routeSkills({ registry = null, root = ROOT, text = "", repo = "avante", surface = "command", entryPoint = null, limit = 2, state = {}, now = Date.now() } = {}) {
  const doc = registry || JSON.parse(readFileSync(join(root, "registry/skills.json"), "utf8"));
  if (entryPoint !== null) {
    return pickSkillsForEntryPoint({ registry: doc, entryPoint, text, repo, limit, state, now });
  }
  return pickSkills({ registry: doc, text, repo, surface, limit, state, now });
}

/** The full list, identical for telegram, desktop, cli and engine. */
export function listSkills({ registry = null, root = ROOT, entryPoint = "cli" } = {}) {
  const doc = registry || JSON.parse(readFileSync(join(root, "registry/skills.json"), "utf8"));
  return skillListFor(doc, entryPoint);
}

function argsOf(argv) {
  const out = { json: false, why: false, list: false, limit: 2, text: "", repo: "avante", surface: "command", entryPoint: null };
  const rest = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") out.json = true;
    else if (arg === "--why") out.why = true;
    else if (arg === "--list") out.list = true;
    else if (arg === "--text" || arg === "--repo" || arg === "--surface" || arg === "--entry" || arg === "--limit" || arg === "--registry") {
      const key = arg.slice(2);
      const value = argv[index + 1] ?? "";
      index += 1;
      if (key === "limit") out.limit = Number(value);
      else if (key === "registry") out.registryPath = value;
      else if (key === "entry") out.entryPoint = value;
      else out[key] = value;
    } else if (!arg.startsWith("--")) rest.push(arg);
  }
  if (!out.text) out.text = rest.join(" ");
  return out;
}

export function main(argv = process.argv.slice(2)) {
  const args = argsOf(argv);
  let surface = args.surface;
  if (args.entryPoint !== null) {
    try {
      surface = surfaceForEntryPoint(args.entryPoint);
    } catch (error) {
      console.error(`skill-route: ${error.message}`);
      return 2;
    }
  }
  const registry = args.registryPath ? JSON.parse(readFileSync(resolve(args.registryPath), "utf8")) : null;
  if (args.list) {
    const doc = registry || JSON.parse(readFileSync(join(ROOT, "registry/skills.json"), "utf8"));
    const list = skillListFor(doc, args.entryPoint ?? "cli");
    if (args.json) console.log(JSON.stringify({ entry: args.entryPoint ?? "cli", skills: list }));
    else console.log(list.map((skill) => skill.name).join("\n"));
    return 0;
  }
  if (!String(args.text).trim()) {
    console.error("skill-route: give a request with --text \"...\"");
    return 2;
  }
  const picks = routeSkills({
    registry,
    text: args.text,
    repo: args.repo,
    surface,
    entryPoint: args.entryPoint,
    limit: args.limit,
  });
  if (args.json) {
    console.log(JSON.stringify({ surface, repo: args.repo, picks, line: skillsLine(picks), why: whyReport(picks) }));
  } else {
    console.log(skillsLine(picks));
    if (args.why) for (const line of whyReport(picks)) console.log(`  ${line}`);
  }
  return 0;
}

if (process.argv[1] && basename(process.argv[1]) === "skill-route.mjs") {
  process.exit(main());
}
