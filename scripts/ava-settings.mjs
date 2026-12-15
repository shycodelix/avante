#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-settings — change the app's settings and show the result at once.

     node scripts/ava-settings.mjs show
     node scripts/ava-settings.mjs set theme dark
     node scripts/ava-settings.mjs set sounds=off textSize=18
     node scripts/ava-settings.mjs reset
     node scripts/ava-settings.mjs "/settings text size 18 and bigger text"
     node scripts/ava-settings.mjs check

   The store is the app's own crash-safe settings store
   (`packages/avante-app/src/settings.js`), over a map file outside the repo:
   ~/.avante/settings.json (AVANTE_SETTINGS_HOME moves it). Every `set` goes
   through store.set(), so it saves and notifies synchronously and the reply
   names every changed field with its new value.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createSettingsStore, SETTINGS_KEY, SETTINGS_BACKUP_KEY } from "../packages/avante-app/src/settings.js";
import {
  DEFAULT_SETTINGS, SETTING_FIELDS, parseSettingValue, settingField, settingsCommand, settingsLine, validateSettings,
} from "../packages/avante-engine-sdk/src/settings.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function settingsFile(env = process.env) {
  if (env.AVANTE_SETTINGS_FILE) return resolve(env.AVANTE_SETTINGS_FILE);
  const home = env.AVANTE_SETTINGS_HOME ? resolve(env.AVANTE_SETTINGS_HOME) : join(env.HOME || homedir(), ".avante");
  return join(home, "settings.json");
}

export function assertSettingsFileOutsideRepo(file, root = ROOT) {
  const target = resolve(file);
  const rel = relative(resolve(root), target);
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`settings: refusing ${target} because it is inside the repository; use the store outside the repo`);
  }
  return target;
}

/** A tiny synchronous map file that speaks the storage shape the app store wants. */
export function createFileStorage(file) {
  assertSettingsFileOutsideRepo(file);
  const read = () => {
    if (!existsSync(file)) return {};
    try {
      const value = JSON.parse(readFileSync(file, "utf8"));
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  };
  let map = read();
  const save = () => {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    const temp = `${file}.tmp`;
    writeFileSync(temp, `${JSON.stringify(map, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    renameSync(temp, file);
  };
  return {
    file,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
    },
    setItem(key, value) {
      map[key] = String(value);
      save();
    },
    removeItem(key) {
      if (Object.prototype.hasOwnProperty.call(map, key)) {
        delete map[key];
        save();
      }
    },
  };
}

export function createSettings({ file = settingsFile(), now = () => Date.now() } = {}) {
  const storage = createFileStorage(file);
  const store = createSettingsStore({
    storage,
    defaults: DEFAULT_SETTINGS,
    validate: (value) => validateSettings(value).ok,
  });
  const loadedFrom = store.load();
  return { store, storage, file, loadedFrom, now };
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const rest = args.filter((part) => part !== "--json");
  const controller = createSettings({ file: settingsFile() });
  const { store } = controller;

  if (!rest.length || rest[0] === "show") {
    const command = settingsCommand("/settings", { store });
    if (json) console.log(JSON.stringify({ reply: command.reply, settings: store.get(), view: command.view }, null, 2));
    else console.log(command.reply);
    return 0;
  }

  if (rest[0] === "check" || rest.includes("--check")) {
    const problems = [];
    const raw = existsSync(controller.file) ? readFileSync(controller.file, "utf8") : "";
    if (raw) {
      let map;
      try {
        map = JSON.parse(raw);
      } catch {
        problems.push(`${controller.file} is not JSON`);
        map = null;
      }
      if (map && typeof map === "object") {
        for (const key of [SETTINGS_KEY, SETTINGS_BACKUP_KEY]) {
          if (map[key] === undefined) continue;
          let value;
          try {
            value = JSON.parse(map[key]);
          } catch {
            problems.push(`${key} is not JSON`);
            continue;
          }
          const checked = validateSettings(value);
          if (!checked.ok) problems.push(`${key}: ${checked.errors.join("; ")}`);
        }
      }
    }
    if (problems.length) {
      for (const problem of problems) console.error(`ava-settings: ${problem}`);
      return 1;
    }
    const checked = validateSettings(store.get());
    if (!checked.ok) {
      for (const error of checked.errors) console.error(`ava-settings: ${error}`);
      return 1;
    }
    console.log(`ava-settings: ok — loaded from ${controller.loadedFrom}; ${settingsLine(checked.settings)}`);
    return 0;
  }

  if (rest[0] === "reset") {
    const command = settingsCommand("/settings reset", { store });
    if (json) console.log(JSON.stringify(command, null, 2));
    else console.log(command.reply);
    return command.action === "error" ? 1 : 0;
  }

  if (rest[0] === "set") {
    const pieces = rest.slice(1).map((part) => {
      if (/^[A-Za-z][A-Za-z0-9_-]*=/.test(part)) return part;
      const eq = /^([A-Za-z][A-Za-z0-9_-]*)$/.exec(part);
      return eq ? `${eq[1]}` : part;
    });
    // `set theme dark sounds off` -> `theme=dark sounds=off` when tokens pair up.
    let line;
    if (pieces.length >= 2 && pieces.length % 2 === 0 && pieces.every((part, index) => (index % 2 === 0 ? settingField(part) : !settingField(part) && !part.includes("=")))) {
      const pairs = [];
      for (let i = 0; i < pieces.length; i += 2) pairs.push(`${pieces[i]}=${pieces[i + 1]}`);
      line = `/settings ${pairs.join(" ")}`;
    } else {
      line = `/settings ${pieces.join(" ")}`;
    }
    const command = settingsCommand(line, { store });
    if (json) console.log(JSON.stringify(command, null, 2));
    else console.log(command.reply);
    return command.action === "error" ? 1 : 0;
  }

  const line = rest.join(" ");
  if (/^\/settings\b/i.test(line)) {
    const command = settingsCommand(line, { store });
    if (json) console.log(JSON.stringify(command, null, 2));
    else console.log(command.reply);
    return command.action === "error" ? 1 : 0;
  }

  console.error('usage: ava-settings show | set <key> <value> [key2 value2] | reset | check | "/settings theme dark"');
  return 2;
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`ava-settings: ${String(error.message || error)}`);
    process.exitCode = 1;
  }
}
