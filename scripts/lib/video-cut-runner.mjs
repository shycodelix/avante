/* ---------------------------------------------------------------------------
   Exact cuts on this machine: read the source, resolve the plan, render the
   chosen cuts through the vendored Clipfarm export, then prove each file.

   Everything a job writes stays in its own work folder until the queue copies
   the finished files out. The source is opened for reading only, and its hash
   is checked before the first render and again after the last one.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, realpathSync, rmSync, statSync, statfsSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

import { VideoCancelledError } from "../../packages/avante-engine-sdk/src/video-edit.js";
import {
  CAPTIONS_NEED_WORDS, CutPlanError, buildCutPlan, captionScript, checkCutPlan, clipfarmProject, clockTime, cutPlanRenders, cutSeconds,
  describeCutPlan, groupWords, parseMoments, parseSilences, parseTranscript, prepareArgs, quietLevel, readBrand, reviseCutPlan, shapeCrop,
} from "../../packages/avante-engine-sdk/src/video-cut-plan.js";
import { createEdlHistory } from "../../packages/avante-engine-sdk/src/edl.js";
import { toSrt } from "../../packages/avante-engine-sdk/src/whisper.js";
import { asCommand, parseProjectId, resolveClipfarmBinary, runProcess, sourceFingerprint } from "./video-runner.mjs";
import { replaceFile } from "./video-worker.mjs";

// Hours of half-second readings; the default keeps only the last few minutes.
const REPORT_LIMIT = 64 * 1024 * 1024;
const SIDECAR_LIMIT = 20 * 1024 * 1024;
const PROBE_ARGS = ["-v", "error", "-show_entries", "format=duration,format_name:stream=index,codec_type,codec_name,width,height,avg_frame_rate,r_frame_rate,pix_fmt,duration,disposition:stream_side_data=rotation:stream_tags=rotate", "-of", "json"];

// A playlist dressed up as a video can point FFmpeg at other files or at the
// network, so only containers that hold their own media are opened.
const CONTAINERS = new Set(["mov", "mp4", "m4a", "3gp", "3g2", "mj2", "matroska", "webm", "avi", "mpeg", "mpegts", "flv", "ogg", "asf", "mxf"]);

// Broadcast streams carry no index: a seek can land past the picture.
const UNINDEXED = new Set(["mpegts", "mpeg"]);
const STEADY_RATES = [10, 12, 15, 24000 / 1001, 24, 25, 30000 / 1001, 30, 50, 60000 / 1001, 60, 120, 240];

/** Average and nominal rate disagree when a file skips frames, as phones do. */
function frameRate(video) {
  const average = rate(video.avg_frame_rate), nominal = rate(video.r_frame_rate);
  if (!average || !nominal || Math.abs(nominal / average - 1) < 0.005) return { fps: average || nominal, variable: false };
  const near = nominal > average && nominal < average * 1.5 ? nominal : average;
  return { fps: STEADY_RATES.reduce((best, value) => Math.abs(value - near) < Math.abs(best - near) ? value : best), variable: true };
}

function rate(value) {
  const [n, d] = String(value ?? "").split("/").map(Number);
  return n > 0 && d > 0 ? n / d : 0;
}

/** Frame size as a viewer sees it: phones store portrait video on its side. */
export function readProbe(json) {
  const probe = typeof json === "string" ? JSON.parse(json) : json;
  const video = probe?.streams?.find((stream) => stream.codec_type === "video" && !stream.disposition?.attached_pic);
  const audio = probe?.streams?.find((stream) => stream.codec_type === "audio");
  if (!video) throw new CutPlanError("that file has no video in it");
  const turn = Math.abs(Number(video.side_data_list?.find((entry) => entry.rotation !== undefined)?.rotation ?? video.tags?.rotate ?? 0)) % 180 === 90;
  const duration = Number(probe.format?.duration ?? video.duration);
  return {
    duration, width: turn ? video.height : video.width, height: turn ? video.width : video.height,
    ...frameRate(video), unindexed: String(probe.format?.format_name ?? "").split(",").some((name) => UNINDEXED.has(name)), hasAudio: Boolean(audio),
    videoCodec: video.codec_name, audioCodec: audio?.codec_name ?? "none", pixelFormat: video.pix_fmt ?? "",
  };
}

/** True when the index sits before the media, so a player can start at once. */
export function isFastStart(path) {
  const fd = openSync(path, "r");
  try {
    const head = Buffer.alloc(16);
    for (let at = 0, turn = 0; turn < 64 && readSync(fd, head, 0, 16, at) >= 8; turn += 1) {
      const type = head.toString("latin1", 4, 8);
      if (type === "moov") return true;
      if (type === "mdat") return false;
      const size = head.readUInt32BE(0) === 1 ? Number(head.readBigUInt64BE(8)) : head.readUInt32BE(0);
      if (size < 8) return false;
      at += size;
    }
    return false;
  } finally { closeSync(fd); }
}

