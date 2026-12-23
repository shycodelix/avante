#!/usr/bin/env node
/* Deterministic seed dressing and original counter/vending dialogue lines. */
import test from "node:test";
import assert from "node:assert/strict";
import { DRESSING_CLEAR_X, DRESSING_SLOTS, DRESSING_Z_LIMIT, streetDressing } from "../packages/avante-engine/src/street-dressing.js";
import { BOLLARD_CLEAR_X, BOLLARD_SLOTS, streetBollards } from "../packages/avante-engine/src/street-dressing.js";
import { MENU_BOARD_CLEAR_X, MENU_BOARD_SLOTS, streetMenuBoards } from "../packages/avante-engine/src/street-dressing.js";
import { ROAD_STUD_SLOTS, roadCatEyes, AFTERLIGHT_SLOTS, afterlightGlints, AFTERLIGHT_BEAD_SLOTS, afterlightAwningBeads, AFTERLIGHT_CLIP_SLOTS, afterlightAwningClips } from "../packages/avante-engine/src/street-dressing.js";
import { AFTERLIGHT_DRAIN_SLOTS, afterlightCurbDrains, AFTERLIGHT_BOX_SLOTS, afterlightCurbBoxes } from "../packages/avante-engine/src/street-dressing.js";
import { AFTERLIGHT_REFLECTOR_SLOTS, afterlightCurbReflectors, AFTERLIGHT_BOLT_SLOTS, afterlightCurbBolts, AFTERLIGHT_PAVER_SLOTS, afterlightCurbPavers, AFTERLIGHT_SEAM_SLOTS, afterlightCurbSeams, AFTERLIGHT_EDGE_CAP_SLOTS, afterlightCurbEdgeCaps, AFTERLIGHT_LID_SLOTS, afterlightCurbUtilityLids, AFTERLIGHT_GAUGE_SLOTS, afterlightCurbGaugePlates, AFTERLIGHT_DRAIN_CLIP_SLOTS, afterlightCurbDrainClips, AFTERLIGHT_VALVE_CAP_SLOTS, afterlightCurbValveCaps, AFTERLIGHT_LOCK_LUG_SLOTS, afterlightCurbLockLugs, AFTERLIGHT_COLLAR_CAP_SLOTS, afterlightCurbCollarCaps, AFTERLIGHT_TIE_PLATE_SLOTS, afterlightCurbTiePlates, AFTERLIGHT_ANCHOR_SHIM_SLOTS, afterlightCurbAnchorShims } from "../packages/avante-engine/src/street-dressing.js";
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

