/* R-667: plain-language directions, cut plans and versions. No process runs here. */
import test from "node:test";
import assert from "node:assert/strict";
import {
  cliVideoInvoke, createVideoQueue, desktopVideoLine, handleVideoRequest, parseVideoRequest, telegramVideoUpdate, videoApiHandler,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { isVideoDirection, parseTimecode, readClipCount, readTimeRanges, readUnsupported, readVideoDirection } from "../packages/avante-engine-sdk/src/video-direction.js";
import {
  aspectOf, buildCutPlan, captionScript, captionsOnCut, checkCutPlan, cutPlanRenders, cutSeconds, frameCount, keepSegments, lostWords,
  parseMoments, parseSilences, parseTranscript, pickTeaser, prepareArgs, readBrand, reviseCutPlan, shapeCrop, snapToFrame,
} from "../packages/avante-engine-sdk/src/video-cut-plan.js";
import { diffPlans } from "../packages/avante-engine-sdk/src/edl.js";

const source = (patch = {}) => ({ path: "/v/talk.mp4", name: "talk.mp4", size: 1, sha256: "a".repeat(64), duration: 60, width: 1920, height: 1080, fps: 25, hasAudio: true, videoCodec: "h264", audioCodec: "aac", ...patch });
const plan = (said, extra = {}) => buildCutPlan({ direction: readVideoDirection(said), source: source(extra.source), ...extra, ...(extra.source ? { source: source(extra.source) } : {}) });
const revise = (previous, said, extra) => reviseCutPlan(previous, readVideoDirection(said), extra);
const srt = "1\n00:00:18,500 --> 00:00:21,000\nNobody remembers breakfast\n\n2\n00:00:38,000 --> 00:00:41,500\nBut they remember who made it\n";

const BRIEF = [
  ["Turn this 20-minute stream into three engaging vertical clips.", "clip", true],
  ["Cut 00:18 to 00:42, clean up the audio and add readable captions.", "edit", true],
  ["Make a polished launch teaser; show the plan before exporting.", "draft", true],
  ["Remove dead air, keep every spoken word in order, and make it feel tighter.", "edit", true],
  ["Use this brand kit and make another version of the previous edit.", "edit", false],
  ["Make cut 2 slightly shorter and export that version.", "edit", false],
  ["Create a square and horizontal alternate from the selected cut.", "edit", false],
];

test("all seven requests in the brief are video requests", () => {
  for (const [said, kind, needsFootage] of BRIEF) {
    const request = parseVideoRequest(said, { attachments: needsFootage ? ["/v/talk.mp4"] : [] });
    assert.equal(request?.kind, kind, said);
    assert.equal(request.missingSource, false, said);
  }
  const clips = parseVideoRequest(BRIEF[0][0], { attachments: ["/v/talk.mp4"] });
  assert.equal(clips.direction.clips, 3, "three clips, not twenty");
  assert.deepEqual(clips.direction.aspects, ["9:16"]);
  const cut = parseVideoRequest(BRIEF[1][0], { attachments: ["/v/talk.mp4"] });
  assert.deepEqual(cut.direction.ranges.map(({ start, end }) => [start, end]), [[18, 42]]);
  assert.equal(cut.direction.audioCleanup, true);
  assert.equal(cut.direction.captions, true);
  assert.deepEqual(parseVideoRequest(BRIEF[6][0]).direction.aspects, ["1:1", "16:9"]);
});

test("a request that needs a video still asks for one", () => {
  for (const [said, , needsFootage] of BRIEF.filter(([text]) => !/teaser/.test(text))) {
    if (needsFootage) assert.equal(parseVideoRequest(said)?.missingSource, true, said);
  }
});

test("ordinary talk is left alone", () => {
  for (const said of [
    "how do I cut 00:18 to 00:42 in Premiere?", "make the essay shorter", "meeting 10:00 to 11:00 tomorrow", "cut the budget 10:30 to 11:30",
    "Create the final version of the report", "make a launch teaser for the newsletter", "what is the previous edit?", "clean up the audio code", "remove the pauses between slides",
  ]) assert.equal(parseVideoRequest(said), null, said);
  assert.equal(isVideoDirection("make it square", { hasFootage: false }), false);
  assert.equal(parseVideoRequest("make cut 2 of the pie chart red"), null);
  assert.equal(parseVideoRequest("add captions to this figure in 0:10", { attachments: ["figure.docx"] })?.direction, undefined);
});

test("times are read exactly and never invented", () => {
  assert.equal(parseTimecode("1:02:03.5"), 3723.5);
  assert.equal(parseTimecode("90:00"), 5400);
  assert.equal(parseTimecode("0:75"), null);
  assert.deepEqual(readTimeRanges("cut 0:05-0:10 and 0:20–0:25").map(({ start, end }) => [start, end]), [[5, 10], [20, 25]]);
  assert.deepEqual(readTimeRanges("keep 5 to 9.5 seconds").map(({ start, end }) => [start, end]), [[5, 9.5]]);
  assert.equal(readTimeRanges("cut out 0:10 to 0:20")[0].remove, true);
  assert.deepEqual(readTimeRanges("make it 30 to 45 seconds"), [], "a length is not a cut");
  assert.equal(readClipCount("a 30 second clip"), null);
  assert.equal(readClipCount("make 3 clips vertical"), 3);
});

test("a named cut is that cut, on frame boundaries, in the shape it was filmed", () => {
  const made = plan("cut 00:18 to 00:42");
  assert.deepEqual(made.cuts.map(({ start, end }) => [start, end]), [[18, 42]]);
  assert.deepEqual(made.outputs, ["16:9"]);
  const [render] = cutPlanRenders(made);
  assert.equal(render.frames, 600);
  assert.equal(render.deliver, "clipfarm");
  assert.equal(render.prepare, false, "a plain cut is encoded once");
  assert.throws(() => plan("cut 0:50 to 1:20"), /outside the video, which is 01:00 long/);
  assert.throws(() => plan("cut 0:30 to 0:10"), /ends before it starts/);
  assert.throws(() => plan("cut 0:75 to 1:20"), /not a time I can read/);
});

test("frame snapping never loses or gains a frame at any common rate", () => {
  let seed = 667;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const fps of [24000 / 1001, 24, 25, 30000 / 1001, 30, 50, 60000 / 1001, 60]) {
    for (let round = 0; round < 400; round += 1) {
      const start = snapToFrame(random() * 3000, fps), end = snapToFrame(start + 1 + random() * 50, fps);
      // The frames FFmpeg keeps: pts at or after the start, before the end.
      const first = Math.ceil(start * fps - 1e-6), last = Math.ceil(end * fps - 1e-6);
      assert.equal(last - first, frameCount(start, end, fps), `${fps} ${start} ${end}`);
      assert.ok(first / fps - start < 0.0011, "the first kept frame is the one that was asked for");
    }
  }
});

