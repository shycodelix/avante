/* ---------------------------------------------------------------------------
   R-587: renaming an unknown chat is refused before any write.

   Fail-before on master `c66c2dd7f`: `renameChat("", "ghost", "x")` returns
   created:true and appends a `rename` line, so `chatState()` afterwards shows
   a chat `ghost` that never existed; the CLI `--rename ghost "x"` writes the
   file too. Pass-after: refused with `no such chat` and the file is untouched.

   Invariants proved:
   - rename only changes an existing chat; an unknown name is refused with
     `no such chat` and no line is written or file created;
   - the store stays append-only: the old text is always a prefix of the new
     text, and a same-title rename writes nothing;
   - archive and restore still refuse unknown chats and keep a renamed title;
   - a bad store line still throws instead of being guessed at.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { archiveChat, chatState, liveChats, renameChat, restoreChat } from "../packages/avante-engine-sdk/src/chats.js";

const NOON = Date.parse("2026-12-28T12:00:00Z");
const withMain = `${JSON.stringify({ kind: "chat", chat: "main", title: "the port", day: "2026-12-14" })}\n`;

function cli(args) {
  return execFileSync(process.execPath, ["scripts/ava-chat.mjs", ...args], { encoding: "utf8" });
}

test("R-587: renaming an unknown chat on an empty store is refused and writes nothing", () => {
  const out = renameChat("", "ghost", "x", NOON);
  assert.deepEqual(out, { text: "", created: false, reason: "no such chat" });
  assert.deepEqual(chatState(out.text), [], "no ghost chat appears");
});

test("R-587: renaming an unknown chat next to a real chat leaves the store bytes unchanged", () => {
  const out = renameChat(withMain, "ghost", "x", NOON);
  assert.equal(out.created, false);
  assert.equal(out.reason, "no such chat");
  assert.equal(out.text, withMain);
  assert.deepEqual(chatState(out.text).map((entry) => entry.chat), ["main"]);
});

test("R-587: CLI rename of an unknown chat refuses and does not create or change the file", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-chat-rename-"));
  try {
    const missing = join(dir, "chats.jsonl");
    const printed = cli(["--file", missing, "--rename", "ghost", "x"]);
    assert.match(printed, /No change: no such chat\./);
    assert.equal(existsSync(missing), false, "no store file was created");
    const file = join(dir, "existing.jsonl");
    writeFileSync(file, withMain, "utf8");
    const before = readFileSync(file, "utf8");
    const out = cli(["--file", file, "--rename", "ghost", "x"]);
    assert.match(out, /No change: no such chat\./);
    assert.equal(readFileSync(file, "utf8"), before, "the store bytes are unchanged");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-587: renaming a real chat still appends one line and keeps earlier behaviour", () => {
  const renamed = renameChat(withMain, "main", "the Ava port", NOON);
  assert.equal(renamed.created, true);
  assert.equal(renamed.text.startsWith(withMain), true, "append-only: old text is a prefix");
  assert.equal(renamed.text, `${withMain}${JSON.stringify({ kind: "rename", chat: "main", title: "the Ava port", day: "2026-12-28" })}\n`);
  assert.equal(chatState(renamed.text)[0].title, "the Ava port");
  assert.equal(renameChat(renamed.text, "main", "the Ava port", NOON).created, false, "same title writes nothing");
  const renamedAgain = renameChat(renamed.text, "main", "port two", NOON);
  assert.equal(renamedAgain.created, true);
  assert.equal(chatState(renamedAgain.text)[0].title, "port two");
  assert.equal(chatState(renamedAgain.text)[0].renamed, 2);
  assert.throws(() => renameChat(withMain, "main", "bad\ntitle", NOON), /one line/);
  assert.equal(renameChat(withMain, "main", "   ", NOON).reason, "a rename needs a chat and a title");
});

test("R-587: archive and restore still refuse unknown chats and keep the renamed title", () => {
  const renamed = renameChat(withMain, "main", "the Ava port", NOON).text;
  assert.equal(archiveChat(renamed, "ghost", NOON).reason, "no such chat");
  assert.equal(restoreChat(renamed, "ghost", NOON).reason, "no such chat");
  const archived = archiveChat(renamed, "main", NOON);
  assert.equal(archived.created, true);
  assert.deepEqual(liveChats(archived.text), []);
  assert.deepEqual(liveChats(archived.text, { all: true }).map((entry) => entry.title), ["the Ava port"]);
  const restored = restoreChat(archived.text, "main", NOON);
  assert.equal(restored.created, true);
  assert.equal(chatState(restored.text)[0].title, "the Ava port");
  assert.equal(restoreChat(restored.text, "main", NOON).reason, "not archived");
  assert.equal(archiveChat(archived.text, "main", NOON).reason, "already archived");
});

test("R-587: bad store lines are still refused instead of guessed at", () => {
  assert.throws(() => renameChat("{}\n", "main", "x", NOON), /no known kind/);
  assert.throws(() => renameChat(withMain, "main", "x", NOON).text && chatState("not json\n"), /not JSON/);
});
