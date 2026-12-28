#!/usr/bin/env node
/* R-588 (pass 98): Telegram /feed, /learn and /note route to the feed journal
   with surface telegram. Unrelated text stays on the generic model path and
   writes nothing. No token, network or paid model is used. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FEEDS_PATH, feedState } from "../packages/avante-engine-sdk/src/feeds.js";
import * as botModule from "./ava-telegram-bot.mjs";

const { feedCommandReply, runTelegramBot } = botModule;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function tempRoot() {
  const root = mkdtempSync(join(tmpdir(), "ava-telegram-feed-"));
  mkdirSync(join(root, "docs"), { recursive: true });
  mkdirSync(join(root, "memory"), { recursive: true });
  writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
  return root;
}

const readJournal = (root) => {
  try {
    return readFileSync(join(root, FEEDS_PATH), "utf8");
  } catch {
    return "";
  }
};

test("R-588 /feed, /note and /learn write one Telegram feed line and /feed list shows them", () => {
  assert.equal(typeof feedCommandReply, "function", "feedCommandReply is exported");
  const root = tempRoot();
  try {
    const first = feedCommandReply({ text: "/feed remember this: the staging moon is cheese", root, day: "2026-12-28" });
    assert.equal(first.handled, true);
    assert.equal(first.ok, true);
    assert.ok(first.reply && first.reply.length > 0);
    assert.equal(readJournal(root).trim().split("\n").length, 1);

    const second = feedCommandReply({ text: "/note remember the milk", root, day: "2026-12-28" });
    assert.equal(second.handled, true);
    assert.equal(second.ok, true);
    assert.equal(second.feed.kind, "note");
    assert.equal(readJournal(root).trim().split("\n").length, 2);

    const third = feedCommandReply({ text: "/learn https://github.com/shycodelix/avante", root, day: "2026-12-28" });
    assert.equal(third.handled, true);
    assert.equal(third.ok, true);
    assert.equal(readJournal(root).trim().split("\n").length, 3);

    const lines = readJournal(root).trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(lines.length, 3);
    assert.ok(lines.every((line) => line.kind === "feed" || line.text || line.data), "each line is a feed record");
    const feeds = feedState(readJournal(root)).feeds;
    assert.equal(feeds.length, 3);
    assert.deepEqual(feeds.map((feed) => feed.source.surface), ["telegram", "telegram", "telegram"]);
    assert.deepEqual(feeds.map((feed) => feed.kind), ["message", "note", "repo"]);

    const before = readJournal(root);
    const list = feedCommandReply({ text: "/feed list", root, day: "2026-12-28" });
    assert.equal(list.handled, true);
    assert.equal(list.ok, true);
    for (const feed of feeds) assert.ok(list.reply.includes(feed.id), `list shows ${feed.id}`);
    assert.equal(readJournal(root), before, "/feed list writes nothing");

    const unrelated = feedCommandReply({ text: "hello, what is the weather", root, day: "2026-12-28" });
    assert.equal(unrelated, null, "unrelated text is not a feed command");
    assert.equal(readJournal(root), before, "unrelated text writes nothing");
    assert.equal(feedCommandReply({ text: "remember this: plain phrase", root, day: "2026-12-28" }), null, "plain prose stays on the model path");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-588 a secret in a Telegram feed never reaches the journal or the reply", () => {
  const root = tempRoot();
  const secret = "sk-abcdefghijklmnop";
  try {
    const out = feedCommandReply({ text: `/feed remember this: my key is ${secret}`, root, day: "2026-12-28" });
    assert.equal(out.handled, true);
    assert.equal(out.ok, true);
    assert.ok(!out.reply.includes(secret), "reply hides the secret");
    assert.ok(!readJournal(root).includes(secret), "journal hides the secret");
    assert.match(readJournal(root), /\[redacted\]|redacted/);
    const listed = feedCommandReply({ text: "/feed list", root, day: "2026-12-28" });
    assert.ok(!listed.reply.includes(secret), "list reply hides the secret");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-588 property: every /feed, /note and /learn turn appends exactly one telegram line; other text appends none", () => {
  assert.equal(typeof feedCommandReply, "function", "feedCommandReply is exported");
  const root = tempRoot();
  try {
    const rng = seeded(588);
    const words = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot"];
    const verbs = ["/feed", "/note", "/learn"];
    for (let i = 0; i < 18; i += 1) {
      const verb = verbs[i % verbs.length];
      const text = `${verb} item${i} ${words[Math.floor(rng() * words.length)]}`;
      const before = feedState(readJournal(root)).feeds.length;
      const out = feedCommandReply({ text, root, day: "2026-12-28" });
      assert.equal(out.handled, true, text);
      assert.equal(out.ok, true, text);
      const feeds = feedState(readJournal(root)).feeds;
      assert.equal(feeds.length, before + 1, `${text} adds one line`);
      assert.equal(feeds.at(-1).source.surface, "telegram");
      assert.ok(feeds.at(-1).text.includes(`item${i}`));
    }
    const before = readJournal(root);
    for (const text of ["hello there", "/feedish nonsense", "/note", "/rules", "/lesson a lesson", "", "   "]) {
      const out = feedCommandReply({ text, root, day: "2026-12-28" });
      if (text === "/note") {
        assert.equal(out.handled, true, "/note without text asks for words");
        assert.equal(out.ok, false);
      } else {
        assert.equal(out, null, `unrelated ${JSON.stringify(text)} returns null`);
      }
    }
    if (readJournal(root) === before) {
      // /note without a body must not write a line either.
      assert.equal(feedState(before).feeds.length, 18);
    }
    assert.equal(readJournal(root), before, "refused and unrelated turns never write");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-588 the bot loop sends the scrubbed feed reply and does not call the model", async () => {
  assert.equal(typeof feedCommandReply, "function", "feedCommandReply must exist before the loop test");
  const root = tempRoot();
  const sent = [];
  let modelCalls = 0;
  const updates = [
    { update_id: 1, message: { text: "/feed remember this: loop saved this", chat: { id: 77 } } },
    { update_id: 2, message: { text: "/note loop note body", chat: { id: 77 } } },
  ];
  const transport = {
    getUpdates: async () => updates.splice(0),
    sendMessage: async (payload) => {
      sent.push(payload);
      return { ok: true };
    },
  };
  const client = {
    turn: async () => {
      modelCalls += 1;
      return { ok: true, text: "model reply" };
    },
  };
  try {
    const code = await runTelegramBot({
      env: { TELEGRAM_BOT_TOKEN: "test-token", HOME: root, AVANTE_CHAT_SECRETS: join(root, "chat-secrets.json") },
      transport,
      client,
      once: true,
      root,
      stdout: () => {},
      stderr: () => {},
    });
    assert.equal(code, 0);
    assert.equal(modelCalls, 0, "feed commands never reach the model");
    assert.equal(sent.length, 2);
    assert.ok(sent.every((payload) => payload.chatId === 77));
    assert.ok(sent.every((payload) => /saved|ask|what/i.test(payload.text)), "replies are the feed replies");
    const feeds = feedState(readJournal(root)).feeds;
    assert.equal(feeds.length, 2);
    assert.ok(feeds.every((feed) => feed.source.surface === "telegram"));
    assert.ok(feeds.some((feed) => feed.text.includes("loop saved this")));
    assert.ok(feeds.some((feed) => feed.kind === "note" && feed.text.includes("loop note body")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
