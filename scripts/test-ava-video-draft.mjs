import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createVideoQueue, handleVideoRequest, videoApiHandler, parseVideoRequest } from "../packages/avante-engine-sdk/src/video-edit.js";

function fixture() {
  const counts = { runs: 0, writes: 0, changes: 0, metrics: 0, plans: 0 };
  const queue = createVideoQueue({
    runner: async () => { counts.runs++; return { ok: true, outputs: [{ tempPath: "synthetic", name: "short.mp4" }] }; },
    writeOutput: () => { counts.writes++; return "synthetic-output"; },
    onChange: () => counts.changes++, onMetrics: () => counts.metrics++, onPlan: () => counts.plans++,
    now: () => 1765840000000,
  });
  return { queue, counts };
}
const none = { runs: 0, writes: 0, changes: 0, metrics: 0, plans: 0 };
test("R-410 draft-only wording is non-executing even with run true or false", async () => {
  for (const run of [true, false]) {
    for (const text of [
      "Make me a clip, plan only", "just draft it", "draft it first, don't execute yet",
      "Make me a clip, no output please", "Make me a clip without rendering",
      "Make me a clip and show the proposed plan first", "Make me a clip and do not process yet",
    ]) {
      const { queue, counts } = fixture();
      const result = await handleVideoRequest({ text, attachments: ["fixture.mp4"] }, { queue, run });
      assert.equal(result?.kind, "draft", text);
      assert.equal(result.ok, true, text);
      assert.match(result.draftId, /^draft-/);
      assert.equal(result.job, null);
      assert.equal(result.queueEntries, 0);
      assert.equal(result.rendered, false);
      assert.equal(result.uploaded, false);
      assert.equal(result.posted, false);
      assert.equal(result.output, "");
      assert.ok(result.draftPlan.steps.length > 0);
      assert.deepEqual(queue.list(), []);
      assert.deepEqual(counts, none);
    }
  }
});
test("R-410 API returns structured draft plan and preserves authorized edit and nonvideo chatter", async () => {
  const { queue, counts } = fixture();
  const api = await videoApiHandler({ body: { command: "clip", source: "fixture.mp4", instruction: "make it 30 seconds", draft: true }, queue });
  assert.equal(api.status, 200);
  assert.equal(api.body.kind, "draft");
  assert.equal(api.body.draft, true);
  assert.match(api.body.draftId, /^draft-/);
  assert.equal(api.body.job, null);
  assert.equal(api.body.rendered, false);
  assert.equal(api.body.uploaded, false);
  assert.equal(api.body.posted, false);
  assert.equal(api.body.queueEntries, 0);
  assert.equal(api.body.output, null);
  assert.ok(api.body.draftPlan.steps.length > 0);
  assert.deepEqual(counts, none);
  assert.equal(parseVideoRequest("show the proposed business plan first"), null);
  assert.equal(parseVideoRequest("plan only"), null);
  const real = await handleVideoRequest("/clip fixture.mp4 make 2 clips", { queue, run: true });
  assert.equal(real.ok, true);
  assert.equal(real.kind, "clip");
  assert.equal(counts.runs, 1);
  assert.equal(counts.writes, 1);
  assert.equal(queue.list().length, 1);
  assert.equal(parseVideoRequest("/status draft only").kind, "status");
  assert.equal(parseVideoRequest("/cancel draft only").kind, "cancel");
});
test("R-410 actual Ava CLI returns editable draft without runner, output or history write", { skip: process.platform === "win32" }, () => {
  const root = mkdtempSync(join(tmpdir(), "ava-draft-proof-"));
  const home = join(root, "home");
  const source = join(root, "fixture.mp4");
  const sentinel = join(root, "sentinel");
  const marker = join(root, "runner-called");
  try {
    writeFileSync(source, "synthetic media bytes, never opened by renderer");
    writeFileSync(sentinel, "#!/usr/bin/env node\nrequire('node:fs').writeFileSync(process.env.R410_MARKER, 'called'); process.exit(1);\n");
    chmodSync(sentinel, 0o755);
    const cli = fileURLToPath(new URL("./ava-video.mjs", import.meta.url));
    const out = spawnSync(process.execPath, [cli, "--text", "Make me a clip, plan only", "--attach", source], {
      encoding: "utf8", env: { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_HOME: join(home, "clipfarm"), CLIPFARM_BIN: sentinel, CLIPFARM_FFMPEG: sentinel, R410_MARKER: marker }, timeout: 15000,
    });
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, /not rendered, not uploaded, no queue job/);
    assert.match(out.stdout, /"steps"/);
    assert.match(out.stdout, /"stage": "ingest"/);
    assert.equal(existsSync(marker), false);
    assert.deepEqual(existsSync(home) ? readdirSync(home) : [], []);
    assert.equal(readFileSync(source, "utf8"), "synthetic media bytes, never opened by renderer");
  } finally { rmSync(root, { recursive: true, force: true }); }
});
