/* ---------------------------------------------------------------------------
   Ava's video-editing skill and the one job path every surface reaches.

   The engine is the editor now: clipfarm lives in vendor/clipfarm with its own
   build, and this module turns one request into one queued job that runs
   clipfarm + ffmpeg, tracks progress, can be cancelled, and returns the file
   with a one-line note. Telegram (@avanteenginebot), the Desktop OS chat, the
   CLI (scripts/ava-video.mjs) and the API handler below all call
   `handleVideoRequest` — same arguments, same job, same logs.

   Pure: the runner, the output writer and the clock are injected. No process,
   no filesystem, no network and no Date.now() at module scope, so the tests
   drive every branch, including cancellation, with fakes.
   --------------------------------------------------------------------------- */

import { diffPlans, frameTimeForClip } from "./edl.js";
import { isStrictDraft, isVideoDirection, outlineDirection, readAspects, readAudioCleanup, readCaptions, readClipCount, readVideoDirection, wantsApproval, withoutRefusedShapes } from "./video-direction.js";
export { frameTimeForClip } from "./edl.js";

/** The skill name registered in registry/skills.json. */
export const VIDEO_SKILL = "video-editing";

/** The desktop OS BOTS row for the video-editing skill (SESSIONS / BOTS). */
export const VIDEO_SKILL_BOT = Object.freeze({
  id: VIDEO_SKILL,
  name: "ClipfarmBot",
  handle: "@clipfarm",
  scope: "Video editing: /edit, /clip, /captions, /reframe, /status, /cancel",
  model: "clipfarm",
});

/** The one line a request without a file gets back. */
export const VIDEO_ASK_FOR_FILE = "send the video file or a link and I'll edit it.";

/** Export presets, mapped to clipfarm's own platform, aspect and quality flags. */
export const VIDEO_EXPORT_PRESETS = Object.freeze({
  tiktok: Object.freeze({ platform: "tiktok", aspect: "9:16", quality: "balanced" }),
  youtube_shorts: Object.freeze({ platform: "youtube_shorts", aspect: "9:16", quality: "high" }),
  reels: Object.freeze({ platform: "instagram_reels", aspect: "9:16", quality: "balanced" }),
  square: Object.freeze({ aspect: "1:1", quality: "balanced" }),
  landscape: Object.freeze({ aspect: "16:9", quality: "high" }),
});

/**
 * The eight things a user asks for, and the free/open-source tool that does
 * each one. Every tool is either clipfarm (MIT, vendored whole) or FFmpeg
 * (GPL-2.0-or-later, a separate executable the build never links).
 */
export const VIDEO_CATEGORIES = Object.freeze([
  Object.freeze({ id: "cut", label: "cut and trim", tool: "ffmpeg (cut) + clipfarm refine/export", licence: "GPL-2.0-or-later external binary + MIT", free: true }),
  Object.freeze({ id: "autoclip", label: "auto-clip from long video", tool: "clipfarm ingest/analyze/export", licence: "MIT", free: true }),
  Object.freeze({ id: "detect", label: "silence and scene detection", tool: "clipfarm VAD + scene_cuts (ffmpeg decode)", licence: "MIT + GPL-2.0-or-later external binary", free: true }),
  Object.freeze({ id: "captions", label: "captions and subtitles", tool: "clipfarm captions (libass ASS/SRT) + whisper.cpp (MIT)", licence: "MIT", free: true }),
  Object.freeze({ id: "reframe", label: "vertical reframe", tool: "clipfarm reframe + export --aspect", licence: "MIT", free: true }),
  Object.freeze({ id: "audio", label: "audio cleanup", tool: "clipfarm loudnorm + ffmpeg highpass/afftdn/loudnorm", licence: "MIT + GPL-2.0-or-later external binary", free: true }),
  Object.freeze({ id: "thumbnails", label: "thumbnails", tool: "clipfarm frame (exact PNG still)", licence: "MIT", free: true }),
  Object.freeze({ id: "export", label: "export presets", tool: "clipfarm export high|balanced|small, 9:16|16:9|1:1, H.264/AAC faststart", licence: "MIT", free: true }),
]);

/**
 * Researched and left out, with the reason written down. Remotion is not
 * free for companies; the other three carry licences this repository does not
 * copy into MIT code.
 */
export const VIDEO_REJECTED = Object.freeze([
  Object.freeze({ name: "Remotion", licence: "Remotion License (paid company licence for teams)", reason: "not free/open source for commercial teams: a paid company licence is required, so it is left out of the build" }),
  Object.freeze({ name: "supoclip", licence: "custom noncommercial", reason: "the licence bans commercial use, so it is left out" }),
  Object.freeze({ name: "reelsaw", licence: "AGPL-3.0", reason: "copyleft outside the permissive copy list; studied for ideas only, no code copied" }),
  Object.freeze({ name: "neonclipping", licence: "AGPL-3.0", reason: "copyleft outside the permissive copy list; studied for ideas only, no code copied" }),
]);

/** The one filter string for audio cleanup; clipfarm's export already normalises loudness. */
export const VIDEO_AUDIO_CLEANUP_FILTER = "highpass=f=80,afftdn,loudnorm=I=-14:TP=-1.5:LRA=11";

export const VIDEO_COMMAND_IDS = Object.freeze(["edit", "clip", "captions", "reframe", "status", "cancel"]);

/** The commands Ava answers, with one line each; the skill line rides on top. */
export function videoHelpText() {
  return [
    `Ava video editing — skill: ${VIDEO_SKILL}`,
    "/edit <file or link> [instruction] — cut a video into a short (captions on, 9:16, loudness normalised)",
    "/clip <url or file> <what you want> — cut one clip from it",
    "/captions <file or link> — add burned-in captions and an SRT sidecar",
    "/reframe <file or link> — reframe vertical 9:16 (or 16:9 / 1:1 square)",
    "/status [job-id] — the video job queue and the latest status line",
    "/cancel [job-id] — cancel a queued or running video job",
    "plain words also work: \"edit this video\", \"cut a clip from this\", \"add captions\"",
    "exact cuts: \"cut 00:18 to 00:42 and add captions\" (attach an SRT or WebVTT file for the words)",
    "follow-ups: \"make cut 2 slightly shorter\", \"make a square version of the previous edit\"",
    "say \"plan only\" to see the plan without rendering",
  ].join("\n");
}

