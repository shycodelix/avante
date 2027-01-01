/* R-674. The three gaps independent review found in the exact editor (R-667):
   drafts that still launched media tools, undelivered edits that became the
   basis of the next one, and refusals read as requests. The media tools here
   are inert and counted; real renders are in test-video-cuts-native.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVideoQueue, handleVideoRequest, parseVideoRequest } from "../packages/avante-engine-sdk/src/video-edit.js";
import * as embedded from "../packages/avante-embedded/src/video-edit.js";
import { readVideoDirection } from "../packages/avante-engine-sdk/src/video-direction.js";
import { buildCutPlan, checkCutPlan, cutPlanRenders, prepareArgs, reviseCutPlan } from "../packages/avante-engine-sdk/src/video-cut-plan.js";
import { createEditStore } from "./lib/video-cut-runner.mjs";
import { createDelivery } from "./lib/video-delivery.mjs";
import { closeInterrupted } from "./lib/video-worker.mjs";
import { createVideoHost, loadJobs, recoverVideoHome } from "./ava-video.mjs";

const root = realpathSync(mkdtempSync(join(tmpdir(), "video-corrections-")));
test.after(() => rmSync(root, { recursive: true, force: true }));
const source = { path: "/video.mp4", name: "video.mp4", sha256: "a".repeat(64), size: 1, duration: 75, width: 1920, height: 1080, fps: 30, hasAudio: true };
const planFor = (text) => buildCutPlan({ direction: readVideoDirection(text), source });
const both = [["sdk", parseVideoRequest], ["embedded", embedded.parseVideoRequest]];
const ask = (parse, text) => parse({ text, attachments: ["C:/footage/a.mp4"] });

/* ---------- A. strict drafts ---------- */

const STRICT = [
  "Cut 00:18 to 00:42, do not process yet.", "Make a launch teaser, do not process yet.", "Remove dead air, do not process yet.",
  "Cut 00:18 to 00:42 but don't start yet", "Cut 00:18 to 00:42, hold off for now", "Cut 00:18 to 00:42, no processing",
  "Cut 00:18 to 00:42, don’t run anything yet", "Show me the plan first for 00:18 to 00:42 and do not analyse the video yet", "Make three clips, do not process yet",
];

test("a strict draft never reaches a planner, a tool or a queue, and says what is unchecked", async () => {
  for (const [name, handle] of [["sdk", handleVideoRequest], ["embedded", embedded.handleVideoRequest]]) for (const text of STRICT) {
    let looked = 0;
    const queue = { enqueue() { throw new Error("queued"); } };
    const result = await handle({ text, attachments: ["C:/footage/a.mp4"] }, { queue, propose: async () => { looked += 1; return { plan: {}, lines: [] }; } });
    assert.equal(result.kind, "draft", `${name}: ${text}`);
    assert.equal(result.strict, true, text);
    assert.equal(looked, 0, `${name} looked at the footage for: ${text}`);
    assert.ok(result.outline.lines.length > 0 && result.outline.unchecked.length > 0, text);
  }
});

test("the host itself refuses to look for a strict draft, and writes nothing", async () => {
  const home = join(root, "strict"), footage = join(root, "a.mp4");
  writeFileSync(footage, "not really a video");
  // A tool that cannot exist: any attempt to launch it would be reported.
  const host = createVideoHost({ home, clipfarm: join(root, "none"), ffmpeg: join(root, "none"), ffprobe: join(root, "none") });
  for (const text of STRICT) {
    const result = await handleVideoRequest({ text, attachments: [footage] }, { queue: host.queue, propose: host.propose });
    assert.equal(result.proposalNote, undefined, text);
    await assert.rejects(host.propose(result.request), /without looking/, text);
  }
  assert.equal(existsSync(home), false);
});

test("a strict outline keeps the exact words and never invents a source fact", async () => {
  const { outline } = await handleVideoRequest({ text: "Cut 00:18 to 00:42, square, clean the audio, do not process yet.", attachments: ["C:/footage/a.mp4"] }, {});
  assert.match(outline.lines.join("\n"), /00:18\.0.*00:42\.0/);
  assert.match(outline.lines.join("\n"), /1:1/);
  assert.match(outline.unchecked.join("\n"), /length/);
  const backwards = await handleVideoRequest({ text: "Cut 00:42 to 00:18, do not process yet.", attachments: ["C:/footage/a.mp4"] }, {});
  assert.match(backwards.outline.lines.join("\n"), /ends before it starts/);
});

test("wording that asks to see the plan may still look at the footage", async () => {
  for (const text of ["Cut 00:18 to 00:42; show the plan before exporting", "Remove dead air, plan only", "Cut 00:18 to 00:42, do not render", "Make a teaser, read-only"]) {
    let looked = 0;
    const result = await handleVideoRequest({ text, attachments: ["C:/footage/a.mp4"] }, { propose: async () => { looked += 1; return { plan: {}, lines: [] }; } });
    assert.equal(result.kind, "draft", text);
    assert.equal(looked, 1, text);
  }
  assert.notEqual(parseVideoRequest({ text: "Cut 00:18 to 00:42 and start on the beat", attachments: ["C:/footage/a.mp4"] }).draft, true);
});

/* ---------- C. refusals ---------- */

test("a refused shape is not made", () => {
  for (const [text, outputs] of [
    ["Cut 00:18 to 00:42. Landscape only. Do not make a vertical copy.", ["16:9"]], ["Cut 00:18 to 00:42, horizontal instead of vertical", ["16:9"]],
    ["Cut 00:18 to 00:42, not vertical, make it square", ["1:1"]], ["Cut 00:18 to 00:42. No square version, just vertical", ["9:16"]],
    ["Cut 00:18 to 00:42. Don’t crop it to portrait", ["16:9"]],
    // Positive controls.
    ["Cut 00:18 to 00:42 in vertical and landscape", ["9:16", "16:9"]], ["Cut 00:18 to 00:42, not only vertical but also square", ["9:16", "1:1"]], ["Cut 00:18 to 00:42 without captions in vertical", ["9:16"]],
  ]) {
    const plan = planFor(text), renders = cutPlanRenders(plan);
    assert.deepEqual(plan.outputs, outputs, text);
    assert.deepEqual([plan.cuts[0].start, plan.cuts[0].end], [18, 42], text);
    assert.deepEqual(renders.map(({ aspect, frames }) => [aspect, frames]), outputs.map((aspect) => [aspect, 720]), text);
  }
});