test("joining and removing keep the order they were asked for", () => {
  const joined = plan("cut 0:05-0:08 and 0:20-0:25 and join them");
  assert.equal(joined.cuts.length, 1);
  assert.deepEqual(joined.cuts[0].segments, [[5, 8], [20, 25]]);
  assert.equal(cutSeconds(joined.cuts[0]), 8);
  const removed = plan("cut out 0:10 to 0:20");
  assert.deepEqual(removed.cuts[0].segments, [[0, 10], [20, 60]]);
  assert.throws(() => plan("cut out 0:00 to 1:00"), /removes the whole video/);
});

test("captions need real words", () => {
  assert.throws(() => plan("cut 00:18 to 00:42 with captions"), /attach an SRT or WebVTT file/);
  const made = plan("cut 00:18 to 00:42 with captions", { transcript: parseTranscript(srt), transcriptNote: "transcript talk.srt" });
  const lines = captionsOnCut(made, made.cuts[0]);
  assert.deepEqual(lines.map(({ start, end, text }) => [start, end, text]), [[0.5, 3, "Nobody remembers breakfast"], [20, 23.5, "But they remember who made it"]]);
  assert.throws(() => parseTranscript("hello there"), /no timed lines/);
  assert.throws(() => parseTranscript("1\n00:00:05,000 --> 00:00:04,000\nBackwards\n"), /no valid time/);
  assert.equal(parseTranscript("WEBVTT\n\n00:01.000 --> 00:02.000 align:start\n<v Ann>Hi {\\an8}there\n").cues[0].text, "Hi there");
});

