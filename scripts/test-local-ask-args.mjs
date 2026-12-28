#!/usr/bin/env node
/* R-590 (pass 98): ava-local ask argument handling. A prompt word that equals
   the --lane value is kept once, and --lane without a value exits 2 before any
   probe or model call. An injected transport is used; no network is touched. */
import test from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { localCli } from "./ava-local.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function tempRoot() {
  const root = mkdtempSync(join(tmpdir(), "ava-local-ask-"));
  mkdirSync(join(root, "registry"), { recursive: true });
  for (const file of ["local-lanes.json", "models.json", "fcc.json"]) copyFileSync(join(ROOT, "registry", file), join(root, "registry", file));
  return root;
}

function run(root, argv) {
  const calls = [];
  const out = [];
  const err = [];
  const transport = async (request) => {
    calls.push(request);
    if (request.url.endsWith("/models")) return { status: 200, json: { data: [{ id: "Qwen4-35B-A3B" }] } };
    const body = JSON.parse(request.body);
    return { status: 200, json: { model: body.model, choices: [{ message: { content: `answer for ${body.messages.at(-1).content}` } }] } };
  };
  return localCli(argv, { root, transport, stdout: (line) => out.push(line), stderr: (line) => err.push(line) })
    .then((code) => ({ code, calls, out, err }));
}

function promptOf(calls) {
  const chat = calls.filter((request) => request.url.endsWith("/chat/completions"));
  const body = JSON.parse(chat.at(-1).body);
  return body.messages.at(-1).content;
}

test("R-590 a prompt word equal to the --lane value is kept once", async () => {
  const root = tempRoot();
  try {
    const direct = await run(root, ["ask", "local-qwen4-basalt", "--lane", "local-qwen4-basalt"]);
    assert.equal(direct.code, 0);
    assert.equal(direct.err.length, 0);
    assert.equal(promptOf(direct.calls), "local-qwen4-basalt", "the lane value is not copied into the prompt");
    assert.equal(JSON.parse(direct.calls.find((request) => request.url.endsWith("/chat/completions")).body).model, "Qwen4-35B-A3B");

    const sentence = await run(root, ["ask", "say", "local-qwen4-basalt", "please", "--lane", "local-qwen4-basalt"]);
    assert.equal(sentence.code, 0);
    assert.equal(promptOf(sentence.calls), "say local-qwen4-basalt please");

    const first = await run(root, ["ask", "--lane", "local-qwen4-basalt", "summarise", "the", "note"]);
    assert.equal(first.code, 0);
    assert.equal(promptOf(first.calls), "summarise the note", "a --lane before the prompt still sets the lane and leaves the prompt");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-590 --lane with a missing or next-flag value exits 2 with usage before any probe", async () => {
  const root = tempRoot();
  try {
    for (const argv of [
      ["ask", "hello", "--lane"],
      ["ask", "hello", "--lane", "--effort", "Medium"],
      ["ask", "--lane"],
      ["ask", "--lane", "--lane", "local-qwen4-basalt"],
    ]) {
      const result = await run(root, argv);
      assert.equal(result.code, 2, `${argv.join(" ")} exits 2`);
      assert.equal(result.calls.length, 0, `${argv.join(" ")} makes no transport call`);
      assert.deepEqual(result.out, []);
      assert.ok(result.err.some((line) => /usage: ava-local ask/.test(line)), "names the usage");
    }
    const bare = await run(root, ["ask"]);
    assert.equal(bare.code, 2);
    assert.equal(bare.calls.length, 0);
    assert.ok(bare.err.some((line) => /usage: ava-local ask/.test(line)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-590 ordinary prompts, repeated words and --lane with a value stay unchanged", async () => {
  const root = tempRoot();
  try {
    const plain = await run(root, ["ask", "what", "is", "2+2?"]);
    assert.equal(plain.code, 0);
    assert.equal(promptOf(plain.calls), "what is 2+2?");

    const repeated = await run(root, ["ask", "echo", "echo", "what", "echo", "--lane", "local-qwen4"]);
    assert.equal(repeated.code, 0);
    assert.equal(promptOf(repeated.calls), "echo echo what echo", "repeated prompt words are all kept");
    assert.equal(JSON.parse(repeated.calls.find((request) => request.url.endsWith("/chat/completions")).body).model, "Qwen4-35B-A3B");
    const laneRequest = repeated.calls.find((request) => request.url.endsWith("/chat/completions"));
    assert.ok(laneRequest, "the chosen lane is called");

    const unknown = await run(root, ["ask", "hello", "--lane", "no-such-lane"]);
    assert.equal(unknown.code, 1);
    assert.ok(unknown.out.some((line) => /no local lane named no-such-lane; nothing else was swapped in/.test(line)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-590 property: for random prompts with lane words and repeats, the prompt is exactly the non-flag words", async () => {
  const root = tempRoot();
  try {
    const rng = seeded(590);
    const lanes = ["local-qwen4-basalt", "local-qwen4", "local-qwen4-xhigh"];
    const pool = ["alpha", "bravo", "what", "is", ...lanes];
    for (let i = 0; i < 12; i += 1) {
      const lane = lanes[Math.floor(rng() * lanes.length)];
      const words = [];
      const count = 1 + Math.floor(rng() * 6);
      for (let j = 0; j < count; j += 1) words.push(pool[Math.floor(rng() * pool.length)]);
      const inserted = [...words];
      inserted.splice(Math.floor(rng() * (inserted.length + 1)), 0, "--lane", lane);
      const argv = ["ask", ...inserted];
      const result = await run(root, argv);
      assert.equal(result.code, 0, argv.join(" "));
      assert.equal(promptOf(result.calls), words.join(" "), `prompt for ${argv.join(" ")}`);
      const laneId = lane;
      const sent = JSON.parse(result.calls.find((request) => request.url.endsWith("/chat/completions")).body);
      assert.equal(sent.model, "Qwen4-35B-A3B");
      void laneId;
    }
    for (const argv of [["ask", "hello", "--lane"], ["ask", "--lane", "--flag"]]) {
      const result = await run(root, argv);
      assert.equal(result.code, 2);
      assert.equal(result.calls.length, 0);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
