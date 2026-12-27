/* Adapter for the whole MIT lukeed/mri 1.2.0 part in vendor/mri.

   The upstream package.json does not set "type": "module" for its ESM source,
   so a direct .js import makes Node print a typeless-package warning to stderr.
   Load the exact vendored source as an ES module through a data URL instead;
   the vendor tree stays untouched and CLI help keeps stderr clean. */
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../../vendor/mri/src/index.js", import.meta.url), "utf8");
const { default: mri } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

/** Flags whose next argument is their string value. */
export const REMIND_VALUE_FLAGS = Object.freeze(["file", "now", "chat", "repeat", "add", "cancel", "snooze", "until", "prompt", "status", "next", "edit", "text", "at"]);

/** Flags that stand alone as booleans. */
export const REMIND_BOOLEAN_FLAGS = Object.freeze(["due", "list", "check", "help"]);

/** Parse reminder CLI arguments with mri, keeping value flags as strings. */
export function parseRemindFlags(argv = []) {
  return mri(Array.isArray(argv) ? argv.map(String) : [], {
    string: [...REMIND_VALUE_FLAGS],
    boolean: [...REMIND_BOOLEAN_FLAGS],
  });
}

/** The first value of a flag, or the fallback when it is missing or boolean. */
export function flagValue(flags, name, fallback = "") {
  const value = flags?.[name];
  if (value === undefined || value === null || value === false || value === true) return fallback;
  const picked = Array.isArray(value) ? value[0] : value;
  return picked === undefined || picked === null ? fallback : String(picked);
}

/** True when a flag is present and not explicitly false. */
export function hasFlag(flags, name) {
  return flags?.[name] !== undefined && flags?.[name] !== false;
}
