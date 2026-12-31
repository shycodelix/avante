/* R-667 with the real tools: the locked vendored Clipfarm build and FFmpeg.
   Every fixture is generated here; no real footage, account or network. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createVideoHost } from "./ava-video.mjs";
import { handleVideoRequest, videoApiHandler } from "../packages/avante-engine-sdk/src/video-edit.js";

const clipfarm = process.env.R667_CLIPFARM_BIN ? resolve(process.env.R667_CLIPFARM_BIN) : "";
assert.ok(clipfarm && existsSync(clipfarm), "set R667_CLIPFARM_BIN to the locked vendored Clipfarm build");
const ffmpeg = process.env.CLIPFARM_FFMPEG || "ffmpeg", ffprobe = process.env.CLIPFARM_FFPROBE || "ffprobe";
const root = realpathSync(mkdtempSync(join(tmpdir(), "r667-")));
const ff = (...args) => execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], { timeout: 60000, maxBuffer: 256 * 1024 * 1024 });
const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const probe = (path) => JSON.parse(execFileSync(ffprobe, ["-v", "error", "-count_frames", "-show_entries", "stream=codec_name,codec_type,width,height,nb_read_frames:format=duration", "-of", "json", path], { encoding: "utf8" }));
const video = (path) => probe(path).streams.find((stream) => stream.codec_type === "video");
/** Every decoded frame as a small grey picture. */
const frames = (path, filter = "", size = 24) => {
  const raw = ff("-i", path, "-vf", `${filter}scale=${size}:${size}:flags=area,format=gray`, "-fps_mode", "passthrough", "-f", "rawvideo", "-");
  return Array.from({ length: raw.length / (size * size) }, (_, index) => raw.subarray(index * size * size, (index + 1) * size * size));
};
const distance = (a, b) => a.reduce((sum, value, index) => sum + Math.abs(value - b[index]), 0) / a.length;

const moving = join(root, "moving.mp4"), srt = join(root, "words.srt");
// NTSC rate on purpose: its frame times are not whole milliseconds.
ff("-f", "lavfi", "-i", "testsrc2=s=640x360:r=30000/1001:d=24", "-f", "lavfi", "-i",
  "aevalsrc='if(between(t,1,4)+between(t,6.5,9)+between(t,15,18)+between(t,20,24),0.4*sin(2*PI*440*t),0.0004*sin(2*PI*90*t))':s=48000:d=24",
  "-c:v", "libx264", "-preset", "veryfast", "-g", "250", "-pix_fmt", "yuv420p", "-c:a", "aac", moving);
writeFileSync(srt, "1\n00:00:08,000 --> 00:00:09,000\nNobody actually remembers breakfast\n\n2\n00:00:16,000 --> 00:00:17,000\nBut who made it\n");
const original = digest(moving);

const flatName = "other.mp4";
let homes = 0;
const newHost = (home = join(root, `home-${homes += 1}`), extra = {}) => ({ home, ...createVideoHost({ home, clipfarm, ffmpeg, ffprobe, clipfarmHome: join(home, "clipfarm"), ...extra }) });
const say = (host, text, attachments = [], owner = "local") => handleVideoRequest({ text, attachments, owner }, { queue: host.queue, propose: host.propose });
const done = (result) => { assert.equal(result.ok, true, result.job?.error || result.line); return result.job; };

test.after(() => rmSync(root, { recursive: true, force: true }));