test("declined captions need no transcript", () => {
  for (const text of ["Don't add captions.", "Don’t add any captions", "No captions", "Captions aren't needed", "I don't want subtitles", "Never add music or captions", "Without the captions please", "Vertical, no captions, clean audio"]) {
    const plan = planFor(`Cut 00:18 to 00:42. ${text}`);
    assert.equal(readVideoDirection(text).captions, false, text);
    assert.deepEqual(cutPlanRenders(plan)[0].lines, [], text);
  }
  for (const text of ["add captions", "Don't forget the captions", "no music but add captions", "Do not lose any words and add captions", "without music, with captions"]) assert.equal(readVideoDirection(text).captions, true, text);
  assert.throws(() => planFor("Cut 00:18 to 00:42 and add captions"), /captions need the words/);
});

test("a refused clean-up adds no filter, and a wanted one still does", () => {
  const filters = (text) => prepareArgs({ ...cutPlanRenders(planFor(`Cut 00:18 to 00:42. ${text}`))[0] }, { input: "in", output: "out" }).join(" ");
  for (const text of ["Keep the original audio, no noise reduction.", "Do not clean up the audio.", "Leave the audio unchanged", "Don't remove the background noise", "Without any denoise", "Don't normalize the loudness"]) {
    assert.equal(readVideoDirection(text).audioCleanup, false, text);
    assert.doesNotMatch(filters(text), /afftdn|highpass/, text);
  }
  for (const text of ["Clean up the audio", "clean the sound", "remove the noise", "no background noise please", "reduce the hiss"]) assert.match(filters(text), /afftdn/, text);
  assert.match(readVideoDirection("Don't normalize the loudness").unsupported.join(), /loudness/, "levelling still happens, so the answer has to say so");
});

test("other refusals are not read as requests either", () => {
  assert.equal(readVideoDirection("Cut 00:18 to 00:42 but don't remove the pauses").tighten, false);
  assert.equal(readVideoDirection("Remove dead air").tighten, true);
  assert.equal(readVideoDirection("Cut 00:18 to 00:42, this is not a teaser").teaser, null);
});

test("a contradiction asks one question and queues nothing", async () => {
  for (const [name, parse] of both) for (const [text, question] of [
    ["Cut 00:18 to 00:42, add captions but no captions", /captions/], ["Cut 00:18 to 00:42 in vertical. Do not make a vertical copy.", /9:16/],
    ["Cut 00:18 to 00:42, clean up the audio, do not clean up the audio", /sound/], ["Cut the best clip, add captions, no captions", /captions/], ["Make it square and don't cut 00:18 to 00:42", /00:18/],
  ]) {
    const request = ask(parse, text);
    assert.match(request?.clarify ?? "", question, `${name}: ${text}`);
    assert.equal(request.clarify.match(/\?/g).length, 1, text);
    const result = await handleVideoRequest({ text, attachments: ["C:/footage/a.mp4"] }, { queue: { enqueue() { throw new Error("queued"); } } });
    assert.equal(result.ok, false);
    assert.equal(result.line, request.clarify);
  }
});

test("the highlight path honours the same refusals", () => {
  for (const [name, parse] of both) {
    const args = (text) => ask(parse, `/edit ${text}`).args;
    assert.equal(args("best moment, don't add captions").captions, false, name);
    assert.equal(args("best moment, don't add captions").captionsOff, true, name);
    assert.equal(args("best moment, vertical, not landscape").aspect, "9:16", name);
    assert.equal(args("best moment, do not clean up the audio").audioCleanup, false, name);
    assert.equal(args("best moment, landscape with captions, clean audio").aspect, "16:9", name);
    assert.equal(args("best moment, landscape with captions, clean audio").captions, true, name);
  }
});

test("refusing something an earlier version had takes it away", () => {
  const first = planFor("Cut 00:18 to 00:42 in vertical and landscape and clean up the audio");
  const next = reviseCutPlan(first, readVideoDirection("make another version of the previous edit without the vertical one and don't clean the audio"));
  assert.deepEqual(next.plan.outputs, ["16:9"]);
  assert.equal(next.plan.audio.cleanup, false);
  assert.throws(() => reviseCutPlan(next.plan, readVideoDirection("export the previous edit, not landscape")), /which shape/);
});

test("Clipfarm's own wording rules never see a refusal they would misread", async () => {
  const { planVideoJob } = await import("../packages/avante-engine-sdk/src/video-edit.js");
  const refine = (text) => planVideoJob(ask(parseVideoRequest, `/edit ${text}`)).steps.find((step) => step.stage === "refine")?.argv.at(-1) ?? "";
  assert.doesNotMatch(refine("best moment, don't add captions"), /add caption/);
  assert.match(refine("best moment, don't add captions"), /captions off/);
  assert.doesNotMatch(refine("best moment, vertical, not landscape"), /landscape/);
  assert.match(refine("best moment, vertical, not landscape"), /vertical/);
  assert.equal(refine("best moment, no captions"), "best moment, no captions", "wording it already understands is unchanged");
});