test("every caption row fits between the safe margins, whatever is said", () => {
  let seed = 41;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 300; round += 1) {
    const words = Array.from({ length: 1 + Math.floor(random() * 24) }, () => "abcdefghijklmnopqrstuvwxyz".slice(0, 1 + Math.floor(random() * 26)));
    for (const [width, height, aspect, room] of [[606, 1080, "9:16", 0.78], [720, 720, "1:1", 0.86], [1920, 1080, "16:9", 0.8]]) {
      const script = captionScript([{ start: 0, end: 4, text: words.join(" ") }], { width, height, aspect });
      const rows = script.text.split("\n").filter((line) => line.startsWith("Dialogue")).map((line) => line.split(",,").at(-1).split("\\N"));
      assert.ok(rows.every((page) => page.length <= 2), "at most two rows at once");
      for (const row of rows.flat()) assert.ok(row.length * script.size * 0.6 <= width * room + 1, `${aspect}: ${row}`);
      assert.equal(rows.flat().join(" "), words.join(" "), "no word is dropped");
    }
  }
});

test("transcript text cannot inject caption commands", () => {
  const { text } = captionScript([{ start: 0, end: 2, text: "{\\pos(0,0)}hi \\N there" }], { width: 720, height: 720, aspect: "1:1" });
  const said = text.split("\n").find((line) => line.startsWith("Dialogue"));
  assert.doesNotMatch(said, /\{|\}/);
  assert.match(said, /\\\\pos/);
});

test("closing pauses keeps every transcript word whole and in order", () => {
  assert.deepEqual(parseSilences("silence_start: 4\nsilence_end: 6.5 | silence_duration: 2.5\nsilence_start: 18", 20), [[4, 6.5], [18, 20]]);
  let seed = 9;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 300; round += 1) {
    const words = [];
    for (let at = random() * 2; at < 28; at += 0.05 + random() * 2) { const end = at + 0.1 + random() * 0.6; words.push({ text: `w${words.length}`, start: at, end }); at = end; }
    // Wrong on purpose: the level detector calls some speech silent.
    const silences = Array.from({ length: 6 }, () => { const a = random() * 28; return [a, a + random() * 3]; });
    const segments = keepSegments({ start: 0, end: 30, silences, words, fps: 30000 / 1001 });
    assert.ok(segments.every(([a, b], index) => b > a && (index === 0 || a >= segments[index - 1][1])), "in order, no overlap");
    assert.deepEqual(lostWords({ start: 0, end: 30, segments }, words.filter((word) => word.end <= 30)), []);
  }
  const quiet = plan("remove dead air", { silences: [[0, 5], [20, 30], [55, 60]] });
  assert.deepEqual(quiet.cuts[0].segments, [[4.88, 20.12], [29.88, 55.12]]);
  assert.equal(quiet.speechLock, "sound level only");
  assert.throws(() => plan("remove dead air", { silences: [], source: { hasAudio: false } }), /no sound/);
});

test("a teaser takes one measured moment from each part and never half a line", () => {
  const moments = parseMoments("[scdet @ 1] lavfi.scd.score: 30.1, lavfi.scd.time: 22.4\n[blackdetect @ 2] black_start:0 black_end:6 black_duration:6\nframe:0    pts:0       pts_time:0\nlavfi.astats.Overall.RMS_level=-inf\nframe:1    pts:4000    pts_time:0.5\nlavfi.astats.Overall.RMS_level=-20.5\n");
  assert.deepEqual(moments, { changes: [22.4], black: [[0, 6]], levels: [[0, -120], [0.5, -20.5]] });
  let seed = 23;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 200; round += 1) {
    const duration = 20 + random() * 400, cues = [];
    for (let at = random() * 4; at < duration - 4;) { const end = at + 0.6 + random() * 3; cues.push({ start: at, end, text: "a line" }); at = end + random() * 4; }
    const found = { changes: Array.from({ length: 12 }, () => random() * duration).sort((a, b) => a - b), black: [[0, 2]], levels: Array.from({ length: Math.floor(duration * 2) }, (_, index) => [index / 2, -60 + random() * 50]) };
    const ask = { source: { duration, fps: 25 }, moments: found, cues, seconds: 15 }, beats = pickTeaser(ask);
    assert.deepEqual(pickTeaser(ask), beats, "the same video gives the same teaser");
    beats.forEach((beat, index) => {
      assert.ok(beat.end <= duration && beat.start >= (beats[index - 1]?.end ?? 0) && beat.reasons.length, "in order, no overlap, explained");
      assert.ok(beat.start >= 1.9, "not the black opening");
      for (const cue of cues) assert.ok(cue.end <= beat.start + 0.01 || cue.start >= beat.end - 0.01 || (cue.start >= beat.start - 0.01 && cue.end <= beat.end + 0.01), "no line is cut in half");
    });
    assert.ok(beats.reduce((sum, beat) => sum + beat.end - beat.start, 0) <= 15 * 1.6);
  }
  assert.throws(() => pickTeaser({ source: { duration: 5, fps: 25 }, moments }), /too short to pick a teaser from/);
  assert.throws(() => pickTeaser({ source: { duration: 90, fps: 25 }, moments, seconds: 90 }), /4 to 60 seconds/);
});