test("R-238: road dressing cat's-eye studs are deterministic, flush and reuse the warm material", () => {
  const a = roadCatEyes(0x4b414e44);
  assert.equal(a.studs.length, ROAD_STUD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(roadCatEyes(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(roadCatEyes(0x4b414e45)), "a different seed changes the studs");
  for (const stud of a.studs) {
    assert.equal(stud.kind, "road-stud");
    assert.equal(stud.material, "warm");
    assert.ok(Math.abs(stud.x) >= 1.5 && Math.abs(stud.x) <= 1.6, "stud sits on the road lane edge");
    assert.ok(stud.z >= -7.2 && stud.z <= 7.2, "stud stays inside the lane");
    assert.ok(stud.height <= 0.02 && stud.y - stud.height / 2 >= 0, "stud is flush with the road");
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

test("R-244: Afterlight curb glints are deterministic, flush and reuse the paper material", () => {
  const a = afterlightGlints(0x4b414e44);
  assert.equal(a.glints.length, AFTERLIGHT_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightGlints(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightGlints(0x4b414e45)), "a different seed changes the glints");
  for (const glint of a.glints) {
    assert.equal(glint.kind, "curb-glint");
    assert.equal(glint.material, "paper");
    assert.ok(Math.abs(glint.x) >= 2.28 && Math.abs(glint.x) <= 2.4, "glint sits on the curb edge");
    assert.ok(glint.z >= -7.2 && glint.z <= 7.2, "glint stays inside the lane");
    assert.ok(glint.height <= 0.02 && glint.y - glint.height / 2 >= 0, "glint is flush with the road");
  }
});

test("R-248: Afterlight awning beads are deterministic, on the shopfront edge and reuse the paper material", () => {
  const a = afterlightAwningBeads(0x4b414e44);
  assert.equal(a.beads.length, AFTERLIGHT_BEAD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightAwningBeads(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightAwningBeads(0x4b414e45)), "a different seed changes the beads");
  for (const bead of a.beads) {
    assert.equal(bead.kind, "awning-bead");
    assert.equal(bead.material, "paper");
    assert.ok(Math.abs(bead.x) >= 2.54 && Math.abs(bead.x) <= 2.62, "bead sits on the awning edge");
    assert.ok(bead.z >= -7.2 && bead.z <= 7.2, "bead stays inside the lane");
    assert.ok(bead.y > 2.4 && bead.y < 2.7 && bead.height > 0 && bead.height <= 0.1, "bead hangs under the awning lip");
  }
});

test("R-259: Afterlight curb drains are deterministic, flush and batched into rail", () => {
  const a = afterlightCurbDrains(0x4b414e44);
  assert.equal(a.drains.length, AFTERLIGHT_DRAIN_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbDrains(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbDrains(0x4b414e45)), "a different seed changes the drains");
  for (const drain of a.drains) {
    assert.equal(drain.kind, "curb-drain");
    assert.equal(drain.material, "rail", "drains reuse the existing rail material");
    assert.ok(Math.abs(drain.x) >= 2.32 && Math.abs(drain.x) <= 2.4, "drain sits on the curb edge");
    assert.ok(drain.z >= -7.2 && drain.z <= 7.2, "drain stays inside the lane");
    assert.ok(drain.height <= 0.02 && drain.y - drain.height / 2 >= 0, "drain is flush with the road");
    assert.ok(drain.width > 0 && drain.depth > 0);
  }
});

test("R-253: Afterlight awning clips are deterministic, batched into rail and off the walk line", () => {
  const a = afterlightAwningClips(0x4b414e44);
  assert.equal(a.clips.length, AFTERLIGHT_CLIP_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightAwningClips(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightAwningClips(0x4b414e45)), "a different seed changes the clips");
  for (const clip of a.clips) {
    assert.equal(clip.kind, "awning-clip");
    assert.equal(clip.material, "rail", "clips reuse the existing rail material");
    assert.ok(Math.abs(clip.x) >= 2.66, "clips stay off the walk line");
    assert.ok(clip.width > 0 && clip.height > 0 && clip.depth > 0);
  }
});

test("R-265: Afterlight curb utility boxes are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbBoxes(0x4b414e44);
  assert.equal(a.boxes.length, AFTERLIGHT_BOX_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbBoxes(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbBoxes(0x4b414e45)), "a different seed changes the boxes");
  for (const box of a.boxes) {
    assert.equal(box.kind, "curb-box");
    assert.equal(box.material, "rail");
    assert.ok(Math.abs(box.x) - box.width / 2 >= 2.6, "box stays off the walk line");
    assert.ok(box.z >= -7.2 && box.z <= 7.2, "box stays inside the lane");
    assert.ok(box.height >= 0.14 && box.height <= 0.22, "box stays low on the curb");
    assert.ok(Math.abs(box.y - box.height / 2) < 1e-4, "box sits on the road surface");
  }
});

test("R-274: Afterlight curb reflectors are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbReflectors(0x4b414e44);
  assert.equal(a.reflectors.length, AFTERLIGHT_REFLECTOR_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbReflectors(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbReflectors(0x4b414e45)), "a different seed changes the reflectors");
  for (const reflector of a.reflectors) {
    assert.equal(reflector.kind, "curb-reflector");
    assert.equal(reflector.material, "rail", "reflectors reuse the existing rail material");
    assert.ok(Math.abs(reflector.x) >= 2.64, "reflector stays off the walk line");
    assert.ok(reflector.z >= -7.2 && reflector.z <= 7.2, "reflector stays inside the lane");
    assert.ok(reflector.width > 0 && reflector.height > 0 && reflector.depth > 0);
    assert.ok(reflector.height <= 0.05 && Math.abs(reflector.y - reflector.height / 2) < 1e-9, "reflector sits on the road edge");
  }
});

test("R-282: Afterlight curb tie bolts are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbBolts(0x4b414e44);
  assert.equal(a.bolts.length, AFTERLIGHT_BOLT_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbBolts(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbBolts(0x4b414e45)), "a different seed changes the bolts");
  for (const bolt of a.bolts) {
    assert.equal(bolt.kind, "curb-bolt");
    assert.equal(bolt.material, "rail", "bolts reuse the existing rail material");
    assert.ok(Math.abs(bolt.x) >= 2.69, "bolt stays off the walk line");
    assert.ok(bolt.z >= -7.0 && bolt.z <= 7.0, "bolt stays inside the lane");
    assert.ok(bolt.width > 0 && bolt.height > 0 && bolt.depth > 0);
    assert.ok(bolt.height <= 0.04 && Math.abs(bolt.y - bolt.height / 2) < 1e-9, "bolt sits on the road edge");
  }
});

test("R-290: Afterlight curb pavers are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbPavers(0x4b414e44);
  assert.equal(a.pavers.length, AFTERLIGHT_PAVER_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbPavers(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbPavers(0x4b414e45)), "a different seed changes the pavers");
  for (const paver of a.pavers) {
    assert.equal(paver.kind, "curb-paver");
    assert.equal(paver.material, "rail", "pavers reuse the existing rail material");
    assert.ok(Math.abs(paver.x) >= 2.74, "paver stays off the walk line");
    assert.ok(paver.z >= -7.0 && paver.z <= 7.0, "paver stays inside the lane");
    assert.ok(paver.width > 0 && paver.height > 0 && paver.depth > 0);
    assert.ok(paver.height <= 0.03 && Math.abs(paver.y - paver.height / 2) < 1e-9, "paver sits low on the road edge");
  }
});

test("R-300: Afterlight curb seams are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbSeams(0x4b414e44);
  assert.equal(a.seams.length, AFTERLIGHT_SEAM_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbSeams(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbSeams(0x4b414e45)), "a different seed changes the seams");
  for (const seam of a.seams) {
    assert.equal(seam.kind, "curb-seam");
    assert.equal(seam.material, "rail", "seams reuse the existing rail material");
    assert.ok(Math.abs(seam.x) >= 2.74, "seam stays off the walk line");
    assert.ok(seam.z >= -7.0 && seam.z <= 7.0, "seam stays inside the lane");
    assert.ok(seam.width > 0 && seam.height > 0 && seam.depth > 0);
    assert.ok(seam.height <= 0.02 && Math.abs(seam.y - seam.height / 2) < 1e-9, "seam sits low on the road edge");
  }
});