test("ordinary wording near a refusal keeps its meaning", () => {
  for (const [text, aspects, captions, cleanup] of [
    ["No captions and vertical", ["9:16"], false, false], ["no captions and clean the audio", [], false, true], ["Don't add music and clean up the audio", [], null, true],
    ["Remove the intro and add captions", [], true, false], ["Don't make the captions too big", [], true, false], ["don't let the captions cover faces", [], true, false],
    ["Do not crop my face, vertical please", ["9:16"], null, false], ["Don't cut mid-sentence in this vertical video", ["9:16"], null, false],
    ["I do not want a square one, I want landscape", ["16:9"], null, false], ["no black bars, vertical", ["9:16"], null, false],
    ["Please don't add any subtitles or music, keep it wide", ["16:9"], false, false], ["don't add captions to the vertical version", ["9:16"], false, false],
    ["Don't make it vertical or square, landscape instead", ["16:9"], null, false], ["no more than 30 seconds, vertical", ["9:16"], null, false],
  ]) {
    const read = readVideoDirection(`Cut 00:18 to 00:42. ${text}`);
    assert.deepEqual([read.aspects, read.captions, read.audioCleanup, read.clarify], [aspects, captions, cleanup, ""], text);
  }
  for (const text of ["and don't start on the logo", "don't open with the intro", "do not run over 30 seconds", "don't touch the audio", "hold on the last frame", "never start with silence"]) {
    assert.notEqual(parseVideoRequest({ text: `Cut 00:18 to 00:42, ${text}`, attachments: ["C:/footage/a.mp4"] }).draft, true, text);
  }
});

/* Found by an independent reviewer who set out to break the reader. */
test("a remark about how something looks is not a refusal of it", () => {
  const d = readVideoDirection;
  const check = (text, want) => {
    const read = d(`Cut 00:18 to 00:42. ${text}`), got = { a: read.aspects.join(), c: read.captions, n: read.audioCleanup, q: Boolean(read.clarify) };
    for (const [key, value] of Object.entries({ q: false, ...want })) assert.equal(got[key], value, `${text}: ${JSON.stringify(got)}`);
  };
  for (const s of ["Don't use emojis in captions","Don't use yellow for the captions","Don't show the captions until he speaks","Don't put the captions at the top","Don't change the captions","Avoid cutting off the captions","Remove the ums from the captions","Don't make the captions too big","don't let the captions cover faces","Don't forget the captions","no music but add captions","without music, with captions","Don't miss the captions","Don't take the captions out","Remove the intro and add captions","Don't use big captions","Do not lose any words and add captions","There are no captions on it, add some captions","captions, no music"]) check(s, { c: true });
  for (const s of ["No need for captions","Leave the captions out","Take the captions out","I don't think we need captions","captions aren't really needed","captions disabled","Stop adding captions","Captions? No.","Don't add captions","don't add any captions","no captions","without captions","captions off","captions: none","Never add music or captions","Don't add music, titles or captions","I don't want subtitles","skip the captions","turn off the captions","turn the captions off","don't add captions in this one","remove the captions","no subtitles please","without adding captions","I do not need captions","please don't put captions on it","Do not burn in captions","hide the captions"]) check(s, { c: false });
  check("don't add captions to the vertical version", { c: false, a: "9:16" });
  for (const [s, a] of [["Remove black bars from the vertical version","9:16"],["Don't change the vertical crop","9:16"],["I want to drop this on TikTok","9:16"],["No need for a vertical version, just landscape","16:9"],["Neither vertical nor square, landscape","16:9"],["Forget the vertical version, landscape only","16:9"],["Don't put it in portrait",""],["It's not vertical yet, make it vertical","9:16"],["Do not make a vertical copy, landscape only","16:9"],["Landscape only. Do not make a vertical copy.","16:9"],["Horizontal instead of vertical","16:9"],["not vertical, make it square","1:1"],["not only vertical but also square","9:16,1:1"],["Don't crop it to portrait",""],["Never crop it square",""],["I do not want a square one, I want landscape","16:9"],["Portrait not landscape","9:16"],["Don't make it vertical or square, landscape instead","16:9"],["no captions, vertical","9:16"],["No captions and vertical","9:16"],["vertical, no black bars","9:16"],["Don't cut mid-sentence in this vertical video","9:16"],["Do not crop my face, vertical please","9:16"],["both vertical and square","9:16,1:1"],["no more than 30 seconds, vertical","9:16"],["don't convert the video to vertical",""],["everything except vertical",""],["skip the vertical one, square is enough","1:1"],["remove dead air in vertical","9:16"],["don't stretch the vertical version","9:16"]]) check(s, { a });
  for (const s of ["No need for noise reduction","audio cleanup disabled","Keep the original audio, no noise reduction","Do not clean up the audio","Leave the audio unchanged","don't remove the background noise","without any denoise","don't normalize the loudness","the hum of the crowd is great","don't touch the noise","keep the background noise","skip the noise reduction","don't denoise it"]) check(s, { n: false });
  for (const s of ["Clean the audio but keep the crowd noise","I don't want any background noise","no background noise","without hiss","don't leave any hum","remove the noise","reduce the hiss","clean up the audio","No captions and clean the audio","noise-free audio","crisp noise free","too noisy, fix the noise","Don't add music and clean up the audio","denoise it","normalize the audio","get rid of the background noise"]) check(s, { n: true });
  for (const s of ["add captions but no captions","in vertical. Do not make a vertical copy","clean up the audio, do not clean up the audio","Don't add wobbly karaoke captions"]) check(s, { q: true });
  const part = d("Cut 00:10 to 01:00 but don't include 00:18 to 00:42");
  assert.deepEqual([part.clarify, part.ranges[1].remove], ["", true]);
});

test("only waiting for the person makes a draft, and only a strict one keeps its hands off", () => {
  const run = (s) => { const r = parseVideoRequest({ text: s, attachments: ["C:/x/a.mp4"] }); return r?.strict ? "strict" : r?.draft ? "draft" : "run"; };
  for (const [w, list] of Object.entries({ strict: ["don't start processing yet","don't start rendering yet","don't start cutting yet","don't start editing yet","do not begin processing","don't make it yet","don't cut it yet","don't edit it yet","don't queue it yet","don't proceed yet","don't go ahead yet","please don't actually start yet","without processing it","ask me before you start","do not process yet","but don't start yet","hold off for now","no processing","don’t run anything yet","do nothing yet, nothing yet","not yet","hold on","don't do anything yet","don't begin until I say so","hold off on rendering","don't touch the video yet"], draft: ["let me approve it first","show me the plan first","do not render","plan only","wait for my approval","don't export yet","check with me first"], run: ["don't start before he speaks","don't start until the beat drops","hold off on the music","hold on a second at the end","don't transcribe the audio","don't touch this","cut where he says \"don't start yet\"","and don't start on the logo","don't open with the intro","do not run over 30 seconds","don't touch the audio","hold on the last frame","never start with silence","don't add captions","don't cut mid-sentence","end before he starts talking"] })) for (const s of list) { const got = run(`Cut 00:18 to 00:42, ${s}`); assert.equal(got, w, s); }
});

