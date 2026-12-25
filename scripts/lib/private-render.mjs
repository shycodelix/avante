// Deterministic cuts use the vendored export stage directly. Ingest/refine
// would select highlights instead of respecting the owner's exact interval.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveClipfarmBinary, runProcess } from "./video-runner.mjs";

export function parseCut(prompt) {
  if (typeof prompt !== "string" || prompt.length > 350 || /https?:|www\./i.test(prompt)) return null;
  const [trim, ...lines] = prompt.trim().split(/\r?\n/);
  const match = /^\/edit trim (\d{1,2}(?:\.\d{1,2})?)-(\d{1,2}(?:\.\d{1,2})?)$/.exec(trim);
  if (!match || !lines.length || lines.length > 3) return null;
  const start = Number(match[1]), end = Number(match[2]);
  if (end > 30 || end - start < 2 || end - start > 12) return null;
  const captions = [];
  let last = start;
  for (const line of lines) {
    const cue = /^caption (\d{1,2}(?:\.\d{1,2})?)-(\d{1,2}(?:\.\d{1,2})?) ([\p{L}\p{M}\p{N} .,!?'-]{1,48})$/u.exec(line);
    if (!cue || !cue[3].trim() || +cue[1] < last || +cue[2] > end || +cue[2] - +cue[1] < 0.5) return null;
    captions.push({ start: +cue[1], end: +cue[2], text: cue[3].trim() });
    last = +cue[2];
  }
  return { start, end, captions };
}

export async function renderPrivateCut(directory, cut, isCancelled) {
  const source = join(directory, "source.mp4"), output = join(directory, "short.mp4");
  const options = {
    cwd: directory, timeoutMs: 90000, isCancelled,
    env: { PATH: process.env.PATH, HOME: directory, TMPDIR: directory, CLIPFARM_HOME: directory },
  };
  async function probe(file) {
    const result = await runProcess("ffprobe", ["-v","error","-protocol_whitelist","file","-f","mov",
      "-show_streams","-show_format","-of","json",file], options);
    if (!result.ok) throw Error("Invalid MP4");
    const { streams, format } = JSON.parse(result.stdout);
    const video = streams.find(s => s.codec_type === "video");
    if (!video || video.codec_name !== "h264" || streams.length > 2 ||
        streams.some(s => !["h264","aac"].includes(s.codec_name))) throw Error("Unsupported streams");
    const [n,d] = video.avg_frame_rate.split("/").map(Number);
    const duration = Number(video.duration), fps = n/d;
    if (!(duration > 0 && duration <= 31 && fps > 0 && fps <= 60 &&
          video.width * video.height <= 1920 * 1080)) throw Error("Media limits");
    return { width: video.width, height: video.height, duration, fps, video_codec:"h264",
      has_audio: streams.some(s => s.codec_type === "audio"), audio_codec:"aac", size_bytes:+format.size };
  }
  const media = await probe(source);
  if (cut.end > media.duration) throw Error("Cut exceeds source");
  const id = randomUUID(), date = new Date().toISOString();
  const project = {
    schema_version:1, id, name:"Private cut", created_at:date, updated_at:date,
    niche:"generic", platform:"youtube_shorts", media,
    source:{ kind:"local", path:source, display_name:"source.mp4" },
    transcript:{ language:"", words:[], duration:0 },
    settings:{ target_clips:1, max_clip_seconds:12, captions_enabled:true, vertical:true,
      llm_enabled:false, silence_floor_seconds:0, publish_enabled:false },
    clips:[{ ...cut, id:randomUUID(), status:"kept", score:1, hook:"", title:"Private cut",
      caption:"", hashtags:[], reasons:[], settings:{ vertical:true, captions_enabled:true,
        caption_style:"bold", focus_x:0.5, pad_start:0, pad_end:0 } }],
  };
  mkdirSync(join(directory,"projects"));
  writeFileSync(join(directory,"projects",id+".json"),JSON.stringify(project),{mode:0o600});
  const result = await runProcess(resolveClipfarmBinary(), [
    "export",id,"1","--rendered","--quality","small","--aspect","9:16","--out",output,
  ], options);
  if (!result.ok || !result.stdout.includes("burned in")) throw Error("Caption export failed");
  if (statSync(output).size > 16 * 1024 * 1024) throw Error("Result too large");
  const out = await probe(output);
  if (out.width*16 !== out.height*9 || Math.abs(out.duration - (cut.end-cut.start)) > 0.12)
    throw Error("Invalid output dimensions or duration");
  return readFileSync(output);
}
