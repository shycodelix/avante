#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-video-edit — Ava's video-editing skill, the one job path and its rules.

   Proves:
   - the skill is registered and the four triggers route to it;
   - Telegram, Desktop OS, CLI and API reach the same request, job and logs;
   - a job has an id, a status line, progress and the finished file;
   - failures say plainly what went wrong and cancel works;
   - a cancelled job never writes an output file (property test);
   - every category maps to a free/open-source tool and Remotion stays out;
   - the real child-process runner drives clipfarm end to end with a fake binary.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  VIDEO_ASK_FOR_FILE,
  VIDEO_CATEGORIES,
  VIDEO_COMMAND_IDS,
  VIDEO_EXPORT_PRESETS,
  VIDEO_REJECTED,
  VIDEO_SKILL,
  VIDEO_SKILL_BOT,
  cliVideoInvoke,
  createVideoQueue,
  desktopVideoLine,
  handleVideoRequest,
  parseCliVideoArgs,
  parseVideoRequest,
  planVideoJob,
  telegramVideoUpdate,
  videoApiHandler,
  videoArgs,
  videoDoneNote,
  videoHelpText,
  videoJobLine,
  videoMetricsLine,
  videoMetricsRecord,
} from "../packages/avante-engine-sdk/src/video-edit.js";
import { pickSkills, validateRegistry } from "../packages/avante-engine-sdk/src/skills.js";
import { SLASH_COMMANDS, TELEGRAM_COMMANDS, parseSlash, parseTelegramCommand } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { botsList, desktopView, groupSessions } from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { createClipfarmRunner, resolveClipfarmBinary } from "./lib/video-runner.mjs";
import { createVideoHost } from "./ava-video.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(readFileSync(join(ROOT, "registry/skills.json"), "utf8"));
const FIXED_NOW = 1765840000000;

function makeQueue({ runner, writeOutput, now = () => FIXED_NOW } = {}) {
  const writes = [];
  const writer = writeOutput || (({ job, output, name }) => {
    const path = `/out/${job.id}-${name}`;
    writes.push({ job: job.id, name, temp: output.tempPath || "", path });
    return path;
  });
  const queue = createVideoQueue({
    runner: runner || (async (job, ctx) => {
      ctx.progress(15, "ingest");
      ctx.checkCancelled();
      ctx.progress(55, "refine");
      ctx.checkCancelled();
      ctx.progress(80, "export");
      ctx.checkCancelled();
      return { ok: true, outputs: [{ tempPath: `/tmp/${job.id}/short.mp4`, name: "short.mp4" }], note: videoDoneNote(job.request, { files: [{ name: "short.mp4" }] }) };
    }),
    writeOutput: writer,
    now,
  });
  return { queue, writes };
}

/* ---------- part 2: the skill and the triggers ---------- */

test("the video-editing skill is registered in Ava's skill list and routes the triggers", () => {
  validateRegistry(registry);
  const row = registry.skills.find((skill) => skill.name === VIDEO_SKILL);
  assert.ok(row, "video-editing is in registry/skills.json");
  assert.equal(row.source, "user");
  assert.equal(row.scope, null);
  assert.ok(row.applies_to.includes("chat") && row.applies_to.includes("command"));
  for (const keyword of ["edit this video", "cut a clip", "add captions", "reframe"]) {
    assert.ok(row.keywords.includes(keyword), `video-editing carries keyword ${keyword}`);
  }
  for (const text of ["edit this video", "cut a clip from this", "add captions to it"]) {
    const picks = pickSkills({ registry, text, repo: "avante", surface: "chat" });
    assert.equal(picks[0]?.name, VIDEO_SKILL, `${text} picks video-editing, got ${picks.map((p) => p.name).join(", ")}`);
  }
});

test("the commands appear in the bot, the composer and /help", () => {
  const telegramIds = TELEGRAM_COMMANDS.map((entry) => entry.id);
  for (const id of ["edit", "clip", "captions", "reframe", "status", "cancel", "help"]) {
    assert.ok(telegramIds.includes(id), `TELEGRAM_COMMANDS has /${id}`);
  }
  const slashIds = SLASH_COMMANDS.map((entry) => entry.id);
  for (const id of VIDEO_COMMAND_IDS) assert.ok(slashIds.includes(id), `SLASH_COMMANDS has /${id}`);
  for (const id of VIDEO_COMMAND_IDS) {
    assert.equal(parseSlash(`/${id}`).known, true, `/${id} parses as known`);
    assert.equal(parseTelegramCommand(`/${id}`).known, true, `/id is a bot command`);
  }
  const help = videoHelpText();
  for (const piece of ["/edit", "/clip", "/captions", "/reframe", "/status", "/cancel", VIDEO_SKILL]) {
    assert.ok(help.includes(piece), `/help names ${piece}`);
  }
});

test("the skill appears in the desktop OS GUI (SESSIONS / BOTS)", () => {
  const now = FIXED_NOW;
  const sessions = [{ id: "video-editing", title: "Video editing — clipfarm", project: "clipfarm", chat: "video", updatedAt: now - 60000 }];
  const view = desktopView({
    tab: "bots",
    sessions,
    bots: [VIDEO_SKILL_BOT],
    lanes: [],
    status: {},
    now,
  });
  assert.equal(view.tab, "bots");
  assert.equal(view.bots.length, 1);
  assert.equal(view.bots[0].id, VIDEO_SKILL);
  assert.match(view.bots[0].scope, /\/edit/);
  assert.match(view.bots[0].scope, /\/captions/);
  assert.equal(view.bots[0].name, "ClipfarmBot");
  const groups = groupSessions(sessions, { query: "video", now });
  assert.equal(groups.projects.length, 1);
  assert.equal(groups.projects[0].id, "video-editing");
  assert.equal(view.rail.some((group) => group.rows.some((row) => row.id === "video-editing")), true);
  assert.equal(botsList([VIDEO_SKILL_BOT])[0].handle, "@clipfarm");
  const example = readFileSync(join(ROOT, "examples/ava-desktop/ava-desktop.js"), "utf8");
  assert.match(example, /VIDEO_SKILL_BOT/);
  assert.match(example, /Video editing — clipfarm/);
});