/* The same reviewer's later lists, from measurements made before any fix: sentence | shapes | captions | clean the sound | what happens. */
const SAID = `captions would be great but keep them small|-|t|f|run
i don't mind captions, add them|-|t|f|run
subs please, nothing fancy|-|t|f|run
big bold captions, no emojis, vertical|9:16|t|f|run
vertical for tiktok, subtitles at the bottom, not centre|9:16|t|f|run
square for the feed and don't you dare crop her head off|1:1|n|f|run
could you make it square, I don't need sound cleanup|1:1|n|f|run
no subtitles on this one mate|-|f|f|run
don't want subs or captions|-|f|f|run
i dont want captions|-|f|f|run
dont add captions|-|f|f|run
dont make it vertical|-|n|f|run
pls no captions thx|-|f|f|run
captions? nah|-|f|f|run
captions: nope|-|f|f|run
captions not required|-|f|f|run
please keep captions off this one|-|f|f|run
this one doesn't need captions|-|f|f|run
it doesn't need captions|-|f|f|run
the video doesn't need subtitles, it's all music|-|f|f|run
the client doesn't want captions|-|f|f|run
the client does not want a vertical version|-|n|f|run
she hates subtitles so leave them off|-|f|f|run
we already have subtitles so don't add any|-|f|f|run
make it without subtitles|-|f|f|run
export clean, no captions, no titles, no music|-|f|f|run
just the raw clip, no captions or anything|-|f|f|run
nothing extra, no captions, no crop|-|f|f|run
no captions at all please|-|f|f|run
absolutely no captions|-|f|f|run
never ever add captions|-|f|f|run
under no circumstances add captions|-|f|f|run
there should be no captions|-|f|f|run
there should not be any captions|-|f|f|run
I'd prefer no captions|-|f|f|run
prefer it without captions|-|f|f|run
go without captions|-|f|f|run
captions can go|-|f|f|run
kill the captions|-|f|f|run
strip the captions|-|f|f|run
cut the captions|-|f|f|run
clear out the captions|-|f|f|run
bin the subtitles|-|f|f|run
no auto captions|-|f|f|run
no burned-in captions|-|f|f|run
no english subtitles|-|f|f|run
don't add auto-generated captions|-|f|f|run
don't add english subtitles|-|f|f|run
Don't add any burned-in captions please|-|f|f|run
captions in white, not yellow|-|t|f|run
white captions rather than yellow ones|-|t|f|run
captions without a background box|-|t|f|run
captions but no profanity|-|t|f|run
make captions not cover his mouth|-|t|f|run
don't let captions go off screen|-|t|f|run
don't make captions all caps|-|t|f|run
don't add punctuation to the captions|-|t|f|run
don't animate the captions|-|t|f|run
don't centre the captions|-|t|f|run
do not use a serif font for the captions|-|t|f|run
do not translate the captions|-|t|f|run
never put captions over his face|-|t|f|run
avoid captions covering the scoreboard|-|t|f|run
avoid all caps in the captions|-|t|f|run
remove the full stops from the captions|-|t|f|run
skip the ums in the captions|-|t|f|run
keep captions away from the edges|-|t|f|run
keep the captions out of the bottom third|-|t|f|run
take the captions off the bottom and put them on top|-|t|f|run
leave the captions as they are|-|t|f|run
turn the captions on|-|t|f|run
don't turn the captions off|-|t|f|run
make sure captions aren't too small|-|t|f|run
I don't care about the font, just add captions|-|t|f|run
without fail add captions|-|t|f|run
no problem with captions, go ahead and add them|-|t|f|run
no matter what, add captions|-|t|f|run
not a problem if captions overlap the logo|-|t|f|run
vertical, no zooms|9:16|n|f|run
vertical, no letterbox, no captions|9:16|f|f|run
make it vertical without cutting off the scoreboard|9:16|n|f|run
make a vertical one but don't zoom in|9:16|n|f|run
vertical not horizontal please|9:16|n|f|run
don't leave it landscape, make it vertical|9:16|n|f|run
don't keep it horizontal, go vertical|9:16|n|f|run
stop giving me landscape, I need vertical|9:16|n|f|run
instead of the usual landscape do square|1:1|n|f|run
swap landscape for vertical|9:16|n|f|run
it was landscape, now make it square|1:1|n|f|run
change it from landscape to square|1:1|n|f|run
convert this horizontal video to vertical|9:16|n|f|run
turn the landscape footage into a vertical clip|9:16|n|f|run
crop the widescreen footage to square|1:1|n|f|run
it's going on instagram so not widescreen|-|n|f|run
not going on tiktok so leave it wide|16:9|n|f|run
no tiktok crop|-|n|f|run
don't do the tiktok crop|-|n|f|run
don't do vertical this time|-|n|f|run
don't go vertical|-|n|f|run
don't bother with a square one|-|n|f|run
don't bother making a square one|-|n|f|run
don't bother making it vertical|-|n|f|run
leave it as is, don't reframe|-|n|f|run
vertical is a must, square is not|9:16|n|f|run
I need vertical, I don't need square|9:16|n|f|run
square yes, vertical no|1:1|n|f|run
vertical and square, no captions on either|9:16,1:1|f|f|run
both shapes, landscape and vertical, no noise reduction|16:9,9:16|n|f|run
keep the wind noise, it sets the mood|-|n|f|run
the wind noise is awful, get rid of it|-|n|t|run
can you get the hum out|-|n|t|run
there's a hum, please remove it|-|n|t|run
there is a lot of hiss, clean it up|-|n|t|run
the audio is noisy, please clean it|-|n|t|run
don't leave the hum in|-|n|t|run
don't let me hear the hum|-|n|t|run
no more hiss please|-|n|t|run
less background noise please|-|n|t|run
the background noise is fine|-|n|f|run
I love the background noise|-|n|f|run
background noise stays|-|n|f|run
don't worry about background noise|-|n|f|run
ignore the background noise|-|n|f|run
make some noise for the crowd moment|-|n|f|run
end when the crowd makes noise|-|n|f|run
end on the noise of the engine|-|n|f|run
start when the noise dies down|-|n|f|run
denoise but don't make it robotic|-|n|t|run
clean audio, don't over-process it|-|n|t|run
clean the audio without killing the bass|-|n|t|run
remove the hum but not the crowd|-|n|t|run
don't cut the intro, clean the audio|-|n|t|run
no need to touch the audio|-|n|f|run
don't bother cleaning the audio|-|n|f|run
please avoid noise reduction, it sounds weird|-|n|f|run
noise reduction makes it sound weird so don't use it|-|n|f|run
I'm happy with the sound, no denoise|-|n|f|run
don't start with the intro, vertical please|9:16|n|f|run
don't start until the music kicks in, captions|-|t|f|run
don't stop before he finishes the sentence|-|n|f|run
don't make it start abruptly|-|n|f|run
don't cut now, wait for the punchline|-|n|f|run
don't cut it right now at the laugh, let it breathe|-|n|f|run
do not cut away yet when she smiles|-|n|f|run
don't open the clip on black|-|n|f|run
hold on her face at the end|-|n|f|run
end before I say goodbye|-|n|f|run
stop until I say so in the video|-|n|f|run
cut before I say thanks|-|n|f|run
make sure it ends before you render the logo|-|n|f|run
don't rush the ending|-|n|f|run
don't process it until I get back to you|-|n|f|strict
hang on, don't do it yet|-|n|f|strict
not now, just tell me the plan|-|n|f|strict
don't render anything, just show me the timings|-|n|f|draft
can I see the plan first|-|n|f|draft
send me the plan before doing anything|-|n|f|draft
don't touch it till I say|-|n|f|strict
wait for me to confirm|-|n|f|draft
run it by me first|-|n|f|draft
don't start working till I confirm|-|n|f|strict
please hold for now|-|n|f|strict
don't begin the edit until I approve|-|n|f|strict
dont render yet|-|n|f|draft
dont start yet|-|n|f|strict
=clip 2:10 to 2:55 for reels with subs and clean audio|9:16|t|t|run
=grab 00:30 to 00:45 and post ready for instagram square|1:1|n|f|run
=cut from 00:14 to 00:29 and gimme both a tall and a square one|9:16,1:1|n|f|run
=redo the last edit but portrait|9:16|n|f|run
=make a 20 second teaser, widescreen, tidy up the audio|16:9|n|t|run
need it wide for youtube and tall for shorts|16:9,9:16|n|f|run
pop some captions on there|-|t|f|run
chuck subtitles on and make it square ta|1:1|t|f|run
vert, subs, denoise|9:16|t|t|run
theres a fan humming in the background, get rid of it|-|n|t|run
audio is a bit rough, clean it up|-|n|t|run
filmed in landscape, needs to be square|1:1|n|f|run
original is vertical, give me a widescreen one|16:9|n|f|run
this was shot in portrait, export it in landscape|16:9|n|f|run
make the wide footage fit a phone, vertical|9:16|n|f|run
he starts talking about square roots, add captions|-|t|f|run
she says wide awake in this bit, subtitle it|-|t|f|run
we're standing in portland square, captions please|-|t|f|run
the vertical jump is the best bit, keep it widescreen|16:9|n|f|run
its for my portrait photography channel, landscape video|16:9|n|f|run
a wide smile at the end, square please|1:1|n|f|run
get the wind out of the audio|-|n|t|run
just a plan for now, square|1:1|n|f|draft
plan it out and i'll tell you when to go, vertical|9:16|n|f|draft
none of that caption stuff please|-|f|f|run
captions aren't my thing|-|f|f|run
enough with the captions|-|f|f|run
get those captions off my video|-|f|f|run
nobody reads subtitles, leave em out|-|f|f|run
keep it caption free|-|f|f|run
captions no thanks, vertical yes please|9:16|f|f|run
please don't put any text or subtitles on screen|-|f|f|run
i changed my mind about vertical, go landscape|16:9|n|f|run
nope to portrait, yes to landscape|16:9|n|f|run
skip denoise, skip captions, portrait|9:16|f|f|run
no to captions, no to square, yes to vertical|9:16|f|f|run
hold your horses, don't run this until i've checked it|-|n|f|strict
nothing should be rendered until i give the ok|-|n|f|draft
don't do any work on this until tomorrow|-|n|f|strict
do not touch the file until i reply|-|n|f|strict
can the captions not bounce around|-|t|f|run
take the noise down but don't make him sound like a robot|-|n|t|run
don't let the noise reduction eat the s sounds|-|n|t|run
hold on the wide shot for a beat before the cut|-|n|f|run`;

