/* ---------------------------------------------------------------------------
   The real runner behind Ava's video jobs: clipfarm (vendored at
   vendor/clipfarm) and ffmpeg, driven as child processes.

   It writes only into a per-job staging folder and returns the staged files;
   the queue copies them to their final path only after its final cancellation
   check, so a cancelled job leaves no output file behind.
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { VideoCancelledError, captionBurnInEvidence, planVideoJob, videoDoneNote } from "../../packages/avante-engine-sdk/src/video-edit.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Resolve clipfarm from inside Avante Engine: the vendored release build first,
 * then the debug build, with CLIPFARM_BIN as the only explicit override. No
 * remote URL or external repo is consulted.
 */
export function resolveClipfarmBinary({ root = ROOT, env = process.env } = {}) {
  const explicit = String(env.CLIPFARM_BIN || "").trim();
  if (explicit) return explicit;
  const exe = process.platform === "win32" ? "clipfarm.exe" : "clipfarm";
  const release = join(root, "vendor", "clipfarm", "target", "release", exe);
  const debug = join(root, "vendor", "clipfarm", "target", "debug", exe);
  if (existsSync(release)) return release;
  if (existsSync(debug)) return debug;
  return release;
}

function asCommand(value, fallback) {
  if (Array.isArray(value) && value.length) return value.map(String);
  if (typeof value === "string" && value.trim()) return [value];
  return [fallback];
}

function walk(dir, base = dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    let stat;
    try { stat = statSync(full); } catch { continue; }
    if (stat.isDirectory()) out.push(...walk(full, base));
    else if (stat.isFile()) out.push(full);
  }
  return out;
}

/** Run one child process with piped output and a cancel poll. */
export function runProcess(command, args, { env = process.env, cwd, isCancelled = null, timeoutMs = 30 * 60 * 1000 } = {}) {
  return new Promise((resolve) => {
    let child = null;
    let settled = false;
    let stdout = "";
    let stderr = "";
    let poll = null;
    let timer = null;
    const keep = (text, chunk) => (text + String(chunk)).slice(-200000);
    const done = (result) => {
      if (settled) return;
      settled = true;
      if (poll) clearInterval(poll);
      if (timer) clearTimeout(timer);
      resolve(result);
    };
    try {
      child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      done({ ok: false, code: null, signal: null, stdout: "", stderr: String(error?.message || error), cancelled: false });
      return;
    }
    child.stdout?.on("data", (chunk) => { stdout = keep(stdout, chunk); });
    child.stderr?.on("data", (chunk) => { stderr = keep(stderr, chunk); });
    child.on("error", (error) => {
      done({ ok: false, code: null, signal: null, stdout, stderr: stderr || String(error?.message || error), cancelled: Boolean(isCancelled && isCancelled()) });
    });
    child.on("close", (code, signal) => {
      const cancelled = Boolean(isCancelled && isCancelled());
      done({ ok: code === 0 && !cancelled, code, signal, stdout, stderr, cancelled });
    });
    poll = setInterval(() => {
      if (isCancelled && isCancelled() && child && child.exitCode === null && !child.killed) {
        try { child.kill("SIGTERM"); } catch { /* already gone */ }
        setTimeout(() => {
          try { if (child.exitCode === null) child.kill("SIGKILL"); } catch { /* already gone */ }
        }, 1000).unref?.();
      }
    }, 100);
    poll.unref?.();
    timer = setTimeout(() => {
      try { child.kill("SIGKILL"); } catch { /* already gone */ }
      done({ ok: false, code: null, signal: "timeout", stdout, stderr: `${stderr}\nvideo job timed out after ${Math.round(timeoutMs / 1000)}s`, cancelled: false });
    }, timeoutMs);
    timer.unref?.();
  });
}

