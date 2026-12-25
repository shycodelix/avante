/* ---------------------------------------------------------------------------
   Read a voice note with FCC's local Whisper, as a separate process.

   The worker is `vendor/free-claude-code/avante_voice_worker.py` (AGPL, beside
   the FCC code it imports). This module starts it with the audio file, reads
   one JSON line and returns text. It never sends a message: the Telegram send
   path is not touched here.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { redactText } from "../../packages/avante-engine-sdk/src/apps.js";
import { cutTextAt } from "../../packages/avante-engine-sdk/src/text-cut.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function voiceWorkerPath(root = ROOT) {
  return join(root, "vendor/free-claude-code/avante_voice_worker.py");
}

export function pythonFor(env = process.env) {
  return env.AVANTE_FCC_PYTHON || "python3";
}

/**
 * Transcribe one file. Returns `{ok,text}` or `{ok:false,code,line}`. A missing
 * worker, a missing torch or a bad file gives a plain line, never a throw.
 */
export async function transcribeVoiceNote(file, {
  env = process.env,
  root = ROOT,
  secrets = [],
  timeoutMs = 120000,
  spawnImpl = spawn,
} = {}) {
  const worker = voiceWorkerPath(root);
  if (!existsSync(worker)) {
    return { ok: false, code: "no_worker", line: `fcc voice: worker is missing at ${worker}` };
  }
  if (!file || !existsSync(file)) {
    return { ok: false, code: "no_file", line: `fcc voice: no audio file at ${file || "(none)"}` };
  }
  const python = pythonFor(env);
  const args = [worker, resolve(file)];
  const childEnv = {
    ...env,
    PYTHONPATH: [join(root, "vendor/free-claude-code/src"), env.PYTHONPATH].filter(Boolean).join(":"),
    WHISPER_DEVICE: "cpu",
    WHISPER_MODEL: env.WHISPER_MODEL || "base",
  };
  return await new Promise((done) => {
    let out = "";
    let err = "";
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done(result);
    };
    const child = spawnImpl(python, args, { env: childEnv, stdio: ["ignore", "pipe", "pipe"] });
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch { /* best effort */ }
      finish({ ok: false, code: "timeout", line: `fcc voice: transcription took longer than ${Math.round(timeoutMs / 1000)}s` });
    }, timeoutMs);
    child.stdout?.on("data", (chunk) => { out += chunk; });
    child.stderr?.on("data", (chunk) => { err += chunk; });
    child.on("error", (error) => {
      finish({ ok: false, code: "no_python", line: `fcc voice: could not start ${python} (${error.code || "error"}); install Python 3.12 and the optional voice_local extra` });
    });
    child.on("close", (code) => {
      const line = out.trim().split(/\r?\n/).filter(Boolean).at(-1) || "";
      let parsed;
      try { parsed = JSON.parse(line); } catch { parsed = null; }
      if (parsed?.ok && typeof parsed.text === "string") {
        finish({ ok: true, text: redactText(parsed.text, secrets), line: `fcc voice: ${parsed.text.length} characters read` });
        return;
      }
      const reason = cutTextAt(redactText(String(parsed?.error || err.trim().split(/\r?\n/).at(-1) || `exit ${code}`), secrets), 200);
      finish({ ok: false, code: "failed", line: `fcc voice: could not read the note (${reason}); the bot keeps its normal send path` });
    });
  });
}
