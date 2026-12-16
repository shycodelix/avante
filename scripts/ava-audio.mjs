#!/usr/bin/env node
// Offline preset lookup. Only an explicit part name opens that part's data.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, readRegistry } from "./vendor-agents.mjs";

const parts = ["bark", "helio-sequencer", "riffusion-hobby"];

export function audioCatalog(name) {
  if (!parts.includes(name)) throw new Error(`Choose one of ${parts.join(", ")}`);
  const part = readRegistry().repos.find((entry) => entry.name === name);
  if (!part?.optIn || part.folder !== `vendor/${name}`) throw new Error("Missing opt-in audio part");
  const read = (path) => {
    const data = readFileSync(join(ROOT, part.folder, path));
    if (createHash("sha256").update(data).digest("hex") !== part.files[path]) {
      throw new Error(`Audio data differs from the pin in ${part.folder}/${path}`);
    }
    return data;
  };

  if (name === "helio-sequencer") {
    // The upstream JSON includes whole-line comments. The period distinguishes
    // scales with the same name in different equal divisions of the octave.
    const source = read("Resources/scales.json").toString().replace(/^\s*\/\/.*$/gm, "");
    return JSON.parse(source).scales.scale.map(({ name, period, intervals }) => {
      const steps = [0];
      for (const delta of intervals.split(" ")) steps.push(steps.at(-1) + Number(delta));
      return { id: `${period}/${name}`, period, steps };
    });
  }

  const bark = name === "bark";
  const pattern = bark ? /^bark\/assets\/prompts\/((?:v2\/)?[\w-]+)\.npz$/ : /^seed_images\/([\w-]+)\.png$/;
  const presets = [];
  for (const path of Object.keys(part.files)) {
    const match = path.match(pattern);
    if (!match) continue;
    const id = match[1];
    const data = read(path);
    const file = `${part.folder}/${path}`;
    if (bark) {
      presets.push({ id, file, history_prompt: id });
    } else {
      presets.push({ id, file, kind: id.startsWith("mask_") ? "mask" : "seed",
        width: data.readUInt32BE(16), height: data.readUInt32BE(20) });
    }
  }
  return presets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [name, id] = process.argv.slice(2);
  try {
    const rows = name ? audioCatalog(name) : parts;
    const result = id === undefined ? rows : rows.find((row) => row.id === id);
    if (!result) throw new Error(`Unknown preset. List IDs with npm run audio -- ${name}`);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
