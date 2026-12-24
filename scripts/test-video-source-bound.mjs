
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVideoHost } from "./ava-video.mjs";
import { frameTimeForClip, videoApiHandler } from "../packages/avante-engine-sdk/src/video-edit.js";
import { setThumbnailSelection } from "../packages/avante-engine-sdk/src/edl.js";

const projectId = "10db88c9-4a30-4679-82af-4d4152221fb9";
const clipId = "20db88c9-4a30-4679-82af-4d4152221fb9";
const project = (asset) => ({ id: projectId, source: { path: asset }, media: { duration: 26 }, clips: [{ id: clipId, start: 20, end: 24 }] });
const selection = (asset, patch = {}) => ({ clipId, asset, sourceTime: 22.5, timeAxis: "source", ...patch });

test("R-411 actual host rejects invalid selected requests before queue/state mutation", async () => {
  const temp = mkdtempSync(join(tmpdir(), "r411-"));
  try {
    const home = join(temp, "home");
    const clipfarmHome = join(temp, "clipfarm");
    const asset = join(temp, "source.mp4");
    writeFileSync(asset, "fixture only, no actual media");
    mkdirSync(join(clipfarmHome, "projects"), { recursive: true });
    writeFileSync(join(clipfarmHome, "projects", projectId + ".json"), JSON.stringify(project(asset)));
    const host = createVideoHost({ home, clipfarmHome });
    const result = await videoApiHandler({ body: {
      command: "clip", source: asset, instruction: "thumbnail",
      projectId, creativeSelection: selection(join(temp, "other.mp4")),
    }, queue: host.queue, run: false });
    assert.equal(result.body.ok, false);
    assert.equal(host.queue.list().length, 0);
    for (const file of ["jobs", "plan", "metrics", "out", "work"]) assert.equal(existsSync(host.paths[file]), false, file);
  } finally { rmSync(temp, { recursive: true, force: true }); }
});

test("R-411 mapping and stable selection reject invalid axes, assets, duplicate IDs and endpoint quantization", () => {
  const asset = "/tmp/source.mp4", plan = project(asset);
  assert.equal(frameTimeForClip(plan, selection(asset)), 2.5);
  for (const patch of [
    { timeAxis: undefined }, { sourceTime: null }, { sourceTime: "22.5" },
    { sourceTime: 24 }, { sourceTime: 23.9996 }, { sourceTime: 4, timeAxis: "clip" },
    { asset: "/tmp/elsewhere.mp4" },
  ]) {
    assert.throws(() => frameTimeForClip(plan, selection(asset, patch)), /video:|edl:/, JSON.stringify(patch));
    assert.throws(() => setThumbnailSelection(plan, selection(asset, patch)), /video:|edl:/, JSON.stringify(patch));
  }
  const duplicate = { ...plan, clips: [plan.clips[0], plan.clips[0]] };
  assert.throws(() => frameTimeForClip(duplicate, selection(asset)), /duplicate|ambiguous/);
  assert.throws(() => setThumbnailSelection(duplicate, selection(asset)), /duplicate|ambiguous/);
});
