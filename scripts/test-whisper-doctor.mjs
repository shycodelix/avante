/* ---------------------------------------------------------------------------
   test-whisper-doctor — R-392 offline Whisper check before work.

   R-392 is new worker diagnostics, so this test is written before the check
   exists. It proves the check reports readiness and missing inputs/tools in
   JSON and plain text without running either binary, writing captions, reading
   secrets or opening a network connection.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { inspectWhisper } from "./whisper-worker.mjs";

function fakeTool(path, marker) {
  writeFileSync(path, `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(marker)}, "ran");\nprocess.exit(0);\n`);
  chmodSync(path, 0o755);
}

test("R-392 inspectWhisper reports ready inputs and conversion need without executing tools", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-check-"));
  try {
    const audio = join(dir, "clip.mp4");
    const model = join(dir, "ggml-base.bin");
    const whisper = join(dir, "fake-whisper");
    const ffmpeg = join(dir, "fake-ffmpeg");
    const marker = join(dir, "tool-ran");
    writeFileSync(audio, "original-media");
    writeFileSync(model, "model");
    fakeTool(whisper, marker);
    fakeTool(ffmpeg, marker);
    const report = inspectWhisper({ audio, model, binary: whisper, ffmpeg });
    assert.equal(report.ok, true);
    assert.equal(report.needsConversion, true);
    assert.equal(report.audio.exists, true);
    assert.equal(report.model.exists, true);
    assert.equal(report.whisper.found, true);
    assert.equal(report.ffmpeg.found, true);
    assert.deepEqual(report.faults, []);
    assert.equal(existsSync(marker), false, "check must not execute the tools");
    assert.equal(readFileSync(audio, "utf8"), "original-media");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-392 missing media, ffmpeg or whisper binary produces named faults", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-check-faults-"));
  try {
    const audio = join(dir, "clip.m4a");
    const model = join(dir, "model.bin");
    const whisper = join(dir, "fake-whisper");
    const ffmpeg = join(dir, "fake-ffmpeg");
    writeFileSync(audio, "original");
    writeFileSync(model, "model");
    writeFileSync(whisper, "fake");
    writeFileSync(ffmpeg, "fake");
    const missingAudio = inspectWhisper({ audio: join(dir, "missing.mp4"), model, binary: whisper, ffmpeg });
    assert.equal(missingAudio.ok, false);
    assert.ok(missingAudio.faults.some((fault) => /audio file not found/.test(fault)));
    const missingModel = inspectWhisper({ audio, model: join(dir, "missing.bin"), binary: whisper, ffmpeg });
    assert.equal(missingModel.ok, false);
    assert.ok(missingModel.faults.some((fault) => /local model not found/.test(fault)));
    const missingFfmpeg = inspectWhisper({ audio, model, binary: whisper, ffmpeg: join(dir, "no-ffmpeg") });
    assert.equal(missingFfmpeg.ok, false);
    assert.ok(missingFfmpeg.faults.some((fault) => /ffmpeg not found/i.test(fault)));
    assert.equal(missingFfmpeg.needsConversion, true);
    const missingWhisper = inspectWhisper({ audio, model, binary: join(dir, "no-whisper"), ffmpeg });
    assert.equal(missingWhisper.ok, false);
    assert.ok(missingWhisper.faults.some((fault) => /whisper binary not found|whisper-cli not found/i.test(fault)));
    const wav = join(dir, "note.wav");
    writeFileSync(wav, "fake wav");
    const wavReport = inspectWhisper({ audio: wav, model, binary: whisper, ffmpeg: join(dir, "no-ffmpeg") });
    assert.equal(wavReport.needsConversion, false);
    assert.equal(wavReport.ok, true, "direct WAV does not need ffmpeg");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-392 CLI --check returns JSON readiness and exits 1 on missing media", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-check-cli-"));
  try {
    const audio = join(dir, "clip.mp4");
    const model = join(dir, "model.bin");
    const whisper = join(dir, "fake-whisper");
    const ffmpeg = join(dir, "fake-ffmpeg");
    const marker = join(dir, "ran");
    writeFileSync(audio, "original");
    writeFileSync(model, "model");
    fakeTool(whisper, marker);
    fakeTool(ffmpeg, marker);
    const ready = spawnSync(process.execPath, [
      "scripts/whisper-worker.mjs", "--check", "--json",
      "--audio", audio, "--model", model, "--binary", whisper, "--ffmpeg", ffmpeg,
    ], { cwd: process.cwd(), encoding: "utf8", env: { ...process.env, OPENAI_API_KEY: "sk-check-secret-1234567890" } });
    assert.equal(ready.status, 0, ready.stderr);
    const report = JSON.parse(ready.stdout);
    assert.equal(report.ok, true);
    assert.equal(report.needsConversion, true);
    assert.equal(existsSync(marker), false, "CLI check must not execute tools");
    assert.ok(!ready.stdout.includes("sk-check-secret"));
    assert.ok(!ready.stderr.includes("sk-check-secret"));

    const missing = spawnSync(process.execPath, [
      "scripts/whisper-worker.mjs", "--check", "--json",
      "--audio", join(dir, "missing.mp4"), "--model", model, "--binary", whisper, "--ffmpeg", ffmpeg,
    ], { cwd: process.cwd(), encoding: "utf8" });
    assert.equal(missing.status, 1);
    const failed = JSON.parse(missing.stdout);
    assert.equal(failed.ok, false);
    assert.ok(failed.faults.some((fault) => /audio file not found/.test(fault)));

    const plain = spawnSync(process.execPath, [
      "scripts/whisper-worker.mjs", "--check",
      "--audio", audio, "--model", model, "--binary", whisper, "--ffmpeg", ffmpeg,
    ], { cwd: process.cwd(), encoding: "utf8" });
    assert.equal(plain.status, 0, plain.stderr);
    assert.match(plain.stdout, /whisper check: ready/);
    assert.match(plain.stdout, /mp4 -> wav/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
