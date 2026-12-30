/* ---------------------------------------------------------------------------
   The real runner behind Ava's video jobs: clipfarm (vendored at
   vendor/clipfarm) and ffmpeg, driven as child processes.

   It writes only into a per-job staging folder and returns the staged files;
   the queue copies them to their final path only after its final cancellation
   check, so a cancelled job leaves no output file behind.
   --------------------------------------------------------------------------- */

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, rmSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { VideoCancelledError, captionBurnInEvidence, planVideoJob, videoDoneNote } from "../../packages/avante-engine-sdk/src/video-edit.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
import { setThumbnailSelection, validatePlan } from "../../packages/avante-engine-sdk/src/edl.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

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

/** Hash an actual local source without reading the entire video into memory. */
export function sourceFingerprint(path) {
  if (!statSync(path).isFile()) throw new Error("video: source is not a regular file");
  const fd = openSync(path, "r");
  try {
    const before = fstatSync(fd);
    if (!before.isFile()) throw new Error("video: source is not a regular file");
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(1024 * 1024);
    let count;
    while ((count = readSync(fd, buffer, 0, buffer.length, null)) > 0) hash.update(buffer.subarray(0, count));
    const after = fstatSync(fd);
    if (before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ino !== after.ino) {
      throw new Error("video: source changed while verifying");
    }
    return { path, size: before.size, sha256: hash.digest("hex") };
  } finally { closeSync(fd); }
}

