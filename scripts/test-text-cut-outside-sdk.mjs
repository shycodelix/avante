#!/usr/bin/env node
/* R-439 (pass 52): text cuts outside the SDK keep whole code points. */
import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { cutTextAt } from "../packages/avante-engine-sdk/src/text-cut.js";
import { parseFeed } from "../packages/feed/index.js";
import { teamCode } from "../packages/esports/index.js";
import { lintSource } from "../packages/avante-engine/src/design/lint.js";
import { lintMotion } from "../packages/avante-engine/src/design/motion-gate.js";
import { createArtifacts } from "./lib/artifact-store.mjs";
import { transcribeVoiceNote } from "./lib/fcc-voice.mjs";
import { planOrder } from "./bot-order.mjs";
import { saveNote } from "./ava-browse-proof.mjs";
import { runWhisper } from "./whisper-worker.mjs";
import { main as fccMain } from "./ava-fcc.mjs";
import * as syncModule from "./avante-sync.mjs";

const EMOJI = "😀";
const SUPP = "𝄞";
const LONE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const noLone = (value, label) => assert.doesNotMatch(String(value), LONE, label);
const temp = (name) => mkdtempSync(join(tmpdir(), `cut-outside-${name}-`));

function cutPair(label, cap, cut, prefix = "") {
  for (const ch of [EMOJI, SUPP]) {
    const room = cap - prefix.length;
    const atCap = cut(prefix + "a".repeat(room) + ch + "tail");
    assert.equal(atCap, prefix + "a".repeat(room), `${label} at cap (${ch})`);
    noLone(atCap, `${label} at cap (${ch})`);
    const edge = cut(prefix + "a".repeat(room - 1) + ch + "tail");
    assert.equal(edge, prefix + "a".repeat(room - 1), `${label} boundary (${ch})`);
    noLone(edge, `${label} boundary (${ch})`);
    const exact = cut(prefix + "a".repeat(room) + "tail");
    assert.equal(exact, prefix + "a".repeat(room), `${label} exact prefix (${ch})`);
  }
}

test("R-439 feed summaries cut at 280 whole code points", () => {
  cutPair("feed description", 280, (body) =>
    parseFeed(`<item><title>T</title><link>https://example.com/a</link><description>${body}</description></item>`, { source: "s", fetchedAt: "x" })[0].summary,
  );
  cutPair("feed summary", 280, (body) =>
    parseFeed(`<entry><title>T</title><link href="https://example.com/b"/><summary>${body}</summary></entry>`, { source: "s", fetchedAt: "x" })[0].summary,
  );
});

test("R-439 team codes cut at 3 and 4 whole code points", () => {
  cutPair("teamCode single word", 3, (body) => teamCode(body, "").toLowerCase());
  for (const ch of [EMOJI, SUPP]) {
    const initials = teamCode(`${ch} ${ch} ${ch}`, "");
    assert.equal(initials, `${ch}${ch}`, `teamCode initials at cap 4 (${ch})`);
    noLone(initials, `teamCode initials (${ch})`);
    const two = teamCode(`${ch}ab`, "");
    assert.equal(two, `${ch}A`, `teamCode at cap 3 (${ch})`);
    noLone(two, `teamCode (${ch})`);
    const edge = teamCode(`ab${ch}tail`, "");
    assert.equal(edge, "AB", `teamCode boundary (${ch})`);
    noLone(edge, `teamCode boundary (${ch})`);
  }
});

test("R-439 engine design and motion findings cut at 120 whole code points", () => {
  cutPair("design lint", 120, (body) =>
    lintSource(`${body} #000`, { file: "x.css" }).find((finding) => finding.rule === "no-pure-black-white").text,
  );
  cutPair("motion gate", 120, (body) =>
    lintMotion(`.a {\n  ${body} 200ms;\n}`, { file: "x.css" }).find((finding) => finding.line === 2).text,
  "transition: ");
});

