/* ---------------------------------------------------------------------------
   test-video-job-store — R-391 durable video job history.

   Fail-before: createVideoHost treated a corrupt or invalid jobs.json as an
   empty queue, so the next save overwrote the only copy of job history.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createVideoHost } from "./ava-video.mjs";
import { parseVideoRequest } from "../packages/avante-engine-sdk/src/video-edit.js";

test("R-391 fail-before: corrupt jobs.json is named, rejected and left byte-for-byte untouched", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-store-corrupt-"));
  try {
    const jobsPath = join(dir, "jobs.json");
    const corrupt = '{"jobs":[{"id":"vid-1","status":"running"';
    writeFileSync(jobsPath, corrupt);
    assert.throws(
      () => createVideoHost({ home: dir }),
      (error) => {
        assert.match(error.message, /job store/);
        assert.match(error.message, /unreadable|invalid/i);
        assert.match(error.message, /left untouched|preserv/i);
        return true;
      },
    );
    assert.equal(readFileSync(jobsPath, "utf8"), corrupt, "corrupt bytes survive for recovery");

    const run = spawnSync(process.execPath, ["scripts/ava-video.mjs", "status"], {
      cwd: process.cwd(),
      encoding: "utf8",
      env: { ...process.env, AVANTE_VIDEO_HOME: dir },
    });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /video: .*job store/);
    assert.equal(readFileSync(jobsPath, "utf8"), corrupt, "CLI status does not overwrite corrupt history");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-391 invalid job rows are rejected and never silently filtered into a new store", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-store-invalid-"));
  try {
    const jobsPath = join(dir, "jobs.json");
    const invalid = '{"jobs":[{"id":"vid-1","status":"done"},{"status":"done"}]}\n';
    writeFileSync(jobsPath, invalid);
    assert.throws(() => createVideoHost({ home: dir }), /job store is invalid/);
    assert.equal(readFileSync(jobsPath, "utf8"), invalid);

    writeFileSync(jobsPath, '{"jobs":"not-an-array"}\n');
    assert.throws(() => createVideoHost({ home: dir }), /job store is invalid/);
    assert.equal(readFileSync(jobsPath, "utf8"), '{"jobs":"not-an-array"}\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-391 valid job history loads, persists new jobs and leaves no temp files", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-store-valid-"));
  try {
    const jobsPath = join(dir, "jobs.json");
    const existing = {
      jobs: [
        { id: "vid-old", kind: "edit", status: "done", output: "/out/old.mp4", request: { kind: "edit", source: "/tmp/old.mp4" }, logs: [], createdAt: 10, updatedAt: 20 },
      ],
    };
    writeFileSync(jobsPath, `${JSON.stringify(existing, null, 2)}\n`);
    const host = createVideoHost({ home: dir });
    assert.deepEqual(host.queue.list().map((job) => job.id), ["vid-old"]);
    const job = host.queue.enqueue(parseVideoRequest("/edit /tmp/new.mp4"));
    assert.equal(job.id, "vid-1");
    const saved = JSON.parse(readFileSync(jobsPath, "utf8"));
    assert.deepEqual(saved.jobs.map((entry) => entry.id), ["vid-old", "vid-1"]);
    assert.equal(saved.jobs[0].output, "/out/old.mp4");
    assert.deepEqual(readdirSync(dir).filter((name) => name.endsWith(".tmp")), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
