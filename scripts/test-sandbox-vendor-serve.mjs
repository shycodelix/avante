#!/usr/bin/env node
/* R-550 follow-up: the sandbox example and capture/bench servers must serve
   repo-root vendor/ files too, because SDK adapters import them from browser
   modules. Before the fix, /vendor/fnv1a/index.js returned 404 and the sandbox
   page stayed on "walking to the buoy". */
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

test("R-550 follow-up: sandbox servers serve root vendor files and all four servers route /vendor/", async () => {
  for (const file of ["examples/sandbox-space/serve.mjs", "examples/site-min/serve.mjs", "scripts/capture-sandbox.mjs", "scripts/bench-runner.mjs"]) {
    assert.match(read(file), /\/vendor\//, `${file} routes repo-root vendor files`);
  }
  const port = await freePort();
  const child = spawn(process.execPath, ["examples/sandbox-space/serve.mjs", String(port)], { cwd: ROOT, stdio: "ignore" });
  try {
    const origin = `http://127.0.0.1:${port}`;
    let response = null;
    for (let i = 0; i < 40; i += 1) {
      try {
        response = await fetch(`${origin}/vendor/fnv1a/index.js`);
        if (response.status === 200) break;
      } catch { /* server still starting */ }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.ok(response, "sandbox server answered");
    assert.equal(response.status, 200, "vendor/fnv1a/index.js is served");
    assert.match(await response.text(), /export default function fnv1a/);
    const sandbox = await fetch(`${origin}/packages/avante-engine-sdk/src/sandbox.js`);
    assert.equal(sandbox.status, 200, "SDK files are still served");
    const page = await fetch(`${origin}/`);
    assert.equal(page.status, 200);
  } finally {
    child.kill();
  }
});
