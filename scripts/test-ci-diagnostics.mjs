#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ci-diagnostics — a step that fails must say why.

   Two CI failures went the same way: the step exited non-zero and the log
   held only warnings from the platform (MESA, dbind) — no line from our own
   code. The tauri job timed out with an empty page log (run 49100324817) and
   the browse job threw ERR_INVALID_ARG_TYPE with nothing before it.

   This test reads the workflows, finds every `scripts/*.mjs` a step runs, and
   asserts the script prints at least one line of its own. A script that can
   exit 1 while printing nothing fails here, in a second, on the device.

   What it does not prove: that the printed line names the cause. That is the
   job of the message, and the tests next to each script.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOWS = join(ROOT, ".github", "workflows");

/** Every `scripts/x.mjs` a workflow runs, with the file that runs it. */
function invokedScripts() {
  const found = [];
  for (const workflow of readdirSync(WORKFLOWS).filter((name) => name.endsWith(".yml"))) {
    const text = readFileSync(join(WORKFLOWS, workflow), "utf8");
    for (const match of text.matchAll(/node\s+(?:(?:--test\s+)|(?:--import\s+\.\.\/\.\.\/scripts\/[\w.-]+\.mjs\s+))?((?:scripts\/)[\w./-]+\.mjs)/g)) {
      // Clipfarm packaging runs its binary fetcher from the vendored directory.
      const script = workflow === "clipfarm-installers.yml" && match[1] === "scripts/fetch-binaries.mjs"
        ? join("vendor", "clipfarm", match[1])
        : match[1];
      found.push({ script, workflow });
    }
  }
  return found;
}

test("every script a workflow runs prints a line of its own", () => {
  const scripts = invokedScripts();
  assert.ok(scripts.length > 10, `expected the workflows to run our scripts, found ${scripts.length}`);
  const silent = [];
  for (const { script, workflow } of scripts) {
    const source = readFileSync(join(ROOT, script), "utf8");
    // A test runner's own reporter prints every test and every failure, so a
    // node:test suite is never silent. A gate has to print for itself.
    const runner = /from "node:test"/.test(source);
    const prints = runner || /console\.(log|error|warn|info)\(|^\s*say\(/m.test(source);
    if (!prints) silent.push(`${script} (run by ${workflow})`);
  }
  assert.deepEqual(silent, [], `a step that fails without naming a cause: ${silent.join(", ")}`);
});

test("the tauri proof names its cause on every path out", () => {
  const source = readFileSync(join(ROOT, "scripts", "tauri-window.mjs"), "utf8");
  assert.match(source, /tauri-window: page reported/, "a boot report is printed");
  assert.match(source, /tauri-window: FAILED/, "a timeout is printed");
  assert.match(source, /out\.slice\(-2000\)/, "the child's own output is printed on failure");
  assert.match(source, /boot failed/, "a page error is reported by the page, not swallowed");
  assert.match(source, /on_page_load/, "the host says when a page arrives, so silence is diagnosable");
});

test("the browse proof names the note's slug only through saveNote's return", () => {
  // Run 49133394517: moving the write into saveNote() left `${slug}` behind in
  // the screenshot lines, so the run died with "ReferenceError: slug is not
  // defined" after the note was already saved. One use is the function's own
  // template; the run must reach the value through `saved`.
  const source = readFileSync(join(ROOT, "scripts", "ava-browse-proof.mjs"), "utf8");
  const bare = source.split("${slug}").length - 1;
  assert.equal(bare, 1, `a bare \${slug} outside saveNote is an undefined name at run time (found ${bare})`);
  assert.equal(source.split("saved.slug").length - 1, 3, "the note and both screenshot lines use saved.slug");
});

test("the browse proof writes the note through the path the test also uses", () => {
  const source = readFileSync(join(ROOT, "scripts", "ava-browse-proof.mjs"), "utf8");
  assert.match(source, /export function saveNote\(/, "the write path is exported for a test");
  assert.match(source, /mkdirSync\(dir, \{ recursive: true \}\)/, "the directory is made with the sync call");
  assert.match(source, /saveNote\(\{ read \}\)/, "the scheduled run calls that same function");
});
