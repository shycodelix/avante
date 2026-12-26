import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import * as desktop from "../packages/avante-engine-sdk/src/ava-desktop.js";

const { cronJobsList, desktopView, toggleCronJob } = desktop;
const NOW = Date.parse("2026-12-16T12:00:00+08:00");

test("R-524 toggleCronJob pauses and resumes one job without mutating the input or other jobs", () => {
  assert.equal(typeof toggleCronJob, "function", "toggleCronJob is exported");
  const jobs = [
    { id: "morning", title: "Morning look", schedule: "0 8 * * *", lastRun: "2026-12-16 08:00", custom: "keep" },
    { id: "watch", title: "Report a red test", schedule: "*/30 * * * *", paused: true },
    { id: "legacy", title: "Legacy job", schedule: "0 9 * * *", enabled: false },
  ];
  const snapshot = structuredClone(jobs);
  const paused = toggleCronJob(jobs, "morning");
  assert.deepEqual(jobs, snapshot, "the input list is untouched");
  assert.equal(paused.length, 3);
  assert.equal(paused[0].paused, true);
  assert.equal(paused[0].custom, "keep");
  assert.equal(paused[0].lastRun, "2026-12-16 08:00");
  assert.deepEqual(paused[1], jobs[1]);
  assert.deepEqual(paused[2], jobs[2]);
  const rows = cronJobsList(paused, NOW);
  assert.equal(rows[0].paused, true);
  assert.equal(rows[0].nextAt, 0);
  assert.equal(rows[0].state, "paused");
  assert.equal(rows[0].toggleLabel, "Resume");
  assert.equal(rows[0].toggleAction, "toggle_cron");
  assert.match(rows[0].line, /last run 2026-12-16 08:00$/);
  assert.match(rows[1].line, /paused — never run$/);
  assert.equal(rows[1].toggleLabel, "Resume");

  const resumed = toggleCronJob(paused, "morning");
  assert.equal(cronJobsList(resumed, NOW)[0].toggleLabel, "Pause");
  assert.equal(resumed[0].paused, false);
  assert.equal(resumed[0].lastRun, "2026-12-16 08:00");
  assert.match(cronJobsList(resumed, NOW)[0].state, /^next 2026-12-17 08:00 Manila$/);
  const enabled = toggleCronJob(jobs, "legacy");
  assert.equal(cronJobsList(enabled, NOW)[2].paused, false, "a job disabled by enabled:false resumes");
  assert.equal(enabled[2].paused, false);
  const missing = toggleCronJob(jobs, "nope");
  assert.deepEqual(missing, jobs, "an unknown id changes nothing");
});

test("R-524 property: seeded toggles flip only the target paused state and keep the list order", () => {
  assert.equal(typeof toggleCronJob, "function", "toggleCronJob is exported");
  let seed = 524;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const schedules = ["0 8 * * *", "*/30 * * * *", "15 6 * * 1", "0 0 1 * *"];
  const jobs = Array.from({ length: 8 }, (_, index) => ({
    id: `job-${index + 1}`,
    title: `Job ${index + 1}`,
    schedule: schedules[index % schedules.length],
    ...(random() < 0.3 ? { paused: true } : {}),
    ...(random() < 0.2 ? { enabled: false } : {}),
    lastRun: index % 2 ? `2026-12-1${index} 08:00` : "",
  }));
  const original = structuredClone(jobs);
  let current = jobs;
  for (let step = 0; step < 60; step += 1) {
    const target = `job-${Math.floor(random() * 8) + 1}`;
    const before = current;
    const next = toggleCronJob(current, target);
    assert.deepEqual(before, current, "no toggle mutates the list it was given");
    assert.equal(next.length, before.length, "the job count never changes");
    assert.deepEqual(next.map((job) => job.id), before.map((job) => job.id), "the saved order stays");
    for (let i = 0; i < before.length; i += 1) {
      if (before[i].id === target) {
        const wasPaused = Boolean(before[i].paused || before[i].enabled === false);
        assert.equal(Boolean(next[i].paused || next[i].enabled === false), !wasPaused, "the target flips");
        const { paused: _p, enabled: _e, ...beforeRest } = before[i];
        const { paused: _q, enabled: _f, ...nextRest } = next[i];
        assert.deepEqual(nextRest, beforeRest, "other target fields stay");
      } else {
        assert.deepEqual(next[i], before[i], "other jobs stay identical");
      }
    }
    const rows = cronJobsList(next, NOW);
    const view = desktopView({ jobs: next, now: NOW });
    assert.deepEqual(view.cron.map((row) => row.id), rows.map((row) => row.id), "the panel shows every job in order");
    for (const row of rows) {
      assert.equal(row.state === "paused" || row.state.endsWith("Manila") || row.state === "no next slot", true);
      if (row.paused) assert.equal(row.nextAt, 0);
      assert.match(row.line, / — (last run .+|never run)$/);
    }
    current = next;
  }
  assert.deepEqual(toggleCronJob(jobs, "job-1").length, original.length);
});

test("R-524 the desktop preview renders last-run text and working Pause/Resume controls", async () => {
  assert.equal(typeof toggleCronJob, "function", "toggleCronJob is exported");
  const js = readFileSync(new URL("../examples/ava-desktop/ava-desktop.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../examples/ava-desktop/ava-desktop.css", import.meta.url), "utf8");
  assert.match(js, /toggleCronJob/);
  assert.match(js, /ava-cron-toggle/);
  assert.match(js, /job\.toggleLabel/);
  assert.match(js, /job\.line/);
  assert.match(css, /\.ava-cron-toggle/);
  assert.match(css, /\.ava-cron-toggle:hover/);
  assert.match(css, /\.ava-cron-toggle:active/);
  assert.match(css, /\.ava-cron-toggle:focus-visible/);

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
    await import(new URL(`../examples/ava-desktop/ava-desktop.js?r524=${Date.now()}`, import.meta.url).href);
    const cron = elementFor("cron");
    assert.equal(cron.children.length, 2, "the preview draws both sample jobs");
    const first = cron.children[0];
    assert.match(first.children[0].textContent, /^Morning look — 0 8 \* \* \* — next .+ Manila — last run 2026-12-16 08:00$/);
    assert.equal(first.children[1].textContent, "Pause");
    first.children[1].click();
    const paused = cron.children[0];
    assert.match(paused.children[0].textContent, /^Morning look — 0 8 \* \* \* — paused — last run 2026-12-16 08:00$/);
    assert.equal(paused.children[1].textContent, "Resume");
    assert.equal(paused.children[1].attributes["aria-pressed"], "true");
    assert.equal(cron.children[1].children[1].textContent, "Resume", "the other paused job keeps its own control");
    paused.children[1].click();
    const resumed = cron.children[0];
    assert.match(resumed.children[0].textContent, /^Morning look — 0 8 \* \* \* — next .+ Manila — last run 2026-12-16 08:00$/);
    assert.equal(resumed.children[1].textContent, "Pause");
    assert.equal(resumed.children[1].attributes["aria-pressed"], "false");
  } finally {
    globalThis.document = oldDocument;
    globalThis.setInterval = oldSetInterval;
  }
});