test("what cannot be done yet is named, and only when it was asked for", () => {
  assert.deepEqual(readUnsupported("make a teaser with music, crossfades and our logo"), ["music", "transitions", "a logo"]);
  assert.deepEqual(readUnsupported("cut 0:05 to 0:09 without music, no transitions, don't add a logo"), []);
  assert.deepEqual(BRIEF.flatMap(([said]) => readUnsupported(said)), []);
});

test("a follow-up changes one cut and nothing else", () => {
  const first = plan("cut 0:05-0:15 and 0:20-0:30");
  const before = JSON.stringify(first);
  const out = revise(first, "Make cut 2 slightly shorter and export that version.");
  assert.deepEqual(out.plan.cuts.map(({ start, end }) => [start, end]), [[5, 15], [20, 29]]);
  assert.deepEqual(out.render, ["cut-2"]);
  assert.equal(JSON.stringify(first), before, "the earlier version is untouched");
  assert.deepEqual(diffPlans(first, out.plan).lines, ["cut 2: 00:20.0-00:30.0 -> 00:20.0-00:29.0"]);
  assert.throws(() => revise(first, "make cut 3 shorter"), /there is no cut 3: the last edit has 2 cuts/);
  assert.throws(() => revise(first, "make it shorter and export the last edit"), /which cut\? 1 is 00:05.0-00:15.0, 2 is/);
  assert.deepEqual(revise(first, "make cut 1 longer by 3 seconds").plan.cuts[0].end, 18);
  assert.deepEqual(revise(first, "start cut 2 1 second earlier").plan.cuts[1].start, 19);
  assert.deepEqual(revise(out.plan, "Create a square and horizontal alternate from the selected cut.", { selected: "cut-2" }).render, ["cut-2"]);
});

test("a shorter cut does not stop in the middle of a line", () => {
  const first = plan("cut 0:10 to 0:40 with captions", { transcript: parseTranscript(srt) });
  const { cuts: [cut] } = revise(first, "make cut 1 1 second shorter").plan;
  assert.equal(cut.end, 38, "39 s falls inside the second line, so it ends before that line starts");
});

