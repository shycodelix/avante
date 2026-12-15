#!/usr/bin/env node
/* Part 7 properties: Desktop GUI parity — SESSIONS and BOTS tabs, session
   search, project/chat groups, pinned sessions, cron jobs list with next fire,
   model picker with use hints, file diff cards, live status for engine/model/
   cache, and the same pixel-desktop look tokens. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  DESKTOP_TABS, DESKTOP_TOKENS, botsList, cronJobsList, desktopView, groupSessions, liveStatus, modelPickerRows,
  railList, searchSessions,
} from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { diffCard } from "../packages/avante-engine-sdk/src/cards.js";

const NOW = Date.parse("2026-12-16T12:00:00+08:00");
const SESSIONS = [
  { id: "desk", title: "This desk", pinned: true, updatedAt: NOW - 60000, active: true },
  { id: "ava", title: "Ava parity pass", project: "avante", chat: "main", updatedAt: NOW - 7200000 },
  { id: "shop", title: "Shop approval card", project: "avante", chat: "shop", updatedAt: NOW - 90000000 },
  { id: "site", title: "Site brief", project: "shycodelix-site", updatedAt: NOW - 259200000 },
  { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: NOW - 720000 },
];

test("SESSIONS and BOTS tabs exist, session search and groups work, pinned appears once", () => {
  assert.deepEqual(DESKTOP_TABS.map((tab) => tab.label), ["SESSIONS", "BOTS"]);
  assert.equal(searchSessions(SESSIONS, "shop").map((row) => row.id).join(","), "shop");
  assert.equal(searchSessions(SESSIONS, "avante parity")[0].id, "ava");
  assert.equal(searchSessions(SESSIONS, "nothing-like-this").length, 0);
  const groups = groupSessions(SESSIONS, { query: "", now: NOW });
  assert.deepEqual(groups.pinned.map((row) => row.id), ["desk"]);
  assert.deepEqual(groups.projects.map((row) => row.id), ["ava", "shop", "site"]);
  assert.deepEqual(groups.chats.map((row) => row.id), []);
  assert.deepEqual(groups.bots.map((row) => row.id), ["tg"]);
  const all = [...groups.pinned, ...groups.projects, ...groups.chats, ...groups.bots];
  assert.equal(all.length, SESSIONS.length, "a pinned session is not listed twice");
  assert.equal(all.find((row) => row.id === "desk").age, "1m");
  assert.equal(railList(SESSIONS, { query: "site", now: NOW }).map((group) => group.id).join(","), "projects");
  const view = desktopView({ sessions: SESSIONS, now: NOW });
  assert.equal(view.tab, "sessions");
  assert.equal(view.sessions.projects.length, 3);
});

test("the cron jobs list names each job, its schedule, paused state and next Manila fire", () => {
  const jobs = [
    { id: "morning", title: "Morning look", schedule: "0 8 * * *", lastRun: "2026-12-16 08:00" },
    { id: "paused", title: "Paused job", schedule: "*/30 * * * *", paused: true },
  ];
  const rows = cronJobsList(jobs, NOW);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, "morning");
  assert.match(rows[0].state, /^next 2026-12-17 08:00 Manila$/);
  assert.equal(rows[0].next, "2026-12-17T08:00:00+08:00");
  assert.equal(rows[1].paused, true);
  assert.equal(rows[1].state, "paused");
  assert.equal(rows[1].nextAt, 0);
});

test("the model picker shows name, tag, use hint and effort, and selects the current model", () => {
  const lanes = [
    { id: "local-qwen4", name: "Qwen4 35B A3B (local)", type: "local", hint: "light", effort: "Medium" },
    { id: "glm", display: "GLM 5.4", roles: ["code-lead"], tier: "free" },
    { id: "deep", display: "DeepSeek V4.1", roles: ["deep-read"], tier: "free" },
  ];
  const picker = modelPickerRows(lanes, { current: "glm", effort: "High" });
  assert.equal(picker.rows.length, 3);
  assert.equal(picker.selected, "glm");
  assert.equal(picker.sendRow, "GLM 5.4 · cloud · free · fast code · High");
  assert.equal(picker.rows[0].line, "Qwen4 35B A3B (local) · local · light · High");
  assert.equal(picker.rows[2].hint, "reasoning");
  assert.equal(picker.rows[1].current, true);
});

test("live status covers engine, model and cache and never leaks a secret", () => {
  const secret = "sk-supersecretvalue123456";
  const live = liveStatus({
    engine: { name: "avante-engine", version: "0.4.0", pid: 7, up: true, note: secret },
    model: { id: "local-qwen4", effort: "Medium" },
    cache: { entries: 12, hitRate: 0.5, bytes: 2048 },
  });
  assert.deepEqual(live.rows.map((row) => row.id), ["engine", "model", "cache"]);
  assert.equal(live.rows[0].state, "ok");
  assert.match(live.rows[0].value, /avante-engine · 0\.4\.0 · pid 7/);
  assert.match(live.rows[2].value, /12 entries · 50% hit · 2048 B/);
  assert.equal(JSON.stringify(live).includes(secret), false);
  const down = liveStatus({ engine: { up: false, reason: "not started" } });
  assert.equal(down.rows[0].state, "down");
  assert.match(down.rows[0].value, /^down · not started$/);
});

test("file diff cards, bots tab and the preview page match the desktop OS look", () => {
  const diff = diffCard({ path: "src/app.js", before: "a\nb", after: "a\nc\nd" });
  assert.equal(diff.kind, "diff");
  assert.equal(diff.summary, "+2 −1");
  assert.equal(diff.openable, true);
  const bots = botsList([{ id: "ava", name: "Ava", handle: "@ava", scope: "Everything", model: "local-qwen4" }], { active: "ava" });
  assert.equal(bots[0].active, true);
  assert.equal(bots[0].model, "local-qwen4");
  const view = desktopView({
    tab: "bots",
    sessions: SESSIONS,
    jobs: [{ id: "morning", schedule: "0 8 * * *" }],
    bots: [{ id: "ava", name: "Ava", handle: "@ava", scope: "Everything" }],
    lanes: [{ id: "glm", display: "GLM 5.4", roles: ["code-lead"], tier: "free" }],
    currentModel: "glm",
    status: { engine: { up: true }, cache: { entries: 1, hitRate: 1 } },
    diff,
    now: NOW,
  });
  assert.equal(view.tab, "bots");
  assert.equal(view.tabs.find((tab) => tab.id === "bots").active, true);
  assert.equal(view.bots.length, 1);
  assert.equal(view.diff.summary, "+2 −1");
  assert.equal(DESKTOP_TOKENS.ink, "#120b1e");
  assert.equal(DESKTOP_TOKENS.bar, "#123564");
  assert.equal(DESKTOP_TOKENS.face, "#efe9d8");
  assert.equal(DESKTOP_TOKENS.tang, "#ff7a1a");
  const html = readFileSync(new URL("../examples/ava-desktop/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../examples/ava-desktop/ava-desktop.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../examples/ava-desktop/ava-desktop.js", import.meta.url), "utf8");
  assert.match(html, /AVA\.EXE/);
  assert.match(html, /id="tabs"/);
  assert.match(html, /id="bots"/);
  assert.match(html, /id="model-picker"/);
  assert.match(css, /--px-ink: #120b1e/);
  assert.match(css, /--px-bar: #123564/);
  assert.match(css, /\.desk\[data-pixel="8bit"\]/);
  assert.match(css, /border-radius: 0/);
  assert.match(js, /desktopView/);
  assert.match(js, /SESSIONS|BOTS|DESKTOP_TABS/);
});
