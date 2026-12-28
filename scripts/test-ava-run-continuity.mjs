#!/usr/bin/env node
/* R471 properties: truthful run continuity across restart and devices from
   engine data only. Interrupted work is never shown as finished; a handoff
   keeps where it came from and where it continues; stale or missing records
   show unknown rather than success. */

import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import * as desktopModule from "../packages/avante-engine-sdk/src/ava-desktop.js";
import {
  buildWorkspotPlan, handoffPiece, parseWorkspotPlan, pieceCompletionWake,
} from "../packages/avante-engine-sdk/src/workspots.js";

const { desktopView, runContinuity, RUN_CONTINUITY_STALE_MS } = desktopModule;
const NOW = Date.parse("2026-12-16T12:00:00+08:00");
const linuxTest = process.platform === "linux" ? test : test.skip;

const PLAN = buildWorkspotPlan({
  goal: "review the patch",
  created: "2026-12-16T12:00:00+08:00",
  pieces: [{ id: "p1", title: "review the patch", workspot: "ava-chat", where: "patches/0004" }],
});

test("R471 handoff keeps where the run came from and where it continues across parse and completion", () => {
  const first = handoffPiece(PLAN, "p1", { workspot: "codex-cloud", where: "workspot://codex-cloud/review-4" });
  assert.equal(first.piece.from, "ava-chat");
  assert.equal(first.piece.fromWhere, "patches/0004");
  assert.equal(first.piece.workspot, "codex-cloud");
  const parsed = parseWorkspotPlan(first.text);
  assert.equal(parsed.pieces[0].workspot, "codex-cloud");
  assert.deepEqual(parsed.handoffs, [{ pieceId: "p1", from: "ava-chat", to: "codex-cloud" }]);
  const done = pieceCompletionWake({ plan: first.text, pieceId: "p1", outcome: "finished", workspot: "codex-cloud" });
  assert.deepEqual(parseWorkspotPlan(done.text).handoffs, [{ pieceId: "p1", from: "ava-chat", to: "codex-cloud" }]);
  const second = handoffPiece(first.text, "p1", { workspot: "laptop", where: "~/patches/0004" });
  assert.deepEqual(parseWorkspotPlan(second.text).handoffs, [{ pieceId: "p1", from: "codex-cloud", to: "laptop" }]);
  assert.equal(parseWorkspotPlan(second.text).pieces[0].workspot, "laptop");
});

linuxTest("R471 an interrupted leased run after a real process restart shows interrupted, never finished", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "ava-r471-"));
  chmodSync(directory, 0o700);
  const handles = [];
  t.after(() => {
    for (const handle of handles) { try { handle.close(); } catch { /* already closed */ } }
    rmSync(directory, { recursive: true, force: true });
  });
  const storeUrl = new URL("./lib/private-run-store.mjs", import.meta.url).href;
  const { openPrivateRunStore } = await import(storeUrl);
  const owner = { ownerId: "owner-r471", grants: [{ projectId: "project-r471", scopes: ["verify"] }] };
  const local = openPrivateRunStore({ directory, now: () => 1_000 });
  handles.push(local);
  const run = local.submit(owner, { projectId: "project-r471", requestId: "req-r471", intent: "synthetic continuity", scope: ["verify"] });
  const claim = local.claim(owner, { projectId: run.projectId, runId: run.runId, expectedRevision: run.revision, leaseMs: 100 });
  assert.equal(claim.run.state, "leased");
  local.close();

  const code = `import { openPrivateRunStore } from ${JSON.stringify(storeUrl)};
const store = openPrivateRunStore({ directory: process.argv[1], now: () => 1_200 });
const snapshot = store.status(JSON.parse(process.argv[2]), { projectId: process.argv[3], runId: process.argv[4] });
store.close();
process.stdout.write(JSON.stringify(snapshot));`;
  const child = spawnSync(process.execPath, [
    "--input-type=module", "-e", code, directory, JSON.stringify(owner), run.projectId, run.runId,
  ], { encoding: "utf8" });
  assert.equal(child.status, 0, child.stderr);
  const snapshot = JSON.parse(child.stdout);
  assert.equal(snapshot.state, "leased");
  assert.equal(snapshot.leaseExpiresAt, 1_100);
  assert.equal(snapshot.updatedAt, 1_000);

  const result = runContinuity([snapshot], { now: 1_200 });
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].status, "interrupted");
  assert.equal(result.rows[0].label, "INTERRUPTED");
  assert.equal(result.rows[0].finished, false);
  assert.match(result.rows[0].line, /interrupted — lease expired, not finished/);
  assert.doesNotMatch(result.rows[0].line, /succeeded/);
  assert.equal(result.localOnly, true);
  assert.equal(result.remote, "unsupported");
  assert.equal(result.push, "unsupported");
});

