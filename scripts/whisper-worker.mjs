#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   whisper-worker — local voice notes and reel captions, with no paid API.

   It runs a local whisper.cpp binary on a local audio file and a local model,
   reads the JSON it writes, and emits SRT, VTT and plain text. It never reads
   an API key and never opens a network connection.

     node scripts/whisper-worker.mjs --audio note.m4a --model ggml-base.en.bin --out captions
     node scripts/whisper-worker.mjs --audio reel.mp4 --model ggml-base.en.bin --out out --json

   The binary defaults to `whisper-cli`; set `--binary` or AVANTE_WHISPER_BIN.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseWhisperJson,
  segmentsToCues,
  toSrt,
  toVtt,
  transcriptText,
  whisperArgs,
} from "../packages/avante-engine-sdk/src/whisper.js";

/** Run one local transcription. `spawn` is injectable so a test can fake the binary. */
export function runWhisper({
  audio,
  model,
  outDir = ".",
  binary = process.env.AVANTE_WHISPER_BIN || "whisper-cli",
  maxChars = 42,
  maxDuration = 5,
  spawn = spawnSync,
} = {}) {
  if (!audio || !model) throw new Error("whisper-worker needs --audio and --model");
  if (!existsSync(audio)) throw new Error(`audio file not found: ${audio}`);
  if (!existsSync(model)) throw new Error(`local model not found: ${model}`);
  const work = mkdtempSync(join(tmpdir(), "avante-whisper-"));
  try {
    const outputBase = join(work, "transcript");
    const args = whisperArgs({ model, audio, outputBase });
    const run = spawn(binary, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, AVANTE_WHISPER_LOCAL: "1" },
    });
    if (run.error) throw new Error(`local whisper binary failed to start (${binary}): ${run.error.message}`);
    if (run.status !== 0) {
      const detail = String(run.stderr || run.stdout || "").trim().slice(0, 400);
      throw new Error(`local whisper exited ${run.status}${detail ? `: ${detail}` : ""}`);
    }
    const jsonPath = `${outputBase}.json`;
    if (!existsSync(jsonPath)) throw new Error("local whisper wrote no JSON output");
    const cues = segmentsToCues(parseWhisperJson(readFileSync(jsonPath, "utf8")), { maxChars, maxDuration });
    mkdirSync(outDir, { recursive: true });
    const stem = basename(audio).replace(/\.[^.]+$/, "") || "captions";
    const srtPath = join(outDir, `${stem}.srt`);
    const vttPath = join(outDir, `${stem}.vtt`);
    const txtPath = join(outDir, `${stem}.txt`);
    writeFileSync(srtPath, toSrt(cues));
    writeFileSync(vttPath, toVtt(cues));
    writeFileSync(txtPath, transcriptText(cues) + "\n");
    return { ok: true, local: true, cues: cues.length, srtPath, vttPath, txtPath };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function flagValue(argv, name, fallback = "") {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] ?? fallback : fallback;
}

function main(argv = process.argv.slice(2)) {
  const audio = flagValue(argv, "--audio");
  const model = flagValue(argv, "--model");
  if (!audio || !model) {
    console.error("whisper-worker: usage: node scripts/whisper-worker.mjs --audio <file> --model <local-ggml-model> [--out <dir>] [--json]");
    return 2;
  }
  try {
    const result = runWhisper({
      audio,
      model,
      outDir: flagValue(argv, "--out", "."),
      binary: flagValue(argv, "--binary", process.env.AVANTE_WHISPER_BIN || "whisper-cli"),
      maxChars: Number(flagValue(argv, "--max-chars", "42")) || 42,
      maxDuration: Number(flagValue(argv, "--max-duration", "5")) || 5,
    });
    if (argv.includes("--json")) console.log(JSON.stringify(result));
    else console.log(`local whisper: ${result.cues} cues -> ${result.srtPath}, ${result.vttPath}, ${result.txtPath}`);
    return 0;
  } catch (error) {
    console.error(`whisper-worker: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main());
}

export { main };
