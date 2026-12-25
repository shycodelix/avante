#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   whisper-worker — local voice notes and reel captions, with no paid API.

   It runs a local whisper.cpp binary on a local audio file and a local model,
   reads the JSON it writes, and emits SRT, VTT and plain text. It never reads
   an API key and never opens a network connection. Advertised MP4/M4A inputs
   are converted first with a local FFmpeg to mono 16 kHz PCM16 WAV.

     node scripts/whisper-worker.mjs --audio note.m4a --model ggml-base.en.bin --out captions
     node scripts/whisper-worker.mjs --audio reel.mp4 --model ggml-base.en.bin --out out --json

   The binary defaults to `whisper-cli`; set `--binary` or AVANTE_WHISPER_BIN.
   FFmpeg is found from `--ffmpeg`, AVANTE_FFMPEG, beside the whisper binary,
   under AVA_RESOURCE_DIR/bin, or on PATH.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseWhisperJson,
  segmentsToCues,
  toSrt,
  toVtt,
  transcriptText,
  whisperArgs,
} from "../packages/avante-engine-sdk/src/whisper.js";
import { cutTextAt } from "../packages/avante-engine-sdk/src/text-cut.js";

const CONVERT_EXTENSIONS = new Set([".mp4", ".m4a"]);

/** Check the local FFmpeg output is a real mono 16 kHz 16-bit PCM WAV. */
export function wavHeaderErrors(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) return ["WAV file is shorter than 44 bytes"];
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") {
    return ["not a RIFF/WAVE file"];
  }
  let offset = 12;
  let format = null;
  let dataBytes = 0;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (body + size > buffer.length) return ["WAV chunk extends past the file end"];
    if (id === "fmt ") {
      if (size < 16) return ["WAV fmt chunk is too short"];
      format = {
        audioFormat: buffer.readUInt16LE(body),
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        bitsPerSample: buffer.readUInt16LE(body + 14),
      };
    } else if (id === "data") {
      dataBytes = size;
    }
    offset = body + size + (size % 2);
  }
  if (!format) return ["WAV has no fmt chunk"];
  const faults = [];
  if (format.audioFormat !== 1) faults.push(`audio format ${format.audioFormat} is not PCM`);
  if (format.channels !== 1) faults.push(`channels ${format.channels} is not mono`);
  if (format.sampleRate !== 16000) faults.push(`sample rate ${format.sampleRate} is not 16000`);
  if (format.bitsPerSample !== 16) faults.push(`bit depth ${format.bitsPerSample} is not 16`);
  if (dataBytes <= 0) faults.push("WAV has no audio data");
  return faults;
}

/** Keep secret-like variables out of local tool child processes. */
function localChildEnv(source = process.env) {
  const clean = {};
  for (const [key, value] of Object.entries(source)) {
    if (/(?:API_?KEY|TOKEN|SECRET|PASSWORD|PASSWD|PRIVATE|CREDENTIAL)/i.test(key)) continue;
    clean[key] = value;
  }
  clean.AVANTE_WHISPER_LOCAL = "1";
  return clean;
}

/** Mask secret values before an error reaches the user. */
function redactError(text = "", source = process.env) {
  let output = String(text);
  for (const [key, value] of Object.entries(source)) {
    if (!value || String(value).length < 4) continue;
    if (/(?:API_?KEY|TOKEN|SECRET|PASSWORD|PASSWD|PRIVATE|CREDENTIAL)/i.test(key) || /^(?:sk-|ghp_|github_pat_|xox[bp]-)/i.test(String(value))) {
      output = output.split(String(value)).join("[redacted]");
    }
  }
  output = output.replace(/\b(?:sk|ghp|github_pat|xox[bp])-[A-Za-z0-9_-]{6,}\b/g, "[redacted]");
  output = output.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[redacted]");
  return output;
}

function findOnPath(name, env = process.env) {
  if (!name) return null;
  if (name.includes("/") || name.includes("\\")) return existsSync(name) ? name : null;
  const dirs = String(env.PATH || env.Path || "").split(delimiter).filter(Boolean);
  for (const dir of dirs) {
    const full = join(dir, name);
    if (existsSync(full)) return full;
  }
  return null;
}

function resolveFfmpeg({ ffmpeg = "", binary = "", env = process.env } = {}) {
  if (ffmpeg) return ffmpeg;
  if (env.AVANTE_FFMPEG) return env.AVANTE_FFMPEG;
  const executable = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  if (binary && (binary.includes("/") || binary.includes("\\"))) {
    const sibling = join(dirname(binary), executable);
    if (existsSync(sibling)) return sibling;
  }
  if (env.AVA_RESOURCE_DIR) {
    const bundled = join(env.AVA_RESOURCE_DIR, "bin", executable);
    if (existsSync(bundled)) return bundled;
  }
  return executable;
}