/* ---------- part 4: parsing and asking for a file ---------- */

test("every command and plain phrase parses, with a file or a link", () => {
  const edit = parseVideoRequest("/edit /tmp/interview.mp4 make it 30 seconds", { attachments: [] });
  assert.equal(edit.kind, "edit");
  assert.equal(edit.source, "/tmp/interview.mp4");
  assert.equal(edit.instruction, "make it 30 seconds");
  assert.equal(edit.missingSource, false);

  const urlClip = parseVideoRequest("/clip https://example.com/vod.mp4 the funniest moment");
  assert.equal(urlClip.kind, "clip");
  assert.equal(urlClip.source, "https://example.com/vod.mp4");
  assert.equal(urlClip.instruction, "the funniest moment");

  const attachedClip = parseVideoRequest("/clip make 3 clips vertical", { attachments: [{ file_name: "vod.mp4" }] });
  assert.equal(attachedClip.kind, "clip");
  assert.equal(attachedClip.source, "vod.mp4");
  assert.equal(attachedClip.args.clips, 3);

  const caps = parseVideoRequest("/captions", { attachments: ["clip.mp4"] });
  assert.equal(caps.kind, "captions");
  assert.equal(caps.source, "clip.mp4");
  assert.equal(caps.missingSource, false);

  const reframe = parseVideoRequest("/reframe https://example.com/clip.mp4 16:9");
  assert.equal(reframe.kind, "reframe");
  assert.equal(reframe.args.aspect, "16:9");

  const status = parseVideoRequest("/status vid-2");
  assert.equal(status.kind, "status");
  assert.equal(status.args.jobId, "vid-2");
  const cancel = parseVideoRequest("/cancel vid-2");
  assert.equal(cancel.kind, "cancel");
  assert.equal(cancel.args.jobId, "vid-2");

  const plainEdit = parseVideoRequest("edit this video", { attachments: ["/tmp/a.mp4"] });
  assert.equal(plainEdit.kind, "edit");
  assert.equal(plainEdit.source, "/tmp/a.mp4");
  const plainClip = parseVideoRequest("cut a clip from this", { attachments: ["/tmp/a.mp4"] });
  assert.equal(plainClip.kind, "clip");
  const plainCaptions = parseVideoRequest("add captions", { attachments: ["/tmp/a.mp4"] });
  assert.equal(plainCaptions.kind, "captions");
});

test("a request with no file asks for one in one line", async () => {
  const request = parseVideoRequest("/edit make it 30 seconds");
  assert.equal(request.missingSource, true);
  assert.equal(request.ask, VIDEO_ASK_FOR_FILE);
  assert.equal(VIDEO_ASK_FOR_FILE.includes("\n"), false, "the ask is one line");
  const { queue } = makeQueue();
  const result = await handleVideoRequest("/edit make it 30 seconds", { queue });
  assert.equal(result.ok, false);
  assert.equal(result.missingSource, true);
  assert.equal(result.line, VIDEO_ASK_FOR_FILE);
  assert.equal(result.job, null);
});

test("a normal sentence is not hijacked as a video command", () => {
  assert.equal(parseVideoRequest("how do I edit this video in Premiere?"), null);
  assert.equal(parseVideoRequest("/model qwen3-coder"), null);
  assert.equal(parseVideoRequest("what is the weather"), null);
});

/* ---------- part 3: the open-source tool table ---------- */

test("all eight categories are free/open-source and Remotion is excluded with a reason", () => {
  assert.equal(VIDEO_CATEGORIES.length, 8);
  assert.deepEqual(VIDEO_CATEGORIES.map((entry) => entry.id).sort(), ["audio", "autoclip", "captions", "cut", "detect", "export", "reframe", "thumbnails"]);
  for (const category of VIDEO_CATEGORIES) {
    assert.equal(category.free, true, `${category.id} is free`);
    assert.ok(category.tool.length > 0 && category.licence.length > 0);
    assert.doesNotMatch(category.tool, /remotion/i, `${category.id} does not use Remotion`);
  }
  const rejected = Object.fromEntries(VIDEO_REJECTED.map((entry) => [entry.name, entry]));
  assert.ok(rejected.Remotion, "Remotion is named in the rejected list");
  assert.match(rejected.Remotion.reason, /paid|commercial/i);
  assert.match(rejected.Remotion.licence, /paid|commercial|license/i);
  const supoclip = VIDEO_REJECTED.find((entry) => entry.name === "supoclip");
  assert.match(supoclip.reason, /commercial use/i);
  assert.equal(Object.keys(VIDEO_EXPORT_PRESETS).length, 5);
  const args = videoArgs("edit", "make 3 clips, 16:9 landscape, high quality, captions, thumbnail, clean audio, podcast");
  assert.equal(args.clips, 3);
  assert.equal(args.aspect, "16:9");
  assert.equal(args.quality, "high");
  assert.equal(args.thumbnail, true);
  assert.equal(args.audioCleanup, true);
  assert.equal(args.niche, "podcast");
});

