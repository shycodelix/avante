/* ---------------------------------------------------------------------------
   test-ava-image — image generation and editing (Ava part 11).

   The four invariants this part keeps, each proved here:
   - INV1 off by default: with no env set, no lane is ready and the plan is one
     clean line, never a throw and never a half-made file.
   - INV2 env-gated: a lane is ready only when its env is set — a local lane by
     its endpoint, a free lane by its enable flag; no paid, always-on lane.
   - INV3 full size: an edit plan always keeps the original and never carries a
     width, height, scale or resize — native resolution is the contract.
   - INV4 no secret: the plan and the lines carry no env value.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  IMAGE_LANES_PATH,
  assertLanes,
  laneReady,
  readyLane,
  planImage,
  planImageEdit,
  imageStatus,
  NO_IMAGE_LANE_LINE,
  NO_SOURCE_LINE,
} from "../packages/avante-engine-sdk/src/image.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const doc = assertLanes(JSON.parse(readFileSync(join(ROOT, IMAGE_LANES_PATH), "utf8")));

const oneLine = (s) => assert.ok(!s.includes("\n") && s.length > 0, `one line: ${JSON.stringify(s)}`);

test("the lane table is data, loads and validates", () => {
  assert.ok(doc.lanes.length >= 1);
  for (const lane of doc.lanes) assert.ok(lane.id && lane.type);
});

test("INV1 — off by default: no env, no lane, one clean line, no throw", () => {
  assert.equal(readyLane(doc, {}), null, "nothing is ready with an empty env");
  const gen = planImage({ prompt: "a quiet harbour at dawn", doc, env: {} });
  assert.equal(gen.ok, false);
  assert.equal(gen.line, NO_IMAGE_LANE_LINE);
  oneLine(gen.line);
  const edit = planImageEdit({ source: "https://x/y.png", prompt: "pink sky", doc, env: {} });
  assert.equal(edit.ok, false);
  assert.equal(edit.line, NO_IMAGE_LANE_LINE);
  assert.equal(imageStatus(doc, {}), NO_IMAGE_LANE_LINE);
});

test("INV2 — a lane is ready only when its env is set", () => {
  const local = doc.lanes.find((l) => l.type === "local");
  assert.ok(local, "there is a local lane");
  assert.equal(laneReady(local, {}), false);
  assert.equal(laneReady(local, { [local.endpointEnv]: "http://127.0.0.1:7860" }), true);
  const gen = planImage({ prompt: "a harbour", doc, env: { [local.endpointEnv]: "http://127.0.0.1:7860" } });
  assert.equal(gen.ok, true);
  assert.equal(gen.lane, local.id);
  assert.equal(gen.request.prompt, "a harbour");

  const api = doc.lanes.find((l) => l.type === "api");
  if (api) {
    assert.equal(laneReady(api, {}), false, "a free lane is off until its enable env is set");
    assert.equal(laneReady(api, { [api.enableEnv]: "1" }), true);
  }
});

test("INV3 — an edit keeps the original at full size, never a downscale", () => {
  const local = doc.lanes.find((l) => l.type === "local");
  const env = { [local.endpointEnv]: "http://127.0.0.1:7860" };
  for (const source of ["https://shop.example/a.png", "/home/andy/pic.png", "pic.jpg"]) {
    const plan = planImageEdit({ source, prompt: "warmer light", doc, env });
    assert.equal(plan.ok, true, `${source} is a valid source`);
    assert.equal(plan.request.keepOriginal, true);
    for (const banned of ["width", "height", "scale", "resize", "downscale", "maxWidth", "maxHeight"]) {
      assert.ok(!(banned in plan.request), `no ${banned} in an edit request`);
    }
  }
  const noSource = planImageEdit({ source: "", prompt: "x", doc, env });
  assert.equal(noSource.ok, false);
  assert.equal(noSource.line, NO_SOURCE_LINE);
  oneLine(noSource.line);
});

test("INV4 — no plan or line carries an env value (no secret)", () => {
  const local = doc.lanes.find((l) => l.type === "local");
  const secret = "http://secret-host:9999/sd";
  const env = { [local.endpointEnv]: secret };
  const gen = planImage({ prompt: "a harbour", doc, env });
  const edit = planImageEdit({ source: "https://x/y.png", prompt: "p", doc, env });
  for (const blob of [JSON.stringify(gen), JSON.stringify(edit), imageStatus(doc, env), NO_IMAGE_LANE_LINE]) {
    assert.ok(!blob.includes(secret), "the endpoint value never appears in a plan, a status or a line");
  }
});

test("a prompt is required for generation", () => {
  assert.equal(planImage({ prompt: "   ", doc, env: {} }).ok, false);
  oneLine(planImage({ prompt: "", doc, env: {} }).line);
});

test("a broken lane table is refused, never a quiet default", () => {
  assert.throws(() => assertLanes({ lanes: [] }), /empty/);
  assert.throws(() => assertLanes({ lanes: [{ id: "a", type: "local", endpointEnv: "E" }, { id: "a", type: "api", enableEnv: "F" }] }), /share the id a/);
  assert.throws(() => assertLanes({ lanes: [{ id: "a", type: "render" }] }), /unknown type/);
  assert.throws(() => assertLanes({ lanes: [{ id: "a", type: "local" }] }), /no endpoint env/);
  assert.throws(() => assertLanes({ lanes: [{ id: "a", type: "api" }] }), /no enable or key env/);
});