function readSidecars(files) {
  const found = { transcript: null, transcriptNote: "", brand: null };
  for (const file of files ?? []) {
    if (!isAbsolute(resolve(file)) || !existsSync(file) || !statSync(file).isFile()) throw new CutPlanError(`I can't open ${basename(file)}`);
    if (statSync(file).size > SIDECAR_LIMIT) throw new CutPlanError(`${basename(file)} is too large for a transcript or a brand kit`);
    const text = readFileSync(file, "utf8");
    let kit = null;
    if (/\.json$/i.test(file)) {
      let parsed;
      try { parsed = JSON.parse(text.replace(/^\uFEFF/, "")); } catch { throw new CutPlanError(`${basename(file)} is not valid JSON`); }
      if (!Array.isArray(parsed) && !parsed?.words && !parsed?.transcript) kit = parsed;
    }
    if (kit) {
      if (found.brand) throw new CutPlanError("two brand kits are attached; send one");
      readBrand(kit);
      found.brand = kit;
    } else {
      if (found.transcript) throw new CutPlanError("two transcripts are attached; send one");
      found.transcript = parseTranscript(text);
      found.transcriptNote = `transcript ${basename(file)}`;
    }
  }
  return found;
}

const EDIT_MOVED = "the edit changed after this was asked for, so nothing was replaced; say it again to change the newest version";

/** Every edit on this machine with all of its versions, newest edit last. */
export function createEditStore(path) {
  const load = () => {
    if (!existsSync(path)) return [];
    let parsed;
    try { parsed = JSON.parse(readFileSync(path, "utf8")); } catch (error) { throw new Error(`the edit list is unreadable: ${path} (${error.message}); it was left untouched`); }
    if (parsed?.version !== 1 || !Array.isArray(parsed.edits)) throw new Error(`the edit list is not one I can read: ${path}; it was left untouched`);
    return parsed.edits;
  };
  const save = (edits) => {
    mkdirSync(dirname(path), { recursive: true });
    const temporary = `${path}.${process.pid}.tmp`;
    try { writeFileSync(temporary, `${JSON.stringify({ version: 1, edits }, null, 2)}\n`, { mode: 0o600 }); replaceFile(temporary, path); }
    catch (error) { rmSync(temporary, { force: true }); throw error; }
  };
  const historyOf = (edit) => createEdlHistory({ limit: 50, state: edit.history, validate: checkCutPlan });
  const find = (id, owner) => load().find((edit) => edit.id === id && edit.owner === owner) ?? null;
  const last = (owner) => load().filter((edit) => edit.owner === owner).at(-1) ?? null;
  const step = (owner, move) => {
    const edits = load(), edit = edits.filter((entry) => entry.owner === owner).at(-1);
    if (!edit) return { ok: false, lines: ["there is no edit yet"], plan: null };
    const history = historyOf(edit), result = history[move]();
    if (!result.ok) return { ok: false, lines: [result.summary], plan: result.plan };
    edit.history = history.state();
    save(edits);
    return { ok: true, id: edit.id, lines: [`${move === "undo" ? "undid" : "redid"}: ${result.label}`, ...result.diffLines], plan: result.plan };
  };
  const revisionOf = (edit) => edit?.history?.present ? createHash("sha256").update(JSON.stringify(edit.history.present)).digest("hex") : "";
  return {
    last, find, revisionOf,
    current: (edit) => edit?.history?.present ?? null,
    /** Record a rendered version. `editId` continues an edit; without it a new one starts. */
    record({ editId = "", base = "", owner, plan, label, jobId, selected, delivery = null }) {
      const edits = load();
      let edit = editId ? edits.find((entry) => entry.id === editId && entry.owner === owner) : null;
      if (editId && !edit) throw new Error("the edit this follows is gone from the edit list");
      if (edit && base && revisionOf(edit) !== base) throw new CutPlanError(EDIT_MOVED);
      if (!edit) {
        const next = edits.reduce((max, entry) => Math.max(max, Number(/^edit-(\d+)$/.exec(entry.id)?.[1] ?? 0)), 0) + 1;
        edit = { id: `edit-${next}`, owner, selected: "", jobs: [], history: null };
      } else edits.splice(edits.indexOf(edit), 1);
      const history = historyOf(edit), result = history.commit(label, plan), depth = history.depth();
      Object.assign(edit, { history: history.state(), selected: selected || "", jobs: [...edit.jobs, jobId].slice(-50), ...(delivery?.id ? { deliveries: [...(edit.deliveries ?? []), delivery].slice(-50) } : {}) });
      // The edit worked on last is the one "the previous edit" means.
      save([...edits, edit]);
      return { id: edit.id, version: depth.undo + 1, lines: result.diffLines, undoLabel: history.undoLabel(), undoDepth: depth.undo, changes: result.changes, summary: result.summary };
    },
    /** The edit a delivery was recorded in, for a process that died just after. */
    delivered(id) {
      for (const edit of id ? load() : []) { const found = edit.deliveries?.find((entry) => entry.id === id); if (found) return { edit: edit.id, ...found }; }
      return null;
    },
    undo: (owner = "local") => step(owner, "undo"),
    redo: (owner = "local") => step(owner, "redo"),
  };
}