test("R471 queued, leased, failed and cancelled stay open; only succeeded is finished", () => {
  const base = { runId: "run-1", projectId: "avante", revision: 2, updatedAt: NOW - 1000 };
  const cases = [
    [{ ...base, state: "queued" }, "queued", false],
    [{ ...base, state: "leased", leaseExpiresAt: NOW + 60_000 }, "leased", false],
    [{ ...base, state: "failed" }, "failed", false],
    [{ ...base, state: "cancelled" }, "cancelled", false],
    [{ ...base, state: "succeeded" }, "succeeded", true],
  ];
  for (const [record, status, finished] of cases) {
    const result = runContinuity([record], { now: NOW });
    const row = result.rows[0];
    assert.equal(row.status, status);
    assert.equal(row.finished, finished);
    if (status === "leased") {
      assert.equal(row.active, true);
      assert.match(row.line, /not verified running/);
      assert.equal(row.finished, false);
    }
    assert.equal(row.label, status.toUpperCase());
  }
});

test("R471 property: stale or missing continuity records show unknown, never success", () => {
  assert.equal(RUN_CONTINUITY_STALE_MS, 300_000);
  const fresh = { runId: "run-fresh", projectId: "avante", state: "succeeded", revision: 1, updatedAt: NOW - 1000 };
  assert.equal(runContinuity([fresh], { now: NOW }).rows[0].status, "succeeded");
  assert.equal(runContinuity([fresh], { now: NOW }).rows[0].finished, true);

  const empty = runContinuity([], { now: NOW });
  assert.equal(empty.state, "unknown");
  assert.equal(empty.rows.length, 0);
  assert.match(empty.line, /no continuity record — unknown/);

  const malformed = [
    [null],
    [{}],
    [{ ...fresh, runId: "" }],
    [{ ...fresh, projectId: "" }],
    [{ ...fresh, revision: 0 }],
    [{ ...fresh, updatedAt: undefined }],
    [{ ...fresh, updatedAt: Number.NaN }],
    [{ ...fresh, updatedAt: NOW + 1 }],
    [{ ...fresh, state: "done" }],
    [{ ...fresh, state: "leased", leaseExpiresAt: undefined }],
    [{ ...fresh, updatedAt: NOW - RUN_CONTINUITY_STALE_MS - 1 }],
    [{ ...fresh, state: "leased", leaseExpiresAt: NOW - 1, updatedAt: NOW - RUN_CONTINUITY_STALE_MS - 1 }],
  ];
  for (const input of malformed) {
    const result = runContinuity(input, { now: NOW });
    assert.ok(result.rows.length >= 1, JSON.stringify(input));
    for (const row of result.rows) {
      assert.equal(row.status, "unknown", JSON.stringify(input));
      assert.equal(row.finished, false, JSON.stringify(input));
      assert.match(row.line, /unknown/);
    }
  }

  let seed = 471;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const states = ["queued", "leased", "cancelled", "succeeded", "failed"];
  for (let step = 0; step < 80; step += 1) {
    const staleBy = RUN_CONTINUITY_STALE_MS + 1 + Math.floor(random() * 10_000_000);
    const record = {
      ...fresh,
      runId: `run-${step}`,
      state: states[Math.floor(random() * states.length)],
      updatedAt: NOW - staleBy,
      ...(random() < 0.5 ? { leaseExpiresAt: NOW + 60_000 } : {}),
    };
    const row = runContinuity([record], { now: NOW }).rows[0];
    assert.equal(row.status, "unknown");
    assert.equal(row.finished, false);
    assert.notEqual(row.status, "succeeded");
  }
});

test("R471 the same run has the same state on two devices; a disconnected device is offline and labelled local/unsupported", () => {
  const snapshot = {
    runId: "run-shared", projectId: "avante", state: "leased", revision: 3, fence: 1,
    updatedAt: NOW - 5000, leaseExpiresAt: NOW + 60_000,
  };
  const machines = [
    { id: "this", name: "This computer", connected: true, thisComputer: true },
    { id: "build-box", name: "Build box", connected: false },
  ];
  const here = runContinuity([snapshot], { now: NOW, machines, machine: "this" });
  const away = runContinuity([snapshot], { now: NOW, machines, machine: "build-box" });
  assert.equal(here.rows[0].status, "leased");
  assert.equal(away.rows[0].status, "leased");
  assert.equal(here.offline, false);
  assert.equal(away.offline, true);
  assert.equal(here.rows[0].line, away.rows[0].line);
  assert.match(here.line, /local only/);
  assert.match(here.line, /remote sync unsupported/);
  assert.match(here.line, /external preview unsupported/);
  assert.match(here.line, /push notifications off/);
  assert.doesNotMatch(here.line, /offline/);
  assert.match(away.line, /Build box disconnected/);
  assert.match(away.line, /offline/);
  assert.match(away.line, /local only/);
  assert.match(away.line, /remote sync unsupported/);
  const viewHere = desktopView({ runs: [snapshot], machines, machine: "this", now: NOW });
  const viewAway = desktopView({ runs: [snapshot], machines, machine: "build-box", now: NOW });
  assert.equal(viewHere.continuity.rows.length, 1);
  assert.equal(viewAway.continuity.rows.length, 1, "the same run is not duplicated across devices");
  assert.equal(viewHere.continuity.rows[0].status, viewAway.continuity.rows[0].status);
});