function parseJson(stdout, opener) {
  const text = String(stdout ?? "").trim();
  if (!text) return null;
  try { return JSON.parse(text); } catch { /* fall through to the bracketed slice */ }
  const start = text.indexOf(opener);
  const closer = opener === "[" ? "]" : "}";
  const end = text.lastIndexOf(closer);
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

export function parseProjectId(stdout) {
  const parsed = parseJson(stdout, "[");
  if (Array.isArray(parsed) && parsed[0]?.id) return String(parsed[0].id);
  if (parsed && parsed.id) return String(parsed.id);
  const nested = parseJson(stdout, "{");
  if (nested && nested.id) return String(nested.id);
  if (nested && nested.project) return String(nested.project);
  const match = /"id"\s*:\s*"([^"]+)"/.exec(String(stdout ?? ""));
  return match ? match[1] : "";
}

function lastMeaningfulLine(text) {
  const lines = String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.length ? lines[lines.length - 1].slice(0, 300) : "";
}

/**
 * Build the runner a video queue uses. `clipfarm` and `ffmpeg` may each be a
 * command name, a path, or an argv array (`[process.execPath, fixture]`) so
 * tests drive the real child-process path with a fake binary.
 */
function clipSecondsFromProject({ clipfarmHome, projectId, exportAll }) {
  if (!clipfarmHome || !projectId) return null;
  try {
    const parsed = JSON.parse(readFileSync(join(clipfarmHome, "projects", `${projectId}.json`), "utf8"));
    const clips = Array.isArray(parsed?.clips) ? parsed.clips : [];
    const relevant = exportAll ? clips : clips.slice(0, 1);
    const total = relevant.reduce((sum, clip) => {
      const value = Number(clip?.end) - Number(clip?.start);
      return sum + (Number.isFinite(value) && value > 0 ? value : 0);
    }, 0);
    return total > 0 ? total : null;
  } catch {
    return null;
  }
}

async function probeOutputSeconds(command, files, { env, cwd, timeoutMs }) {
  let total = 0;
  let any = false;
  for (const file of files) {
    if (/\.(?:png|jpe?g|webp|srt|ass|json)$/i.test(file)) continue;
    const result = await runProcess(command[0], [
      ...command.slice(1),
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      file,
    ], { env, cwd, timeoutMs });
    const value = Number(String(result.stdout || "").trim().split(/\s+/)[0]);
    if (result.ok && Number.isFinite(value) && value > 0) {
      total += value;
      any = true;
    }
  }
  return any && total > 0 ? total : null;
}