test("R-309: Afterlight curb edge caps are deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbEdgeCaps(0x4b414e44);
  assert.equal(a.caps.length, AFTERLIGHT_EDGE_CAP_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbEdgeCaps(0x4b414e44)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbEdgeCaps(0x4b414e45)), "a different seed changes the caps");
  for (const cap of a.caps) {
    assert.equal(cap.kind, "curb-edge-cap");
    assert.equal(cap.material, "rail", "caps reuse the existing rail material");
    assert.ok(Math.abs(cap.x) - cap.width / 2 >= 2.68, "cap stays off the walk line");
    assert.ok(cap.z >= -7.0 && cap.z <= 7.0, "cap stays inside the lane");
    assert.ok(cap.width > 0 && cap.height > 0 && cap.depth > 0);
    assert.ok(cap.height <= 0.02 && Math.abs(cap.y - cap.height / 2) < 1e-9, "cap sits low on the road edge");
  }
});

test("R-317: Afterlight curb utility lids are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbUtilityLids(0x4b414e45);
  assert.equal(a.lids.length, AFTERLIGHT_LID_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbUtilityLids(0x4b414e45)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbUtilityLids(0x4b414e46)), "a different seed changes the lids");
  for (const lid of a.lids) {
    assert.equal(lid.kind, "curb-utility-lid");
    assert.equal(lid.material, "rail", "lids reuse the existing rail material");
    assert.ok(Math.abs(lid.x) - lid.width / 2 >= 2.68, "lid stays off the walk line");
    assert.ok(lid.z >= -7.0 && lid.z <= 7.0, "lid stays inside the lane");
    assert.ok(lid.width > 0 && lid.height > 0 && lid.depth > 0);
    assert.ok(lid.height <= 0.02 && Math.abs(lid.y - lid.height / 2) < 1e-9, "lid sits low on the road edge");
  }
});

