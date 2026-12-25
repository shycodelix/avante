/* ---------------------------------------------------------------------------
   test-whisper-worker-media — R-385 offline Whisper MP4/M4A ingest.

   Fail-before at 03b59551: runWhisper sends an advertised MP4/M4A straight to
   whisper.cpp, so an FFmpeg-free whisper build cannot read it. These tests use
   fake ffmpeg/whisper executables; no real media or weights are downloaded.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { runWhisper } from "./whisper-worker.mjs";

function wavBuffer() {
  const data = Buffer.alloc(320);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16000, 24);
  header.writeUInt32LE(32000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function assertWavHeader(path) {
  const buffer = readFileSync(path);
  assert.ok(buffer.length >= 44, "WAV is shorter than 44 bytes");
  assert.equal(buffer.toString("ascii", 0, 4), "RIFF");
  assert.equal(buffer.toString("ascii", 8, 12), "WAVE");
  assert.equal(buffer.readUInt16LE(20), 1, "PCM format");
  assert.equal(buffer.readUInt16LE(22), 1, "mono");
  assert.equal(buffer.readUInt32LE(24), 16000, "16 kHz");
  assert.equal(buffer.readUInt16LE(34), 16, "16-bit samples");
}

test("R-385 fail-before: MP4 and M4A convert through local ffmpeg to mono 16 kHz PCM16 WAV", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-media-"));
  const previousSecret = process.env.TEST_API_KEY;
  process.env.TEST_API_KEY = "top-secret-test-value-123456";
  try {
    for (const name of ["note.m4a", "reel.mp4"]) {
      const mediaDir = join(dir, name.replace(/[^a-z0-9]/gi, "-"));
      mkdirSync(mediaDir, { recursive: true });
      const outDir = join(mediaDir, "captions");
      const audio = join(mediaDir, name);
      const model = join(mediaDir, "ggml-base.bin");
      writeFileSync(audio, "original-media-bytes");
      writeFileSync(model, "fixture-model");
      const calls = [];
      let converted = "";
      const result = runWhisper({
        audio,
        model,
        outDir,
        binary: "fake-whisper",
        ffmpeg: "fake-ffmpeg",
        spawnFfmpeg(binary, args, options) {
          calls.push({ kind: "ffmpeg", binary, args, options });
          assert.equal(binary, "fake-ffmpeg");
          assert.ok(args.includes("-nostdin"));
          assert.ok(args.includes("-hide_banner"));
          assert.ok(args.includes("-vn"));
          assert.equal(args[args.indexOf("-protocol_whitelist") + 1], "file", "ffmpeg may only read local files");
          assert.equal(args[args.indexOf("-i") + 1], audio);
          assert.equal(args[args.indexOf("-ac") + 1], "1");
          assert.equal(args[args.indexOf("-ar") + 1], "16000");
          assert.equal(args[args.indexOf("-c:a") + 1], "pcm_s16le");
          converted = args.at(-1);
          assert.match(converted, /\.wav$/);
          assert.notEqual(converted, audio);
          writeFileSync(converted, wavBuffer());
          return { status: 0, stderr: "", stdout: "" };
        },
        spawn(binary, args, options) {
          calls.push({ kind: "whisper", binary, args, options });
          assert.equal(binary, "fake-whisper");
          const input = args[args.indexOf("-f") + 1];
          assert.equal(input, converted, "whisper receives the converted WAV, not the MP4/M4A");
          assert.ok(existsSync(input), "converted WAV exists while whisper runs");
          assert.notEqual(input, audio);
          assertWavHeader(input);
          assert.equal(readFileSync(audio, "utf8"), "original-media-bytes", "original media bytes stay untouched");
          assert.ok(!("TEST_API_KEY" in options.env), "secret environment is not passed to local tools");
          assert.equal(options.env.AVANTE_WHISPER_LOCAL, "1");
          writeFileSync(args[args.indexOf("-of") + 1] + ".json", JSON.stringify({
            transcription: [{ offsets: { from: 1000, to: 2500 }, text: `${name} caption` }],
          }));
          return { status: 0, stderr: "", stdout: "" };
        },
      });
      assert.equal(result.ok, true);
      assert.equal(result.local, true);
      assert.deepEqual(calls.map((call) => call.kind), ["ffmpeg", "whisper"]);
      assert.equal(readFileSync(result.srtPath, "utf8"), `1\n00:00:01,000 --> 00:00:02,500\n${name} caption\n`);
      assert.match(readFileSync(result.vttPath, "utf8"), new RegExp(`^WEBVTT\\n\\n00:00:01\\.000 --> 00:00:02\\.500\\n${name} caption`));
      assert.equal(readFileSync(audio, "utf8"), "original-media-bytes", "original media bytes stay untouched after success");
      assert.equal(existsSync(converted), false, "temporary converted WAV is cleaned up after success");
    }
  } finally {
    if (previousSecret === undefined) delete process.env.TEST_API_KEY;
    else process.env.TEST_API_KEY = previousSecret;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-385 direct WAV still goes straight to local whisper without ffmpeg", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-wav-"));
  try {
    const audio = join(dir, "note.wav");
    const model = join(dir, "model.bin");
    writeFileSync(audio, wavBuffer());
    writeFileSync(model, "fixture-model");
    const calls = [];
    const result = runWhisper({
      audio,
      model,
      outDir: join(dir, "out"),
      binary: "fake-whisper",
      ffmpeg: "fake-ffmpeg",
      spawnFfmpeg() { calls.push("ffmpeg"); return { status: 0 }; },
      spawn(_binary, args) {
        calls.push("whisper");
        assert.equal(args[args.indexOf("-f") + 1], audio);
        writeFileSync(args[args.indexOf("-of") + 1] + ".json", JSON.stringify({ segments: [{ start: 0, end: 1.25, text: "direct wav" }] }));
        return { status: 0 };
      },
    });
    assert.deepEqual(calls, ["whisper"]);
    assert.equal(readFileSync(result.srtPath, "utf8"), "1\n00:00:00,000 --> 00:00:01,250\ndirect wav\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-385 invalid media and failures clean up temp files and redact secrets", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-fail-"));
  const previousSecret = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "sk-fail-secret-1234567890";
  try {
    const audio = join(dir, "bad.m4a");
    const model = join(dir, "model.bin");
    writeFileSync(audio, "original-media-bytes");
    writeFileSync(model, "fixture-model");
    const outDir = join(dir, "out");

    let ffmpegOut = "";
    assert.throws(() => runWhisper({
      audio, model, outDir, binary: "fake-whisper", ffmpeg: "fake-ffmpeg",
      spawnFfmpeg(_binary, args) {
        ffmpegOut = args.at(-1);
        return { status: 1, stderr: `invalid media Bearer sk-fail-secret-1234567890 ${process.env.OPENAI_API_KEY}` };
      },
    }), (error) => {
      assert.match(error.message, /local ffmpeg exited 1/);
      assert.doesNotMatch(error.message, /sk-fail-secret/);
      assert.ok(!error.message.includes(process.env.OPENAI_API_KEY));
      return true;
    });
    assert.equal(existsSync(ffmpegOut), false, "temp WAV path cleaned after ffmpeg failure");
    assert.equal(readFileSync(audio, "utf8"), "original-media-bytes");

    assert.throws(() => runWhisper({
      audio, model, outDir, binary: "fake-whisper", ffmpeg: "fake-ffmpeg",
      spawnFfmpeg(_binary, args) {
        ffmpegOut = args.at(-1);
        writeFileSync(ffmpegOut, "not a wav header at all");
        return { status: 0 };
      },
    }), /not mono 16 kHz PCM16 WAV|not a RIFF\/WAVE/);
    assert.equal(existsSync(ffmpegOut), false, "temp WAV cleaned after bad header");

    assert.throws(() => runWhisper({
      audio, model, outDir, binary: "fake-whisper", ffmpeg: "fake-ffmpeg",
      spawnFfmpeg(_binary, args) {
        ffmpegOut = args.at(-1);
        writeFileSync(ffmpegOut, wavBuffer());
        return { status: 0 };
      },
      spawn() {
        return { status: 1, stderr: `whisper failed key=${process.env.OPENAI_API_KEY} Bearer sk-fail-secret-1234567890` };
      },
    }), (error) => {
      assert.match(error.message, /local whisper exited 1/);
      assert.doesNotMatch(error.message, /sk-fail-secret/);
      assert.ok(!error.message.includes(process.env.OPENAI_API_KEY));
      return true;
    });
    assert.equal(existsSync(ffmpegOut), false, "temp WAV cleaned after whisper failure");

    assert.throws(() => runWhisper({
      audio, model, outDir, binary: "fake-whisper", ffmpeg: "fake-ffmpeg",
      spawnFfmpeg(_binary, args) {
        ffmpegOut = args.at(-1);
        return { error: new Error("spawn fake-ffmpeg ENOENT") };
      },
    }), /local ffmpeg failed to start/);
    assert.equal(existsSync(ffmpegOut), false);

    assert.throws(() => runWhisper({ audio: join(dir, "missing.m4a"), model, outDir }), /audio file not found/);
    assert.throws(() => runWhisper({ audio, model: join(dir, "missing.bin"), outDir }), /local model not found/);
  } finally {
    if (previousSecret === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousSecret;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-385 CLI converts an advertised MP4 with local fake tools and writes captions", () => {
  const dir = mkdtempSync(join(tmpdir(), "avante-whisper-cli-"));
  try {
    const audio = join(dir, "reel.mp4");
    const model = join(dir, "ggml-base.bin");
    writeFileSync(audio, "original-cli-media-bytes");
    writeFileSync(model, "fixture-model");
    const fakeFfmpeg = join(dir, "fake-ffmpeg.mjs");
    const fakeWhisper = join(dir, "fake-whisper.mjs");
    writeFileSync(fakeFfmpeg, [
      "#!/usr/bin/env node",
      "import { writeFileSync } from 'node:fs';",
      "const args = process.argv.slice(2);",
      "const out = args.at(-1);",
      "const data = Buffer.alloc(320);",
      "const h = Buffer.alloc(44);",
      "h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);",
      "h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(16000, 24);",
      "h.writeUInt32LE(32000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36);",
      "h.writeUInt32LE(data.length, 40);",
      "writeFileSync(out, Buffer.concat([h, data]));",
    ].join("\n"));
    writeFileSync(fakeWhisper, [
      "#!/usr/bin/env node",
      "import { readFileSync, writeFileSync } from 'node:fs';",
      "const args = process.argv.slice(2);",
      "const input = args[args.indexOf('-f') + 1];",
      "const base = args[args.indexOf('-of') + 1];",
      "const b = readFileSync(input);",
      "if (b.length < 44 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') { console.error('not wav'); process.exit(2); }",
      "if (b.readUInt16LE(22) !== 1 || b.readUInt32LE(24) !== 16000 || b.readUInt16LE(34) !== 16) { console.error('bad wav format'); process.exit(3); }",
      "writeFileSync(base + '.json', JSON.stringify({ transcription: [{ offsets: { from: 500, to: 1800 }, text: 'clip caption' }] }));",
    ].join("\n"));
    chmodSync(fakeFfmpeg, 0o755);
    chmodSync(fakeWhisper, 0o755);
    const outDir = join(dir, "out");
    const run = spawnSync(process.execPath, [
      "scripts/whisper-worker.mjs", "--audio", audio, "--model", model, "--out", outDir,
      "--binary", fakeWhisper, "--ffmpeg", fakeFfmpeg, "--json",
    ], { cwd: process.cwd(), encoding: "utf8", env: { ...process.env, OPENAI_API_KEY: "sk-cli-secret-1234567890" } });
    assert.equal(run.status, 0, run.stderr);
    const parsed = JSON.parse(run.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.cues, 1);
    assert.equal(readFileSync(parsed.vttPath, "utf8"), "WEBVTT\n\n00:00:00.500 --> 00:00:01.800\nclip caption\n");
    assert.equal(readFileSync(audio, "utf8"), "original-cli-media-bytes");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
