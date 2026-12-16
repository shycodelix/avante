#!/usr/bin/env node
/* R-013 #35: run every package's tiny demo and print one line each. */
import { readdirSync } from "node:fs";
const files = readdirSync(new URL("./demos/", import.meta.url)).filter((f) => f.endsWith(".mjs")).sort();
for (const file of files) {
  const { default: run } = await import(`./demos/${file}`);
  console.log(`${file.replace(/\.mjs$/, "")}: ${await run()}`);
}