export function createClipfarmRunner({
  clipfarm = "",
  ffmpeg = "ffmpeg",
  ffprobe = "ffprobe",
  clipfarmHome = "",
  workspaceRoot = join(tmpdir(), "ava-video"),
  timeoutMs = 30 * 60 * 1000,
  now = () => Date.now(),
} = {}) {
  const clipfarmCommand = asCommand(clipfarm || resolveClipfarmBinary(), "clipfarm");
  const ffmpegCommand = asCommand(ffmpeg, "ffmpeg");
  const ffprobeCommand = asCommand(ffprobe, "ffprobe");
  const env = { ...process.env };
  if (clipfarmHome) env.CLIPFARM_HOME = clipfarmHome;
  const projectPathFor = (projectId) => (clipfarmHome && projectId && projectId !== "{project}"
    ? join(clipfarmHome, "projects", `${projectId}.json`)
    : "");
  const readProjectPlan = (projectId) => {
    const file = projectPathFor(projectId);
    if (!file || !existsSync(file)) return { file, text: "", plan: null };
    try {
      const text = readFileSync(file, "utf8");
      const plan = JSON.parse(text);
      return { file, text, plan: plan && typeof plan === "object" && !Array.isArray(plan) ? plan : null };
    } catch {
      return { file, text: "", plan: null };
    }
  };

  return async function runClipfarmJob(job, ctx) {
    const work = join(workspaceRoot, job.id);
    rmSync(work, { recursive: true, force: true });
    const stage = join(work, "out");
    mkdirSync(stage, { recursive: true });
    try {
      ctx.progress(5, "starting");
      const plan = planVideoJob(job.request, { outDir: stage });
      if (!plan.steps.length) return { ok: false, error: `no video steps for ${job.kind}` };
      let projectId = "{project}";
      const stagePercent = { ingest: 15, refine: 40, export: 70, thumbnail: 82, audio: 88 };
      for (let index = 0; index < plan.steps.length; index += 1) {
        ctx.checkCancelled();
        const step = plan.steps[index];
        const argv = step.argv.map((arg) => String(arg).replace(/\{project\}/g, projectId));
        const command = step.tool === "ffmpeg" ? ffmpegCommand : clipfarmCommand;
        const percent = stagePercent[step.stage] ?? Math.round(10 + ((index + 1) / plan.steps.length) * 80);
        ctx.progress(percent, step.stage);
        const beforePlan = step.stage === "ingest" ? { file: "", text: "", plan: null } : readProjectPlan(projectId);
        const stepStarted = now();
        const result = await runProcess(command[0], [...command.slice(1), ...argv], {
          cwd: work,
          env,
          isCancelled: ctx.isCancelled,
          timeoutMs,
        });
        const stepFinished = now();
        if (typeof ctx.stage === "function") {
          ctx.stage({
            stage: step.stage,
            category: step.category,
            tool: step.tool,
            startedAt: stepStarted,
            finishedAt: stepFinished,
            ms: Math.max(0, stepFinished - stepStarted),
          });
        }
        if (ctx.isCancelled() || result.cancelled) throw new VideoCancelledError();
        if (!result.ok) {
          const detail = lastMeaningfulLine(result.stderr || result.stdout) || `exit ${result.code ?? result.signal ?? "unknown"}`;
          if (/ENOENT/.test(result.stderr) && step.tool === "clipfarm") {
            return {
              ok: false,
              error:
                "clipfarm is not built inside Avante Engine: build vendor/clipfarm (cargo build --release -p clipfarm-cli) or set CLIPFARM_BIN to a local binary",
            };
          }
          if (/ENOENT/.test(result.stderr) && step.tool === "ffmpeg") {
            return {
              ok: false,
              error: "ffmpeg is not installed or not on PATH: install a local ffmpeg or set CLIPFARM_FFMPEG",
            };
          }
          return { ok: false, error: `${step.tool} ${step.stage} failed: ${detail}` };
        }
        if (step.stage === "ingest") {
          const found = parseProjectId(result.stdout);
          if (found) projectId = found;
        }
        if (typeof ctx.plan === "function" && clipfarmHome && projectId !== "{project}") {
          const afterPlan = readProjectPlan(projectId);
          if (afterPlan.plan) {
            if (step.stage === "ingest") {
              ctx.plan({ label: "ingest", before: null, after: afterPlan.plan, projectFile: afterPlan.file });
            } else if (beforePlan.plan && beforePlan.text !== afterPlan.text) {
              ctx.plan({ label: step.stage, before: beforePlan.plan, after: afterPlan.plan, projectFile: afterPlan.file });
            }
          }
        }
      }
      ctx.checkCancelled();
      const files = walk(stage);
      if (!files.length) return { ok: false, error: "clipfarm finished but wrote no output file" };
      const outputs = files.map((path) => ({ tempPath: path, name: basename(path) }));
      const exportAll = plan.steps.some((step) => step.stage === "export" && step.argv.includes("export-all"));
      const outputSeconds = clipSecondsFromProject({ clipfarmHome, projectId, exportAll })
        ?? await probeOutputSeconds(ffprobeCommand, files, { env, cwd: work, timeoutMs });
      ctx.progress(95, "finalizing");
      const project = readProjectPlan(projectId).plan;
      const captionsBurnedIn = captionBurnInEvidence(project, files);
      return {
        ok: true,
        outputs,
        captionsBurnedIn,
        note: videoDoneNote(job.request, { files: outputs, captionsBurnedIn }),
        outputSeconds,
      };
    } catch (error) {
      if (error instanceof VideoCancelledError || ctx.isCancelled()) throw new VideoCancelledError();
      return { ok: false, error: String(error?.message || error) };
    }
  };
}
