#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { verifyRadioFixture, decodeRadioFixture } from "./lib/kanda-radio.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
try {
  const catalog = JSON.parse(readFileSync(join(root, "registry/kanda-radio.json"), "utf8"));
  const result = process.argv.includes("--decode") ? decodeRadioFixture(catalog, root) : verifyRadioFixture(catalog, root);
  // The original asset is a non-runtime test fixture, not a public radio release.
  console.log("kanda-radio: original fixture verified (not released)", JSON.stringify({ ...result, path: "tests/fixtures/kanda-radio/b2-superstar.mp3" }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