test("sentences an earlier reader got wrong or was never tuned for", () => {
  for (const line of SAID.split("\n")) {
    const [said, aspects, captions, clean, mode] = line.split("|"), text = said.startsWith("=") ? said.slice(1) : `Cut 00:18 to 00:42. ${said}`, read = readVideoDirection(text), request = parseVideoRequest({ text, attachments: ["C:/footage/a.mp4"] });
    assert.deepEqual({ said, clarify: read.clarify, aspects: [...read.aspects].sort().join() || "-", captions: read.captions === true, clean: read.audioCleanup, mode: request.strict ? "strict" : request.draft ? "draft" : "run" },
      { said, clarify: "", aspects: aspects.split(",").sort().join(), captions: captions === "t", clean: clean === "t", mode });
  }
});

test("a verb the reader does not know gets a question, and a long paste stays quick", () => {
  for (const text of ["yeet the captions", "obliterate those subtitles", "sunset the vertical version"]) assert.match(readVideoDirection(`Cut 00:18 to 00:42. ${text}`).clarify, /Do you want/, text);
  const started = performance.now();
  for (const part of ["don't add music, or titles, or loud wobbly karaoke captions ", "a or b or ", "don't ", "it's not square, ", "please please "]) readVideoDirection(`Cut 00:18 to 00:42. ${part.repeat(5000 / part.length)}captions`);
  assert.ok(performance.now() - started < 3000, "the old pattern took minutes on far shorter text");
});