test("R-439 artifact yes phrase and by cut at 160 and 80 whole code points", async () => {
  const home = temp("artifacts");
  try {
    const runtime = createArtifacts({ home });
    const record = async (phrase, by) => {
      const prepared = await runtime.prepareWrite("create_artifact", { kind: "doc", title: "T", data: { body: "x" } });
      return runtime.recordYes(prepared.confirmation.id, { phrase, by });
    };
    for (const ch of [EMOJI, SUPP]) {
      const phraseAt = await record(`yes ${"a".repeat(156)}${ch}tail`, "user");
      assert.equal(phraseAt.confirmation.phrase, `yes ${"a".repeat(156)}`, `phrase at cap (${ch})`);
      noLone(phraseAt.confirmation.phrase, `phrase at cap (${ch})`);
      const phraseEdge = await record(`yes ${"a".repeat(155)}${ch}tail`, "user");
      assert.equal(phraseEdge.confirmation.phrase, `yes ${"a".repeat(155)}`, `phrase boundary (${ch})`);
      noLone(phraseEdge.confirmation.phrase, `phrase boundary (${ch})`);
      const byAt = await record("yes", `${"b".repeat(80)}${ch}tail`);
      assert.equal(byAt.confirmation.by, "b".repeat(80), `by at cap (${ch})`);
      noLone(byAt.confirmation.by, `by at cap (${ch})`);
      const byEdge = await record("yes", `${"b".repeat(79)}${ch}tail`);
      assert.equal(byEdge.confirmation.by, "b".repeat(79), `by boundary (${ch})`);
      noLone(byEdge.confirmation.by, `by boundary (${ch})`);
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("R-439 yes phrase cut equals cutTextAt at 160", () => {
  const input = `yes ${"a".repeat(156)}tail`;
  assert.equal(cutTextAt(input, 160), `yes ${"a".repeat(156)}`);
});

test("R-439 fcc voice error reason cuts at 200 whole code points", async () => {
  const dir = temp("fcc-voice");
  const file = join(dir, "note.ogg");
  writeFileSync(file, "x");
  const fakeSpawn = (text) => () => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {};
    queueMicrotask(() => {
      child.stderr.emit("data", Buffer.from(text));
      child.emit("close", 1);
    });
    return child;
  };
  try {
    for (const ch of [EMOJI, SUPP]) {
      for (const [body, expected, label] of [
        [`${"a".repeat(200)}${ch}tail`, "a".repeat(200), "at cap"],
        [`${"a".repeat(199)}${ch}tail`, "a".repeat(199), "boundary"],
      ]) {
        const result = await transcribeVoiceNote(file, { spawnImpl: fakeSpawn(body), timeoutMs: 1000 });
        assert.equal(result.ok, false);
        const prefix = "fcc voice: could not read the note (";
        const suffix = "); the bot keeps its normal send path";
        assert.ok(result.line.startsWith(prefix) && result.line.endsWith(suffix), label);
        const reason = result.line.slice(prefix.length, result.line.length - suffix.length);
        assert.equal(reason, expected, `fcc voice ${label} (${ch})`);
        noLone(reason, `fcc voice ${label} (${ch})`);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-439 bot order title cuts at 77 plus ellipsis with whole code points", () => {
  const owner = "8576940346";
  for (const ch of [EMOJI, SUPP]) {
    const atCap = planOrder(`fix ${"a".repeat(73)}${ch}tail`, { owner });
    assert.equal(atCap.allowed, true);
    assert.equal(atCap.title, `fix ${"a".repeat(73)}...`, `bot order at cap (${ch})`);
    noLone(atCap.title, `bot order at cap (${ch})`);
    const edge = planOrder(`fix ${"a".repeat(72)}${ch}tail`, { owner });
    assert.equal(edge.allowed, true);
    assert.equal(edge.title, `fix ${"a".repeat(72)}...`, `bot order boundary (${ch})`);
    noLone(edge.title, `bot order boundary (${ch})`);
  }
  const under = planOrder("fix short", { owner });
  assert.equal(under.title, "fix short");
});

test("R-439 browse proof note cuts at 2000 whole code points", () => {
  const dir = temp("browse-proof");
  try {
    const cut = (body) => {
      const saved = saveNote({ read: { url: "https://example.com", title: "T", text: body }, dir, date: "2026-12-24" });
      const content = readFileSync(saved.file, "utf8");
      const marker = "- Read: 2026-12-24\n\n";
      return content.slice(content.indexOf(marker) + marker.length).slice(0, -1);
    };
    cutPair("browse note", 2000, cut);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-439 whisper errors cut ffmpeg and whisper details at 400 whole code points", () => {
  const dir = temp("whisper");
  try {
    const audioWav = join(dir, "note.wav");
    const audioM4a = join(dir, "note.m4a");
    const model = join(dir, "model.bin");
    writeFileSync(audioWav, "x");
    writeFileSync(audioM4a, "x");
    writeFileSync(model, "x");
    const cut = (branch, body) => {
      const options = {
        audio: branch === "ffmpeg" ? audioM4a : audioWav,
        model,
        outDir: join(dir, "out"),
        [branch === "ffmpeg" ? "spawnFfmpeg" : "spawn"]: () => ({ status: 1, stderr: body }),
      };
      try {
        runWhisper(options);
        assert.fail("runWhisper must throw on a failed child");
      } catch (error) {
        const prefix = `local ${branch} exited 1: `;
        assert.ok(error.message.startsWith(prefix), error.message);
        return error.message.slice(prefix.length);
      }
    };
    cutPair("ffmpeg detail", 400, (body) => cut("ffmpeg", body));
    cutPair("whisper detail", 400, (body) => cut("whisper", body));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-439 ava-fcc test reply cuts at 120 whole code points", async () => {
  const home = temp("ava-fcc");
  try {
    for (const ch of [EMOJI, SUPP]) {
      for (const [body, expected, label] of [
        [`${"a".repeat(120)}${ch}tail`, "a".repeat(120), "at cap"],
        [`${"a".repeat(119)}${ch}tail`, "a".repeat(119), "boundary"],
      ]) {
        const lines = [];
        const code = await fccMain(["test"], {
          env: { ...process.env, HOME: home },
          stdout: (line) => lines.push(line),
          stderr: () => {},
          client: { turn: async () => ({ ok: true, endpointUrl: "http://x", model: "m", text: body }) },
        });
        assert.equal(code, 0);
        const replyLine = lines.find((line) => line.startsWith("reply: "));
        assert.equal(replyLine, `reply: ${expected}`, `ava-fcc ${label} (${ch})`);
        noLone(replyLine, `ava-fcc ${label} (${ch})`);
      }
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("R-439 avante-sync API error detail cuts at 200 whole code points", async () => {
  const original = globalThis.fetch;
  try {
    for (const ch of [EMOJI, SUPP]) {
      for (const [body, expected, label] of [
        [`${"a".repeat(200)}${ch}tail`, "a".repeat(200), "at cap"],
        [`${"a".repeat(199)}${ch}tail`, "a".repeat(199), "boundary"],
      ]) {
        globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => body });
        const result = await syncModule.call("token", "GET", "/x");
        assert.equal(result.ok, false);
        assert.equal(result.detail, expected, `avante-sync ${label} (${ch})`);
        noLone(result.detail, `avante-sync ${label} (${ch})`);
      }
    }
  } finally {
    globalThis.fetch = original;
  }
});
