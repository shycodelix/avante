#!/usr/bin/env node
/* Deterministic seed dressing and original counter/vending dialogue lines. */
import test from "node:test";
import assert from "node:assert/strict";
import { DRESSING_CLEAR_X, DRESSING_SLOTS, DRESSING_Z_LIMIT, streetDressing } from "../packages/avante-engine/src/street-dressing.js";
import { BOLLARD_CLEAR_X, BOLLARD_SLOTS, streetBollards } from "../packages/avante-engine/src/street-dressing.js";
import { MENU_BOARD_CLEAR_X, MENU_BOARD_SLOTS, streetMenuBoards, KANDA_KIT_PROPS, KANDA_KIT_TRIS, KANDA_STREET_LIFE_PROPS, KANDA_STREET_LIFE_TRIS } from "../packages/avante-engine/src/street-dressing.js";
import { counterLines, vendingLines, greeting, vendingTick } from "../packages/avante-engine/src/rain-block.js";

test("the same seed gives byte-identical street dressing and a different seed differs", () => {
  const a = streetDressing(24301);
  const b = streetDressing(24301);
  const c = streetDressing(24302);
  assert.equal(JSON.stringify(a), JSON.stringify(b), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(c), "a different seed changes the dressing");
  assert.equal(a.props.length, DRESSING_SLOTS);
  for (const prop of a.props) {
    assert.ok(Math.abs(prop.x) >= DRESSING_CLEAR_X, `prop ${prop.slot} stays clear of the walk line`);
    assert.ok(Math.abs(prop.z) <= DRESSING_Z_LIMIT, `prop ${prop.slot} stays on the lane`);
    assert.ok(["crate", "tin", "sack"].includes(prop.kind));
    assert.ok(["walnut", "shutter", "stone"].includes(prop.material), "reuses an existing material");
  }
});

test("R-200: seeded curb bollards are deterministic, off the walk line and reuse existing materials", () => {
  const a = streetBollards(0x4b414e44);
  assert.equal(a.bollards.length, BOLLARD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(streetBollards(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(streetBollards(0x4b414e45)), "a different seed changes the bollards");
  for (const bollard of a.bollards) {
    assert.equal(bollard.kind, "bollard");
    assert.equal(bollard.material, "rail");
    assert.equal(bollard.baseMaterial, "stone");
    assert.ok(Math.abs(bollard.x) >= BOLLARD_CLEAR_X, "bollard stays off the walk line");
    assert.ok(bollard.z >= -7.2 && bollard.z <= 7.2, "bollard stays inside the lane");
    assert.ok(bollard.postHeight > 0 && bollard.baseHeight > 0);
  }
});

test("counter and vending lines are original, short and cycle on entry", () => {
  for (const line of [greeting, ...counterLines, ...vendingLines]) {
    assert.ok(typeof line === "string" && line.length >= 12 && line.length <= 64, line);
    assert.equal(line.includes("\n"), false);
    assert.doesNotMatch(line, /\b(coca|pepsi|starbucks|nike|apple|samsung|sony|mcdonald|7-?eleven)\b/i, "no real brands");
  }
  assert.ok(new Set([...counterLines, ...vendingLines]).size === counterLines.length + vendingLines.length, "no duplicate lines");
  const s = { phase: "idle", near: false, greeted: false, wait: 0, can: null, line: "", counterVisits: 0, atCounter: false };
  vendingTick(s, { x: 1.8, z: -0.8 }, undefined);
  assert.equal(s.line, counterLines[0]);
  vendingTick(s, { x: 0, z: 0 }, undefined);
  assert.equal(s.line, "");
  vendingTick(s, { x: 1.8, z: -0.8 }, undefined);
  assert.equal(s.line, counterLines[1], "second visit takes the next line");
  vendingTick(s, { x: 0, z: -3.9 }, "yuzu");
  assert.equal(s.line, vendingLines[0]);
  for (let i = 0; i < 42; i += 1) vendingTick(s, { x: 0, z: -3.9 }, undefined);
  assert.equal(s.line, vendingLines[1], "ready tray has its own line");
});

test("R-204: seeded curb menu boards are deterministic, off the walk line and reuse existing materials", () => {
  const a = streetMenuBoards(0x4b414e44);
  assert.equal(a.boards.length, MENU_BOARD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(streetMenuBoards(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(streetMenuBoards(0x4b414e45)), "a different seed changes the boards");
  for (const board of a.boards) {
    assert.equal(board.kind, "menu-board");
    assert.equal(board.material, "walnut");
    assert.equal(board.frameMaterial, "rail");
    assert.ok(Math.abs(board.x) >= MENU_BOARD_CLEAR_X, "menu board stays off the walk line");
    assert.ok(board.z >= -7.2 && board.z <= 7.2, "menu board stays inside the lane");
    assert.ok(board.boardHeight > 0 && board.baseHeight > 0);
  }
});

test("R-212: Kanda kit picks are whole CC0 props within the 1% triangle budget", () => {
  assert.equal(KANDA_KIT_PROPS.length, 2);
  assert.equal(KANDA_KIT_TRIS, 420);
  assert.ok(KANDA_KIT_TRIS <= 48222 * 0.01, "420 triangles is 0.87% of the 390 baseline");
  for (const prop of KANDA_KIT_PROPS) {
    assert.equal(prop.licence, "CC0-1.0");
    assert.ok(Math.abs(prop.position[0]) >= 2.6, `${prop.id} stays off the walk line`);
    assert.match(prop.digest, /^[0-9a-f]{64}$/);
    assert.ok(prop.tris > 0);
  }
});

test("R-217: Kanda street-life picks are whole CC0 props within 0.6% of the 1440 baseline", () => {
  assert.equal(KANDA_STREET_LIFE_PROPS.length, 2);
  assert.equal(KANDA_STREET_LIFE_TRIS, 276);
  assert.ok(KANDA_STREET_LIFE_TRIS <= 48642 * 0.006, "276 triangles is 0.57% of 48642");
  for (const prop of KANDA_STREET_LIFE_PROPS) {
    assert.equal(prop.licence, "CC0-1.0");
    assert.ok(Math.abs(prop.position[0]) >= 2.6, `${prop.id} stays off the walk line`);
    assert.ok(prop.position[2] >= -7.2 && prop.position[2] <= 7.2, `${prop.id} stays inside the lane`);
    assert.match(prop.digest, /^[0-9a-f]{64}$/);
    assert.ok(prop.tris > 0 && prop.bytes > 0);
  }
});