test("a named cut starts and ends on the exact frames, with captions only while they are spoken", { timeout: 120000 }, async () => {
  const host = newHost();
  const job = done(await say(host, "Cut 00:07 to 00:18, clean up the audio and add readable captions.", [moving, srt]));
  const [file] = job.outputs.filter((entry) => entry.name.endsWith(".mp4"));
  const stream = video(file.path);
  assert.deepEqual([stream.codec_name, stream.width, stream.height], ["h264", 640, 360]);
  const first = Math.round(7 * 30000 / 1001), last = Math.round(18 * 30000 / 1001);
  // The picture above the captions, against the source, frame by frame.
  const top = "crop=iw:ih/2:0:0,";
  const wanted = frames(moving, top), got = frames(file.path, top);
  assert.equal(got.length, last - first);
  for (const index of [0, 1, 100, 200, got.length - 1]) {
    const near = [-1, 0, 1].map((shift) => wanted[first + index + shift]).filter(Boolean).map((frame) => distance(got[index], frame));
    assert.equal(Math.min(...near), near[1], `frame ${index} is the asked-for frame, not its neighbour`);
  }
  const band = "crop=iw*0.7:ih*0.24:iw*0.15:ih*0.7,";
  const bare = frames(moving, band, 48).slice(first, last), shown = frames(file.path, band, 48);
  const lit = shown.map((frame, index) => distance(frame, bare[index]) > 2);
  const at = (seconds) => Math.round((seconds - 7) * 30000 / 1001);
  for (const [from, to, on] of [[0, 8, false], [8, 9, true], [9, 16, false], [16, 17, true], [17, 18, false]]) {
    const span = lit.slice(from === 0 ? 0 : at(from) + 2, at(to) - 2);
    assert.ok(span.length > 5 && span.every((value) => value === on), `captions ${on ? "on" : "off"} from ${from} s to ${to} s`);
  }
  assert.deepEqual([job.receipt.files[0].captions, job.receipt.files[0].decoded, job.receipt.files[0].fastStart], [true, true, true]);
  assert.equal(job.receipt.files[0].sha256, digest(file.path));
  // The nearest frame to 7 s at this rate is at 7.007 s, so the line starts 0.993 s in.
  assert.match(readFileSync(job.outputs.find((entry) => entry.name.endsWith(".srt")).path, "utf8"), /^1\n00:00:00,993 --> 00:00:01,993\nNobody actually remembers breakfast/m);
  assert.equal(digest(moving), original);
  assert.deepEqual(readdirSync(host.paths.work), [], "nothing is left in the work folder");
});

test("follow-ups survive a restart, touch one cut, and never replace an earlier file", { timeout: 120000 }, async () => {
  let host = newHost();
  const { home } = host;
  const first = done(await say(host, "cut 0:02-0:06 and 0:10-0:15", [moving]));
  const kept = first.outputs.map((entry) => [entry.path, digest(entry.path)]);
  host = newHost(home);
  const shorter = done(await say(host, "Make cut 2 slightly shorter and export that version."));
  assert.deepEqual(shorter.outputs.map((entry) => entry.name), ["cut-2-16x9.mp4"]);
  assert.equal(Number(video(shorter.outputs[0].path).nb_read_frames), 135);
  const shapes = done(await say(host, "Create a square and vertical alternate from the selected cut."));
  assert.deepEqual(shapes.outputs.map((entry) => { const { width, height } = video(entry.path); return [entry.name, width, height]; }), [["cut-2-1x1.mp4", 360, 360], ["cut-2-9x16.mp4", 202, 360]]);
  assert.equal((await say(host, "Make cut 1 shorter", [], "telegram:1:2")).line, "there is no earlier edit to change yet; attach a video and say what to cut", "another person's edit is not theirs to change");
  assert.deepEqual(host.edits.current(host.edits.last("local")).outputs, ["1:1", "9:16"]);
  assert.equal(host.edits.undo().ok, true);
  assert.deepEqual(host.edits.current(host.edits.last("local")).outputs, ["16:9"]);
  // A cleared job list starts counting from one again.
  rmSync(host.paths.jobs);
  host = newHost(home);
  const again = done(await say(host, "cut 0:02-0:06 and 0:10-0:15", [moving]));
  assert.equal(again.id, first.id);
  assert.match(again.outputs[0].path, /\(2\)\.mp4$/);
  for (const [path, hash] of kept) assert.equal(digest(path), hash, "the first render is still the first render");
});

