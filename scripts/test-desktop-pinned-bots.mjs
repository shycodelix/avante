#!/usr/bin/env node
/* R-602: a pinned bot session lands in the PINNED rail group.

   Invariants:
   - groupSessions assigns a row to the first matching group in RAIL_ORDER:
     pinned, then bot/telegram, then project, then chat;
   - a pinned bot or telegram row appears in pinned, not bots;
   - every session appears in exactly one group, and no row is repeated;
   - railList keeps pinned before bots and drops empty groups;
   - a seeded property over 32 sessions matches the first-match rule.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { groupSessions, railList } from "../packages/avante-engine-sdk/src/ava-desktop.js";

const NOW = Date.parse("2026-12-29T12:00:00Z");

test("R-602 fail-before/pass-after: a pinned bot groups under pinned, not bots", () => {
  const sessions = [
    { id: "bot-pin", title: "@avanteenginebot", kind: "bot", pinned: true, updatedAt: NOW - 60_000 },
    { id: "tg-pin", title: "@pinnedchat", kind: "telegram", pinned: true, updatedAt: NOW - 120_000 },
    { id: "bot-free", title: "@freebot", kind: "bot", updatedAt: NOW - 180_000 },
    { id: "tg-free", title: "@freechat", kind: "telegram", updatedAt: NOW - 240_000 },
    { id: "proj-pin", title: "Pinned project", project: "avante", pinned: true, updatedAt: NOW - 300_000 },
  ];
  const groups = groupSessions(sessions, { now: NOW });
  assert.deepEqual(groups.pinned.map((row) => row.id), ["bot-pin", "tg-pin", "proj-pin"], "pinned bots and telegram chats stay pinned");
  assert.deepEqual(groups.bots.map((row) => row.id), ["bot-free", "tg-free"], "unpinned bots stay in bots");
  const all = [...groups.pinned, ...groups.projects, ...groups.chats, ...groups.bots];
  assert.equal(all.length, sessions.length, "every session appears exactly once");
  assert.equal(new Set(all.map((row) => row.id)).size, sessions.length, "no row is repeated");
  const rail = railList(sessions, { now: NOW });
  assert.deepEqual(rail.map((group) => group.id), ["pinned", "bots"], "rail keeps pinned before bots and drops empty groups");
  assert.ok(rail[0].rows.some((row) => row.id === "bot-pin"), "pinned bot renders in the pinned group");
});

test("R-602 property: 32 seeded sessions follow the first-match group order with no duplicates", () => {
  let seed = 0x602b07;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);
  const sessions = [];
  for (let i = 0; i < 32; i += 1) {
    const pinned = random() < 0.4;
    const kind = random() < 0.35 ? (random() < 0.5 ? "bot" : "telegram") : "";
    const project = random() < 0.5 ? "avante" : "";
    sessions.push({ id: `s-${i}`, title: `Session ${i}`, pinned, ...(kind ? { kind } : {}), ...(project ? { project } : {}), updatedAt: NOW - i * 60_000 });
  }
  const groups = groupSessions(sessions, { now: NOW });
  const expected = { pinned: [], projects: [], chats: [], bots: [] };
  for (const session of sessions) {
    const kind = String(session.kind || "").toLowerCase();
    if (session.pinned) expected.pinned.push(session.id);
    else if (kind === "bot" || kind === "telegram") expected.bots.push(session.id);
    else if (session.project) expected.projects.push(session.id);
    else expected.chats.push(session.id);
  }
  for (const key of ["pinned", "projects", "chats", "bots"]) {
    assert.deepEqual(groups[key].map((row) => row.id), expected[key], `${key} follows the first-match order`);
  }
  const all = [...groups.pinned, ...groups.projects, ...groups.chats, ...groups.bots].map((row) => row.id).sort();
  assert.deepEqual(all, sessions.map((session) => session.id).sort(), "every session appears exactly once");
  const rail = railList(sessions, { now: NOW });
  const order = { pinned: 0, projects: 1, chats: 2, bots: 3 };
  assert.deepEqual(rail.map((group) => group.id), Object.keys(order).filter((id) => expected[id].length), "rail order and non-empty groups match");
  for (let i = 1; i < rail.length; i += 1) assert.ok(order[rail[i - 1].id] < order[rail[i].id], "rail groups stay in RAIL_ORDER");
});
