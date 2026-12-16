#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-settings — the CLI entry point for settings control (Ava part 12).

   The shared logic is `packages/avante-engine-sdk/src/settings.js`; the data is
   `registry/settings.json`. Every other entry point loads the same two. This
   script is the thin node side: read the table, apply one change, print one line.

     node scripts/ava-settings.mjs list
     node scripts/ava-settings.mjs get <id>
     node scripts/ava-settings.mjs set <id> <value>
     node scripts/ava-settings.mjs say "make the text larger"   # parse a message
     node scripts/ava-settings.mjs --check                      # schema is valid

   State is held in `memory/settings.json`, which only this user's host writes.
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SETTINGS_PATH,
  assertSchema,
  defaults,
  applySetting,
  describeChange,
  renderSettings,
  parseSettingRequest,
} from "../packages/avante-engine-sdk/src/settings.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STATE_PATH = join(ROOT, "memory", "settings.json");

export function loadSettingsSchema(root = ROOT) {
  return assertSchema(JSON.parse(readFileSync(join(root, SETTINGS_PATH), "utf8")));
}

function loadState(schema) {
  const base = defaults(schema);
  if (!existsSync(STATE_PATH)) return base;
  try {
    return { ...base, ...JSON.parse(readFileSync(STATE_PATH, "utf8")) };
  } catch {
    return base;
  }
}

function saveState(state) {
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function main(argv) {
  const schema = loadSettingsSchema();
  const [command, ...rest] = argv;

  if (command === "--check") {
    console.log(`settings: ${schema.settings.length} settings, table valid`);
    return 0;
  }
  if (command === "list" || command === undefined) {
    console.log(renderSettings(schema, loadState(schema)));
    return 0;
  }
  if (command === "get") {
    const state = loadState(schema);
    const id = rest[0];
    if (!(id in state)) {
      console.error(`no setting called "${id}"`);
      return 1;
    }
    console.log(String(state[id]));
    return 0;
  }
  if (command === "set" || command === "say") {
    const state = loadState(schema);
    let change;
    if (command === "say") {
      change = parseSettingRequest(schema, rest.join(" "), state);
      if (!change) {
        console.error("no setting change read from that");
        return 1;
      }
    } else {
      change = { id: rest[0], value: rest.slice(1).join(" ") };
    }
    const result = applySetting(schema, state, change.id, change.value);
    if (!result.ok) {
      console.error(result.reason);
      return 1;
    }
    if (!result.changed) {
      console.log(`${result.change.label} is already ${describeChange(result.change).split(" → ")[1]}`);
      return 0;
    }
    saveState(result.state);
    console.log(describeChange(result.change));
    return 0;
  }

  console.error(`unknown command: ${command}`);
  return 1;
}

process.exit(main(process.argv.slice(2)));