test("shapes match the vendored crop and a brand kit is checked", () => {
  assert.deepEqual(shapeCrop(1920, 1080, "9:16"), { x: 656, y: 0, width: 606, height: 1080 });
  assert.equal(aspectOf(1920, 1080), "16:9");
  assert.equal(aspectOf(1440, 1080), "source");
  assert.equal(cutPlanRenders(plan("cut 0:05 to 0:20", { source: { width: 1440 } }))[0].deliver, "ffmpeg", "an unusual shape is kept whole");
  const first = plan("cut 0:05 to 0:20");
  assert.throws(() => revise(first, "use this brand kit on the previous edit"), /attach the brand kit/);
  const branded = revise(first, "use this brand kit on the previous edit", { brand: { name: "Shy", highlight: "#33ffaa", aspect: "square11", loudness_lufs: -16 } }).plan;
  assert.deepEqual(branded.outputs, ["1:1"]);
  assert.equal(cutPlanRenders(branded)[0].loudness, -16);
  assert.throws(() => readBrand({ text: "red" }), /must look like #FFAA00/);
  assert.throws(() => readBrand({ font: "Arial,20\n{\\pos}" }), /plain font name/);
});

test("lengths outside Clipfarm's window are delivered, not trimmed", () => {
  const long = cutPlanRenders(plan("cut out 0:10 to 0:20", { source: { duration: 300 } }))[0];
  assert.equal(long.deliver, "ffmpeg");
  assert.equal(long.seconds, 290);
  const args = prepareArgs(long, { input: "in.mp4", output: "out.mp4", final: true });
  assert.ok(args.includes("+faststart"));
  assert.equal(args.filter((arg) => arg === "-i").length, 2);
  assert.throws(() => checkCutPlan({ ...plan("cut 0:05 to 0:20"), outputs: ["4:5"] }), /shapes can be/);
});

/* ---------- the shared contract ---------- */

function fixture() {
  const seen = [];
  const queue = createVideoQueue({
    now: () => 1, prepareRequest: (request) => { seen.push(request); if (/nope/.test(request.source)) throw new Error("I can't find the video nope.mp4"); return request; },
    runner: async (job) => ({ ok: true, outputs: [{ tempPath: "x", name: "cut-1.mp4" }], receipt: { files: [{ name: "cut-1.mp4", frames: 600 }] }, note: `ran ${job.request.direction?.said ?? "plan"}` }),
  });
  return { queue, seen };
}

test("every entry point hands over the same direction", async () => {
  const said = "Cut 00:18 to 00:42, clean up the audio and add readable captions.";
  const { queue, seen } = fixture();
  await telegramVideoUpdate({ update: { message: { caption: said, from: { id: 7 }, chat: { id: 9 }, video: { file_name: "talk.mp4" } } }, queue });
  await desktopVideoLine({ line: said, attachments: ["talk.mp4"], queue });
  await cliVideoInvoke({ argv: ["--text", said, "--attach", "talk.mp4"], queue });
  const api = await videoApiHandler({ body: { text: said, attachments: ["talk.mp4"], owner: "someone-else" }, owner: "user-1", queue });
  assert.equal(seen.length, 4);
  for (const request of seen) assert.deepEqual(request.direction, seen[0].direction);
  assert.deepEqual(seen.map((request) => request.owner), ["telegram:9:7", "local", "local", "user-1"], "a body cannot name its own owner");
  await videoApiHandler({ body: { text: said, attachments: ["talk.mp4"] }, queue });
  assert.equal(seen.at(-1).owner, "api", "a caller nobody signed in is not the person at this computer");
  assert.equal(api.body.job.receipt.files[0].frames, 600);
});

test("the slash commands read exact times too, and sidecar files are not the video", () => {
  const request = parseVideoRequest("/captions talk.mp4 0:05 to 0:20", { attachments: ["words.srt"] });
  assert.equal(request.source, "talk.mp4");
  assert.equal(request.direction.captions, true);
  assert.deepEqual(request.sidecars, ["words.srt"]);
  assert.equal(parseVideoRequest("/edit /tmp/a.mp4 make it 30 seconds").direction, undefined, "the highlight path is unchanged");
  assert.deepEqual(parseVideoRequest("cut talk.mp4 0:05 to 0:09 with captions from /home/me/words.srt").sidecars, ["/home/me/words.srt"]);
  assert.deepEqual(parseVideoRequest({ text: "cut talk.mp4 0:05 to 0:09 with captions from /home/me/words.srt", owner: "telegram:9:7" }).sidecars, [], "a remote sender cannot point at local files");
  assert.equal(parseVideoRequest("cut 0:05 to 0:09 with captions", { attachments: ["words.srt"] }).missingSource, true);
});

test("a refused direction makes no job and says why", async () => {
  const { queue } = fixture();
  const result = await handleVideoRequest({ text: "cut 0:05 to 0:09", attachments: ["nope.mp4"] }, { queue });
  assert.equal(result.ok, false);
  assert.equal(result.job, null);
  assert.match(result.line, /can't find the video/);
  assert.equal(queue.list().length, 0);
  assert.equal((await videoApiHandler({ body: { text: "cut 0:05 to 0:09", attachments: ["nope.mp4"] }, queue })).status, 400);
});

test("draft wording for exact cuts plans without touching the queue", async () => {
  const { queue, seen } = fixture();
  const asked = [];
  for (const text of ["cut 0:05 to 0:09, plan only", "Make cut 2 slightly shorter, don't export yet", "/edit talk.mp4 0:05 to 0:09 without rendering"]) {
    const result = await handleVideoRequest({ text, attachments: ["talk.mp4"] }, { queue, propose: async (request) => { asked.push(request); return { plan: { cuts: [] }, lines: ["cut 1"] }; } });
    assert.equal(result.kind, "draft", text);
    assert.deepEqual(result.proposal.lines, ["cut 1"]);
    assert.equal(result.queueEntries, 0);
  }
  assert.equal(asked.length, 3);
  assert.equal(seen.length + queue.list().length, 0);
});
