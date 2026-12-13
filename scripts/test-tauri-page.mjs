#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-tauri-page — the page the tauri job boots, without the window.

   The job itself needs WebKitGTK and xvfb. Three of its failures did not:

     - run 49098924556: the page imported the app by an absolute URL that the
       embedded `dist/` does not serve, so it never loaded;
     - run 49100324817: no boot was ever reported, and a page that says
       nothing is indistinguishable from a window that never appeared.

   This test boots the same exported page in Node against a stub document and
   the real loopback report server, so a broken import path or a silent
   failure fails here in a second, not in CI in 60.

   `node scripts/test-tauri-page.mjs`
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { APP_FILES, reportServer, writeDist } from "./tauri-window.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/** The inline module the page runs, as its own file beside the copied app. */
function pageModule(dir) {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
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
  const reports = await reportServer();
  try {
    writeDist(dir, { reportUrl: reports.url });
    const { document } = stubDom();
    await import(pathToFileURL(pageModule(dir)).href);
    const message = await reports.next(5000);
    assert.equal(message, "app loaded: main", "the page must boot from a relative import");
    assert.equal(document.title, "app loaded: main");
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    await reports.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a broken app import is reported as boot failed, not left silent", async () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-tauri-page-"));
  const reports = await reportServer();
  try {
    writeDist(dir, { reportUrl: reports.url });
    unlinkSync(join(dir, "packages", "avante-app", "src", "settings.js"));
    const { window } = stubDom();
    await import(pathToFileURL(pageModule(dir)).href);
    const message = await reports.next(5000);
    assert.equal(window.__appBooted, false);
    assert.match(message ?? "", /^boot failed: /, "the failure must reach the job by name");
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    await reports.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the host prints page loads and turns compositing off under xvfb", () => {
  const script = readFileSync(join(HERE, "tauri-window.mjs"), "utf8");
  assert.match(script, /on_page_load/, "a page that never arrives must say so in the log");
  assert.match(script, /WEBKIT_DISABLE_COMPOSITING_MODE/);
  // Run 49132267400: a devUrl in the config made the debug build load
  // http://localhost:4319/ — a page nothing serves — instead of the embedded
  // dist/. The config must carry frontendDist only.
  assert.doesNotMatch(script, /"devUrl"/, "no devUrl: the window must load the embedded dist");
  assert.ok(APP_FILES.every((file) => script.includes(`"${file}"`)), "the copied sources are named");
});