test("a plan bound to invented source timing or shape is refused before any job", async () => {
  const home = join(root, "invented-source"), asset = join(home, "source.mp4"), probe = join(home, "ffprobe.mjs");
  mkdirSync(home, { recursive: true });
  writeFileSync(asset, "fixture bytes checked by the source fingerprint");
  writeFileSync(probe, `console.log(JSON.stringify({format:{duration:"24.0",format_name:"mov,mp4,m4a,3gp,3g2,mj2"},streams:[{codec_type:"video",codec_name:"h264",width:640,height:360,avg_frame_rate:"30000/1001",r_frame_rate:"30000/1001",pix_fmt:"yuv420p"},{codec_type:"audio",codec_name:"aac"}]}));`);
  const host = createVideoHost({ home: join(home, "ava"), ffprobe: [process.execPath, probe] });
  const bytes = readFileSync(asset);
  const real = {
    path: asset, name: "source.mp4", size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
    duration: 24, width: 640, height: 360, fps: 30000 / 1001, variable: false, unindexed: false,
    hasAudio: true, videoCodec: "h264", audioCodec: "aac", pixelFormat: "yuv420p",
  };
  const direction = readVideoDirection("cut 0:01 to 0:04");
  const plan = buildCutPlan({ direction, source: real });
  const accepted = await host.propose({ requestedKind: "edit", direction, cutPlan: plan });
  assert.equal(accepted.plan.source.duration, 24, "the real source is accepted");
  for (const patch of [
    { duration: 60 }, { fps: 25 }, { width: 1920 }, { height: 1080 }, { hasAudio: false },
    { variable: true }, { unindexed: true }, { videoCodec: "hevc" }, { audioCodec: "opus" }, { pixelFormat: "yuv444p" },
  ]) {
    const invented = { ...plan, source: { ...plan.source, ...patch } };
    await assert.rejects(() => host.propose({ requestedKind: "edit", direction, cutPlan: invented }), /this plan's source does not match the video on disk; make the plan again/, JSON.stringify(patch));
  }
});

/* ---------- B. delivered or it did not happen ---------- */

const words = { captions: null };
/** The real queue, edit store and delivery around a renderer that only writes a file. */
function desk(name, { copyOutput = null, finish = null } = {}) {
  const home = join(root, name), edits = createEditStore(join(home, "edits.json"));
  const delivery = createDelivery(join(home, "out"), copyOutput ? { copy: copyOutput } : {});
  let queue;
  const save = () => { mkdirSync(home, { recursive: true }); writeFileSync(join(home, "jobs.json"), JSON.stringify({ jobs: queue.list() })); };
  let turn = 0;
  queue = createVideoQueue({
    jobs: loadJobs(join(home, "jobs.json")), onChange: save, deliveryId: () => `${name}-${turn += 1}`, onDelivery: save,
    writeOutput: ({ job, output, name: file }) => delivery.write({ id: job.delivery, jobId: job.id, name: file, from: output.tempPath }),
    discardOutput: (_job, entry) => rmSync(entry.path, { force: true }), onFinish: (job) => (job.status === "done" ? delivery.settle(job.delivery) : delivery.takeBack(job.delivery)),
    runner: async (job, ctx) => {
      const edit = job.request.editId ? edits.find(job.request.editId, "local") : null, base = edits.revisionOf(edit);
      const outputs = ["a.mp4", "a.srt"].map((file) => { const tempPath = join(root, `${name}-${job.id}-${file}`); writeFileSync(tempPath, `${file} ${job.request.start}`); return { name: file, tempPath }; });
      const plan = checkCutPlan({ ...planFor("Cut 00:01 to 00:03"), cuts: [{ id: "cut-1", start: job.request.start, end: 3, title: "", focusX: 0.5 }], ...words });
      await finish?.({ job, ctx, queue });
      return { ok: true, outputs, receipt: { files: [] }, commit: ({ delivery: id, outputs: files }) => { const saved = edits.record({ editId: job.request.editId ?? "", base, owner: "local", plan, label: "cut", jobId: job.id, selected: "cut-1", delivery: { id, files } }); return { receipt: { version: saved.version }, note: `${saved.id} version ${saved.version}` }; } };
    },
  });
  return { home, out: join(home, "out"), queue, edits, delivery, go: (request) => queue.run(queue.enqueue({ kind: "edit", source: "x", args: {}, ...request }).id) };
}
const files = (folder) => existsSync(folder) ? readdirSync(folder).sort() : [];

test("a file that cannot be copied leaves no version, and the last delivered one stays current", async () => {
  let full = false, copies = 0;
  const { copyFileSync } = await import("node:fs");
  const host = desk("copy", { copyOutput: (...args) => { copies += 1; if (full && copies % 2 === 0) throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); copyFileSync(...args); } });
  full = true;
  const failed = await host.go({ start: 1 });
  assert.equal(failed.status, "failed");
  assert.match(failed.error, /no space left/);
  assert.deepEqual(failed.outputs ?? [], []);
  assert.equal(host.edits.last("local"), null, "nothing was delivered, so there is no edit to follow up");
  assert.deepEqual(files(host.out), [], "the first of the two files is not left behind either");

  full = false;
  const first = await host.go({ start: 1 });
  assert.equal(first.status, "done");
  assert.equal(first.receipt.version, 1);
  assert.match(first.note, /version 1/);
  const id = host.edits.last("local").id, delivered = host.edits.current(host.edits.last("local"));
  full = true; copies = 0;
  assert.equal((await host.go({ start: 2, editId: id })).status, "failed");
  assert.deepEqual(host.edits.current(host.edits.last("local")), delivered);
  assert.equal(host.edits.last("local").history.undo.length, 0, "no phantom undo step");
  assert.deepEqual(files(host.out), [`${first.id}-a.mp4`, `${first.id}-a.srt`]);

  full = false;
  assert.equal((await host.go({ start: 2, editId: id })).receipt.version, 2);
  assert.equal(host.edits.undo("local").plan.cuts[0].start, 1);
  assert.equal(host.edits.redo("local").plan.cuts[0].start, 2);
});