test("R471 a handoff run shows its origin and destination; an incomplete handoff is unknown", () => {
  const handed = handoffPiece(PLAN, "p1", { workspot: "codex-cloud", where: "workspot://codex-cloud/review-4" });
  const handoff = parseWorkspotPlan(handed.text).handoffs[0];
  const record = {
    runId: "run-handoff", projectId: "avante", state: "leased", revision: 2,
    updatedAt: NOW - 1000, leaseExpiresAt: NOW + 60_000, handoff,
  };
  const row = runContinuity([record], { now: NOW }).rows[0];
  assert.equal(row.status, "leased");
  assert.equal(row.handoff.complete, true);
  assert.equal(row.handoff.from, "ava-chat");
  assert.equal(row.handoff.to, "codex-cloud");
  assert.match(row.line, /handoff ava-chat → continues on codex-cloud/);
  const partial = runContinuity([{ ...record, handoff: { from: "ava-chat" } }], { now: NOW }).rows[0];
  assert.equal(partial.handoff.complete, false);
  assert.match(partial.line, /handoff unknown — origin or destination missing/);
  assert.equal(runContinuity([{ ...record, handoff: undefined }], { now: NOW }).rows[0].handoff, null);
});

test("R471 the desktop preview draws continuity, handoff and local/unsupported labels", async () => {
  const html = readFileSync(new URL("../examples/ava-desktop/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../examples/ava-desktop/ava-desktop.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../examples/ava-desktop/ava-desktop.js", import.meta.url), "utf8");
  assert.match(html, /id="continuity"/);
  assert.match(html, /id="continuity-line"/);
  assert.match(css, /\.status-interrupted/);
  assert.match(css, /\.status-unknown/);
  assert.match(js, /view\.continuity\.rows/);

  class FakeElement {
    constructor(tag = "div") {
      this.tagName = String(tag).toUpperCase();
      this.children = [];
      this.textContent = "";
      this.className = "";
      this.dataset = {};
      this.attributes = {};
      this.listeners = {};
      this.title = "";
      this.value = "";
      this.checked = false;
      this.hidden = false;
      this.role = "";
    }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = [...nodes]; }
    setAttribute(name, value) {
      this.attributes[name] = String(value);
      if (name === "role") this.role = String(value);
    }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    click() { for (const fn of this.listeners.click || []) fn({ preventDefault() {}, target: this }); }
  }
  const elements = new Map();
  const elementFor = (key) => {
    if (!elements.has(key)) elements.set(key, new FakeElement(key === "model-picker" ? "select" : "div"));
    return elements.get(key);
  };
  const fakeDocument = {
    getElementById(id) { return elementFor(id); },
    createElement(tag) { return new FakeElement(tag); },
    querySelector(selector) { return elementFor(`selector:${selector}`); },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
  };
  const oldDocument = globalThis.document;
  const oldSetInterval = globalThis.setInterval;
  globalThis.document = fakeDocument;
  globalThis.setInterval = () => ({ unref() {} });
  try {
    await import(new URL(`../examples/ava-desktop/ava-desktop.js?r471=${Date.now()}`, import.meta.url).href);
    const rows = elementFor("continuity").children;
    assert.equal(rows.length, 4);
    const lines = rows.map((row) => row.textContent);
    assert.match(lines[0], /run-101 · avante · succeeded/);
    assert.match(lines[1], /run-102 · avante · interrupted — lease expired, not finished/);
    assert.match(lines[2], /handoff ava-chat → continues on codex-cloud/);
    assert.match(lines[3], /run-104 · clipfarm · unknown — continuity record stale/);
    assert.equal(rows[1].dataset.state, "interrupted");
    assert.equal(rows[3].dataset.state, "unknown");
    const summary = elementFor("continuity-line").textContent;
    assert.match(summary, /local only/);
    assert.match(summary, /remote sync unsupported/);
    assert.match(summary, /external preview unsupported/);
    assert.match(summary, /push notifications off/);
  } finally {
    globalThis.document = oldDocument;
    globalThis.setInterval = oldSetInterval;
  }
});
