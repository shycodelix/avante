#!/usr/bin/env node
/* R-433: user and AI text cuts stay on whole Unicode code points.
   Each target below used a direct slice; the emoji at the cut left a lone
   high surrogate in visible text or an error message. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBrowseTool, isReadOnlyPage, knowledgeNote } from "../packages/avante-engine-sdk/src/ava-browse.js";
import { changedFilesCard, formatDesktopAnswer } from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { applyArtifactOps, evaluateFormula } from "../packages/avante-engine-sdk/src/artifacts.js";
import { causeFrom } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { createApps } from "../packages/avante-engine-sdk/src/apps.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

function fakePage(text) {
  return {
    url: () => "https://example.com/",
    goto: async () => {},
    title: async () => "Example",
    text: async () => text,
    links: async () => [],
    click: async () => {},
    type: async () => {},
    screenshot: async () => {},
    eval: async () => "",
  };
}

test("R-433 ava-browse: read, knowledgeNote and read-only detection keep a cut emoji whole", async () => {
  const long = `${"a".repeat(19999)}😀tail`;
  const tool = createBrowseTool({ pageLike: fakePage(long) });
  await tool.open("https://example.com/");
  const read = await tool.read();
  assert.equal(read.text.length, 19999);
  assert.doesNotMatch(read.text, loneSurrogate);
  assert.equal(read.text, "a".repeat(19999));

  const body = `${"b".repeat(3999)}😀tail`;
  const note = knowledgeNote({ url: "https://example.com/facts", title: "Facts", text: body });
  assert.equal(note.text.length, 3999);
  assert.doesNotMatch(note.text, loneSurrogate);
  assert.equal(isReadOnlyPage({ title: "Sign in", text: "sign in to" }), true);
  const browseSource = readFileSync(join(root, "packages", "avante-engine-sdk", "src", "ava-browse.js"), "utf8");
  assert.doesNotMatch(browseSource, /\.slice\(0, (?:4000|20000)\)/);
});

test("R-433 ava-desktop: headline, bullets and one-line cuts keep a cut emoji whole", () => {
  const headline = `${"h".repeat(159)}😀tail`;
  const bullet = `${"b".repeat(299)}😀tail`;
  const answer = formatDesktopAnswer(`# ${headline}\n- ${bullet}`);
  assert.equal(answer.headline, "h".repeat(159));
  assert.equal(answer.bullets[0], "b".repeat(299));
  assert.doesNotMatch(answer.headline, loneSurrogate);
  assert.doesNotMatch(answer.bullets[0], loneSurrogate);

  const longPath = `${"p".repeat(398)}😀tail`;
  const card = changedFilesCard([{ path: longPath, additions: 1, deletions: 0 }]);
  assert.equal(card.files[0].path, `${"p".repeat(398)}…`);
  assert.doesNotMatch(card.files[0].path, loneSurrogate);
});

test("R-433 artifacts: formula error and replace_text error keep a cut emoji whole", () => {
  const bad = `${"@".repeat(11)}😀tail`;
  assert.throws(() => evaluateFormula(`1+${bad}`, {}), (error) => {
    assert.doesNotMatch(error.message, loneSurrogate);
    assert.ok(error.message.length < 80);
    return true;
  });

  const find = `${"q".repeat(39)}😀tail`;
  assert.throws(() => applyArtifactOps("doc", { body: "hello" }, [{ op: "replace_text", find, replace: "x" }]), (error) => {
    assert.doesNotMatch(error.message, loneSurrogate);
    assert.match(error.message, /text not found/);
    return true;
  });
});

test("R-433 ai-cli: causeFrom cuts output at 300 units on a whole code point", () => {
  const line = `src/app.js:12 ${"c".repeat(285)}😀tail`;
  const cause = causeFrom(line);
  assert.ok(cause.length <= 300);
  assert.doesNotMatch(cause, loneSurrogate);
  assert.equal(cause, `src/app.js:12 ${"c".repeat(285)}`);
});

test("R-433 apps: recorded yes phrase and by use whole-code-point cuts", async () => {
  const registry = { apps: [{ id: "demo", name: "Demo", auth: "pat", scopes: ["write"], connect: { command: "demo login" }, readTools: [], writeTools: [{ id: "send", title: "Send", kind: "write", confirm: true }] }] };
  let journal = "";
  const store = {
    read: () => journal,
    append: (line) => { journal += line; return journal; },
  };
  const apps = createApps({
    registry,
    secretStore: { get: async () => ({ token: "tok", kind: "pat" }), list: () => new Map(), all: () => [] },
    store,
    transport: async () => ({ status: 200, headers: {}, json: { id: "ok" } }),
    now: () => Date.parse("2026-12-24T03:00:00Z"),
  });
  const prepared = await apps.run("demo", "send", { body: "hello" });
  assert.ok(prepared.confirmation?.id);
  const phrase = `yes ${"x".repeat(155)}😀tail`;
  const by = `${"u".repeat(79)}😀tail`;
  const recorded = await apps.recordYes(prepared.confirmation.id, { phrase, by });
  assert.ok(recorded.ok);
  assert.ok(recorded.confirmation.phrase.length <= 160);
  assert.ok(recorded.confirmation.by.length <= 80);
  assert.doesNotMatch(recorded.confirmation.phrase, loneSurrogate);
  assert.doesNotMatch(recorded.confirmation.by, loneSurrogate);
  assert.equal(recorded.confirmation.phrase, `yes ${"x".repeat(155)}`);
  assert.equal(recorded.confirmation.by, "u".repeat(79));
});

test("R-433 property: the shared helper matches slice away from the boundary and never splits a pair", async () => {
  const { cutTextAt } = await import("../packages/avante-engine-sdk/src/text-cut.js");
  const rng = seeded(48);
  const alphabet = ["a", "b", " ", "é", "😀", "🚀", "\t"];
  for (let i = 0; i < 200; i += 1) {
    let text = "";
    const length = Math.floor(rng() * 80);
    for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
    const max = Math.floor(rng() * 80);
    const out = cutTextAt(text, max);
    assert.ok(out.length <= max, `max ${max}, got ${out.length}`);
    assert.doesNotMatch(out, loneSurrogate, `sample ${i}`);
    assert.equal(out, text === out ? text : text.slice(0, out.length));
    if (text.length <= max) assert.equal(out, text);
  }
  const source = readFileSync(join(root, "packages", "avante-engine-sdk", "src", "text-cut.js"), "utf8");
  assert.match(source, /function cutTextAt/);
});