/** Report readiness without running either tool, writing captions or touching the network. */
export function inspectWhisper({
  audio = "",
  model = "",
  binary = process.env.AVANTE_WHISPER_BIN || "whisper-cli",
  ffmpeg = "",
  env = process.env,
} = {}) {
  const faults = [];
  const audioPath = String(audio || "");
  const modelPath = String(model || "");
  const audioExists = audioPath ? existsSync(audioPath) : false;
  const modelExists = modelPath ? existsSync(modelPath) : false;
  if (!audioPath) faults.push("whisper-worker needs --audio");
  else if (!audioExists) faults.push(`audio file not found: ${audioPath}`);
  if (!modelPath) faults.push("whisper-worker needs --model");
  else if (!modelExists) faults.push(`local model not found: ${modelPath}`);
  const media = audioPath ? extname(audioPath).toLowerCase().replace(/^\./, "") : "";
  const needsConversion = CONVERT_EXTENSIONS.has(`.${media}`);
  const whisperResolved = findOnPath(binary, env);
  if (!whisperResolved) faults.push(`whisper binary not found: ${binary}`);
  let ffmpegReport = null;
  if (needsConversion) {
    const requested = ffmpeg || env.AVANTE_FFMPEG || "";
    const resolved = resolveFfmpeg({ ffmpeg: requested, binary: whisperResolved || binary, env });
    const found = findOnPath(resolved, env);
    ffmpegReport = { requested, resolved: found || resolved, found: Boolean(found) };
    if (!found) faults.push(`local ffmpeg not found for ${media} conversion: ${resolved}`);
  }
  return {
    ok: faults.length === 0,
    audio: { path: audioPath, exists: audioExists },
    model: { path: modelPath, exists: modelExists },
    media,
    needsConversion,
    whisper: { requested: binary, resolved: whisperResolved, found: Boolean(whisperResolved) },
    ffmpeg: ffmpegReport,
    faults,
  };
}

/** Run one local transcription. `spawn` and `spawnFfmpeg` are injectable for tests. */
export function runWhisper({
  audio,
  model,
  outDir = ".",
  binary = process.env.AVANTE_WHISPER_BIN || "whisper-cli",
  ffmpeg = "",
  maxChars = 42,
  maxDuration = 5,
  spawn = spawnSync,
  spawnFfmpeg = spawnSync,
} = {}) {
  if (!audio || !model) throw new Error("whisper-worker needs --audio and --model");
  if (!existsSync(audio)) throw new Error(`audio file not found: ${audio}`);
  if (!existsSync(model)) throw new Error(`local model not found: ${model}`);
  const work = mkdtempSync(join(tmpdir(), "avante-whisper-"));
  try {
    const env = localChildEnv();
    let input = audio;
    if (CONVERT_EXTENSIONS.has(extname(audio).toLowerCase())) {
      const ffmpegBinary = resolveFfmpeg({ ffmpeg, binary, env });
      const wavPath = join(work, "input.wav");
      const ffmpegArgs = [
        "-nostdin", "-hide_banner", "-loglevel", "error",
        "-protocol_whitelist", "file",
        "-i", audio,
        "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le",
        "-f", "wav", wavPath,
      ];
      const converted = spawnFfmpeg(ffmpegBinary, ffmpegArgs, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        env,
      });
      if (converted.error) throw new Error(`local ffmpeg failed to start (${ffmpegBinary}): ${redactError(converted.error.message)}`);
      if (converted.status !== 0) {
        const detail = cutTextAt(redactError(String(converted.stderr || converted.stdout || "").trim()), 400);
        throw new Error(`local ffmpeg exited ${converted.status}${detail ? `: ${detail}` : ""}`);
      }
      if (!existsSync(wavPath)) throw new Error("local ffmpeg wrote no WAV output");
      const faults = wavHeaderErrors(readFileSync(wavPath));
      if (faults.length) throw new Error(`local ffmpeg output is not mono 16 kHz PCM16 WAV: ${faults.join("; ")}`);
      input = wavPath;
    }
    const outputBase = join(work, "transcript");
    const args = whisperArgs({ model, audio: input, outputBase });
    const run = spawn(binary, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env,
    });
    if (run.error) throw new Error(`local whisper binary failed to start (${binary}): ${redactError(run.error.message)}`);
    if (run.status !== 0) {
      const detail = cutTextAt(redactError(String(run.stderr || run.stdout || "").trim()), 400);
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
  const binary = flagValue(argv, "--binary", process.env.AVANTE_WHISPER_BIN || "whisper-cli");
  const ffmpeg = flagValue(argv, "--ffmpeg", process.env.AVANTE_FFMPEG || "");
  if (argv.includes("--check")) {
    const report = inspectWhisper({ audio, model, binary, ffmpeg });
    if (argv.includes("--json")) console.log(JSON.stringify(report));
    else if (report.ok) console.log(`whisper check: ready${report.needsConversion ? ` (${report.media} -> wav via local ffmpeg)` : ""}`);
    else {
      console.log("whisper check: not ready");
      for (const fault of report.faults) console.log(`  - ${fault}`);
    }
    return report.ok ? 0 : 1;
  }
  if (!audio || !model) {
    console.error("whisper-worker: usage: node scripts/whisper-worker.mjs --audio <file> --model <local-ggml-model> [--out <dir>] [--json]");
    return 2;
  }
  try {
    const result = runWhisper({
      audio,
      model,
      outDir: flagValue(argv, "--out", "."),
      binary,
      ffmpeg,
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
