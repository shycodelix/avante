/* ---------------------------------------------------------------------------
   test-ava-self-check-surfaces — R-226: `/selfcheck <manifest.json> [--out dir]`
   answers on the bot CLI, the desktop command list and Telegram.

   Invariants:
   1. One parser handles all three surfaces; a non-command returns null.
   2. A manifest inside the root runs through runSelfCheck and reports done only
      when the check passed; a failed check makes no done claim.
   3. A manifest path outside the root is refused before any file read or run.
   4. SLASH_COMMANDS, TELEGRAM_COMMANDS and DESKTOP_COMMANDS all advertise
      selfcheck, so help and completion cannot drift from the handler.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { runSelfCheckCommand, parseSelfCheckCommand, selfCheckCommandLine } from "../packages/avante-engine-sdk/src/self-check-command.js";
import { SLASH_COMMANDS, TELEGRAM_COMMANDS } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { DESKTOP_COMMANDS } from "../packages/avante-engine-sdk/src/ava-desktop.js";

const writeManifest = (root, name, checks) => {
  const path = join(root, name);
  writeFileSync(path, JSON.stringify({
    version: 1,
    task: "surface self-check",
    allowedCommands: ["node"],
    checks,
  }), "utf8");
  return name;
};

test("parser reads the manifest and optional out directory on every surface", () => {
  const parsed = parseSelfCheckCommand("/selfcheck checks/self.json --out evidence/run");
  assert.deepEqual(parsed, { manifestPath: "checks/self.json", out: "evidence/run" });
  assert.equal(parseSelfCheckCommand("selfcheck checks/self.json"), null);
  assert.equal(parseSelfCheckCommand("please run a self check"), null);
  assert.equal(selfCheckCommandLine("bot"), "usage: /selfcheck <manifest.json> [--out <dir>]");
});

test("all three command surfaces advertise selfcheck", () => {
  assert.ok(SLASH_COMMANDS.some((entry) => entry.id === "selfcheck"));
  assert.ok(TELEGRAM_COMMANDS.some((entry) => entry.id === "selfcheck"));
  assert.ok(DESKTOP_COMMANDS.some((entry) => entry.id === "selfcheck"));
});

test("bot, desktop and Telegram run a passing manifest and report done", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-surface-"));
  const manifestPath = writeManifest(root, "self.json", [
    { id: "prints", command: "node", args: ["-e", "console.log('surface check ok')"] },
  ]);
  for (const surface of ["bot", "desktop", "telegram"]) {
    const result = await runSelfCheckCommand({
      text: `/selfcheck ${manifestPath} --out evidence/${surface}`,
      root,
      surface,
    });
    assert.equal(result.handled, true);
    assert.equal(result.ok, true, `${surface} passes`);
    assert.equal(result.done, true, `${surface} claims done only after a pass`);
    assert.equal(result.attempts, 1);
    assert.equal(result.limit, 2);
    assert.match(result.reply, /self-check: passed on attempt 1\/2/);
    assert.ok(existsSync(join(root, "evidence", surface, "self-check.json")));
  }
});

test("a failing manifest is reported not done on chat surfaces", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-fail-surface-"));
  const manifestPath = writeManifest(root, "fail.json", [
    { id: "fails", command: "node", args: ["-e", "console.error('broken'); process.exit(4)"] },
  ]);
  const result = await runSelfCheckCommand({ text: `/selfcheck ${manifestPath}`, root, surface: "telegram" });
  assert.equal(result.handled, true);
  assert.equal(result.ok, false);
  assert.equal(result.done, false);
  assert.equal(result.status, "exhausted");
  assert.equal(result.attempts, 1, "chat has no fix callback, so it stops after the first failure");
  assert.match(result.reply, /self-check: failed .*not done/);
  assert.doesNotMatch(result.reply, /done: 1 check ran/);
});

test("a manifest outside the root or a missing file is refused without running", async () => {
  const root = mkdtempSync(join(tmpdir(), "avante-self-scope-"));
  const outside = mkdtempSync(join(tmpdir(), "avante-self-outside-"));
  const outsideManifest = writeManifest(outside, "outside.json", [
    { id: "writes", command: "node", args: ["-e", "console.log('should not run')"] },
  ]);
  const result = await runSelfCheckCommand({
    text: `/selfcheck ${join(outside, outsideManifest)}`,
    root,
    surface: "bot",
  });
  assert.equal(result.handled, true);
  assert.equal(result.ok, false);
  assert.equal(result.status, "refused");
  assert.equal(result.done, false);
  const missing = await runSelfCheckCommand({ text: "/selfcheck nope.json", root, surface: "bot" });
  assert.equal(missing.status, "missing");
  assert.equal(missing.ok, false);
  const usage = await runSelfCheckCommand({ text: "/selfcheck", root, surface: "desktop" });
  assert.equal(usage.status, "usage");
  assert.match(usage.reply, /usage: \/selfcheck/);
  assert.equal(await runSelfCheckCommand({ text: "hello", root }), null);
});