test("R-325: Afterlight curb gauge plates are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbGaugePlates(0x4b414e46);
  assert.equal(a.plates.length, AFTERLIGHT_GAUGE_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbGaugePlates(0x4b414e46)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbGaugePlates(0x4b414e47)), "a different seed changes the plates");
  for (const plate of a.plates) {
    assert.equal(plate.kind, "curb-gauge-plate");
    assert.equal(plate.material, "rail", "plates reuse the existing rail material");
    assert.ok(Math.abs(plate.x) - plate.width / 2 >= 2.68, "plate stays off the walk line");
    assert.ok(plate.z >= -7.0 && plate.z <= 7.0, "plate stays inside the lane");
    assert.ok(plate.width > 0 && plate.height > 0 && plate.depth > 0);
    assert.ok(plate.height <= 0.02 && Math.abs(plate.y - plate.height / 2) < 1e-9, "plate sits low on the road edge");
  }
});

test("R-334: Afterlight curb drain clips are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbDrainClips(0x4b414e47);
  assert.equal(a.clips.length, AFTERLIGHT_DRAIN_CLIP_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbDrainClips(0x4b414e47)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbDrainClips(0x4b414e48)), "a different seed changes the clips");
  for (const clip of a.clips) {
    assert.equal(clip.kind, "curb-drain-clip");
    assert.equal(clip.material, "rail", "clips reuse the existing rail material");
    assert.ok(Math.abs(clip.x) - clip.width / 2 >= 2.68, "clip stays off the walk line");
    assert.ok(clip.z >= -7.0 && clip.z <= 7.0, "clip stays inside the lane");
    assert.ok(clip.width > 0 && clip.height > 0 && clip.depth > 0);
    assert.ok(clip.height <= 0.02 && Math.abs(clip.y - clip.height / 2) < 1e-9, "clip sits low on the road edge");
  }
});

test("R-343: Afterlight curb valve caps are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbValveCaps(0x4b414e48);
  assert.equal(a.caps.length, AFTERLIGHT_VALVE_CAP_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbValveCaps(0x4b414e48)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbValveCaps(0x4b414e49)), "a different seed changes the caps");
  for (const cap of a.caps) {
    assert.equal(cap.kind, "curb-valve-cap");
    assert.equal(cap.material, "rail", "caps reuse the existing rail material");
    assert.ok(Math.abs(cap.x) - cap.width / 2 >= 2.68, "cap stays off the walk line");
    assert.ok(cap.z >= -7.0 && cap.z <= 7.0, "cap stays inside the lane");
    assert.ok(cap.width > 0 && cap.height > 0 && cap.depth > 0);
    assert.ok(cap.height <= 0.02 && Math.abs(cap.y - cap.height / 2) < 1e-9, "cap sits low on the road edge");
  }
});

