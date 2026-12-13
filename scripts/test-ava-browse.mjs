#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-browse — Part H's policy, against a fake page.

   The real Chromium proof is scripts/ava-browse-proof.mjs in CI. This test
   holds the policy itself: timeouts, the page budget, and the hard block on
   payment / sign-in / destructive pages (read-only there, never acted on).
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createBrowseTool, isReadOnlyPage, isReadOnlyUrl, knowledgeNote,
} from "../packages/avante-engine-sdk/src/ava-browse.js";
// The scheduled run's own write path (scripts/ava-browse-proof.mjs exports it
// for this test), so a file the CI run cannot write fails here first.
import { saveNote } from "./ava-browse-proof.mjs";

test("the browse run writes a note file with its source and its date", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-knowledge-"));
  try {
    const read = { url: "https://example.com/facts", title: "Facts", text: "  a   fact  ", readOnly: false };
    const saved = saveNote({ read, dir, date: "2026-12-13" });
    assert.equal(saved.slug, "example-com");
    const file = readFileSync(saved.file, "utf8");
    assert.match(file, /^# Facts/);
    assert.match(file, /- Source: https:\/\/example\.com\/facts/);
    assert.match(file, /- Read: 2026-12-13/);
    assert.match(file, /a fact/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function fakePage({ url = "https://example.com/", title = "Example", text = "hello world", hang = false } = {}) {
  const calls = [];
  const page = {
    calls,
    _url: url,
    goto: async (u) => { if (hang) return new Promise(() => {}); page._url = u; calls.push(`goto ${u}`); },
    title: async () => title,
    text: async () => (hang ? new Promise(() => {}) : text),
    links: async () => [{ text: "more", href: "https://example.com/more" }],
    click: async (sel) => { calls.push(`click ${sel}`); },
    type: async (sel, value) => { calls.push(`type ${sel} ${value}`); },
    screenshot: async (path) => { calls.push(`shot ${path}`); },
    eval: async (js) => (js.includes("title") ? title : 42),
    url: () => page._url,
  };
  return page;
}

test("open, read and eval work on an ordinary page", async () => {
  const page = fakePage();
  const tool = createBrowseTool({ pageLike: page });
  const opened = await tool.open("https://example.com/");
  assert.equal(opened.readOnly, false);
  const read = await tool.read();
  assert.match(read.text, /hello world/);
  assert.equal(read.links.length, 1);
  assert.deepEqual(await tool.eval("document.title"), { value: "Example" });
  await tool.type("#q", "avante");
  assert.ok(page.calls.includes("type #q avante"));
});

test("the page budget stops a run that keeps opening", async () => {
  const tool = createBrowseTool({ pageLike: fakePage(), pageBudget: 2 });
  await tool.open("https://example.com/a");
  await tool.open("https://example.com/b");
  await assert.rejects(tool.open("https://example.com/c"), /page budget/);
});

test("every call times out instead of hanging", async () => {
  const tool = createBrowseTool({ pageLike: fakePage({ hang: true }), timeoutMs: 30 });
  await assert.rejects(tool.open("https://example.com/"), /timed out/);
});

test("payment and sign-in pages are read-only: reads pass, actions refuse", async () => {
  assert.equal(isReadOnlyUrl("https://shop.example/checkout/pay"), true);
  assert.equal(isReadOnlyPage({ url: "https://example.com/", title: "Sign in", text: "sign in to continue" }), true);

  const page = fakePage({ url: "https://example.com/checkout", text: "pay now, credit card" });
  const tool = createBrowseTool({ pageLike: page });
  const opened = await tool.open("https://example.com/checkout");
  assert.equal(opened.readOnly, true);
  const read = await tool.read();
  assert.match(read.text, /pay now/);
  await assert.rejects(tool.click("#pay"), /read-only/);
  await assert.rejects(tool.type("#card", "4111"), /read-only/);
  await assert.rejects(tool.eval("document.title"), /read-only/);
});

test("eval is read-only page state: mutations refuse", async () => {
  const tool = createBrowseTool({ pageLike: fakePage() });
  await tool.open("https://example.com/");
  await assert.rejects(tool.eval("document.querySelector('a').click()"), /read-only/);
  await assert.rejects(tool.eval("el.innerHTML = 'x'"), /read-only/);
});

test("a read page becomes a knowledge note with source and date", () => {
  const note = knowledgeNote({
    read: { url: "https://example.com/facts", title: "Facts", text: "  a   fact  ", readOnly: false },
    date: "2026-12-12",
  });
  assert.equal(note.kind, "knowledge-note");
  assert.equal(note.source, "https://example.com/facts");
  assert.equal(note.date, "2026-12-12");
  assert.equal(note.text, "a fact");
});
