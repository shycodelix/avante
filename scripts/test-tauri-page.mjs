#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-tauri-page — the page the tauri job boots, without the window.

   The job itself needs WebKitGTK and xvfb. Two of its failures did not: the
   page imported the app by an absolute URL that the embedded `dist/` does not
   serve, and nothing reported a boot either way (run 49098924556). This test
   boots the same exported page in Node against a stub document, so a broken
   import path or a silent failure fails here in a second, not in CI in 60.

   `node scripts/test-tauri-page.mjs`
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { APP_HTML, writeDist } from "./tauri-window.mjs";

/** The inline module the page runs, as its own file beside the copied app. */
function pageModule(dir) {
  const match = APP_HTML.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(match, "the proof page must carry one module script");
  const file = join(dir, "page.mjs");
  writeFileSync(file, match[1]);
  return file;
}

function stubDom() {
  const element = { textContent: "loading" };
  const document = { title: "avante-app tauri proof", getElementById: () => element };
  const window = {};
  globalThis.document = document;
  globalThis.window = window;
  return { document, window, element };
}

test("the page loads the app from the embedded dist and reports the boot", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-tauri-page-"));
  try {
    writeDist(dir);
    const { document, window } = stubDom();
    await import(pathToFileURL(pageModule(dir)).href);
    for (let i = 0; i < 100 && !window.__appBooted; i += 1) await new Promise((r) => setTimeout(r, 10));
    assert.equal(window.__appBooted, true, "the page must boot from a relative import");
    assert.equal(document.title, "app loaded: main");
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a broken app import is reported as boot failed, not left silent", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-tauri-page-"));
  try {
    writeDist(dir);
    unlinkSync(join(dir, "packages", "avante-app", "src", "settings.js"));
    const { document, window } = stubDom();
    await import(pathToFileURL(pageModule(dir)).href);
    for (let i = 0; i < 100 && !document.title.startsWith("boot failed"); i += 1) await new Promise((r) => setTimeout(r, 10));
    assert.equal(window.__appBooted, false);
    assert.match(document.title, /^boot failed: /, "the failure must reach the job by name");
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the Rust proof reports the message to the job's marker file", () => {
  const script = readFileSync(join(fileURLToPath(import.meta.url), "..", "tauri-window.mjs"), "utf8");
  assert.match(script, /fn proof_report\(message: String\)/);
  assert.match(script, /AVANTE_TAURI_PROOF_MARKER/);
  assert.match(script, /withGlobalTauri": true/);
});