const DRAFT_INTENT_RE = /\b(?:only\s+(?:a\s+)?draft|just\s+(?:a\s+)?draft(?:\s+it)?|draft\s+(?:only|it\s+first)|plan\s+only|only\s+(?:a\s+)?plan|read[- ]only|no\s+(?:export|render(?:ing)?|queue|output|execution|processing)|without\s+render(?:ing)?|(?:do\s+not|don't|don’t|never)\s+(?:export|render|enqueue|execute|process)|(?:show|give|review)\s+(?:me\s+)?(?:the\s+|a\s+)?(?:proposed\s+)?plan\s+(?:first|before\s+(?:you\s+)?(?:export|render)(?:ing)?))\b/i;

function isDraftIntent(text) {
  return DRAFT_INTENT_RE.test(String(text ?? "")) || isStrictDraft(text) || wantsApproval(text);
}

function isReferenceIntent(text) {
  return /\b(?:reference|inspiration)[- ]+only\b/i.test(String(text ?? ""));
}

function draftIdFor(request) {
  const raw = `${request.requestedKind || "clip"}|${request.referenceOnly ? request.reference || "" : request.source || ""}|${request.instruction || ""}`;
  let hash = 2166136261;
  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `draft-${hash.toString(36)}`;
}

const URL_RE = /\bhttps?:\/\/[^\s<>"']+/i;
const VIDEO_FILE_RE = /\.(?:mp4|mov|mkv|webm|m4v|avi|ts|m2ts|mpeg|mpg)(?:[?#].*)?$/i;

/** Words or a brand kit that travel with a video; never the video itself. */
const SIDECAR_RE = /\.(?:srt|vtt|json)(?:[?#].*)?$/i;
const OTHER_FILE_RE = /\.(?!mp4|mov|mkv|webm|m4v|avi|ts|m2ts|mpeg|mpg)[a-z][a-z0-9]{1,4}$/i;

function cleanToken(value) {
  return String(value ?? "")
    .trim()
    .replace(/^["'([<]+/, "")
    .replace(/["')\]>]+$/, "")
    .replace(/[.,;:!?]+$/, "");
}

function isUrl(value) {
  return /^https?:\/\//i.test(value);
}

function looksLikeSource(value) {
  const token = cleanToken(value);
  if (!token) return false;
  return isUrl(token) || VIDEO_FILE_RE.test(token) || token.includes("/") || token.includes("\\") || /^[A-Za-z]:/.test(token);
}

/** One attachment (string or Telegram/API object) as a source path or link. */
export function attachmentSource(item) {
  if (!item) return "";
  if (typeof item === "string") return cleanToken(item);
  if (typeof item !== "object") return "";
  const value = item.url || item.path || item.file_path || item.local_path || item.file_name || item.file_id || "";
  return cleanToken(value);
}

function firstAttachment(attachments = []) {
  for (const item of Array.isArray(attachments) ? attachments : []) {
    const source = attachmentSource(item);
    if (source && !SIDECAR_RE.test(source)) return source;
  }
  return "";
}

/** Transcript and brand kit files, from attachments and from the sentence. */
export function videoSidecars(text = "", attachments = []) {
  const named = String(text ?? "").split(/\s+/).map(cleanToken).filter((token) => looksLikeSource(token));
  const attached = (Array.isArray(attachments) ? attachments : []).map(attachmentSource);
  return [...new Set([...attached, ...named].filter((file) => SIDECAR_RE.test(file)))];
}

/** The first URL or video path in a sentence, if any. */
export function findSourceInText(text = "") {
  const source = String(text ?? "");
  const url = URL_RE.exec(source);
  if (url) return cleanToken(url[0]);
  for (const raw of source.split(/\s+/)) {
    const token = cleanToken(raw);
    if (looksLikeSource(token) && !SIDECAR_RE.test(token)) return token;
  }
  return "";
}

function removeFirstSource(text, source) {
  const sourceText = String(text ?? "");
  if (!source) return sourceText.trim();
  const at = sourceText.indexOf(source);
  if (at < 0) return sourceText.trim();
  return `${sourceText.slice(0, at)} ${sourceText.slice(at + source.length)}`.replace(/\s+/g, " ").trim();
}

/** Read the simple options a plain-language instruction carries. */
export function videoArgs(kind = "edit", instruction = "", source = "") {
  const text = String(instruction ?? "").toLowerCase();
  const clips = readClipCount(text) ?? 1;
  const nicheMatch = /\b(podcast|interview|gaming|game|fitness|gym|tech|technology|comedy|funny|education|edu)\b/.exec(text);
  const nicheAlias = { interview: "podcast", game: "gaming", gym: "fitness", technology: "tech", funny: "comedy", edu: "education" };
  const niche = nicheMatch ? nicheAlias[nicheMatch[1]] || nicheMatch[1] : "generic";
  const platformMatch = /\b(youtube shorts|youtube|shorts|tiktok|tik tok|instagram reels|reels|instagram)\b/.exec(text);
  let platform = "tiktok";
  if (platformMatch) {
    const value = platformMatch[1];
    platform = value.includes("youtube") || value === "shorts" ? "youtube_shorts" : value.includes("reel") || value.includes("instagram") ? "instagram_reels" : "tiktok";
  }
  const shapes = readAspects(text), saidCaptions = readCaptions(text);
  const quality = /\b(high|best|quality high)\b/.test(text) ? "high" : /\b(small|tiny|low|smallest)\b/.test(text) ? "small" : "balanced";
  let aspect = "9:16";
  if (shapes.includes("16:9")) aspect = "16:9";
  else if (shapes.includes("1:1")) aspect = "1:1";
  const captionsOff = saidCaptions === false;
  const captions = !captionsOff && (kind === "captions" || saidCaptions === true);
  const thumbnail = /\b(thumbnail|thumb)\b/.test(text);
  const audioCleanup = readAudioCleanup(text);
  const trimMatch = /\b(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?)\b/.exec(text);
  return {
    clips,
    niche,
    platform,
    quality,
    aspect,
    captions,
    captionsOff,
    thumbnail,
    audioCleanup,
    trimSeconds: trimMatch ? Number(trimMatch[1]) : null,
    exportPreset: quality === "high" ? "high" : quality === "small" ? "small" : "balanced",
  };
}

/**
 * Attach the direction to a request the highlight picker must not answer: a
 * named interval, a follow-up on an earlier edit, or an approved plan. `said`
 * is the whole sentence, because the instruction has had its verb removed.
 * A named owner means a remote sender, whose words may not pick files to read
 * on this computer: their transcript or brand kit must be attached.
 */
function directed(request, said, { attachments = [], owner = "", cutPlan = null, plain = false } = {}) {
  if (!request || request.kind === "status" || request.kind === "cancel" || request.referenceOnly) return request;
  // Every request says who sent it, so the host can refuse a stranger's paths
  // whichever renderer the request goes to.
  if (owner) request.owner = owner;
  const direction = readVideoDirection(said), kind = request.requestedKind || request.kind;
  if (request.kind === "draft" && isStrictDraft(said)) request.strict = true;
  // Captions and reframing are about the video that was sent, all of it. Only
  // /edit and /clip leave the choice of a moment to the highlight picker.
  const whole = (kind === "captions" || kind === "reframe") && direction.clips === null && VIDEO_FILE_RE.test(request.source ?? "") && !isUrl(request.source) && !request.instruction?.match(/\b(?:best|highlights?|moments?)\b/i);
  const picked = !direction.exact && !cutPlan && !whole && !(plain && direction.clips !== null);
  // Wording that asks for a thing and refuses it gets one question, not a guess.
  const question = direction.clarify || (kind === "captions" && direction.captions === false ? "Do you want captions on this or not?" : "")
    || ((picked || kind === "reframe") && !direction.aspects.length && direction.refused.aspects.includes("9:16") ? "Which shape do you want: 16:9 or 1:1?" : "");
  if (question) request.clarify = question;
  if (picked) return request;
  if (kind === "reframe" && !direction.aspects.length && !direction.revision) direction.aspects = ["9:16"];
  // The command itself is part of the direction: /captions asks for captions.
  if (kind === "captions" && direction.captions === null) direction.captions = true;
  const next = { ...request, direction, owner: owner || "local", sidecars: videoSidecars(owner ? "" : said, attachments) };
  if (cutPlan) next.cutPlan = JSON.parse(JSON.stringify(cutPlan));
  if (next.missingSource && (direction.revision || cutPlan)) {
    next.missingSource = false;
    next.args = videoArgs(kind, next.instruction);
    delete next.ask;
  }
  return next;
}

/** Build a normalized request, so text and structured API callers agree. */
function requestOf(kind, source, instruction, attachments = [], requestedKind = "") {
  const cleanInstruction = String(instruction ?? "").trim();
  if (kind === "draft") {
    const useSource = cleanToken(source) || firstAttachment(attachments);
    const origin = ["edit", "clip", "captions", "reframe"].includes(requestedKind) ? requestedKind : "clip";
    if (isReferenceIntent(cleanInstruction)) {
      // A reference pointer must never be eligible for ingest, even when a contradictory edit command is present.
      return { kind: "draft", draft: true, requestedKind: origin, referenceOnly: true, reference: useSource || null,
        source: "", instruction: cleanInstruction, args: {}, missingSource: false };
    }
    if (!useSource) {
      return {
        kind: "draft",
        draft: true,
        requestedKind: origin,
        source: "",
        instruction: cleanInstruction,
        args: {},
        missingSource: true,
        ask: VIDEO_ASK_FOR_FILE,
      };
    }
    return {
      kind: "draft",
      draft: true,
      requestedKind: origin,
      source: useSource,
      instruction: cleanInstruction,
      args: videoArgs(origin, cleanInstruction, useSource),
      missingSource: false,
    };
  }
  if (kind === "status" || kind === "cancel") {
    return {
      kind,
      source: "",
      instruction: "",
      args: { jobId: cleanInstruction.replace(/^#/, "") },
      missingSource: false,
    };
  }
  const useSource = cleanToken(source) || firstAttachment(attachments);
  if (!useSource) {
    return {
      kind,
      source: "",
      instruction: cleanInstruction,
      args: {},
      missingSource: true,
      ask: VIDEO_ASK_FOR_FILE,
    };
  }
  return {
    kind,
    source: useSource,
    instruction: cleanInstruction,
    args: videoArgs(kind, cleanInstruction, useSource),
    missingSource: false,
  };
}

/**
 * Parse one request. Returns `null` when the text is not a video request at
 * all (a normal prompt), so every surface can call this before its own router.
 */
export function parseVideoRequest(input, { attachments = [] } = {}) {
  const owner = typeof input?.owner === "string" ? input.owner : "";
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const command = typeof input.command === "string" ? input.command.replace(/^\//, "").toLowerCase() : "";
    if (command) {
      if (!VIDEO_COMMAND_IDS.includes(command)) return null;
      const extra = Array.isArray(input.attachments) ? input.attachments : attachments;
      const source = typeof input.source === "string" ? input.source : "";
      const instruction = String(input.instruction ?? input.text ?? input.jobId ?? "").trim();
      if (command !== "status" && command !== "cancel" && (input.draft === true || input.intent === "draft" || isDraftIntent(instruction) || isReferenceIntent(instruction))) {
        return directed(requestOf("draft", source, instruction, extra, command), instruction, { attachments: extra, owner, cutPlan: input.cutPlan });
      }
      const request = directed(requestOf(command, source, instruction, extra), instruction, { attachments: extra, owner, cutPlan: input.cutPlan });
      if (Object.hasOwn(input, "creativeSelection") || Object.hasOwn(input, "projectId")) {
        const choice = input.creativeSelection;
        request.projectId = input.projectId;
        request.creativeSelection = choice && typeof choice === "object" && !Array.isArray(choice)
          ? { clipId: choice.clipId, asset: choice.asset, sourceTime: choice.sourceTime, timeAxis: choice.timeAxis }
          : null;
        if (!request.missingSource) request.args.thumbnail = true;
      }
      return request;
    }
  }
  const text = typeof input === "string" ? input.trim() : String(input?.text ?? "").trim();
  const extra = Array.isArray(input?.attachments) ? input.attachments : attachments;
  if (!text) return null;

  const slash = /^\/(edit|clip|captions|reframe|status|cancel)\b([\s\S]*)$/i.exec(text);
  if (slash) {
    const kind = slash[1].toLowerCase();
    const rest = slash[2].trim();
    if (kind === "status" || kind === "cancel") return requestOf(kind, "", rest, extra);
    const source = findSourceInText(rest);
    const instruction = source ? removeFirstSource(rest, source) : rest;
    const options = { attachments: extra, owner };
    if (input?.draft === true || input?.intent === "draft" || isDraftIntent(rest) || isReferenceIntent(instruction)) return directed(requestOf("draft", source, instruction, extra, kind), instruction, options);
    return directed(requestOf(kind, source, instruction, extra), instruction, options);
  }

  const phrase = String(text);
  const referenceIntent = isReferenceIntent(removeFirstSource(phrase, findSourceInText(phrase)));
  const draft = input?.draft === true || input?.intent === "draft" || isDraftIntent(phrase) || referenceIntent;
  let kind = "";
  let instruction = "";
  if (/^(?:please\s+|can you\s+|could you\s+)?(?:add|make)\s+(?:captions?|subtitles?)\b/i.test(phrase) || /^(?:please\s+)?caption\s+(?:this|the|it)\b/i.test(phrase)) {
    kind = "captions";
  } else if (/^(?:please\s+|can you\s+|could you\s+)?(?:reframe|make\s+(?:this|it|the\s+video)\s+vertical|vertical\s+(?:this|it))\b/i.test(phrase)) {
    kind = "reframe";
  } else if (/^(?:please\s+|can you\s+|could you\s+)?(?:cut|make)\s+(?:a|me\s+a)\s+clip(?:\s+from\s+(?:this|the|that))?\b/i.test(phrase) || /^(?:please\s+)?clip\s+(?:this|that|it)\b/i.test(phrase)) {
    kind = "clip";
  } else if (/^(?:please\s+|can you\s+|could you\s+)?(?:edit|trim|cut)\s+(?:this|the|my|a)\s+(?:video|clip|reel|vod)\b/i.test(phrase)) {
    kind = "edit";
  }
  const named = findSourceInText(phrase) || firstAttachment(extra);
  const said = named ? removeFirstSource(phrase, named) : phrase;
  const plain = !kind && isVideoDirection(said, { hasFootage: Boolean(named) && !OTHER_FILE_RE.test(named) });
  if (plain) kind = readVideoDirection(said).exact ? "edit" : "clip";
  if (!kind && draft && (/\b(?:clip|video|reel|vod|captions?|subtitles?)\b/i.test(phrase) || VIDEO_FILE_RE.test(firstAttachment(extra)) || VIDEO_FILE_RE.test(findSourceInText(phrase)))) kind = "clip";
  if (!kind) return null;
  const source = named;
  instruction = said.replace(/^(?:please\s+|can you\s+|could you\s+)?(?:edit|trim|cut)\s+(?:this|the|my|a)\s+(?:video|clip|reel|vod)\s*/i, "")
    .replace(/^(?:please\s+|can you\s+|could you\s+)?(?:cut|make)\s+(?:a|me\s+a)\s+clip(?:\s+from\s+(?:this|the|that))?\s*/i, "")
    .replace(/^(?:please\s+|can you\s+|could you\s+)?(?:add|make)\s+(?:captions?|subtitles?)\s*/i, "")
    .replace(/^(?:please\s+|can you\s+|could you\s+)?(?:reframe|make\s+(?:this|it|the\s+video)\s+vertical|vertical\s+(?:this|it))\s*/i, "")
    .trim();
  const options = { attachments: extra, owner, plain };
  if (draft) return directed(requestOf("draft", source, instruction, extra, kind), said, options);
  return directed(requestOf(kind, source, instruction, extra), said, options);
}

function refineInstructionFor(kind, instruction, args) {
  // Clipfarm looks for "add caption" or "wide" anywhere in the words, so a
  // refusal it would misread is taken out and said its own way instead.
  let text = withoutRefusedShapes(instruction).replace(/\s+/g, " ").trim();
  const readsAsOff = /no caption|captions off|hide caption|remove caption/i.test(text);
  if (/\b(?:captions?|subtitles?)\b/i.test(text) && readsAsOff !== Boolean(args.captionsOff)) text = text.replace(/\b(?:captions?|subtitles?)\b/gi, "").replace(/\s+/g, " ").trim();
  const parts = [];
  if (text) parts.push(text);
  if (args.captionsOff && !/no caption|captions off|hide caption|remove caption/i.test(text)) parts.push("captions off");
  const saysCaptionsOn = /\bcaptions?\s+on\b|\badd captions?\b|\bburn captions?\b|\bshow captions?\b/i.test(text);
  if ((kind === "captions" || (args.captions && !args.captionsOff)) && !saysCaptionsOn) parts.push("captions on");
  if (kind === "reframe") {
    if (args.aspect === "16:9") parts.push("horizontal");
    else if (args.aspect === "9:16" && !/\bvertical\b|\b9:16\b/i.test(text)) parts.push("vertical");
  }
  if (args.thumbnail && /\bthumbnail|thumb\b/i.test(parts.join(" "))) {
    return parts.filter((part) => !/\bthumbnail|thumb\b/i.test(part)).join(", ");
  }
  return parts.join(", ");
}

/**
 * The exact steps a request becomes. Pure data: tool, category and argv.
 * `{project}` is filled from `clipfarm ingest --json` by the runner.
 */
export function planVideoJob(request, { outDir = "out", projectId = "{project}", project = null } = {}) {
  if (!request || !["edit", "clip", "captions", "reframe"].includes(request.kind)) {
    return { kind: request?.kind || "", steps: [], note: "" };
  }
  const args = request.args || videoArgs(request.kind, request.instruction, request.source);
  const steps = [];
  if (request.direction || request.cutPlan) {
    // The exact files depend on the probed source, so the runner fills these in.
    return {
      kind: request.kind,
      steps: [
        { stage: "prepare", tool: "ffmpeg", category: "cut", argv: [] },
        { stage: "export", tool: "clipfarm", category: "export", argv: [] },
        { stage: "verify", tool: "ffmpeg", category: "export", argv: [] },
      ],
      note: `exact cuts: the picked times are rendered as asked${request.direction?.captions || request.cutPlan?.captions?.burnIn ? ", with captions from the transcript" : ""}, then every file is decoded and checked`,
    };
  }
  const selected = Object.hasOwn(request, "creativeSelection");
  if (selected) {
    if (!project || project.id !== request.projectId || projectId !== request.projectId || project.clips?.length !== 1 || args.clips !== 1 || args.audioCleanup || args.captions || request.kind !== "clip" || !/^(?:selected )?thumbnail(?: frame)?$/i.test(request.instruction.trim())) {
      throw new Error("video: selected thumbnail requires one existing clip and an explicit thumbnail-only request");
    }
    if (!request.creativeSelection || typeof request.creativeSelection.asset !== "string") throw new Error("video: selected thumbnail needs an identified asset");
    frameTimeForClip(project, request.creativeSelection);
  }
  if (!selected) steps.push({
    stage: "ingest",
    tool: "clipfarm",
    category: "autoclip",
    argv: [
      "ingest", request.source,
      "--niche", args.niche,
      "--platform", args.platform,
      "--clips", String(args.clips),
      "--json",
    ],
  });
  const refine = refineInstructionFor(request.kind, request.instruction, args);
  const every = args.clips > 1 && args.aspect === "9:16";
  if (!selected && refine) {
    steps.push({
      stage: "refine",
      tool: "clipfarm",
      category: request.kind === "reframe" ? "reframe" : "cut",
      // How many clips there are is only known after ingest, so the runner repeats this.
      argv: ["refine", projectId, every ? "{clip}" : "1", refine],
    });
  }
  if (every) {
    steps.push({
      stage: "export",
      tool: "clipfarm",
      category: "export",
      argv: ["export-all", projectId, "--quality", args.quality, "--out", outDir, "--json"],
    });
  } else {
    const outFile = `${outDir}/${request.kind}.mp4`;
    const exportArgv = ["export", projectId, selected ? request.creativeSelection.clipId : "1", "--rendered", "--quality", args.quality];
    if (request.kind === "reframe" || args.aspect !== "9:16") exportArgv.push("--aspect", args.aspect);
    exportArgv.push("--out", outFile);
    steps.push({
      stage: "export",
      tool: "clipfarm",
      category: request.kind === "reframe" ? "reframe" : "export",
      argv: exportArgv,
    });
    if (args.audioCleanup) {
      steps.push({
        stage: "audio",
        tool: "ffmpeg",
        category: "audio",
        argv: [
          "-hide_banner", "-y", "-i", outFile,
          "-af", VIDEO_AUDIO_CLEANUP_FILTER,
          "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
          `${outDir}/clean.mp4`,
        ],
      });
    }
  }
  if (args.thumbnail) {
    let clipArg = "1";
    let at = "0";
    if (request.creativeSelection) {
      const selection = request.creativeSelection;
      if (!project) throw new Error("video: a clipfarm project is needed for the selected thumbnail frame");
      const atValue = frameTimeForClip(project, selection);
      clipArg = selection.clipId;
      at = String(atValue);
    }
    steps.push({
      stage: "thumbnail",
      tool: "clipfarm",
      category: "thumbnails",
      argv: ["frame", projectId, clipArg, "--at", at, "--out", `${outDir}/thumb.png`],
    });
  }
  return { kind: request.kind, steps, note: videoDoneNote(request, { planned: true }) };
}

/**
 * Whether a finished export carries evidence that captions were burned in: a
 * video output exists AND the clipfarm project shows caption lines (or an
 * explicit burn-in flag). An SRT sidecar or a requested caption step is intent,
 * not proof, so it returns false here.
 */
export function captionBurnInEvidence(project, files = []) {
  const nameOf = (file) => typeof file === "string" ? file : String(file?.name || file?.path || file?.tempPath || "");
  if (!files.some((file) => /\.(?:mp4|mov|mkv|webm|m4v)$/i.test(nameOf(file)))) return false;
  if (!project || typeof project !== "object") return false;
  if (project.burnedCaptions === true || project.captions_burned === true) return true;
  const clips = Array.isArray(project.clips) ? project.clips : [];
  return clips.some((clip) => Array.isArray(clip?.captions) && clip.captions.length > 0);
}

/**
 * The one line returned with a finished edit. `planned` marks the prospective
 * plan; otherwise a caption request only says "captions burned in" when the
 * caller supplies export evidence (`captionsBurnedIn: true`). Absent evidence
 * reports "caption burn-in not verified", never confirmed absence and never a
 * claim that something was burned in.
 */
export function videoDoneNote(request, { files = [], captionsBurnedIn = false, planned = false } = {}) {
  if (!request) return "video job done";
  const args = request.args || {};
  const verb = request.kind === "captions" ? "captioned" : request.kind === "reframe" ? "reframed" : request.kind === "clip" ? "clipped" : "edited";
  const bits = [verb, `${args.clips || 1} clip${(args.clips || 1) === 1 ? "" : "s"}`];
  if (args.captions || request.kind === "captions") {
    bits.push(planned ? "captions requested" : captionsBurnedIn === true ? "captions burned in" : "caption burn-in not verified");
  }
  bits.push(`aspect ${args.aspect || "9:16"}`);
  bits.push(`${args.quality || "balanced"} export`);
  if (args.audioCleanup) bits.push("audio cleaned + loudness normalized");
  if (args.thumbnail) bits.push("thumbnail");
  if (request.instruction) bits.push(`asked: ${String(request.instruction).replace(/\s+/g, " ").slice(0, 60)}`);
  const tail = files.length ? ` → ${files.map((file) => file.name || String(file)).join(", ")}` : "";
  return `${bits.join(", ")}${tail}`;
}

/* ---------- the job queue ---------- */

export const VIDEO_JOB_STATUS = Object.freeze(["queued", "running", "done", "failed", "cancelled"]);

export class VideoCancelledError extends Error {
  constructor() {
    super("cancelled");
    this.name = "VideoCancelledError";
  }
}

function snapshot(job) {
  const metrics = job.metrics && typeof job.metrics === "object" ? job.metrics : null;
  return {
    ...job,
    args: { ...(job.args || {}) },
    request: job.request ? JSON.parse(JSON.stringify(job.request)) : job.request,
    logs: [...(job.logs || [])],
    outputs: (job.outputs || []).map((entry) => ({ ...entry })),
    metrics: metrics
      ? { ...metrics, stages: (metrics.stages || []).map((entry) => ({ ...entry })) }
      : null,
    plan: job.plan && typeof job.plan === "object"
      ? {
        ...job.plan,
        diffLines: Array.isArray(job.plan.diffLines) ? [...job.plan.diffLines] : [],
        changes: Array.isArray(job.plan.changes) ? job.plan.changes.map((entry) => ({ ...entry })) : [],
      }
      : null,
  };
}

function formatTimingMs(ms) {
  const value = Number(ms);
  if (!Number.isFinite(value) || value < 0) return "unknown";
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(2)} s`;
}

/**
 * First cut, settled definition (R-013 #37, fixed in R-140): a run's first cut
 * is the moment the end of the refine step is reached; when a run has no
 * refine step, it is the first rendered export. A refine step that exists but
 * has not finished leaves the value null — an export never stands in for an
 * unfinished refine.
 */
function firstCutFromStages(stages, startedAt) {
  if (!Array.isArray(stages) || !Number.isFinite(startedAt)) return null;
  const hasRefine = stages.some((entry) => entry && entry.stage === "refine");
  if (hasRefine) {
    const refine = stages.find((entry) => entry && entry.stage === "refine" && Number.isFinite(entry.finishedAt));
    if (!refine) return null;
    return { at: refine.finishedAt, ms: Math.max(0, refine.finishedAt - startedAt), kind: "cut" };
  }
  const exported = stages.find((entry) => entry && entry.stage === "export" && Number.isFinite(entry.finishedAt));
  if (!exported) return null;
  return { at: exported.finishedAt, ms: Math.max(0, exported.finishedAt - startedAt), kind: "rendered" };
}

/**
 * The two clip-pipeline timings as one line: time to first cut (end of the
 * refine step, or the first rendered export only when the run has no refine
 * step) and render wall time per minute of output. Unknown stays unknown;
 * nothing is invented.
 */
export function videoMetricsLine(job) {
  if (!job || !job.metrics) return "";
  const m = job.metrics;
  const status = String(job.status || "");
  const pending = status === "queued" || status === "running";
  const firstCut = Number.isFinite(m.firstCutMs) && m.firstCutMs >= 0
    ? `${formatTimingMs(m.firstCutMs)} (${m.firstCutKind === "rendered" ? "rendered cut" : "cut decision"})`
    : pending ? "pending" : "unknown";
  const render = Number.isFinite(m.renderMsPerMinute) && m.renderMsPerMinute >= 0
    ? `${formatTimingMs(m.renderMsPerMinute)} per output minute`
    : pending ? "pending" : "unknown (output length unknown)";
  return `first cut: ${firstCut} · render: ${render}`;
}

/** The small JSON record written once per run so numbers compare over time. */
export function videoMetricsRecord(job) {
  const m = job?.metrics || {};
  const finite = (value) => (Number.isFinite(value) ? value : null);
  return {
    id: job?.id || "",
    kind: job?.kind || "",
    status: job?.status || "",
    at: finite(job?.finishedAt ?? m.finishedAt),
    startedAt: finite(m.startedAt ?? job?.startedAt),
    finishedAt: finite(m.finishedAt ?? job?.finishedAt),
    firstCutMs: finite(m.firstCutMs),
    firstCutKind: m.firstCutKind || "",
    renderMs: finite(m.renderMs),
    outputSeconds: finite(m.outputSeconds),
    renderMsPerMinute: finite(m.renderMsPerMinute),
    totalMs: finite(m.totalMs),
    stages: (Array.isArray(m.stages) ? m.stages : []).map((entry) => ({
      stage: entry.stage || "",
      category: entry.category || "",
      tool: entry.tool || "",
      ms: finite(entry.ms),
    })),
  };
}

/**
 * The clip-plan line: how many changes the latest plan step made, and what
 * undo/redo will restore next. No plan step means no line at all.
 */
export function videoPlanLine(job) {
  const plan = job?.plan;
  if (!plan || typeof plan !== "object") return "";
  if (typeof plan.line === "string" && plan.line.trim()) return plan.line.trim();
  const undoDepth = Number(plan.undoDepth) || 0;
  const redoDepth = Number(plan.redoDepth) || 0;
  const undo = undoDepth > 0 ? `${plan.undoLabel || "edit"} (${undoDepth} step${undoDepth === 1 ? "" : "s"})` : "none";
  const redo = redoDepth > 0 ? `${plan.redoLabel || "edit"} (${redoDepth} step${redoDepth === 1 ? "" : "s"})` : "none";
  if (plan.initial) return `plan: initial (${Number(plan.cuts) || 0} cut${Number(plan.cuts) === 1 ? "" : "s"}) · undo: ${undo} · redo: ${redo}`;
  const changed = Number.isFinite(Number(plan.changed))
    ? Number(plan.changed)
    : (Array.isArray(plan.changes) ? plan.changes.length : (Array.isArray(plan.diffLines) && plan.diffLines[0] !== "no changes" ? plan.diffLines.length : 0));
  return `plan: ${changed} change${changed === 1 ? "" : "s"} · undo: ${undo} · redo: ${redo}`;
}

/** One job's status line: id, status, progress and what it is doing. */
export function videoJobLine(job) {
  if (!job) return "no video jobs yet.";
  const what = `${job.kind}${job.source ? ` ${job.source}` : ""}`;
  const timing = videoMetricsLine(job);
  const plan = videoPlanLine(job);
  const extras = [timing, plan].filter(Boolean);
  const withTiming = (line) => (extras.length ? `${line} · ${extras.join(" · ")}` : line);
  if (job.status === "queued") return `${job.id} · queued · ${what}`;
  if (job.status === "running") return withTiming(`${job.id} · running ${job.progress || 0}% · ${what}${job.statusLine ? ` — ${job.statusLine}` : ""}`);
  if (job.status === "done") {
    const file = job.output || job.outputs?.[0]?.path || "output ready";
    return withTiming(`${job.id} · done · ${file}${job.note ? ` — ${job.note}` : ""}`);
  }
  if (job.status === "failed") return withTiming(`${job.id} · failed · ${job.error || "unknown error"}`);
  if (job.status === "cancelled") return withTiming(`${job.id} · cancelled`);
  return `${job.id} · ${job.status}`;
}

/** "2 done · 1 running · 0 queued" — the queue strip for /status. */
export function videoQueueSummary(jobs = []) {
  const count = (status) => jobs.filter((job) => job.status === status).length;
  return `${count("running")} running · ${count("queued")} queued · ${count("done")} done · ${count("failed")} failed · ${count("cancelled")} cancelled`;
}

/**
 * The one job queue. `runner(job, ctx)` does the work and returns
 * `{ ok, outputs?: [{ tempPath, name }], note?, error? }`; `ctx.checkCancelled`
 * throws `VideoCancelledError` at every checkpoint. Outputs are committed only
 * after the final cancellation check, and `writeOutput` must be synchronous,
 * so a job cancelled before that point never writes an output file.
 */
export function createVideoQueue({
  runner,
  writeOutput = null,
  now = () => Date.now(),
  jobs = [],
  prefix = "vid",
  onChange = null,
  onFinish = null,
  onMetrics = null,
  onPlan = null,
  prepareRequest = null,
  deliveryId = null,
  onDelivery = null,
  discardOutput = null,
  outDir = "out",
} = {}) {
  if (typeof runner !== "function") throw new Error("video queue: a runner is required");
  let records = Array.isArray(jobs)
    ? jobs.map((job) => ({
      logs: [],
      outputs: [],
      args: {},
      ...job,
      metrics: job.metrics
        ? { stages: [], renderMs: 0, firstCutMs: null, firstCutKind: "", outputSeconds: null, renderMsPerMinute: null, totalMs: null, ...job.metrics, stages: [...(job.metrics.stages || [])] }
        : { startedAt: null, finishedAt: null, firstCutAt: null, firstCutMs: null, firstCutKind: "", renderMs: 0, outputSeconds: null, renderMsPerMinute: null, totalMs: null, stages: [] },
    }))
    : [];
  let seq = records.reduce((max, job) => {
    const value = Number(String(job.id || "").replace(/^\D+/, ""));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 0);
  const listeners = new Set();
  const metricsRecorded = new Set();
  if (typeof onChange === "function") listeners.add(onChange);

  const finalizeMetrics = (job) => {
    const m = job.metrics;
    if (!m) return null;
    if (m.finishedAt === null && job.finishedAt !== null) m.finishedAt = job.finishedAt;
    if (m.startedAt !== null && m.finishedAt !== null) m.totalMs = Math.max(0, m.finishedAt - m.startedAt);
    if (m.renderMsPerMinute === null && Number.isFinite(m.outputSeconds) && m.outputSeconds > 0) {
      m.renderMsPerMinute = m.renderMs / (m.outputSeconds / 60);
    }
    return m;
  };
  const writeMetrics = (job) => {
    if (!job || !job.metrics || metricsRecorded.has(job.id)) return;
    finalizeMetrics(job);
    metricsRecorded.add(job.id);
    if (typeof onMetrics === "function") {
      try { onMetrics(videoMetricsRecord(job)); } catch { /* metrics are best effort */ }
    }
  };

  const find = (id) => records.find((job) => job.id === String(id || "")) || null;
  const replace = (job) => {
    records = records.map((entry) => (entry.id === job.id ? job : entry));
    return job;
  };
  const notify = (job) => {
    const copy = snapshot(job);
    for (const listener of listeners) {
      try { listener(copy); } catch { /* a listener is not a reason to lose the job */ }
    }
  };
  const pushLog = (job, line) => {
    job.logs = [...(job.logs || []), String(line)];
    return job;
  };

  const fail = (job, message) => {
    const error = String(message || "video edit failed").replace(/\s+/g, " ").trim();
    job.status = "failed";
    job.error = error;
    job.finishedAt = now();
    pushLog(job, `job ${job.id} failed: ${error}`);
    replace(job);
    notify(job);
    return job;
  };

  const finishCancelled = (job) => {
    job.status = "cancelled";
    job.cancelled = true;
    if (!job.finishedAt) job.finishedAt = now();
    if (!(job.logs || []).some((line) => line === `job ${job.id} cancelled`)) pushLog(job, `job ${job.id} cancelled`);
    replace(job);
    notify(job);
    return job;
  };

  const finishRun = (job) => {
    writeMetrics(job);
    if (typeof onFinish === "function") {
      try { onFinish(snapshot(job)); } catch { /* cleanup is best effort */ }
    }
    return snapshot(job);
  };

  const queue = {
    enqueue(request) {
      if (!request || typeof request !== "object") throw new Error("video queue: a request is required");
      if (Object.hasOwn(request, "creativeSelection")) {
        if (typeof prepareRequest !== "function") throw new Error("video: selected requests require a source-verifying host");
        request = prepareRequest(request);
      } else if ((request.direction || request.cutPlan) && typeof prepareRequest === "function") {
        request = prepareRequest(request);
      }
      seq += 1;
      const job = {
        id: `${prefix}-${seq}`,
        kind: request.kind,
        source: request.source || "",
        instruction: request.instruction || "",
        args: { ...(request.args || {}) },
        status: "queued",
        progress: 0,
        statusLine: "queued",
        createdAt: now(),
        startedAt: null,
        finishedAt: null,
        note: "",
        error: "",
        output: "",
        outputs: [],
        cancelled: false,
        logs: [],
        request: JSON.parse(JSON.stringify(request)),
        plan: null,
        metrics: {
          startedAt: null,
          finishedAt: null,
          firstCutAt: null,
          firstCutMs: null,
          firstCutKind: "",
          renderMs: 0,
          outputSeconds: null,
          renderMsPerMinute: null,
          totalMs: null,
          stages: [],
        },
      };
      pushLog(job, `job ${job.id} queued: ${job.kind}${job.source ? ` ${job.source}` : ""}`);
      records = [...records, job];
      notify(job);
      return snapshot(job);
    },

    async run(id) {
      const job = find(id);
      if (!job) throw new Error(`video queue: no job ${id}`);
      if (job.status !== "queued") return snapshot(job);
      if (job.cancelled) return finishRun(finishCancelled(job));
      job.status = "running";
      job.startedAt = now();
      job.metrics.startedAt = job.startedAt;
      job.statusLine = "starting";
      pushLog(job, `job ${job.id} running`);
      replace(job);
      notify(job);
      const ctx = {
        outDir,
        isCancelled: () => Boolean(job.cancelled) || job.status === "cancelled",
        checkCancelled() {
          if (ctx.isCancelled()) throw new VideoCancelledError();
        },
        progress(value, message = "") {
          if (ctx.isCancelled()) return false;
          const percent = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
          job.progress = percent;
          if (message) job.statusLine = String(message);
          pushLog(job, `job ${job.id} ${percent}%${message ? `: ${message}` : ""}`);
          replace(job);
          notify(job);
          return true;
        },
        plan(entry = {}) {
          if (ctx.isCancelled() || !entry || typeof entry !== "object") return false;
          let summary = null;
          if (typeof onPlan === "function") {
            summary = onPlan(entry, snapshot(job));
          }
          if (!summary || typeof summary !== "object") {
            const diff = entry.before === null && entry.after && typeof entry.after === "object"
              ? { lines: [`initial plan`], changes: [], summary: "initial plan" }
              : (entry.before && entry.after ? diffPlans(entry.before, entry.after) : { lines: ["no changes"], changes: [], summary: "no changes" });
            summary = {
              label: String(entry.label || "edit"),
              changed: diff.changes.length,
              diffLines: diff.lines,
              changes: diff.changes,
              summary: diff.summary,
              initial: entry.before === null,
              undoDepth: null,
              redoDepth: null,
              undoLabel: "",
              redoLabel: "",
            };
          }
          job.plan = summary;
          if (Array.isArray(summary.diffLines)) {
            for (const line of summary.diffLines) pushLog(job, `plan ${summary.label || "edit"}: ${line}`);
          }
          replace(job);
          notify(job);
          return true;
        },
        stage(entry = {}) {
          if (ctx.isCancelled() || !entry || typeof entry !== "object") return false;
          const m = job.metrics;
          const startedAt = entry.startedAt === null || entry.startedAt === undefined || !Number.isFinite(Number(entry.startedAt)) ? null : Number(entry.startedAt);
          const finishedAt = entry.finishedAt === null || entry.finishedAt === undefined || !Number.isFinite(Number(entry.finishedAt)) ? null : Number(entry.finishedAt);
          const ms = Math.max(0, Number(entry.ms) || (startedAt !== null && finishedAt !== null ? finishedAt - startedAt : 0));
          const stageName = String(entry.stage || "");
          const category = String(entry.category || "");
          const tool = String(entry.tool || "");
          m.stages.push({ stage: stageName, category, tool, ms, startedAt, finishedAt });
          const isRender = stageName === "export" || category === "audio";
          if (isRender) m.renderMs += ms;
          const firstCut = firstCutFromStages(m.stages, job.startedAt);
          m.firstCutAt = firstCut ? firstCut.at : null;
          m.firstCutMs = firstCut ? firstCut.ms : null;
          m.firstCutKind = firstCut ? firstCut.kind : "";
          replace(job);
          notify(job);
          return true;
        },
      };
      let result;
      try {
        result = await runner(snapshot(job), ctx);
      } catch (error) {
        if (ctx.isCancelled() || error instanceof VideoCancelledError) return finishRun(finishCancelled(job));
        return finishRun(fail(job, error?.message || error));
      }
      if (ctx.isCancelled()) return finishRun(finishCancelled(job));
      if (!result || result.ok === false) return finishRun(fail(job, result?.error || "video edit failed"));
      const outputs = Array.isArray(result.outputs) ? result.outputs.filter(Boolean) : [];
      const written = [];
      let committed = null;
      try {
        // Synchronous by contract: once the final check passes, no await can
        // interleave a cancel before the files are written.
        ctx.checkCancelled();
        // Written down first, and allowed to fail: if this process dies between
        // here and "done", the next one has to know what it was handing over.
        job.delivery = typeof deliveryId === "function" ? String(deliveryId()) : "";
        if (typeof onDelivery === "function") { replace(job); onDelivery(snapshot(job)); }
        for (const output of outputs) {
          const name = String(output.name || `${job.id}-output`);
          let destination = output.tempPath || output.path || name;
          if (typeof writeOutput === "function") {
            destination = writeOutput({ job: snapshot(job), output: { ...output }, name });
            if (destination && typeof destination === "object") destination = destination.path || destination.name || name;
          }
          written.push({ name, path: String(destination || name) });
        }
        ctx.checkCancelled();
        // An edit only becomes the one "the previous edit" means once its files are out.
        if (typeof result.commit === "function") committed = result.commit({ delivery: job.delivery, outputs: written.map((entry) => ({ ...entry })) });
      } catch (error) {
        if (typeof discardOutput === "function") {
          for (const entry of written) { try { discardOutput(snapshot(job), entry); } catch { pushLog(job, `job ${job.id}: could not remove ${entry.path}`); } }
        }
        if (ctx.isCancelled() || error instanceof VideoCancelledError) return finishRun(finishCancelled(job));
        return finishRun(fail(job, error?.message || "could not write output"));
      }
      job.status = "done";
      job.progress = 100;
      job.statusLine = "done";
      job.finishedAt = now();
      const outputSeconds = Number(result.outputSeconds ?? result.metrics?.outputSeconds);
      job.metrics.outputSeconds = Number.isFinite(outputSeconds) && outputSeconds > 0 ? outputSeconds : null;
      job.metrics.finishedAt = job.finishedAt;
      job.metrics.renderMsPerMinute = job.metrics.outputSeconds
        ? job.metrics.renderMs / (job.metrics.outputSeconds / 60)
        : null;
      job.outputs = written;
      // What was measured on the finished files, when the runner measured them.
      if (result.receipt) job.receipt = JSON.parse(JSON.stringify({ ...result.receipt, ...committed?.receipt }));
      job.output = written[0]?.path || "";
      job.note = String(committed?.note || result.note || videoDoneNote(job.request, { files: written, captionsBurnedIn: result.captionsBurnedIn === true })).replace(/\s+/g, " ").trim();
      pushLog(job, `job ${job.id} done: ${job.output}${job.note ? ` — ${job.note}` : ""}`);
      replace(job);
      notify(job);
      return finishRun(job);
    },

    cancel(id = "") {
      const target = id ? find(id) : [...records].reverse().find((job) => job.status === "queued" || job.status === "running");
      if (!target) return { ok: false, job: null, line: id ? `no video job ${id}` : "no video job to cancel" };
      if (target.status !== "queued" && target.status !== "running") {
        return { ok: false, job: snapshot(target), line: `${target.id} is ${target.status}, nothing to cancel` };
      }
      target.cancelled = true;
      finishCancelled(target);
      writeMetrics(target);
      return { ok: true, job: snapshot(target), line: videoJobLine(target) };
    },

    status(id = "") {
      const target = id ? find(id) : records[records.length - 1];
      if (id && !target) return `no video job ${id}`;
      if (!target) return "no video jobs yet.";
      if (!id) return `${videoJobLine(target)} · queue: ${videoQueueSummary(records)}`;
      return videoJobLine(target);
    },

    get(id) {
      const target = find(id);
      return target ? snapshot(target) : null;
    },

    list() {
      return records.map(snapshot);
    },

    subscribe(listener) {
      if (typeof listener !== "function") return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return queue;
}

/* ---------- the one handler every surface calls ---------- */

/**
 * `propose(request)` is an optional read-only planner: it may look at the
 * source file, and must not write, queue or render. Draft wording uses it to
 * answer with real times instead of a list of steps.
 */
export async function handleVideoRequest(input, { queue, surface = "api", attachments = [], run = true, propose = null } = {}) {
  const request = parseVideoRequest(input, { attachments });
  if (!request) return null;
  if (request.clarify) {
    return { ok: false, kind: request.kind, ...(request.draft ? { draft: true } : {}), surface, request, job: null, clarify: true, ask: request.clarify, line: request.clarify };
  }
  if (request.kind === "draft") {
    if (request.missingSource) {
      return { ok: false, kind: "draft", draft: true, surface, request, job: null, missingSource: true, ask: VIDEO_ASK_FOR_FILE, line: VIDEO_ASK_FOR_FILE, rendered: false, uploaded: false, posted: false, output: "", files: [], queueEntries: 0, draftPlan: null };
    }
    const draftId = draftIdFor(request);
    const draftPlan = request.referenceOnly
      ? { kind: "reference-only", steps: [], needsAuthorizedMedia: true, note: "Reference inspiration only; provide authorized local source and explicit edit approval before any execution." }
      : planVideoJob({ ...request, kind: request.requestedKind }, { outDir: "draft" });
    let proposal = null;
    let proposalNote = "";
    // Told not to touch the footage: what follows is read from the words alone.
    const outline = request.strict ? outlineDirection(request.direction ?? readVideoDirection(request.instruction)) : null;
    if (typeof propose === "function" && request.direction && !request.strict) {
      try { proposal = await propose(request); } catch (error) { proposalNote = String(error?.message || error); }
    }
    return {
      ok: true,
      kind: "draft",
      ...(proposal ? { proposal } : {}),
      ...(proposalNote ? { proposalNote } : {}),
      ...(outline ? { strict: true, outline } : {}),
      requestedKind: request.requestedKind,
      draft: true,
      draftId,
      surface,
      request,
      job: null,
      line: `draft ${draftId} — not rendered, not uploaded, no queue job`,
      rendered: false,
      uploaded: false,
      posted: false,
      output: "",
      files: [],
      queueEntries: 0,
      plan: null,
      draftPlan,
    };
  }
  if (!queue || typeof queue.enqueue !== "function") throw new Error("video: a job queue is required");
  if (request.kind === "status") {
    const jobId = request.args.jobId || "";
    const line = queue.status(jobId);
    const latest = jobId ? queue.get(jobId) : (queue.list?.().slice(-1)[0] || null);
    return { ok: true, kind: "status", surface, request, job: latest, line, metricsLine: latest ? videoMetricsLine(latest) : "", metrics: latest?.metrics || null, plan: latest?.plan || null, planLine: latest ? videoPlanLine(latest) : "", planDiffLines: latest?.plan?.diffLines || [] };
  }
  if (request.kind === "cancel") {
    const out = queue.cancel(request.args.jobId || "");
    return { ok: out.ok, kind: "cancel", surface, request, job: out.job, line: out.line, metricsLine: out.job ? videoMetricsLine(out.job) : "", metrics: out.job?.metrics || null, plan: out.job?.plan || null, planLine: out.job ? videoPlanLine(out.job) : "", planDiffLines: out.job?.plan?.diffLines || [] };
  }
  if (request.missingSource) {
    return { ok: false, kind: request.kind, surface, request, job: null, missingSource: true, ask: VIDEO_ASK_FOR_FILE, line: VIDEO_ASK_FOR_FILE };
  }
  let queued;
  try { queued = queue.enqueue(request); } catch (error) {
    if (request.direction || request.cutPlan) {
      return { ok: false, kind: request.kind, surface, request, job: null, line: String(error?.message || error), invalidDirection: true };
    }
    if (!Object.hasOwn(request, "creativeSelection")) throw error;
    return { ok: false, kind: request.kind, surface, request, job: null, line: String(error?.message || error), invalidSelection: true };
  }
  if (!run) {
    return { ok: true, kind: request.kind, surface, request, job: queued, line: queued.status, note: "", metricsLine: videoMetricsLine(queued), metrics: queued.metrics, plan: queued.plan || null, planLine: videoPlanLine(queued), planDiffLines: queued.plan?.diffLines || [] };
  }
  const done = await queue.run(queued.id);
  return {
    ok: done.status === "done",
    kind: request.kind,
    surface,
    request,
    job: done,
    line: videoJobLine(done),
    metricsLine: videoMetricsLine(done),
    metrics: done.metrics || null,
    plan: done.plan || null,
    planLine: videoPlanLine(done),
    planDiffLines: done.plan?.diffLines || [],
    note: done.note || "",
    output: done.output || "",
    files: done.outputs || [],
  };
}

/* ---------- the four entry adapters ---------- */

/** Telegram update → the same request. Attachments are document/video file names. */
export async function telegramVideoUpdate({ update, queue, run = true, propose = null } = {}) {
  const message = update?.message || update?.edited_message || update || {};
  const text = String(message.text ?? message.caption ?? "").trim();
  const attachments = [];
  for (const key of ["document", "video", "animation", "audio"]) {
    const item = message[key];
    if (item) attachments.push(item.file_name || item.file_path || item.url || item.file_id || "");
  }
  if (!text && attachments.length === 0) return null;
  // "The previous edit" must mean this person's edit in this chat.
  const owner = message.from?.id !== undefined ? `telegram:${message.chat?.id ?? message.from.id}:${message.from.id}` : "telegram";
  return handleVideoRequest({ text, attachments, owner }, { queue, surface: "telegram", run, propose });
}

/** Desktop OS terminal line → the same request. */
export async function desktopVideoLine({ line, attachments = [], queue, run = true, propose = null } = {}) {
  return handleVideoRequest({ text: String(line ?? ""), attachments }, { queue, surface: "desktop", run, propose });
}

/** The CLI's argv → the same request. */
export function parseCliVideoArgs(argv = []) {
  const args = Array.isArray(argv) ? [...argv] : [];
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") return { text: "help", attachments: [] };
  if (args[0] === "help") return { text: "help", attachments: [] };
  const attachments = [];
  const rest = [];
  let text = "";
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--attach" || arg === "--file") {
      attachments.push(args[index + 1] ?? "");
      index += 1;
    } else if (arg === "--text") {
      text = String(args[index + 1] ?? "");
      index += 1;
    } else {
      rest.push(arg);
    }
  }
  if (!text && rest.length) {
    const command = rest[0].replace(/^\//, "");
    text = `/${command}${rest.length > 1 ? ` ${rest.slice(1).join(" ")}` : ""}`;
  }
  return { text, attachments };
}

export async function cliVideoInvoke({ argv, queue, run = true, propose = null } = {}) {
  const { text, attachments } = parseCliVideoArgs(argv);
  if (text === "help") return { ok: true, kind: "help", surface: "cli", request: null, job: null, line: videoHelpText() };
  return handleVideoRequest({ text, attachments }, { queue, surface: "cli", run, propose });
}

/** `POST /api/video` body → the same request; returns a JSON-ready response. */
export async function videoApiHandler({ body, queue, run = true, propose = null, owner = "" } = {}) {
  const source = body && typeof body === "object" ? body : {};
  const input = { text: String(source.text ?? ""), attachments: Array.isArray(source.attachments) ? source.attachments : [], draft: source.draft === true, intent: source.intent === "draft" ? "draft" : undefined };
  // The host names the owner from its own sign-in. A body cannot claim one.
  // Without one it is a stranger, never the person at this computer.
  input.owner = String(owner || "api");
  if (source.command) {
    input.command = source.command;
    input.source = source.source ?? "";
    input.instruction = source.instruction ?? source.text ?? "";
    if (source.jobId) input.jobId = source.jobId;
    if (Object.hasOwn(source, "creativeSelection")) input.creativeSelection = source.creativeSelection;
    if (Object.hasOwn(source, "projectId")) input.projectId = source.projectId;
    if (source.cutPlan && typeof source.cutPlan === "object") input.cutPlan = source.cutPlan;
  }
  const result = await handleVideoRequest(input, { queue, surface: "api", run, propose });
  if (!result) return { status: 400, body: { ok: false, line: "not a video request" } };
  const ok = result.ok || result.kind === "status" || result.kind === "cancel";
  const status = ok ? 200 : result.missingSource || result.clarify || result.invalidSelection || result.invalidDirection ? 400 : 500;
  return {
    status,
    body: {
      ok: result.ok,
      kind: result.kind,
      line: result.line,
      metricsLine: result.metricsLine || "",
      metrics: result.metrics || result.job?.metrics || null,
      plan: result.plan || result.job?.plan || null,
      planLine: result.planLine || "",
      planDiffLines: result.planDiffLines || [],
      note: result.note || "",
      output: result.output || null,
      request: result.request,
      job: result.job || null,
      ...(result.draft ? { draft: true, draftId: result.draftId || null, draftPlan: result.draftPlan || null, requestedKind: result.request?.requestedKind || null, rendered: false, uploaded: false, posted: false, queueEntries: 0, files: [], ...(result.proposal ? { proposal: result.proposal } : {}), ...(result.proposalNote ? { proposalNote: result.proposalNote } : {}) } : {}),
    },
  };
}