test("cancelling, and an edit that moved meanwhile, deliver nothing", async () => {
  const stopped = desk("cancel", { finish: ({ job, queue }) => { queue.cancel(job.id); } });
  assert.equal((await stopped.go({ start: 1 })).status, "cancelled");
  assert.equal(stopped.edits.last("local"), null);
  assert.deepEqual(files(stopped.out), []);
  const moved = desk("moved", { finish: ({ job }) => { if (job.request.interrupt) moved.edits.undo("local"); } });
  const first = await moved.go({ start: 1 }), id = moved.edits.last("local").id;
  await moved.go({ start: 2, editId: id });
  const late = await moved.go({ start: 1.5, editId: id, interrupt: true });
  assert.equal(late.status, "failed");
  assert.match(late.error, /changed after this was asked for/);
  assert.equal(moved.edits.current(moved.edits.last("local")).cuts[0].start, 1);
  assert.equal(files(moved.out).length, 4);
  assert.ok(files(moved.out).includes(`${first.id}-a.mp4`));
});

test("a note that cannot be saved stops the delivery before any file appears", async () => {
  const host = desk("journal");
  const queue = createVideoQueue({ runner: async () => ({ ok: true, outputs: [{ name: "a.mp4", tempPath: "x" }], commit() { throw new Error("must not run"); } }), onDelivery() { throw new Error("ENOSPC: disk full"); }, writeOutput() { throw new Error("must not write"); } });
  const job = await queue.run(queue.enqueue({ kind: "edit", source: "x", args: {} }).id);
  assert.equal(job.status, "failed");
  assert.match(job.error, /disk full/);
  assert.deepEqual(files(host.out), []);
});

test("a crash during the hand-over is settled one way or the other", () => {
  const host = desk("crash"), from = join(root, "finished.mp4"), old = join(host.out, "vid-1-a.mp4");
  writeFileSync(from, "same bytes");
  mkdirSync(host.out, { recursive: true });
  // Somebody's earlier file, byte for byte the same, under the name this job wants.
  writeFileSync(old, "same bytes");
  const plan = planFor("Cut 00:01 to 00:03"), running = (delivery) => [{ id: "vid-1", status: "running", delivery, logs: [] }];
  const recover = (jobs) => { const out = closeInterrupted(jobs, { home: host.home, delivered: host.edits.delivered, takeBack: host.delivery.takeBack }); host.delivery.sweep(out.jobs, host.edits.delivered); return out; };

  const path = host.delivery.write({ id: "one", jobId: "vid-1", name: "a.mp4", from });
  assert.notEqual(path, old);
  const lost = recover(running("one"));
  assert.deepEqual(lost.closed, ["vid-1"]);
  assert.equal(lost.jobs[0].status, "failed");
  assert.deepEqual(files(host.out), ["vid-1-a.mp4"], "only this delivery's own file is taken back");
  assert.equal(readFileSync(old, "utf8"), "same bytes");

  const kept = host.delivery.write({ id: "two", jobId: "vid-1", name: "a.mp4", from });
  host.edits.record({ owner: "local", plan, label: "cut", jobId: "vid-1", selected: "cut-1", delivery: { id: "two", files: [{ name: "a.mp4", path: kept }] } });
  const saved = recover(running("two"));
  assert.deepEqual([saved.closed, saved.finished], [[], ["vid-1"]]);
  assert.equal(saved.jobs[0].status, "done");
  assert.equal(saved.jobs[0].output, kept);
  assert.deepEqual(files(host.out), ["vid-1-a (2).mp4", "vid-1-a.mp4"], "delivered files stay and the hidden copies go");
});

test("recovery keeps a renamed file, waits for an open one, and clears old leftovers", () => {
  const out = join(root, "owned"), from = join(root, "owned.mp4");
  writeFileSync(from, "a finished video");
  let open = "";
  const delivery = createDelivery(out, { remove(path, options) { if (open && path.endsWith(open)) throw Object.assign(new Error("EPERM"), { code: "EPERM" }); rmSync(path, options); } });
  const close = (id) => closeInterrupted([{ id: "vid-1", status: "running", delivery: id, logs: [] }], { home: out, takeBack: delivery.takeBack }).jobs;

  const [mine, other] = ["a.mp4", "b.mp4"].map((name) => delivery.write({ id: "one", jobId: "vid-1", name, from }));
  renameSync(mine, join(out, "my final.mp4"));
  let jobs = close("one");
  assert.match(jobs[0].error, /renamed or moved my final\.mp4, so it was left alone/);
  assert.equal(existsSync(other), false);
  assert.match(close("one")[0].error, /renamed or moved my final\.mp4/, "dying before that is saved does not change the answer");
  delivery.sweep(jobs);
  assert.deepEqual(files(out), ["my final.mp4"]);

  delivery.write({ id: "two", jobId: "vid-1", name: "a.mp4", from });
  open = "vid-1-a.mp4";
  jobs = close("two");
  assert.match(jobs[0].error, /vid-1-a\.mp4 is open in another program/);
  assert.equal(existsSync(join(out, "vid-1-a.mp4")), true);
  open = "";
  delivery.sweep(jobs);
  assert.deepEqual(files(out), ["my final.mp4"], "removed once it is closed");

  delivery.write({ id: "three", jobId: "vid-2", name: "a.mp4", from });
  delivery.sweep([{ id: "vid-2", status: "done", delivery: "three" }]);
  assert.deepEqual(files(out), ["my final.mp4", "vid-2-a.mp4"], "a finished job keeps its file and loses the hidden copy");
});