test("a planned job uses clipfarm and ffmpeg only and covers the requested steps", () => {
  const captions = planVideoJob(parseVideoRequest("/captions https://example.com/clip.mp4"), { outDir: "/tmp/out" });
  assert.equal(captions.steps[0].tool, "clipfarm");
  assert.equal(captions.steps[0].argv[0], "ingest");
  assert.ok(captions.steps.some((step) => step.tool === "clipfarm" && step.argv[0] === "refine" && step.argv.join(" ").includes("captions on")));
  assert.ok(captions.steps.some((step) => step.tool === "clipfarm" && step.argv[0] === "export"));

  const reframe = planVideoJob(parseVideoRequest("/reframe https://example.com/clip.mp4 16:9"), { outDir: "/tmp/out" });
  const exportStep = reframe.steps.find((step) => step.argv[0] === "export");
  assert.ok(exportStep.argv.includes("--aspect") && exportStep.argv.includes("16:9"));
  assert.ok(reframe.steps.some((step) => step.argv[0] === "refine" && step.argv.join(" ").includes("horizontal")));

  const withExtras = planVideoJob(parseVideoRequest("/clip clip.mp4 thumbnail, clean audio"), { outDir: "/tmp/out" });
  const defaultFrame = withExtras.steps.find((step) => step.argv[0] === "frame" && step.category === "thumbnails");
  assert.ok(defaultFrame);
  assert.equal(defaultFrame.argv[2], "1");
  assert.equal(defaultFrame.argv[defaultFrame.argv.indexOf("--at") + 1], "0");
  assert.ok(withExtras.steps.some((step) => step.tool === "ffmpeg" && step.category === "audio"));
  const many = planVideoJob(parseVideoRequest("/edit clip.mp4 make 2 clips"), { outDir: "/tmp/out" });
  assert.ok(many.steps.some((step) => step.argv[0] === "export-all"));
  for (const plan of [captions, reframe, withExtras, many]) {
    for (const step of plan.steps) {
      assert.ok(["clipfarm", "ffmpeg"].includes(step.tool), `${step.stage} uses a free tool`);
      assert.doesNotMatch(step.argv.join(" "), /remotion/i);
    }
  }
});

/* ---------- part 2: one job path for every entry point ---------- */

test("every entry point reaches the same job path: same request, same job, same logs", async () => {
  const text = "/clip https://example.com/vod.mp4 the best bit";
  const argv = ["clip", "https://example.com/vod.mp4", "the", "best", "bit"];
  const make = () => makeQueue();
  const telegram = make();
  const desktop = make();
  const cli = make();
  const api = make();

  const answerTelegram = await telegramVideoUpdate({ update: { message: { text } }, queue: telegram.queue });
  const answerDesktop = await desktopVideoLine({ line: text, queue: desktop.queue });
  const answerCli = await cliVideoInvoke({ argv, queue: cli.queue });
  const answerApi = await videoApiHandler({ body: { text }, queue: api.queue });

  for (const answer of [answerTelegram, answerDesktop, answerCli, answerApi.body]) {
    assert.equal(answer.ok, true);
  }
  const results = [answerTelegram, answerDesktop, answerCli, { ...answerApi.body, surface: "api", files: answerApi.body.job?.outputs }];
  const first = results[0];
  for (const result of results) {
    const { owner: _, ...request } = result.request, { owner: __, ...firstRequest } = first.request;
    assert.deepEqual(request, firstRequest, "same normalized request from every surface");
    assert.equal(result.job.id, first.job.id, "same job id");
    assert.equal(result.job.status, "done");
    assert.deepEqual(result.job.logs, first.job.logs, "same logs");
    assert.equal(result.job.note, first.job.note);
    assert.equal(result.output, first.output);
    assert.equal(result.job.args.clips, 1);
    assert.equal(result.job.source, "https://example.com/vod.mp4");
    assert.equal(result.job.instruction, "the best bit");
  }
  assert.deepEqual([answerTelegram.surface, answerDesktop.surface, answerCli.surface, answerApi.body.job ? "api" : ""], ["telegram", "desktop", "cli", "api"]);
  // Who asked is the one difference: no owner means the person at this computer.
  assert.deepEqual(results.map((result) => result.request.owner), ["telegram", undefined, undefined, "api"]);
  assert.equal(telegram.writes.length, 1);
  assert.equal(desktop.writes.length, 1);
  assert.equal(cli.writes.length, 1);
  assert.equal(api.writes.length, 1);
  assert.equal(telegram.writes[0].path, api.writes[0].path);
  assert.deepEqual(parseCliVideoArgs(argv), { text, attachments: [] });
});

test("a job reports an id, progress, a status line and the finished file with a one-line note", async () => {
  const { queue } = makeQueue({
    runner: async (job, ctx) => {
      ctx.progress(10, "ingest");
      ctx.progress(60, "export");
      return { ok: true, outputs: [{ tempPath: "/tmp/short.mp4", name: "short.mp4" }] };
    },
  });
  const result = await handleVideoRequest("/edit /tmp/in.mp4 make it 30 seconds, captions, vertical", { queue });
  assert.equal(result.ok, true);
  assert.equal(result.job.id, "vid-1");
  assert.equal(result.job.status, "done");
  assert.equal(result.job.progress, 100);
  assert.equal(result.job.output, "/out/vid-1-short.mp4");
  assert.equal(result.note.includes("\n"), false, "the note is one line");
  assert.match(result.note, /edited/);
  assert.match(result.note, /caption burn-in not verified/);
  assert.doesNotMatch(result.note, /captions burned in/);
  const lines = result.job.logs.join("\n");
  assert.match(lines, /job vid-1 queued/);
  assert.match(lines, /job vid-1 running/);
  assert.match(lines, /job vid-1 60%: export/);
  assert.match(lines, /job vid-1 done: \/out\/vid-1-short\.mp4/);
  assert.match(videoJobLine(result.job), /^vid-1 · done · \/out\/vid-1-short\.mp4 — /);
});

test("a failure says plainly what went wrong and writes nothing", async () => {
  const { queue, writes } = makeQueue({
    runner: async (job, ctx) => {
      ctx.progress(20, "ingest");
      return { ok: false, error: "clipfarm ingest failed: no such file /tmp/missing.mp4" };
    },
  });
  const result = await handleVideoRequest("/edit /tmp/missing.mp4", { queue });
  assert.equal(result.ok, false);
  assert.equal(result.job.status, "failed");
  assert.match(result.job.error, /no such file/);
  assert.match(videoJobLine(result.job), /failed · clipfarm ingest failed/);
  assert.equal(writes.length, 0);
  assert.equal(result.job.output, "");
});