const lastLine = (text) => String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).at(-1)?.slice(0, 300) ?? "";

export function createCutRunner({
  clipfarm = "", ffmpeg = "ffmpeg", ffprobe = "ffprobe", workspaceRoot, inbox = "", edits, timeoutMs = 30 * 60 * 1000, now = () => Date.now(), env = process.env,
}) {
  const tools = { clipfarm: asCommand(clipfarm || resolveClipfarmBinary(), "clipfarm"), ffmpeg: asCommand(ffmpeg, "ffmpeg"), ffprobe: asCommand(ffprobe, "ffprobe") };
  const missing = {
    clipfarm: "clipfarm is not built inside Avante Engine: build vendor/clipfarm (cargo build --release -p clipfarm-cli) or set CLIPFARM_BIN to a local binary",
    ffmpeg: "ffmpeg is not installed or not on PATH: install a local ffmpeg or set CLIPFARM_FFMPEG",
    ffprobe: "ffprobe is not installed or not on PATH: it comes with ffmpeg; set CLIPFARM_FFPROBE to its full path",
  };

  function probeSync(path) {
    try {
      const probe = JSON.parse(execFileSync(tools.ffprobe[0], [...tools.ffprobe.slice(1), "-protocol_whitelist", "file", ...PROBE_ARGS, path], { encoding: "utf8", env, timeout: 30000, maxBuffer: 4 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }));
      if (!String(probe.format?.format_name ?? "").split(",").some((name) => CONTAINERS.has(name))) throw new CutPlanError(`${basename(path)} is not a video file I can edit safely`);
      return readProbe(probe);
    } catch (error) {
      if (error instanceof CutPlanError) throw error;
      if (error?.code === "ENOENT") throw new CutPlanError(missing.ffprobe);
      throw new CutPlanError(`${basename(path)} is not a video I can read`);
    }
  }

  function openSource(path) {
    if (/^https?:/i.test(path)) throw new CutPlanError("exact cuts work on a video file on this computer; download the link first, then attach the file");
    if (!existsSync(path) || !statSync(path).isFile()) throw new CutPlanError(`I can't find the video ${basename(path) || path}`);
    const real = realpathSync(path);
    const media = probeSync(real);
    if (!(media.duration > 0) || !(media.fps > 0)) throw new CutPlanError(`${basename(path)} has no readable length or frame rate`);
    return { ...sourceFingerprint(real), name: basename(real), ...media };
  }

  /**
   * Only the person at this computer may name any file on it. Whatever a remote
   * sender's text, attachment name or plan says, their files must sit in the
   * folder the host saves uploads to, and without such a folder there are none.
   */
  function assertReachable({ owner = "local", source, cutPlan, sidecars = [] }) {
    if (owner === "local") return;
    const files = [source, cutPlan?.source?.path, ...sidecars].filter(Boolean);
    for (const file of files) {
      const real = inbox && existsSync(file) ? relative(realpathSync(inbox), realpathSync(file)) : "..";
      if (!real || isAbsolute(real) || /^\.\.(?:[\\/]|$)/.test(real)) throw new CutPlanError("I can only edit files you send here, and this Ava is not set up to receive them yet");
    }
  }

  const sameFile = (a, b) => a.sha256 === b.sha256 && a.size === b.size;
  // A plan is bound to the source it was made from, including the timing and
  // shape that decide its frames and crop, not just the bytes of the file.
  const sameSource = (a, b) => sameFile(a, b)
    && a.duration === b.duration && a.fps === b.fps && a.width === b.width && a.height === b.height
    && Boolean(a.variable) === Boolean(b.variable) && Boolean(a.unindexed) === Boolean(b.unindexed)
    && Boolean(a.hasAudio) === Boolean(b.hasAudio)
    && (a.videoCodec ?? "") === (b.videoCodec ?? "") && (a.audioCodec ?? "") === (b.audioCodec ?? "") && (a.pixelFormat ?? "") === (b.pixelFormat ?? "");

  /**
   * Everything that can be decided before a job exists. Named times and simple
   * follow-ups become a finished plan here, so a wrong time is refused at once
   * and a queued job already carries the exact version it is allowed to render.
   */
  function prepare(request) {
    const { direction, owner = "local" } = request;
    assertReachable(request);
    const extras = readSidecars(request.sidecars);
    if (request.cutPlan) {
      const plan = checkCutPlan(JSON.parse(JSON.stringify(request.cutPlan)));
      const source = openSource(plan.source.path);
      if (!sameSource(source, plan.source)) throw new CutPlanError("this plan's source does not match the video on disk; make the plan again");
      return { ...request, source: source.path, cutPlan: { ...plan, owner, source }, render: plan.cuts.map((cut) => cut.id), label: "approved plan" };
    }
    let previous = null, edit = null;
    if (direction.revision) {
      edit = edits.last(owner);
      previous = edits.current(edit);
      if (!previous) throw new CutPlanError("there is no earlier edit to change yet; attach a video and say what to cut");
      const source = openSource(previous.source.path);
      if (!sameSource(source, previous.source)) throw new CutPlanError(`${previous.source.name} changed since that edit, so its cuts may no longer line up; start again from the new file`);
      if (request.source && realpathSync(request.source) !== source.path) throw new CutPlanError(`the last edit is of ${previous.source.name}, not ${basename(request.source)}; name the times to cut from the new video`);
    }
    const source = previous ? previous.source : openSource(request.source);
    const next = { ...request, source: source.path, sourceInfo: source, editId: edit?.id ?? "", base: edits.revisionOf(edit), selected: edit?.selected ?? "", label: direction.said.replace(/\s+/g, " ").slice(0, 80) || "edit" };
    const askedForWords = direction.captions === true && !extras.transcript && !previous?.captions?.cards?.length;
    if (direction.teaser || direction.tighten || direction.clips !== null || askedForWords) return next;
    return { ...next, ...resolvePlan(next, extras, {}) };
  }

  function resolvePlan(request, extras, { silences = null, candidates = null, moments = null }) {
    const { direction, owner = "local" } = request;
    if (direction.revision) {
      const edit = edits.find(request.editId, owner), previous = edits.current(edit);
      if (!previous || edits.revisionOf(edit) !== request.base) throw new CutPlanError(EDIT_MOVED);
      const out = reviseCutPlan(previous, direction, { ...extras, silences, selected: request.selected });
      return { cutPlan: out.plan, render: out.render, selected: out.selected };
    }
    const plan = buildCutPlan({ direction, source: request.sourceInfo, owner, ...extras, silences, candidates, moments });
    return { cutPlan: plan, render: plan.cuts.map((cut) => cut.id), selected: plan.cuts.length === 1 ? plan.cuts[0].id : "" };
  }

  async function run(tool, args, { cwd, isCancelled = null, extraEnv = {}, keepOutput }) {
    const command = tools[tool];
    const result = await runProcess(command[0], [...command.slice(1), ...args], { cwd, env: { ...env, ...extraEnv }, isCancelled, timeoutMs, ...(keepOutput ? { keepOutput } : {}) });
    if (result.cancelled) throw new VideoCancelledError();
    if (!result.ok && /ENOENT/.test(result.stderr) && result.code === null) throw new CutPlanError(missing[tool]);
    return result;
  }

  async function measureSilences(source, { cwd, isCancelled = null }) {
    if (!source.hasAudio) return [];
    const listen = async (filter) => {
      const result = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", source.path, "-map", "0:a:0", "-af", filter, "-f", "null", "-"], { cwd, isCancelled, keepOutput: REPORT_LIMIT });
      if (!result.ok) throw new Error(`could not listen to ${source.name}: ${lastLine(result.stderr)}`);
      return result.stderr;
    };
    return parseSilences(await listen(`silencedetect=noise=${quietLevel(await listen("volumedetect"))}dB:d=0.4`), source.duration);
  }

  /** One pass over picture and sound for a teaser. Nothing is written. */
  async function measureMoments(source, { cwd, isCancelled = null }) {
    const sound = source.hasAudio ? ";[0:a:0]aresample=8000,asetnsamples=4000,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-[a]" : "";
    const result = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", source.path, "-filter_complex", `[0:v:0]scale=320:-2,scdet=threshold=10,blackdetect=d=0.2:pix_th=0.08[v]${sound}`, "-map", "[v]", ...(sound ? ["-map", "[a]"] : []), "-f", "null", "-"], { cwd, isCancelled, keepOutput: REPORT_LIMIT });
    if (!result.ok) throw new Error(`could not look through ${source.name}: ${lastLine(result.stderr)}`);
    return parseMoments(`${result.stderr}\n${result.stdout}`);
  }

  /** What was asked for and not delivered, in the draft and in the receipt. */
  function notDone({ direction }, plan) {
    const wanted = direction?.teaser?.seconds, made = wanted ? cutSeconds(plan.cuts[0]) : 0;
    return [
      ...(wanted && wanted - made > 1 ? [`${made.toFixed(1)} s, not ${wanted} s: a ${Math.round(plan.source.duration)} s video has no more clean moments to use`] : []),
      ...(direction?.unsupported?.length ? [`not done, because it is not supported yet: ${direction.unsupported.join(", ")}`] : []),
    ];
  }

  /** Draft wording: look, plan, answer. Reads the source and writes nothing. */
  async function propose(request) {
    if (request.strict) throw new CutPlanError("this draft was asked for without looking at the video");
    const ready = prepare(request.requestedKind ? { ...request, kind: request.requestedKind } : request);
    if (ready.cutPlan) return { plan: ready.cutPlan, lines: [...describeCutPlan(ready.cutPlan), ...notDone(request, ready.cutPlan)] };
    if (ready.direction.clips !== null) throw new CutPlanError("picking moments runs Clipfarm's analysis, which a draft does not start");
    const { direction, sourceInfo } = ready, cwd = dirname(ready.source), extras = readSidecars(request.sidecars);
    if (!direction.tighten && !direction.teaser) throw new CutPlanError(CAPTIONS_NEED_WORDS);
    const { cutPlan } = resolvePlan(ready, extras, {
      silences: direction.tighten ? await measureSilences(sourceInfo, { cwd }) : null, moments: direction.teaser ? await measureMoments(sourceInfo, { cwd }) : null,
    });
    return { plan: cutPlan, lines: [...describeCutPlan(cutPlan), ...notDone(request, cutPlan)] };
  }

  /** Clipfarm's own ingest: moments it ranks, and words when whisper is set up. */
  async function analyse(request, extras, { work, ctx }) {
    const { direction, sourceInfo } = request, home = join(work, "analysis");
    const extraEnv = clipfarmEnv(home);
    const wantsWords = direction.captions === true && !extras.transcript;
    const wantsMoments = direction.clips !== null;
    if (!wantsWords && !wantsMoments) return { candidates: null };
    const ingest = await run("clipfarm", ["ingest", sourceInfo.path, "--clips", String(direction.clips ?? 1), "--niche", request.args?.niche ?? "generic", "--platform", request.args?.platform ?? "tiktok", ...(wantsMoments ? [] : ["--no-analyze"]), "--json"], { cwd: work, isCancelled: ctx.isCancelled, extraEnv });
    if (!ingest.ok) throw new Error(`clipfarm could not read the video: ${lastLine(ingest.stderr || ingest.stdout)}`);
    const id = parseProjectId(ingest.stdout), file = join(home, "projects", `${id}.json`);
    if (!wantsMoments) {
      const heard = await run("clipfarm", ["stage", id, "transcribe", "--json"], { cwd: work, isCancelled: ctx.isCancelled, extraEnv });
      if (!heard.ok) throw new CutPlanError(CAPTIONS_NEED_WORDS);
    }
    const project = JSON.parse(readFileSync(file, "utf8"));
    const words = (project.transcript?.words ?? []).map(({ text, start, end }) => ({ text, start, end })).filter((word) => word.end > word.start);
    if (words.length && !extras.transcript) Object.assign(extras, { transcript: { words, cues: groupWords(words) }, transcriptNote: "local speech recognition" });
    if (wantsWords && !words.length) throw new CutPlanError(CAPTIONS_NEED_WORDS);
    return {
      candidates: wantsMoments ? (project.clips ?? []).slice(0, direction.clips).map((clip) => ({
        start: clip.start, end: Math.min(clip.end, sourceInfo.duration), title: words.length ? clip.title : "", score: Math.round(clip.score), reasons: clip.reasons ?? [], focusX: clip.settings?.focus_x ?? 0.5,
      })).sort((a, b) => a.start - b.start) : null,
    };
  }

  /** Paths that are real files go to Clipfarm as overrides; names stay on PATH. */
  function clipfarmEnv(home) {
    const named = (command) => command.length === 1 && isAbsolute(command[0]) ? command[0] : null;
    const extra = { CLIPFARM_HOME: home, CLIPFARM_LLM_ENABLED: "false" };
    if (named(tools.ffmpeg)) extra.CLIPFARM_FFMPEG = tools.ffmpeg[0];
    if (named(tools.ffprobe)) extra.CLIPFARM_FFPROBE = tools.ffprobe[0];
    return extra;
  }

  /**
   * The finished frame against the same moment without captions. Its neighbours
   * are compared too: in moving footage being one frame out changes as much of
   * the picture as a caption does, and that must not count as one.
   */
  async function captionsVisible({ render, plan, input, output, work, isCancelled, size }) {
    const line = [...render.lines].sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
    const at = (line.start + line.end) / 2;
    let left = at, from = render.segments[0][0];
    for (const [a, b] of render.segments) { if (left < b - a) { from = a + left; break; } left -= b - a; }
    const crop = `crop=${render.crop.width}:${render.crop.height}:${render.crop.x}:${render.crop.y}`;
    const fps = plan.source.fps, seek = Math.max(0, from - 0.5), nth = Math.round((from - seek) * fps);
    const shot = async (input, seconds, filter, name, count = 1) => {
      const file = join(work, name);
      const result = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", seconds.toFixed(3), "-i", input, "-frames:v", String(count), "-vf", `${filter}scale=${size.width}:${size.height},format=gray`, "-f", "rawvideo", file], { cwd: work, isCancelled });
      return result.ok && existsSync(file) ? readFileSync(file) : null;
    };
    const [finished, bare] = await Promise.all([shot(output, at, "", `${render.name}-with.gray`), shot(input, seek, `fps=${fps}:start_time=0,trim=start_frame=${Math.max(0, nth - 1)}:end_frame=${nth + 2},setpts=PTS-STARTPTS,${crop},`, `${render.name}-bare.gray`, 3)]);
    const area = size.width * size.height;
    if (finished?.length !== area || !bare?.length || bare.length % area) return false;
    for (let offset = 0; offset < bare.length; offset += area) {
      let changed = 0;
      for (let index = 0; index < area; index += 1) if (Math.abs(finished[index] - bare[offset + index]) > 60) changed += 1;
      if (changed / area <= 0.0008) return false;
    }
    return true;
  }

  /** Decode the whole file and compare it with what the plan promised. */
  async function verify({ render, plan, input, output, work, isCancelled }) {
    const result = await run("ffprobe", ["-count_packets", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_packets,pix_fmt,duration", "-of", "json", output], { cwd: work, isCancelled });
    if (!result.ok) throw new Error(`${render.name} cannot be opened after export`);
    const probe = JSON.parse(result.stdout), video = probe.streams?.find((stream) => stream.codec_type === "video");
    if (!video) throw new Error(`${render.name} failed its check: it came out without a picture`);
    const media = readProbe(probe);
    const frames = Number(video.nb_read_packets);
    const decode = await run("ffmpeg", ["-v", "error", "-xerror", "-i", output, "-map", "0", "-f", "null", "-"], { cwd: work, isCancelled });
    const wanted = render.deliver === "clipfarm" && render.prepare ? shapeCrop(render.crop.width, render.crop.height, render.aspect) : render.crop;
    const faults = [];
    if (!decode.ok || decode.stderr.trim()) faults.push(`does not decode cleanly (${lastLine(decode.stderr)})`);
    if (media.videoCodec !== "h264" || media.pixelFormat !== "yuv420p") faults.push(`is ${media.videoCodec} ${media.pixelFormat}, not H.264 for every player`);
    if (media.hasAudio !== render.hasAudio || (media.hasAudio && media.audioCodec !== "aac")) faults.push(render.hasAudio ? "lost its sound" : "gained a sound track");
    if (media.width !== wanted.width || media.height !== wanted.height) faults.push(`is ${media.width}×${media.height}, not ${wanted.width}×${wanted.height}`);
    if (Math.abs(frames - render.frames) > render.segments.length) faults.push(`has ${frames} frames, not ${render.frames}`);
    if (Math.abs(media.duration - render.seconds) > 0.1 + render.segments.length / plan.source.fps) faults.push(`runs ${media.duration.toFixed(2)} s, not ${render.seconds} s`);
    if (!isFastStart(output)) faults.push("cannot start before it has fully loaded");
    const captions = render.lines.length ? await captionsVisible({ render, plan, input, output, work, isCancelled, size: wanted }) : false;
    if (render.lines.length && !captions) faults.push("shows no captions");
    if (faults.length) throw new Error(`${render.name} failed its check: it ${faults.join("; it ")}`);
    return {
      name: `${render.name}.mp4`, cut: render.cut, aspect: render.aspect, width: media.width, height: media.height, seconds: Number(media.duration.toFixed(3)), frames,
      video: media.videoCodec, audio: media.audioCodec, captions, decoded: true, fastStart: true, renderedBy: render.deliver, sha256: createHash("sha256").update(readFileSync(output)).digest("hex"),
    };
  }

  /** A copy of the same streams with an index, made only for files without one. */
  async function indexed(source, { work, isCancelled }) {
    if (!source.unindexed) return source.path;
    const copy = join(work, "source.mkv");
    const made = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", source.path, "-map", "0:v:0", ...(source.hasAudio ? ["-map", "0:a:0"] : []), "-c", "copy", copy], { cwd: work, isCancelled });
    if (!made.ok) throw new Error(`could not index ${source.name}: ${lastLine(made.stderr)}`);
    return copy;
  }

  async function renderOne({ render, plan, original, work, stage, ctx }) {
    const output = join(stage, `${render.name}.mp4`), { isCancelled } = ctx;
    let input = original, start = render.segments[0][0], end = render.segments[0][1];
    let media = { duration: plan.source.duration, width: plan.source.width, height: plan.source.height, fps: plan.source.fps, has_audio: plan.source.hasAudio, video_codec: plan.source.videoCodec, audio_codec: plan.source.audioCodec, size_bytes: plan.source.size };
    if (render.prepare) {
      const final = render.deliver === "ffmpeg", master = final ? output : join(work, `${render.name}.mov`);
      let captions = "";
      if (render.lines.length) {
        captions = `${render.name}.ass`;
        writeFileSync(join(work, captions), captionScript(render.lines, { width: render.crop.width, height: render.crop.height, aspect: render.aspect, brand: render.brand }).text);
      }
      const made = await run("ffmpeg", prepareArgs(render, { input: original, output: master, captions, final }), { cwd: work, isCancelled });
      if (!made.ok) throw new Error(`ffmpeg could not make ${render.name}: ${lastLine(made.stderr)}`);
      if (!final) {
        input = master; start = 0;
        const probe = await run("ffprobe", [...PROBE_ARGS, master], { cwd: work, isCancelled });
        const ready = readProbe(probe.stdout);
        end = ready.duration;
        media = { duration: ready.duration, width: ready.width, height: ready.height, fps: ready.fps, has_audio: ready.hasAudio, video_codec: ready.videoCodec, audio_codec: ready.audioCodec, size_bytes: statSync(master).size };
      }
    }
    let check = "";
    if (render.deliver === "clipfarm") {
      const home = join(work, "clipfarm"), projectId = randomUUID();
      mkdirSync(join(home, "projects"), { recursive: true });
      writeFileSync(join(home, "projects", `${projectId}.json`), JSON.stringify(clipfarmProject(render, { projectId, clipId: randomUUID(), path: input, media, start, end, date: new Date(now()).toISOString() })), { mode: 0o600 });
      const made = await run("clipfarm", ["export", projectId, "1", "--rendered", "--quality", render.quality, "--aspect", render.aspect, "--out", output], { cwd: work, isCancelled, extraEnv: clipfarmEnv(home) });
      if (!made.ok) throw new Error(`clipfarm could not export ${render.name}: ${lastLine(made.stderr || made.stdout)}`);
      // Its contrast rule judges its own plain white text, which is not used here.
      if (/QA FAIL/.test(made.stdout)) check = made.stdout.split(/\r?\n/).filter((line) => /✗/.test(line) && !/caption contrast/.test(line)).map((line) => line.replace(/^\s*✗\s*/, "").trim()).join("; ");
      if (render.prepare) rmSync(input, { force: true });
    }
    const receipt = await verify({ render, plan, input: original, output, work, isCancelled });
    if (render.lines.length) writeFileSync(join(stage, `${render.name}.srt`), toSrt(render.lines));
    return { ...receipt, ...(check ? { check } : {}) };
  }

  async function runJob(job, ctx) {
    const work = join(workspaceRoot, job.id), stage = join(work, "out");
    rmSync(work, { recursive: true, force: true });
    mkdirSync(stage, { recursive: true });
    const timed = async (name, category, tool, action) => {
      const startedAt = now();
      try { return await action(); } finally { const finishedAt = now(); ctx.stage({ stage: name, category, tool, startedAt, finishedAt, ms: finishedAt - startedAt }); }
    };
    try {
      let request = job.request;
      ctx.progress(5, "reading the video");
      if (!request.sourceInfo && !request.cutPlan) request = prepare(request);
      if (!request.cutPlan) {
        const extras = readSidecars(request.sidecars);
        ctx.progress(10, request.direction.tighten ? "listening for pauses" : "analysing");
        const found = await timed("analyse", "detect", "clipfarm", async () => ({
          ...await analyse(request, extras, { work, ctx }),
          silences: request.direction.tighten ? await measureSilences(request.sourceInfo, { cwd: work, isCancelled: ctx.isCancelled }) : null,
          moments: request.direction.teaser ? await measureMoments(request.sourceInfo, { cwd: work, isCancelled: ctx.isCancelled }) : null,
        }));
        request = { ...request, ...resolvePlan(request, extras, found) };
      }
      ctx.checkCancelled();
      const plan = checkCutPlan(request.cutPlan);
      if (!sameFile(sourceFingerprint(plan.source.path), plan.source)) throw new CutPlanError("the video changed after this edit was queued");
      const renders = cutPlanRenders(plan, { cuts: request.render });
      // A near-lossless master is the largest thing a job writes.
      const need = Math.max(...renders.map((entry) => entry.crop.width * entry.crop.height * entry.frames * (entry.prepare ? 0.35 : 0.1))) + (plan.source.unindexed ? plan.source.size : 0) + 200e6;
      const disk = statfsSync(work), free = disk.bavail * disk.bsize;
      if (free < need) throw new CutPlanError(`not enough free disk space: this edit needs about ${Math.ceil(need / 1e9)} GB`);
      if (request.editId && edits.revisionOf(edits.find(request.editId, request.owner ?? "local")) !== request.base) throw new CutPlanError(EDIT_MOVED);
      const original = await indexed(plan.source, { work, isCancelled: ctx.isCancelled });
      const receipt = [];
      for (const [index, render] of renders.entries()) {
        ctx.checkCancelled();
        ctx.progress(15 + Math.round((index / renders.length) * 75), `rendering ${render.name}`);
        receipt.push(await timed("export", "export", render.deliver, () => renderOne({ render, plan, original, work, stage, ctx })));
      }
      if (!sameFile(sourceFingerprint(plan.source.path), plan.source)) throw new Error("the video changed while it was being edited, so these files were not kept");
      ctx.checkCancelled();
      const asked = request.direction?.clips;
      // Recording waits until the queue has handed the files over. An edit nobody
      // received must not become the one the next request changes.
      const commit = ({ delivery, outputs }) => {
        const saved = edits.record({ editId: request.editId, base: request.base, owner: request.owner ?? "local", plan, label: request.label || "edit", jobId: job.id, selected: request.selected, delivery: { id: delivery, files: outputs } });
        try { ctx.plan({ label: request.label || "edit", before: null, after: plan, edit: saved }); } catch { /* the edit is recorded; its summary line is not worth losing it for */ }
        return { receipt: { edit: saved.id, version: saved.version }, note: `${saved.id} version ${saved.version}; ${note}` };
      };
      const note = noteFor();
      return {
        ok: true, commit, receipt: { source: { name: plan.source.name, sha256: plan.source.sha256, unchanged: true }, files: receipt },
        outputs: receipt.flatMap((entry) => [`${entry.name}`, ...(existsSync(join(stage, entry.name.replace(/mp4$/, "srt"))) ? [entry.name.replace(/mp4$/, "srt")] : [])].map((name) => ({ tempPath: join(stage, name), name }))),
        outputSeconds: receipt.reduce((sum, entry) => sum + entry.seconds, 0),
        captionsBurnedIn: receipt.length > 0 && receipt.every((entry) => entry.captions),
        note,
      };
      function noteFor() {
        return [
          ...renders.map((render, index) => `${render.cut.replace("-", " ")} ${clockTime(render.segments[0][0])}–${clockTime(render.segments.at(-1)[1])} at ${receipt[index].width}×${receipt[index].height}, ${receipt[index].seconds.toFixed(1)} s${receipt[index].captions ? ", captions on screen" : ""}${receipt[index].check ? ` (Clipfarm notes: ${receipt[index].check})` : ""}`),
          ...(asked && plan.cuts.length < asked ? [`found ${plan.cuts.length} of the ${asked} clips you asked for`] : []),
          ...(plan.speechLock ? [plan.speechLock === "transcript" ? "pauses closed, every transcript word kept" : "pauses closed by sound level; no transcript to check words against"] : []),
          ...notDone(request, plan),
          "each file decoded and checked, source unchanged",
        ].join("; ");
      }
    } catch (error) {
      if (error instanceof VideoCancelledError || ctx.isCancelled()) throw new VideoCancelledError();
      return { ok: false, error: String(error?.message || error) };
    }
  }

  return Object.assign(runJob, { prepareRequest: prepare, propose, assertReachable });
}