test("a drive without second names never shows half a video", () => {
  const out = join(root, "card"), from = join(root, "card.mp4"), link = () => { throw Object.assign(new Error("EPERM"), { code: "EPERM" }); };
  writeFileSync(from, "a finished video");
  const plain = createDelivery(out, { link });
  const older = plain.write({ id: "old", jobId: "vid-1", name: "a.mp4", from });
  plain.settle("old");
  let copies = 0;
  const cut = createDelivery(out, { link, copy(source, target) { copies += 1; writeFileSync(target, copies === 2 ? "a fini" : readFileSync(source)); if (copies === 2) throw new Error("the card was pulled out"); } });
  assert.throws(() => cut.write({ id: "new", jobId: "vid-1", name: "a.mp4", from }), /pulled out/);
  assert.deepEqual(files(out).filter((name) => !name.startsWith(".")), ["vid-1-a.mp4"]);
  // Killed between reserving the name and swapping the video into it.
  writeFileSync(join(out, "vid-1-a (2).mp4"), "");
  plain.takeBack("new");
  assert.deepEqual(files(out), ["vid-1-a.mp4"]);
  plain.write({ id: "next", jobId: "vid-1", name: "a.mp4", from });
  plain.takeBack("next");
  assert.deepEqual(files(out), ["vid-1-a.mp4"]);
  assert.equal(readFileSync(older, "utf8"), "a finished video");
});

/* The older highlight path, with a stand-in for Clipfarm that makes three clips. */
const clipfarmStandIn = join(root, "clipfarm.mjs");
writeFileSync(clipfarmStandIn, `
  import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { randomUUID } from "node:crypto"; import { join } from "node:path";
  const args = process.argv.slice(2), store = join(process.env.CLIPFARM_HOME, "projects"), after = (flag) => args[args.indexOf(flag) + 1];
  mkdirSync(store, { recursive: true }); appendFileSync(join(process.env.CLIPFARM_HOME, "calls.txt"), JSON.stringify(args) + "\\n");
  if (args[0] === "ingest") { const id = randomUUID(); writeFileSync(join(store, id + ".json"), JSON.stringify({ id, name: args[1], clips: [0, 10, 20].map((start, n) => ({ id: "c" + n, start, end: start + 8, title: args[1] })) })); console.log(JSON.stringify([{ id, clips: 3 }])); }
  if (args[0] === "export") writeFileSync(after("--out"), "video");
  if (args[0] === "export-all") writeFileSync(join(after("--out"), "clip-1.mp4"), "video");
`);
const highlightHost = (home, extra = {}) => createVideoHost({ home, clipfarmHome: join(home, "clipfarm"), clipfarm: [process.execPath, clipfarmStandIn], ffmpeg: [process.execPath, clipfarmStandIn], ...extra });
const edit = (host, text, source) => handleVideoRequest({ text: `/edit ${text}`, attachments: [source], owner: "local" }, { queue: host.queue });

test("no captions on three highlights means none on any of them", async () => {
  const home = join(root, "three");
  const done = await edit(highlightHost(home), "3 best clips, no need for captions", "C:/footage/talk.mp4");
  assert.equal(done.ok, true, done.job?.error);
  const calls = readFileSync(join(home, "clipfarm", "calls.txt"), "utf8").trim().split("\n").map((line) => JSON.parse(line)).filter(([name]) => name === "refine");
  assert.deepEqual(calls.map((args) => args[2]), ["1", "2", "3"]);
  for (const args of calls) assert.match(args[3], /captions off/);
});

test("a highlight that could not be handed over does not become the current plan", async () => {
  const home = join(root, "highlight");
  assert.equal((await edit(highlightHost(home), "best moment", "C:/footage/first.mp4")).ok, true);
  const before = readFileSync(join(home, "plan-history.json"), "utf8");
  const full = highlightHost(home, { copyOutput() { throw new Error("ENOSPC: no space left on device"); } });
  assert.equal((await edit(full, "best moment", "C:/footage/second.mp4")).ok, false);
  assert.equal(readFileSync(join(home, "plan-history.json"), "utf8"), before);
  assert.equal(full.edl.state().plan.name, "C:/footage/first.mp4");
  // The same window can carry on, and two at once take turns.
  const host = highlightHost(home);
  const both = await Promise.all(["third", "fourth"].map((name) => edit(host, "best moment", `C:/footage/${name}.mp4`)));
  assert.deepEqual(both.map(({ ok }) => ok), [true, true]);
  assert.equal(host.edl.state().plan.name, "C:/footage/fourth.mp4");
});

test("a highlight handed over just before a crash is found again", async () => {
  for (const mode of ["unsaved", "killed"]) {
    const home = join(root, `found-${mode}`);
    const code = `
      import fs from "node:fs"; import { syncBuiltinESMExports } from "node:module";
      const { writeFileSync, renameSync } = fs;
      fs.writeFileSync = (path, text, ...rest) => { if (${JSON.stringify(mode)} === "unsaved" && /jobs\\.json\\./.test(path) && /"status": "done"/.test(text)) throw new Error("ENOSPC"); return writeFileSync(path, text, ...rest); };
      fs.renameSync = (from, to) => { if (${JSON.stringify(mode)} === "killed" && String(to).endsWith("plan-history.json")) process.kill(process.pid, "SIGKILL"); return renameSync(from, to); };
      syncBuiltinESMExports();
      const { createVideoHost } = await import(${JSON.stringify(new URL("./ava-video.mjs", import.meta.url).href)});
      const { handleVideoRequest } = await import(${JSON.stringify(new URL("../packages/avante-engine-sdk/src/video-edit.js", import.meta.url).href)});
      const tool = [process.execPath, ${JSON.stringify(clipfarmStandIn)}];
      const host = createVideoHost({ home: ${JSON.stringify(home)}, clipfarmHome: ${JSON.stringify(join(home, "clipfarm"))}, clipfarm: tool, ffmpeg: tool });
      await handleVideoRequest({ text: "/edit best moment", attachments: ["C:/footage/talk.mp4"], owner: "local" }, { queue: host.queue });`;
    spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    assert.equal(loadJobs(join(home, "jobs.json"))[0].status, "running", `${mode}: the list is out of date`);
    assert.deepEqual(recoverVideoHome(home), []);
    const [job] = loadJobs(join(home, "jobs.json"));
    assert.equal(job.status, "done", `${mode}: ${job.error}`);
    assert.deepEqual(files(join(home, "out")), ["vid-1-edit.mp4"]);
    assert.equal(existsSync(join(home, "work", "vid-1")), false);
    assert.equal(highlightHost(home).edl.state().plan.name, "C:/footage/talk.mp4");
  }
});