test("a runner that throws becomes a plain failure, never an unhandled rejection", async () => {
  const { queue, writes } = makeQueue({
    runner: async () => {
      throw new Error("clipfarm crashed: disk full");
    },
  });
  const result = await handleVideoRequest("/edit /tmp/in.mp4", { queue });
  assert.equal(result.ok, false);
  assert.equal(result.job.status, "failed");
  assert.match(result.job.error, /disk full/);
  assert.equal(writes.length, 0);
});

test("status and cancel commands answer through the same queue", async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const { queue, writes } = makeQueue({
    runner: async () => {
      await gate;
      return { ok: true, outputs: [{ tempPath: "/tmp/x.mp4", name: "x.mp4" }] };
    },
  });
  const job = queue.enqueue(parseVideoRequest("/edit /tmp/in.mp4"));
  const running = queue.run(job.id);
  const status = await handleVideoRequest("/status", { queue });
  assert.match(status.line, /vid-1 · running/);
  assert.match(status.line, /queue: 1 running/);
  const cancelled = await handleVideoRequest("/cancel vid-1", { queue });
  assert.equal(cancelled.ok, true);
  assert.match(cancelled.line, /vid-1 · cancelled/);
  release();
  const done = await running;
  assert.equal(done.status, "cancelled");
  assert.equal(writes.length, 0);
  assert.equal(done.output, "");
  const again = await handleVideoRequest("/cancel vid-1", { queue });
  assert.equal(again.ok, false);
  assert.match(again.line, /nothing to cancel/);
});

/* ---------- invariant: a cancelled job never writes an output file ---------- */

test("a queued job cancelled before it runs never writes an output file", async () => {
  const { queue, writes } = makeQueue();
  const queued = queue.enqueue(parseVideoRequest("/edit /tmp/in.mp4"));
  const cancelled = queue.cancel(queued.id);
  assert.equal(cancelled.ok, true);
  const finished = await queue.run(queued.id);
  assert.equal(finished.status, "cancelled");
  assert.equal(writes.length, 0);
  assert.equal(finished.output, "");
});

test("a running job cancelled mid-work never writes an output file", async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const { queue, writes } = makeQueue({
    runner: async (job, ctx) => {
      ctx.progress(30, "ingest");
      await gate;
      return { ok: true, outputs: [{ tempPath: "/tmp/late.mp4", name: "late.mp4" }] };
    },
  });
  const job = queue.enqueue(parseVideoRequest("/edit /tmp/in.mp4"));
  const running = queue.run(job.id);
  await Promise.resolve();
  const cancelled = queue.cancel(job.id);
  assert.equal(cancelled.ok, true);
  release();
  const finished = await running;
  assert.equal(finished.status, "cancelled");
  assert.equal(finished.cancelled, true);
  assert.equal(writes.length, 0);
  assert.equal(finished.output, "");
  assert.ok(finished.logs.some((line) => line === `job ${job.id} cancelled`));
});

test("property: for any timing of cancel, a cancelled job writes nothing and a done job writes one file", async () => {
  let seed = 20261216;
  const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let round = 0; round < 120; round += 1) {
    const mode = next(4); // 0 queued-cancel, 1 running-cancel, 2 done, 3 failure
    const writes = [];
    const queue = createVideoQueue({
      runner: async (job, ctx) => {
        await Promise.resolve();
        ctx.progress(50, "half");
        if (mode === 3) return { ok: false, error: "ffmpeg failed: bad input" };
        return { ok: true, outputs: [{ tempPath: `/tmp/${job.id}.mp4`, name: `${job.id}.mp4` }] };
      },
      writeOutput: ({ job, output, name }) => {
        const path = `/out/${job.id}-${name}`;
        writes.push({ job: job.id, temp: output.tempPath, path });
        return path;
      },
      now: () => FIXED_NOW + round,
    });
    const job = queue.enqueue(parseVideoRequest(`/edit /tmp/v${round}.mp4`));
    if (mode === 0) {
      queue.cancel(job.id);
      await queue.run(job.id);
    } else if (mode === 1) {
      const running = queue.run(job.id);
      queue.cancel(job.id);
      await running;
    } else {
      await queue.run(job.id);
    }
    const finished = queue.get(job.id);
    const mine = writes.filter((entry) => entry.job === job.id);
    if (finished.status === "cancelled") {
      assert.equal(mine.length, 0, `round ${round}: cancelled job wrote ${mine.map((m) => m.path).join(", ")}`);
      assert.equal(finished.output, "", `round ${round}: cancelled job has an output path`);
    } else if (finished.status === "done") {
      assert.equal(mine.length, 1, `round ${round}: done job wrote once`);
      assert.equal(finished.output, mine[0].path);
    } else {
      assert.equal(finished.status, "failed");
      assert.equal(mine.length, 0);

      assert.match(finished.error, /bad input/);
    }
  }
});

/* ---------- the real runner, with a fake clipfarm binary ---------- */