test("R-352: Afterlight curb lock lugs are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbLockLugs(0x4b414e49);
  assert.equal(a.lugs.length, AFTERLIGHT_LOCK_LUG_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbLockLugs(0x4b414e49)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbLockLugs(0x4b414e4a)), "a different seed changes the lugs");
  for (const lug of a.lugs) {
    assert.equal(lug.kind, "curb-lock-lug");
    assert.equal(lug.material, "rail", "lugs reuse the existing rail material");
    assert.ok(Math.abs(lug.x) - lug.width / 2 >= 2.68, "lug stays off the walk line");
    assert.ok(lug.z >= -7.0 && lug.z <= 7.0, "lug stays inside the lane");
    assert.ok(lug.width > 0 && lug.height > 0 && lug.depth > 0);
    assert.ok(lug.height <= 0.02 && Math.abs(lug.y - lug.height / 2) < 1e-9, "lug sits low on the road edge");
  }
});

test("R-360: Afterlight curb collar caps are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbCollarCaps(0x4b414e4a);
  assert.equal(a.caps.length, AFTERLIGHT_COLLAR_CAP_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbCollarCaps(0x4b414e4a)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbCollarCaps(0x4b414e4b)), "a different seed changes the caps");
  for (const cap of a.caps) {
    assert.equal(cap.kind, "curb-collar-cap");
    assert.equal(cap.material, "rail", "caps reuse the existing rail material");
    assert.ok(Math.abs(cap.x) - cap.width / 2 >= 2.68, "cap stays off the walk line");
    assert.ok(cap.z >= -7.0 && cap.z <= 7.0, "cap stays inside the lane");
    assert.ok(cap.width > 0 && cap.height > 0 && cap.depth > 0);
    assert.ok(cap.height <= 0.02 && Math.abs(cap.y - cap.height / 2) < 1e-9, "cap sits low on the road edge");
  }
});

test("R-368: Afterlight curb tie plates are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbTiePlates(0x4b414e4b);
  assert.equal(a.plates.length, AFTERLIGHT_TIE_PLATE_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbTiePlates(0x4b414e4b)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbTiePlates(0x4b414e4c)), "a different seed changes the plates");
  for (const plate of a.plates) {
    assert.equal(plate.kind, "curb-tie-plate");
    assert.equal(plate.material, "rail", "plates reuse the existing rail material");
    assert.ok(Math.abs(plate.x) - plate.width / 2 >= 2.68, "plate stays off the walk line");
    assert.ok(plate.z >= -7.0 && plate.z <= 7.0, "plate stays inside the lane");
    assert.ok(plate.width > 0 && plate.height > 0 && plate.depth > 0);
    assert.ok(plate.height <= 0.02 && Math.abs(plate.y - plate.height / 2) < 1e-9, "plate sits low on the road edge");
  }
});

test("R-376: Afterlight curb anchor shims are original CC0, deterministic, off the walk line and batched into rail", () => {
  const a = afterlightCurbAnchorShims(0x4b414e4c);
  assert.equal(a.shims.length, AFTERLIGHT_ANCHOR_SHIM_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(afterlightCurbAnchorShims(0x4b414e4c)), "same seed is byte-identical");
  assert.notEqual(JSON.stringify(a), JSON.stringify(afterlightCurbAnchorShims(0x4b414e4d)), "a different seed changes the shims");
  for (const shim of a.shims) {
    assert.equal(shim.kind, "curb-anchor-shim");
    assert.equal(shim.material, "rail", "shims reuse the existing rail material");
    assert.ok(Math.abs(shim.x) - shim.width / 2 >= 2.68, "shim stays off the walk line");
    assert.ok(shim.z >= -7.0 && shim.z <= 7.0, "shim stays inside the lane");
    assert.ok(shim.width > 0 && shim.height > 0 && shim.depth > 0);
    assert.ok(shim.height <= 0.02 && Math.abs(shim.y - shim.height / 2) < 1e-9, "shim sits low on the road edge");
  }
});