test("closing dead air keeps the sounded parts and nothing else", { timeout: 120000 }, async () => {
  const host = newHost();
  const job = done(await say(host, "Remove dead air, keep every spoken word in order, and make it feel tighter.", [moving]));
  const [cut] = host.edits.current(host.edits.last("local")).cuts;
  const near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.2, `${value} is near ${wanted}`);
  assert.equal(cut.segments.length, 4);
  cut.segments.flat().forEach((value, index) => near(value, [0.88, 4.12, 6.38, 9.12, 14.88, 18.12, 19.88, 24][index]));
  const raw = ff("-i", job.outputs[0].path, "-ac", "1", "-ar", "8000", "-f", "s16le", "-");
  const samples = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 2)));
  let quiet = 0, longest = 0;
  for (let at = 0; at + 80 <= samples.length; at += 80) {
    const loud = samples.subarray(at, at + 80).some((value) => Math.abs(value) > 1500);
    quiet = loud ? 0 : quiet + 0.01;
    longest = Math.max(longest, quiet);
  }
  assert.ok(longest < 0.45, `the longest pause left is ${longest.toFixed(2)} s`);
  assert.match(job.note, /no transcript to check words against/);
});

test("phone video, silent video and long joins come out whole", { timeout: 150000 }, async () => {
  const flat = join(root, "flat.mp4"), phone = join(root, "phone.mp4"), silent = join(root, "silent.mp4"), long = join(root, "long.mp4");
  ff("-f", "lavfi", "-i", "testsrc2=s=640x360:r=25:d=6", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", flat);
  ff("-display_rotation", "90", "-i", flat, "-c", "copy", phone);
  copyFileSync(flat, silent);
  ff("-f", "lavfi", "-i", "testsrc2=s=160x90:r=10:d=90", "-f", "lavfi", "-i", "sine=d=90", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", long);
  const host = newHost();
  const upright = done(await say(host, "cut 0:01 to 0:04", [phone]));
  assert.deepEqual([video(upright.outputs[0].path).width, video(upright.outputs[0].path).height], [360, 640], "sideways storage plays upright and uncropped");
  assert.equal(upright.outputs[0].name, "cut-1-9x16.mp4");
  const mute = done(await say(host, "cut 0:01 to 0:04", [silent]));
  assert.deepEqual(probe(mute.outputs[0].path).streams.map((stream) => stream.codec_type), ["video"]);
  assert.match((await say(host, "cut 0:01 to 0:04 and clean up the audio", [silent])).line, /no sound to clean up/);
  const joined = done(await say(host, "cut out 0:10 to 0:15", [long]));
  assert.equal(Number(video(joined.outputs[0].path).nb_read_frames), 850);
  assert.equal(joined.receipt.files[0].renderedBy, "ffmpeg", "85 s is past Clipfarm's 60 s limit");
  const brief = done(await say(host, "cut 0:01 to 0:02", [long]));
  assert.equal(Number(video(brief.outputs[0].path).nb_read_frames), 10);
});

test("cancelling, a changed file and a draft leave nothing behind", { timeout: 120000 }, async () => {
  const host = newHost();
  const queued = await handleVideoRequest({ text: "cut 0:01 to 0:20 in high quality, vertical and square", attachments: [moving] }, { queue: host.queue, run: false });
  const stop = host.queue.subscribe((job) => { if (job.progress >= 15 && job.status === "running") host.queue.cancel(job.id); });
  assert.equal((await host.queue.run(queued.job.id)).status, "cancelled");
  stop();
  assert.equal(existsSync(host.paths.out), false);
  assert.equal(host.edits.last("local"), null);
  assert.deepEqual(readdirSync(host.paths.work), []);

  const copy = join(root, "copy.mp4");
  copyFileSync(moving, copy);
  const waiting = await handleVideoRequest({ text: "cut 0:01 to 0:04", attachments: [copy] }, { queue: host.queue, run: false });
  ff("-f", "lavfi", "-i", "color=red:s=640x360:r=25:d=24", "-c:v", "libx264", "-pix_fmt", "yuv420p", copy);
  const refused = await host.queue.run(waiting.job.id);
  assert.equal(refused.status, "failed");
  assert.match(refused.error, /changed after this edit was queued/);

  const playlist = join(root, "playlist.mp4");
  writeFileSync(playlist, `ffconcat version 1.0\nfile '${flatName}'\n`);
  copyFileSync(moving, join(root, flatName));
  const before = host.queue.list().length;
  assert.match((await say(host, "cut 0:01 to 0:04", [playlist])).line, /not a video/);
  assert.equal(host.queue.list().length, before, "a playlist posing as a video never becomes a job");

  const clean = newHost();
  const draft = await say(clean, "remove dead air, show the plan before exporting", [moving]);
  assert.equal(draft.kind, "draft");
  assert.equal(draft.proposal.plan.cuts[0].segments.length, 4);
  assert.equal(existsSync(clean.home), false, "a draft writes nothing at all");
  // The reviewed plan renders as it was shown.
  const approved = done(await handleVideoRequest({ command: "edit", instruction: "", cutPlan: draft.proposal.plan }, { queue: clean.queue }));
  assert.deepEqual(clean.edits.current(clean.edits.last("local")).cuts, draft.proposal.plan.cuts);
  assert.equal(approved.receipt.version, 1);
});

test("phone footage that skips frames, and recordings without an index, are cut in sync", { timeout: 120000 }, async () => {
  const skips = join(root, "skips.mp4"), broadcast = join(root, "broadcast.ts");
  // White flash and beep together at 3 s and 8 s; frames go missing right where the second part starts.
  const flash = "drawbox=c=white:t=fill:enable='between(t,3,3.2)+between(t,8,8.2)'";
  const beep = "aevalsrc='if(between(t,3,3.2)+between(t,8,8.2),0.6*sin(2*PI*880*t),0)':s=48000:d=12";
  ff("-f", "lavfi", "-i", "color=black:s=320x180:r=30:d=12", "-f", "lavfi", "-i", beep, "-vf", `${flash},select='not(eq(mod(n,7),3))*not(between(n,205,225))'`, "-fps_mode", "vfr", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", skips);
  ff("-f", "lavfi", "-i", "color=black:s=320x180:r=30:d=12", "-f", "lavfi", "-i", beep, "-vf", flash, "-c:v", "libx264", "-preset", "ultrafast", "-g", "250", "-pix_fmt", "yuv420p", "-c:a", "aac", broadcast);
  const host = newHost();
  for (const file of [skips, broadcast]) {
    const job = done(await say(host, "cut 0:02-0:04 and 0:07-0:09 and join them", [file]));
    const picture = frames(job.outputs[0].path).map((frame) => frame[300] > 128);
    assert.equal(picture.length, 120, file);
    const raw = ff("-i", job.outputs[0].path, "-ac", "1", "-ar", "8000", "-f", "s16le", "-");
    const loud = (at) => { let peak = 0; for (let i = Math.round(at * 8000) * 2; i < Math.min(raw.length - 1, Math.round((at + 0.02) * 8000) * 2); i += 2) peak = Math.max(peak, Math.abs(raw.readInt16LE(i))); return peak > 3000; };
    for (const wanted of [1, 3]) {
      const seen = picture.findIndex((lit, index) => lit && index / 30 > wanted - 0.5) / 30;
      let heard = wanted - 0.5;
      while (heard < 4 && !loud(heard)) heard += 0.01;
      assert.ok(Math.abs(seen - wanted) < 0.07 && Math.abs(seen - heard) < 0.08, `${file}: flash at ${seen.toFixed(3)} s, beep at ${heard.toFixed(3)} s`);
    }
    const plain = done(await say(host, "cut 0:02 to 0:06", [file]));
    assert.equal(Number(video(plain.outputs[0].path).nb_read_frames), 120);
  }
});

test("missing captions are caught even when the picture is moving", { timeout: 120000 }, async () => {
  // The real FFmpeg with its caption step taken out, as a broken font setup would.
  const broken = join(root, "no-captions.mjs");
  writeFileSync(broken, `import { spawnSync } from "node:child_process";
const args = process.argv.slice(2).map((arg) => arg.replace(/,subtitles=filename=[^\\[,]+/, ""));
process.exit(spawnSync(${JSON.stringify(ffmpeg)}, args, { stdio: "inherit" }).status ?? 1);`);
  const host = newHost(undefined, { ffmpeg: [process.execPath, broken] });
  const job = (await say(host, "cut 0:07 to 0:12 with captions", [moving, srt])).job;
  assert.equal(job.status, "failed");
  assert.match(job.error, /shows no captions/);
  assert.equal(existsSync(host.paths.out), false);
});

test("two follow-ups asked for together cannot undo each other", { timeout: 120000 }, async () => {
  const host = newHost(), later = (text) => handleVideoRequest({ text }, { queue: host.queue, run: false });
  done(await say(host, "cut 0:01-0:04 and 0:06-0:09", [moving]));
  const first = await later("make cut 1 longer by 1 second"), second = await later("make cut 2 1 second shorter");
  assert.equal((await host.queue.run(first.job.id)).status, "done");
  const refused = await host.queue.run(second.job.id);
  assert.equal(refused.status, "failed");
  assert.match(refused.error, /the edit changed after this was asked for/);
  const ends = () => host.edits.current(host.edits.last("local")).cuts.map((cut) => Math.round(cut.end));
  assert.deepEqual(ends(), [5, 9], "the first change is still there");
  done(await say(host, "make cut 2 1 second shorter"));
  assert.deepEqual(ends(), [5, 8]);
});

test("a remote sender cannot reach files on this computer", { timeout: 120000 }, async () => {
  const inbox = join(root, "inbox"), sent = join(inbox, "sent.mp4");
  mkdirSync(inbox);
  copyFileSync(moving, sent);
  const closed = newHost(), open = newHost(undefined, { inbox }), refusal = /only edit files you send here/;
  const mine = (await say(closed, "cut 0:01 to 0:04, plan only", [moving])).proposal.plan;
  for (const host of [closed, open]) {
    assert.match((await say(host, `cut ${moving} 0:01 to 0:04`, [], "telegram:9:7")).line, refusal, "named in the text");
    assert.match((await say(host, "cut 0:01 to 0:04", [moving], "telegram:9:7")).line, refusal, "named as an attachment");
    assert.match((await handleVideoRequest({ command: "edit", instruction: "", cutPlan: mine, owner: "api" }, { queue: host.queue })).line, refusal, "named in a plan");
    assert.match((await say(host, "cut 0:01 to 0:04", [join(inbox, "..", "moving.mp4")], "api")).line, refusal, "climbing out of the folder");
    assert.equal(host.queue.list().length, 0);
  }
  assert.match((await say(closed, "cut 0:01 to 0:04", [sent], "telegram:9:7")).line, refusal);
  assert.match((await say(open, "cut 0:07 to 0:10 with captions", [sent, srt], "telegram:9:7")).line, refusal, "a transcript is a file too");
  done(await say(open, "cut 0:01 to 0:04", [sent], "telegram:9:7"));
});

test("a teaser is shown as a plan, then rendered as that plan", { timeout: 120000 }, async () => {
  const host = newHost(), scenes = join(root, "scenes.mp4");
  // Black opening, then a new picture every 6 s.
  ff("-f", "lavfi", "-i", "testsrc2=s=320x180:r=25:d=42", "-f", "lavfi", "-i", "sine=d=42", "-vf", "hue=h='60*floor(t/6)',negate=enable='mod(floor(t/6),2)',drawbox=c=black:t=fill:enable='lt(t,3)'", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", scenes);
  const draft = await say(host, "Make a polished launch teaser with music; show the plan before exporting.", [scenes]);
  assert.equal(draft.kind, "draft");
  assert.equal(existsSync(host.home), false, "looking through the video writes nothing");
  const [cut] = draft.proposal.plan.cuts;
  assert.equal(cut.beats.length, 5);
  assert.ok(cut.start >= 3, "the black opening is not used");
  assert.ok(cut.beats.filter((beat) => beat.reasons.includes("starts on a picture change")).length >= 3, JSON.stringify(cut.beats));
  assert.match(draft.proposal.lines.at(-1), /not supported yet: music/);
  const job = done(await handleVideoRequest({ command: "edit", instruction: "", cutPlan: draft.proposal.plan }, { queue: host.queue }));
  assert.equal(Number(video(job.outputs[0].path).nb_read_frames), 375);
  const short = done(await say(host, "make a 40 second teaser", [scenes]));
  assert.match(short.note, /not 40 s: a 42 s video/);
  const shorter = done(await say(host, "make cut 1 5 seconds shorter"));
  assert.ok(Math.abs(short.receipt.files[0].seconds - 5 - shorter.receipt.files[0].seconds) < 0.1, `${short.receipt.files[0].seconds} to ${shorter.receipt.files[0].seconds}`);
});

test("/captions and /reframe return the whole video that was sent", { timeout: 120000 }, async () => {
  const host = newHost();
  const whole = Number(video(moving).nb_read_frames);
  assert.match((await say(host, "/captions", [moving])).line ?? "", /attach an SRT or WebVTT file/, "no words are made up");
  const captioned = done(await say(host, "/captions", [moving, srt]));
  const [file] = captioned.receipt.files;
  assert.deepEqual([file.frames, file.width, file.height, file.captions], [whole, 640, 360, true]);
  const upright = done(await say(host, "/reframe", [moving]));
  assert.deepEqual([upright.receipt.files[0].frames, upright.receipt.files[0].width, upright.receipt.files[0].height], [whole, 202, 360]);
  const square = done(await say(host, "/reframe make it square", [moving]));
  assert.deepEqual([square.receipt.files[0].width, square.receipt.files[0].height], [360, 360]);
});

test("asking for clips renders each ranked moment and says so when there are fewer", { timeout: 120000 }, async () => {
  const host = newHost();
  const job = done(await say(host, "Turn this 20-minute stream into three engaging vertical clips.", [moving]));
  const { cuts } = host.edits.current(host.edits.last("local"));
  assert.ok(cuts.length >= 1 && cuts.length <= 3);
  assert.equal(job.receipt.files.length, cuts.length);
  assert.ok(cuts.every((cut) => cut.reasons.length > 0), "each moment carries its evidence");
  if (cuts.length < 3) assert.match(job.note, new RegExp(`found ${cuts.length} of the 3 clips`));
  for (const entry of job.outputs) assert.deepEqual([video(entry.path).width, video(entry.path).height], [202, 360]);
});

test("the older commands cannot reach this computer's files for a remote sender either", { timeout: 60000 }, async () => {
  const inbox = join(root, "older-inbox"), refusal = /only edit files you send here/;
  mkdirSync(inbox);
  for (const host of [newHost(), newHost(undefined, { inbox })]) {
    for (const [text, attachments] of [[`/edit ${moving}`, []], ["/clip make it 10 seconds", [moving]], [`/captions ${moving}`, []], [`/reframe ${moving} square`, []], ["edit this video", [moving]]]) {
      for (const owner of ["telegram:9:7", "api"]) {
        const result = await say(host, text, attachments, owner);
        assert.equal(result.ok, false, `${owner}: ${text}`);
        assert.match(result.job?.error ?? result.line, refusal, `${owner}: ${text}`);
      }
    }
    const api = await videoApiHandler({ body: { command: "clip", source: moving, instruction: "" }, queue: host.queue });
    assert.equal(api.body.ok, false);
    assert.match(JSON.stringify(api.body), refusal);
    assert.equal(existsSync(host.paths.out), false);
  }
});

test("R-674: a real render that cannot be delivered never becomes the previous edit", { timeout: 120000 }, async () => {
  const home = join(root, "undelivered"), before = digest(moving);
  const full = newHost(home, { copyOutput() { throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); } });
  const lost = await say(full, "Cut 00:02 to 00:06", [moving]);
  assert.equal(lost.ok, false);
  assert.match(lost.job.error, /no space left/);
  const roomy = newHost(home);
  assert.equal((await say(roomy, "make cut 1 one second shorter")).ok, false, "there is no delivered edit to change yet");
  const first = done(await say(roomy, "Cut 00:02 to 00:06", [moving]));
  assert.equal(first.receipt.version, 1);
  const again = newHost(home, { copyOutput() { throw new Error("EIO: the drive went away"); } });
  assert.equal((await say(again, "make cut 1 two seconds shorter")).ok, false);
  const last = newHost(home), shorter = done(await say(last, "make cut 1 one second shorter"));
  assert.equal(shorter.receipt.version, 2);
  assert.equal(video(shorter.output).nb_read_frames, String(Math.round(3 * 30000 / 1001)), "one second off the delivered four, not off the lost two");
  assert.equal(digest(moving), before);
  assert.deepEqual(readdirSync(join(home, "out")).length, 2);
});

test("R-674: a kill during the hand-over is settled on the next start", { timeout: 120000 }, async () => {
  const script = resolve("scripts/ava-video.mjs");
  for (const [moment, status, outputs] of [["copied", "failed", 0], ["recorded", "done", 1]]) {
    const home = join(root, `killed-${moment}`), env = { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_BIN: clipfarm, CLIPFARM_FFMPEG: ffmpeg, CLIPFARM_FFPROBE: ffprobe };
    const code = `
      import { copyFileSync, renameSync } from "node:fs";
      import { createVideoHost } from ${JSON.stringify(pathToFileURL(script).href)};
      import { handleVideoRequest } from ${JSON.stringify(pathToFileURL(resolve("packages/avante-engine-sdk/src/video-edit.js")).href)};
      const host = createVideoHost();
      const die = () => process.kill(process.pid, "SIGKILL");
      if (${JSON.stringify(moment)} === "recorded") host.queue.subscribe((job) => { if (job.status === "running" && job.plan) die(); });
      else { const record = host.edits.record; host.edits.record = (...args) => die() || record(...args); }
      await handleVideoRequest({ text: "Cut 00:02 to 00:05", attachments: [${JSON.stringify(moving)}], owner: "local" }, { queue: host.queue });`;
    const run = (...args) => new Promise((finish) => { let out = ""; const child = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] }); child.stdout.on("data", (chunk) => { out += chunk; }); child.stderr.on("data", (chunk) => { out += chunk; }); child.on("close", (exit) => finish({ exit, out })); });
    assert.notEqual((await run("--input-type=module", "-e", code)).exit, 0, moment);
    assert.equal(JSON.parse(readFileSync(join(home, "jobs.json"), "utf8")).jobs[0].status, "running", "the crash left the list out of date");
    const { out } = await run(script, "status");
    const [job] = JSON.parse(readFileSync(join(home, "jobs.json"), "utf8")).jobs;
    assert.equal(job.status, status, `${moment}: ${out}`);
    const left = existsSync(join(home, "out")) ? readdirSync(join(home, "out")) : [];
    assert.equal(left.length, outputs, `${moment}: ${left}`);
    if (outputs) assert.equal(video(job.output).nb_read_frames, String(Math.round(3 * 30000 / 1001)));
    assert.equal(existsSync(join(home, "edits.json")), outputs === 1);
  }
});

test("R-674: refusals reach the finished file", { timeout: 120000 }, async () => {
  const job = done(await say(newHost(), "Cut 00:07 to 00:10. Landscape only. Do not make a vertical copy. Don't add captions. Do not clean up the audio.", [moving]));
  assert.deepEqual(job.outputs.map(({ name }) => name), ["cut-1-16x9.mp4"]);
  assert.equal(job.receipt.files[0].captions, false);
  assert.equal(job.receipt.files[0].frames, Math.round(10 * 30000 / 1001) - Math.round(7 * 30000 / 1001));
});