test("the child-process runner drives ingest, refine and export and returns the file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-runner-"));
  const logPath = join(dir, "calls.jsonl");
  const fixture = join(dir, "fake-clipfarm.mjs");
  writeFileSync(fixture, [
    "import { appendFileSync, writeFileSync } from \"node:fs\";",
    "const args = process.argv.slice(2);",
    "appendFileSync(process.env.FAKE_CLIPFARM_LOG, JSON.stringify(args) + \"\\n\");",
    "if (args[0] === \"ingest\") { console.log(JSON.stringify([{ id: \"proj-1\", clips: 1 }])); process.exit(0); }",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"video-bytes\"); console.log(\"exported\"); process.exit(0); }",
    "if (args[0] === \"refine\") { console.log(\"refined\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  const previous = process.env.FAKE_CLIPFARM_LOG;
  process.env.FAKE_CLIPFARM_LOG = logPath;
  try {
    const runner = createClipfarmRunner({
      clipfarm: [process.execPath, fixture],
      ffmpeg: [process.execPath, fixture],
      clipfarmHome: join(dir, "clipfarm-home"),
      workspaceRoot: join(dir, "work"),
    });
    const queue = createVideoQueue({
      runner,
      writeOutput({ job, output, name }) {
        const dest = join(dir, "out", `${job.id}-${name}`);
        mkdirSync(join(dir, "out"), { recursive: true });
        copyFileSync(output.tempPath, dest);
        return dest;
      },
      now: () => FIXED_NOW,
    });
    const result = await handleVideoRequest("/edit /tmp/interview.mp4 make it 30 seconds, captions", { queue });
    assert.equal(result.ok, true, result.job.error);
    assert.equal(result.job.status, "done");
    assert.ok(existsSync(result.output), "final file is written at the returned path");
    assert.equal(readFileSync(result.output, "utf8"), "video-bytes");
    assert.match(result.note, /edited/);
    const calls = readFileSync(logPath, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(calls[0][0], "ingest");
    assert.ok(calls.some((args) => args[0] === "refine" && args[1] === "proj-1" && args.join(" ").includes("captions on")));
    const exportCall = calls.find((args) => args[0] === "export");
    assert.ok(exportCall, "export ran");
    assert.equal(exportCall[1], "proj-1", "the project id from ingest reached export");
    assert.ok(result.job.logs.some((line) => line.includes("15%: ingest")));
  } finally {
    if (previous === undefined) delete process.env.FAKE_CLIPFARM_LOG;
    else process.env.FAKE_CLIPFARM_LOG = previous;
  }
});

test("proof: edit, clip cut, captions and Ava's video commands run through the clipfarm render path", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-proof-"));
  const fixture = join(dir, "fake-clipfarm.mjs");
  writeFileSync(fixture, [
    "import { writeFileSync } from \"node:fs\";",
    "const args = process.argv.slice(2);",
    "if (args[0] === \"ingest\") { console.log(JSON.stringify([{ id: \"proj-1\", clips: 1 }])); process.exit(0); }",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"rendered-video\"); console.log(\"exported\"); process.exit(0); }",
    "if (args[0] === \"export-all\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1] + \"/clip-1.mp4\", \"rendered-video\"); console.log(JSON.stringify([{ path: args[at + 1] + \"/clip-1.mp4\" }])); process.exit(0); }",
    "if (args[0] === \"frame\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"png\"); process.exit(0); }",
    "if (args[0] === \"refine\") { console.log(\"refined\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  try {
    const host = createVideoHost({
      home: join(dir, "video-home"),
      clipfarm: [process.execPath, fixture],
      ffmpeg: [process.execPath, fixture],
      now: () => FIXED_NOW,
    });
    const cases = [
      { argv: ["edit", "/tmp/interview.mp4", "make it 30 seconds"], kind: "edit", note: /edited/ },
      { argv: ["clip", "/tmp/vod.mp4", "the best bit"], kind: "clip", note: /clipped/ },
      { argv: ["captions", "https://example.com/interview.mp4"], kind: "captions", note: /captioned/ },
    ];
    for (const entry of cases) {
      const result = await cliVideoInvoke({ argv: entry.argv, queue: host.queue });
      assert.equal(result.ok, true, `${entry.kind}: ${result.job?.error}`);
      assert.equal(result.job.kind, entry.kind);
      assert.equal(result.job.status, "done");
      assert.match(result.job.note, entry.note);
      assert.ok(existsSync(result.output), `${entry.kind} writes the rendered file`);
      assert.equal(readFileSync(result.output, "utf8"), "rendered-video");
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("clipfarm's runner resolves a local vendored binary and never a remote repo", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-video-resolve-"));
  try {
    const binary = resolveClipfarmBinary({ root, env: {} });
    assert.equal(binary, join(root, "vendor", "clipfarm", "target", "release", process.platform === "win32" ? "clipfarm.exe" : "clipfarm"));
    assert.equal(resolveClipfarmBinary({ root, env: { CLIPFARM_BIN: "/opt/local/clipfarm" } }), "/opt/local/clipfarm");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the child-process runner turns a non-zero exit into a plain failure", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-runner-fail-"));
  const fixture = join(dir, "fake-clipfarm-fail.mjs");
  writeFileSync(fixture, "process.stderr.write(\"no such file: /tmp/missing.mp4\\n\"); process.exit(3);\n");
  const runner = createClipfarmRunner({
    clipfarm: [process.execPath, fixture],
    ffmpeg: [process.execPath, fixture],
    clipfarmHome: join(dir, "clipfarm-home"),
    workspaceRoot: join(dir, "work"),
  });
  const queue = createVideoQueue({ runner, writeOutput: () => join(dir, "out.mp4"), now: () => FIXED_NOW });
  const result = await handleVideoRequest("/edit /tmp/missing.mp4", { queue });
  assert.equal(result.ok, false);
  assert.equal(result.job.status, "failed");
  assert.match(result.job.error, /clipfarm ingest failed: no such file/);
});

test("a missing clipfarm binary says how to build it instead of hanging", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-runner-missing-"));
  const runner = createClipfarmRunner({
    clipfarm: join(dir, "does-not-exist"),
    ffmpeg: join(dir, "does-not-exist"),
    workspaceRoot: join(dir, "work"),
  });
  const queue = createVideoQueue({ runner, writeOutput: () => join(dir, "out.mp4"), now: () => FIXED_NOW });
  const result = await handleVideoRequest("/edit /tmp/in.mp4", { queue });
  assert.equal(result.ok, false);
  assert.match(result.job.error, /clipfarm is not built|ENOENT/);
});

/* ---------- R-013 #37: pipeline metrics ---------- */

test("fake clock: time to first cut and render time per output minute are recorded and shown", async () => {
  let clock = 1000;
  const records = [];
  const queue = createVideoQueue({
    now: () => clock,
    onMetrics: (record) => records.push(record),
    writeOutput: ({ job, name }) => `/out/${job.id}-${name}`,
    runner: async (job, ctx) => {
      let at = clock;
      const step = (stage, category, ms) => {
        const startedAt = at;
        at += ms;
        clock = at;
        ctx.stage({ stage, category, tool: "clipfarm", startedAt, finishedAt: at, ms });
      };
      step("ingest", "autoclip", 4000);
      step("refine", "cut", 1000);
      step("export", "export", 4000);
      return { ok: true, outputs: [{ tempPath: "/tmp/vid-1/edit.mp4", name: "edit.mp4" }], outputSeconds: 30 };
    },
  });
  const result = await handleVideoRequest("/edit /tmp/in.mp4 make it 30 seconds", { queue });
  assert.equal(result.ok, true, result.job.error);
  const m = result.job.metrics;
  assert.equal(m.firstCutMs, 5000, "job start 1000 to refine end 6000");
  assert.equal(m.firstCutKind, "cut");
  assert.equal(m.renderMs, 4000);
  assert.equal(m.outputSeconds, 30);
  assert.equal(m.renderMsPerMinute, 8000, "4000 ms of render divided by 0.5 output minutes");
  assert.equal(m.totalMs, 9000);
  const line = videoMetricsLine(result.job);
  assert.match(line, /first cut: 5\.00 s \(cut decision\)/);
  assert.match(line, /render: 8\.00 s per output minute/);
  assert.match(videoJobLine(result.job), /first cut: 5\.00 s/);
  assert.equal(result.metricsLine, line);
  assert.equal(records.length, 1, "one JSON record per run");
  assert.deepEqual(records[0], videoMetricsRecord(result.job));
  assert.equal(records[0].firstCutMs, 5000);
  assert.equal(records[0].renderMsPerMinute, 8000);
  const status = await handleVideoRequest("/status", { queue });
  assert.match(status.line, /vid-1 · done/);
  assert.match(status.line, /first cut: 5\.00 s/);
  assert.match(status.metricsLine, /render: 8\.00 s per output minute/);
});

test("property: first rendered export stands in when the run has no refine step, and unknown output stays unknown", async () => {
  for (let round = 0; round < 24; round += 1) {
    let clock = 2000;
    const withRefine = round % 3 === 0;
    const withDuration = round % 2 === 1;
    const ingestMs = 300 + round * 17;
    const refineMs = 200 + round * 5;
    const exportMs = 500 + round * 11;
    const records = [];
    const queue = createVideoQueue({
      now: () => clock,
      onMetrics: (record) => records.push(record),
      writeOutput: ({ job, name }) => `/out/${job.id}-${name}`,
      runner: async (job, ctx) => {
        let at = clock;
        const step = (stage, category, ms) => {
          const startedAt = at;
          at += ms;
          clock = at;
          ctx.stage({ stage, category, tool: "clipfarm", startedAt, finishedAt: at, ms });
        };
        step("ingest", "autoclip", ingestMs);
        if (withRefine) step("refine", "cut", refineMs);
        step("export", "export", exportMs);
        return {
          ok: true,
          outputs: [{ tempPath: `/tmp/vid-1/r${round}.mp4`, name: `r${round}.mp4` }],
          ...(withDuration ? { outputSeconds: 20 + round } : {}),
        };
      },
    });
    const result = await handleVideoRequest(`/edit /tmp/r${round}.mp4${withRefine ? " make it 30 seconds" : ""}`, { queue });
    assert.equal(result.ok, true, result.job.error);
    const m = result.job.metrics;
    const expectedFirst = ingestMs + (withRefine ? refineMs : exportMs);
    assert.equal(m.firstCutMs, expectedFirst, `round ${round}: first cut from job start`);
    assert.equal(m.firstCutKind, withRefine ? "cut" : "rendered");
    assert.equal(m.renderMs, exportMs);
    if (withDuration) {
      assert.equal(m.outputSeconds, 20 + round);
      assert.equal(m.renderMsPerMinute, exportMs / ((20 + round) / 60));
      assert.match(result.metricsLine, /per output minute/);
    } else {
      assert.equal(m.outputSeconds, null);
      assert.equal(m.renderMsPerMinute, null, "no output length means no made-up per-minute number");
      assert.match(result.metricsLine, /render: unknown \(output length unknown\)/);
      assert.doesNotMatch(result.metricsLine, /render: 0/);
    }
    assert.equal(records.length, 1, `round ${round}: one record per run`);
    assert.equal(records[0].renderMsPerMinute, m.renderMsPerMinute);
    assert.equal(records[0].firstCutKind, m.firstCutKind);
  }
});

test("property: an unfinished refine step keeps first cut null; export never stands in for it", async () => {
  for (let round = 0; round < 24; round += 1) {
    let clock = 1000 + round * 29;
    const ingestMs = 150 + round * 7;
    const refineMs = 300 + round * 11;
    const exportMs = 250 + round * 13;
    const queue = createVideoQueue({
      now: () => clock,
      writeOutput: ({ job, name }) => `/out/${job.id}-${name}`,
      runner: async (job, ctx) => {
        let at = clock;
        const startedAt = at;
        at += ingestMs;
        ctx.stage({ stage: "ingest", category: "autoclip", tool: "clipfarm", startedAt, finishedAt: at, ms: ingestMs });
        clock = at;
        const refineStart = at;
        ctx.stage({ stage: "refine", category: "cut", tool: "clipfarm", startedAt: refineStart, finishedAt: null, ms: refineMs });
        clock = refineStart + refineMs;
        const exportStart = clock;
        clock += exportMs;
        ctx.stage({ stage: "export", category: "export", tool: "clipfarm", startedAt: exportStart, finishedAt: clock, ms: exportMs });
        return { ok: true, outputs: [{ tempPath: `/tmp/vid-1/u${round}.mp4`, name: `u${round}.mp4` }], outputSeconds: 30 };
      },
    });
    const result = await handleVideoRequest(`/edit /tmp/u${round}.mp4 make it 30 seconds`, { queue });
    assert.equal(result.ok, true, result.job.error);
    const m = result.job.metrics;
    assert.equal(m.firstCutMs, null, `round ${round}: a run with an unfinished refine step has no first cut yet`);
    assert.equal(m.firstCutKind, "", `round ${round}: export must not be labelled a rendered first cut`);
    assert.match(result.metricsLine, /first cut: unknown/);
    assert.doesNotMatch(result.metricsLine, /rendered cut/);
  }
});

test("the real runner times stages, reads output length from the clipfarm project, and the CLI prints both numbers", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-metrics-"));
  const fixture = join(dir, "fake-clipfarm.mjs");
  writeFileSync(fixture, [
    "import { mkdirSync, writeFileSync } from \"node:fs\";",
    "import { join } from \"node:path\";",
    "const args = process.argv.slice(2);",
    "if (args[0] === \"ingest\") {",
    "  const dir = join(process.env.CLIPFARM_HOME, \"projects\");",
    "  mkdirSync(dir, { recursive: true });",
    "  writeFileSync(join(dir, \"proj-1.json\"), JSON.stringify({ id: \"proj-1\", clips: [{ start: 0, end: 15 }, { start: 15, end: 45 }] }));",
    "  console.log(JSON.stringify([{ id: \"proj-1\", clips: 2, duration: 120 }]));",
    "  process.exit(0);",
    "}",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"video-bytes\"); console.log(\"exported\"); process.exit(0); }",
    "if (args[0] === \"export-all\") { const at = args.indexOf(\"--out\"); mkdirSync(args[at + 1], { recursive: true }); writeFileSync(args[at + 1] + \"/clip-1.mp4\", \"video-bytes\"); console.log(JSON.stringify([{ path: args[at + 1] + \"/clip-1.mp4\" }])); process.exit(0); }",
    "if (args[0] === \"refine\") { console.log(\"refined\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  const wrapper = join(dir, "fake-clipfarm");
  writeFileSync(wrapper, `#!/bin/sh\nexec "${process.execPath}" "${fixture}" "$@"\n`);
  chmodSync(wrapper, 0o755);
  const home = join(dir, "video-home");
  try {
    const env = { ...process.env, AVANTE_VIDEO_HOME: home, CLIPFARM_BIN: wrapper, CLIPFARM_FFMPEG: wrapper };
    const run = spawnSync(process.execPath, ["scripts/ava-video.mjs", "edit", "/tmp/interview.mp4"], { cwd: ROOT, encoding: "utf8", env });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.match(run.stdout, /first cut: /);
    assert.match(run.stdout, /per output minute/);
    const metricsPath = join(home, "metrics.jsonl");
    assert.ok(existsSync(metricsPath), "metrics.jsonl is written beside jobs.json");
    const lines = readFileSync(metricsPath, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(lines.length, 1, "one JSON record for the run");
    const record = lines[0];
    assert.equal(record.id, "vid-1");
    assert.equal(record.kind, "edit");
    assert.equal(record.status, "done");
    assert.ok(Number.isFinite(record.firstCutMs) && record.firstCutMs >= 0, "first cut was timed for real");
    assert.equal(record.firstCutKind, "rendered", "no refine step, so the first rendered export is the marker");
    assert.equal(record.outputSeconds, 15, "single export uses the first clip duration");
    assert.ok(Number.isFinite(record.renderMs) && record.renderMs >= 0);
    assert.equal(record.renderMsPerMinute, record.renderMs / (15 / 60));
    const status = spawnSync(process.execPath, ["scripts/ava-video.mjs", "status"], { cwd: ROOT, encoding: "utf8", env });
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /first cut: /);
    assert.match(status.stdout, /per output minute/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("createVideoHost writes exactly one metrics record per finished run, including cancel", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-metrics-cancel-"));
  const fixture = join(dir, "fake-clipfarm.mjs");
  writeFileSync(fixture, [
    "import { mkdirSync, writeFileSync } from \"node:fs\";",
    "import { join } from \"node:path\";",
    "const args = process.argv.slice(2);",
    "if (args[0] === \"ingest\") {",
    "  const dir = join(process.env.CLIPFARM_HOME, \"projects\");",
    "  mkdirSync(dir, { recursive: true });",
    "  writeFileSync(join(dir, \"proj-1.json\"), JSON.stringify({ id: \"proj-1\", clips: [{ start: 0, end: 15 }] }));",
    "  console.log(JSON.stringify([{ id: \"proj-1\" }]));",
    "  process.exit(0);",
    "}",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"video-bytes\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  try {
    const host = createVideoHost({
      home: join(dir, "home"),
      clipfarm: [process.execPath, fixture],
      ffmpeg: [process.execPath, fixture],
    });
    const done = await cliVideoInvoke({ argv: ["edit", "/tmp/a.mp4"], queue: host.queue });
    assert.equal(done.ok, true, done.job?.error);
    const queued = host.queue.enqueue(parseVideoRequest("/edit /tmp/b.mp4"));
    host.queue.cancel(queued.id);
    await host.queue.run(queued.id);
    const lines = readFileSync(host.paths.metrics, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(lines.length, 2, "one record for the done run and one for the cancelled run");
    assert.deepEqual(lines.map((line) => line.status).sort(), ["cancelled", "done"]);
    assert.equal(new Set(lines.map((line) => line.id)).size, 2);
    const cancelled = lines.find((line) => line.status === "cancelled");
    assert.equal(cancelled.firstCutMs, null);
    assert.equal(cancelled.renderMsPerMinute, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the desktop pipeline panel and preview show both numbers, and unknown stays unknown", () => {
  const done = { id: "vid-1", kind: "edit", status: "done", metrics: { firstCutMs: 5000, firstCutKind: "cut", renderMs: 4000, outputSeconds: 30, renderMsPerMinute: 8000 } };
  const unknown = { id: "vid-2", kind: "clip", status: "done", metrics: { firstCutMs: 1200, firstCutKind: "rendered", renderMs: 300, outputSeconds: null, renderMsPerMinute: null } };
  const view = desktopView({ videoJobs: [done, unknown], now: FIXED_NOW });
  assert.equal(view.pipeline.title, "Clip pipeline");
  assert.equal(view.pipeline.rows.length, 2);
  assert.match(view.pipeline.rows[0].line, /first cut: 5\.00 s \(cut decision\)/);
  assert.match(view.pipeline.rows[0].line, /render: 8\.00 s per output minute/);
  assert.match(view.pipeline.rows[1].line, /render: unknown \(output length unknown\)/);
  assert.doesNotMatch(view.pipeline.rows[1].line, /render: 0/);
  assert.match(view.pipeline.line, /vid-2 · first cut: 1\.20 s/);
  const html = readFileSync(join(ROOT, "examples/ava-desktop/index.html"), "utf8");
  const example = readFileSync(join(ROOT, "examples/ava-desktop/ava-desktop.js"), "utf8");
  assert.match(html, /id="pipeline"/);
  assert.match(html, /Clip pipeline/);
  assert.match(example, /VIDEO_JOBS/);
  assert.match(example, /videoJobs: VIDEO_JOBS/);
  assert.match(example, /pipeline-line/);
});

/* ---------- R-191: caption receipts report only verified output ---------- */

test("R-191: plan states caption intent, never a finished burn-in", () => {
  for (const text of ["/edit /tmp/a.mp4 make it 30 seconds, captions", "/captions /tmp/a.mp4"]) {
    const plan = planVideoJob(parseVideoRequest(text), { outDir: "/tmp/out" });
    assert.equal(plan.note.includes("\n"), false, "the plan note is one line");
    assert.doesNotMatch(plan.note, /captions burned in/, "a plan is prospective, not export proof");
    assert.match(plan.note, /caption/);
  }
});

test("R-191: done receipt never claims burned-in captions without export evidence", async () => {
  const request = parseVideoRequest("/edit /tmp/in.mp4 make it 30 seconds, captions");
  for (const files of [[], [{ name: "short.mp4" }], [{ name: "short.mp4" }, { name: "short.srt" }]]) {
    const note = videoDoneNote(request, { files });
    assert.equal(note.includes("\n"), false, "the note is one line");
    assert.doesNotMatch(note, /captions burned in/, `no evidence, no claim: ${JSON.stringify(files)}`);
    assert.match(note, /caption burn-in not verified/, "absent evidence is named, not painted as confirmed absence");
  }
  assert.match(videoDoneNote(request, { files: [{ name: "short.mp4" }], captionsBurnedIn: true }), /captions burned in/);
  const { queue } = makeQueue({
    runner: async () => ({ ok: true, outputs: [{ tempPath: "/tmp/short.mp4", name: "short.mp4" }] }),
  });
  const result = await handleVideoRequest("/edit /tmp/in.mp4 captions", { queue });
  assert.equal(result.job.status, "done");
  assert.match(result.note, /caption burn-in not verified/);
  assert.doesNotMatch(result.note, /captions burned in/);
});

test("R-191: clipfarm runner reports burn-in only from project caption evidence and a video", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-video-caption-evidence-"));
  const fixture = join(dir, "fake-clipfarm.mjs");
  writeFileSync(fixture, [
    "import { mkdirSync, readFileSync, writeFileSync } from \"node:fs\";",
    "import { join } from \"node:path\";",
    "const args = process.argv.slice(2);",
    "const home = process.env.CLIPFARM_HOME;",
    "const file = join(home, \"projects\", \"proj-1.json\");",
    "if (args[0] === \"ingest\") { mkdirSync(join(home, \"projects\"), { recursive: true }); writeFileSync(file, JSON.stringify({ id: \"proj-1\", clips: [{ start: 0, end: 5, captions: [] }] })); console.log(JSON.stringify([{ id: \"proj-1\", clips: 1 }])); process.exit(0); }",
    "if (args[0] === \"refine\") { const p = JSON.parse(readFileSync(file, \"utf8\")); if (process.env.FAKE_CAPTIONS === \"1\") p.clips[0].captions = [{ text: \"hello\", start: 0, end: 1 }]; writeFileSync(file, JSON.stringify(p)); console.log(\"refined\"); process.exit(0); }",
    "if (args[0] === \"export\") { const at = args.indexOf(\"--out\"); writeFileSync(args[at + 1], \"video-bytes\"); if (process.env.FAKE_SRT === \"1\") writeFileSync(args[at + 1].replace(/\\.mp4$/, \".srt\"), \"1\\n00:00:00,000 --> 00:00:01,000\\nhello\\n\"); console.log(\"exported\"); process.exit(0); }",
    "process.exit(0);",
  ].join("\n"));
  const previous = { captions: process.env.FAKE_CAPTIONS, srt: process.env.FAKE_SRT };
  try {
    for (const [captions, srt, expected] of [["0", "0", /caption burn-in not verified/], ["0", "1", /caption burn-in not verified/], ["1", "0", /captions burned in/]]) {
      process.env.FAKE_CAPTIONS = captions;
      process.env.FAKE_SRT = srt;
      const home = join(dir, `home-${captions}-${srt}`);
      const runner = createClipfarmRunner({
        clipfarm: [process.execPath, fixture],
        ffmpeg: [process.execPath, fixture],
        clipfarmHome: home,
        workspaceRoot: join(dir, `work-${captions}-${srt}`),
      });
      const queue = createVideoQueue({
        runner,
        writeOutput({ output }) { return output.tempPath; },
        now: () => FIXED_NOW,
      });
      const result = await handleVideoRequest("/edit /tmp/interview.mp4 captions", { queue });
      assert.equal(result.ok, true, result.job?.error);
      assert.match(result.note, expected, `captions=${captions} srt=${srt}: ${result.note}`);
      assert.equal(result.note.includes("\n"), false);
    }
  } finally {
    if (previous.captions === undefined) delete process.env.FAKE_CAPTIONS; else process.env.FAKE_CAPTIONS = previous.captions;
    if (previous.srt === undefined) delete process.env.FAKE_SRT; else process.env.FAKE_SRT = previous.srt;
    rmSync(dir, { recursive: true, force: true });
  }
});