export function sourceBindingForProject(clipfarmHome, projectId, { ffprobe = "ffprobe", env = process.env, expectedAsset = null } = {}) {
  if (typeof projectId !== "string" || !UUID.test(projectId)) throw new Error("video: an exact project UUID is required");
  const projects = realpathSync(join(clipfarmHome, "projects"));
  if (projects !== join(realpathSync(clipfarmHome), "projects")) throw new Error("video: project store is redirected");
  const file = join(projects, projectId + ".json");
  if (realpathSync(file) !== file || !statSync(file).isFile()) throw new Error("video: project file must be inside the project store");
  const plan = JSON.parse(readFileSync(file, "utf8"));
  if (plan?.id !== projectId || !isAbsolute(plan?.source?.path || "")) throw new Error("video: project identity or source path invalid");
  const asset = realpathSync(plan.source.path);
  if (expectedAsset !== null && expectedAsset !== asset) throw new Error("video: selected asset does not match project source");
  const fingerprint = sourceFingerprint(asset);
  const command = asCommand(ffprobe, "ffprobe");
  const stdout = execFileSync(command[0], [...command.slice(1), "-v", "error", "-protocol_whitelist", "file", "-show_entries", "format=duration:stream=codec_type", "-of", "json", asset], {
    encoding: "utf8", env, timeout: 15000, maxBuffer: 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
  const probe = JSON.parse(stdout);
  const seconds = Number(probe?.format?.duration);
  if (!probe?.streams?.some((stream) => stream.codec_type === "video") || !Number.isFinite(seconds) || seconds <= 0 ||
      !Number.isFinite(plan.media?.duration) || plan.media.duration <= 0 || Math.abs(plan.media.duration - seconds) > 0.05) {
    throw new Error("video: actual media duration or video stream does not match project");
  }
  const duration = Math.min(seconds, plan.media.duration);
  if (plan.clips?.some((clip) => !Number.isFinite(clip.start) || !Number.isFinite(clip.end) || clip.end > duration)) throw new Error("video: clip source span exceeds actual duration");
  validatePlan(plan, { sourceDuration: duration, timelineDuration: duration });
  return { file, plan, binding: { projectId, ...fingerprint, nativePath: plan.source.path, duration } };
}

function sameBinding(a, b) {
  return a?.projectId === b?.projectId && a?.path === b?.path && a?.size === b?.size &&
    a?.sha256 === b?.sha256 && a?.nativePath === b?.nativePath && a?.duration === b?.duration;
}

export function asCommand(value, fallback) {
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
export function runProcess(command, args, { env = process.env, cwd, isCancelled = null, timeoutMs = 30 * 60 * 1000, keepOutput = 200000 } = {}) {
  return new Promise((resolve) => {
    let child = null;
    let settled = false;
    let stdout = "";
    let stderr = "";
    let poll = null;
    let timer = null;
    const keep = (text, chunk) => (text + String(chunk)).slice(-keepOutput);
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

  const verifySelected = (request) => {
    if (!request.creativeSelection || typeof request.creativeSelection.asset !== "string" ||
        !isAbsolute(request.source) || !isAbsolute(request.creativeSelection.asset) ||
        realpathSync(request.source) !== realpathSync(request.creativeSelection.asset)) {
      throw new Error("video: selected asset does not match project source");
    }
    if (!UUID.test(request.creativeSelection.clipId || "")) throw new Error("video: an exact clip UUID is required");
    const { file, plan, binding } = sourceBindingForProject(clipfarmHome, request.projectId, { ffprobe: ffprobeCommand, env, expectedAsset: realpathSync(request.source) });
    const prepared = { ...request, source: binding.path, creativeSelection: { ...request.creativeSelection, asset: binding.nativePath } };
    // Validate the actual selected output at its real source/timeline before any queue or work state.
    planVideoJob(prepared, { projectId: request.projectId, project: plan });
    const clip = plan.clips[0];
    const selected = { ...binding, clipId: clip.id, start: clip.start, end: clip.end };
    if (request.sourceBinding && (!sameBinding(request.sourceBinding, selected) ||
        request.sourceBinding.clipId !== selected.clipId || request.sourceBinding.start !== selected.start ||
        request.sourceBinding.end !== selected.end)) {
      throw new Error("video: selected project, source or clip changed after authorization");
    }
    return { file, project: plan, selected, prepared: { ...prepared, sourceBinding: selected } };
  };
  const runClipfarmJob = async function (job, ctx) {
    const selectedRequest = Object.hasOwn(job.request, "creativeSelection");
    let selection = null;
    if (selectedRequest) {
      if (!job.request.sourceBinding) return { ok: false, error: "video: persisted selected job has no verified source binding" };
      try { selection = verifySelected(job.request); }
      catch (error) { return { ok: false, error: String(error?.message || error) }; }
    }
    const work = join(workspaceRoot, job.id);
    rmSync(work, { recursive: true, force: true });
    const stage = join(work, "out");
    mkdirSync(stage, { recursive: true });
    try {
      ctx.progress(5, "starting");
      const plan = selection ? planVideoJob(selection.prepared, { outDir: stage, projectId: selection.selected.projectId, project: selection.project }) : planVideoJob(job.request, { outDir: stage });
      if (!plan.steps.length) return { ok: false, error: `no video steps for ${job.kind}` };
      let projectId = selection?.selected.projectId || "{project}";
      const stagePercent = { ingest: 15, refine: 40, export: 70, thumbnail: 82, audio: 88 };
      for (let index = 0; index < plan.steps.length; index += 1) {
        ctx.checkCancelled();
        let step = plan.steps[index];
        if (step.argv.includes("{clip}")) {
          const count = readProjectPlan(projectId).plan?.clips?.length || 1;
          plan.steps.splice(index, 1, ...Array.from({ length: count }, (_, clip) => ({ ...step, argv: step.argv.map((arg) => (arg === "{clip}" ? String(clip + 1) : arg)) })));
          step = plan.steps[index];
        }
        if (selection) verifySelected(selection.prepared);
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
        if (!selection && typeof ctx.plan === "function" && clipfarmHome && projectId !== "{project}") {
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
      if (selection) {
        const verified = verifySelected(selection.prepared);
        if (!files.some((name) => basename(name) === "thumb.png")) throw new Error("video: selected frame output missing");
        ctx.checkCancelled();
        if (!ctx.plan({ label: "choose thumbnail frame", before: verified.project, after: setThumbnailSelection(verified.project, verified.prepared.creativeSelection), projectFile: verified.file, sourceBinding: verified.selected })) throw new Error("video: selected frame history was not recorded");
      }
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
  runClipfarmJob.prepareRequest = (request) => verifySelected(request).prepared;
  return runClipfarmJob;
}
