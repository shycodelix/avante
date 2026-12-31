#!/usr/bin/env node
/* R-519 (pass 87): feed export file output. The CLI can write the exact
   Markdown or JSON export to a file, reports the row count and path, refuses
   an existing target without --force, validates format/status before touching
   the target, and never changes the feed journal. Real CLI subprocesses. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as feedLib from "../packages/avante-engine-sdk/src/feeds.js";

const { addFeed, feedState, reviewFeed } = feedLib;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-feed.mjs");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), "ava-feed-export-file-"));
  mkdirSync(join(root, "memory"), { recursive: true });
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- keep secrets out\n");
  return root;
}

function sampleJournal() {
  let journal = "";
  const first = addFeed(journal, { text: "reviewed note about quokkas", kind: "note", licence: "MIT" }, { day: "2026-12-20", surface: "telegram" });
  journal = reviewFeed(first.text, first.id, { decision: "reviewed", by: "andy", day: "2026-12-20" }).text;
  const second = addFeed(journal, { text: "fresh link https://example.test/zebra", kind: "link", licence: "CC-BY-4.0" }, { day: "2026-12-21", surface: "desktop" });
  journal = second.text;
  const third = addFeed(journal, { text: "rejected note about lanterns", kind: "note", licence: "Apache-2.0" }, { day: "2026-12-22", surface: "cli" });
  journal = reviewFeed(third.text, third.id, { decision: "rejected", by: "andy", day: "2026-12-22" }).text;
  return { journal, ids: [first.id, second.id, third.id] };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("R-519 real CLI --output writes exact Markdown and JSON, reports the count and path, and keeps the journal", () => {
  const root = makeRoot();
  try {
    const { journal, ids } = sampleJournal();
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    const cases = [
      { format: "markdown", status: "", count: ids.length, ext: "md" },
      { format: "markdown", status: "reviewed", count: 1, ext: "md" },
      { format: "json", status: "new", count: 1, ext: "json" },
      { format: "json", status: "", count: ids.length, ext: "json" },
    ];
    for (const entry of cases) {
      const baseArgs = ["export", "--format", entry.format, "--root", root];
      if (entry.status) baseArgs.push("--status", entry.status);
      const baseline = runCli(baseArgs);
      assert.equal(baseline.status, 0, baseline.stderr);
      const expected = feedLib.exportFeeds(feedState(journal).feeds, { format: entry.format, status: entry.status });
      assert.equal(baseline.stdout, expected + "\n", "stdout export is unchanged");
      const target = join(root, `backup-${entry.format}-${entry.status || "all"}.${entry.ext}`);
      const run = runCli([...baseArgs, "--output", target]);
      assert.equal(run.status, 0, run.stderr);
      assert.ok(existsSync(target), "export file exists");
      assert.equal(readFileSync(target, "utf8"), expected, "file bytes are the exact export");
      assert.equal(run.stdout, `wrote ${entry.count} feed(s) to ${target}\n`);
      assert.equal(readFileSync(journalPath, "utf8"), journal, "journal bytes unchanged");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-519 overwrite guard, flag validation and write errors leave target and journal unchanged", () => {
  const root = makeRoot();
  try {
    const { journal } = sampleJournal();
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    const target = join(root, "existing.md");
    writeFileSync(target, "KEEP\n");
    const baseline = runCli(["export", "--format", "markdown", "--root", root]);
    assert.equal(baseline.status, 0, baseline.stderr);

    const refused = runCli(["export", "--format", "markdown", "--root", root, "--output", target]);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /already exists; use --force to overwrite/);
    assert.equal(readFileSync(target, "utf8"), "KEEP\n");
    assert.equal(readFileSync(journalPath, "utf8"), journal);

    for (const bad of [
      ["export", "--format", "xml", "--root", root, "--output", target, "--force"],
      ["export", "--status", "archived", "--root", root, "--output", target, "--force"],
    ]) {
      const run = runCli(bad);
      assert.equal(run.status, 2, run.stderr);
      assert.match(run.stderr, /format must be markdown or json|status must be new, reviewed or rejected/);
      assert.equal(readFileSync(target, "utf8"), "KEEP\n", "bad export flags do not touch the target");
      assert.equal(readFileSync(journalPath, "utf8"), journal);
    }

    for (const bad of [
      ["export", "--root", root, "--output"],
      ["export", "--root", root, "--output", "--force"],
      ["export", "--root", root, "--force"],
    ]) {
      const run = runCli(bad);
      assert.equal(run.status, 2, run.stderr);
      assert.match(run.stderr, /--output needs a file path|--force needs --output/);
      assert.equal(readFileSync(target, "utf8"), "KEEP\n");
      assert.equal(readFileSync(journalPath, "utf8"), journal);
    }

    const forced = runCli(["export", "--format", "markdown", "--root", root, "--output", target, "--force"]);
    assert.equal(forced.status, 0, forced.stderr);
    const expected = feedLib.exportFeeds(feedState(journal).feeds, { format: "markdown", status: "" });
    assert.equal(baseline.stdout, expected + "\n");
    assert.equal(readFileSync(target, "utf8"), expected, "--force writes the exact export bytes");
    assert.equal(forced.stdout, `wrote 3 feed(s) to ${target}\n`);
    assert.equal(readFileSync(journalPath, "utf8"), journal);

    writeFileSync(target, "KEEP\n");
    const directory = runCli(["export", "--root", root, "--output", root, "--force"]);
    assert.equal(directory.status, 1);
    assert.match(directory.stderr, /cannot write/);
    assert.equal(readFileSync(target, "utf8"), "KEEP\n");
    const missingParent = join(root, "missing-dir", "out.md");
    const missing = runCli(["export", "--root", root, "--output", missingParent]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /cannot write/);
    assert.ok(!existsSync(missingParent));
    assert.equal(readFileSync(journalPath, "utf8"), journal);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-519 property: random feeds and every status/format give the exact export bytes in the file, count correct, no secret leak, no journal change", () => {
  const root = makeRoot();
  try {
    const rng = seeded(519);
    const statuses = ["new", "reviewed", "rejected"];
    const kinds = ["message", "note", "link", "repo", "document", "screenshot"];
    const licences = ["MIT", "Apache-2.0", "CC-BY-4.0", "unknown"];
    const secret = "sk-abcdefghijklmnop";
    let journal = "";
    for (let i = 0; i < 30; i += 1) {
      const added = addFeed(journal, {
        text: `token-${i}- ${i === 0 ? secret : "saved feed words"}`,
        kind: kinds[Math.floor(rng() * kinds.length)],
        licence: licences[Math.floor(rng() * licences.length)],
        url: `https://example.test/p${i}`,
      }, { day: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`, surface: i % 2 ? "cli" : "telegram" });
      journal = added.text;
      const status = statuses[Math.floor(rng() * statuses.length)];
      if (status === "reviewed") journal = reviewFeed(journal, added.id, { decision: "reviewed", by: "andy" }).text;
      if (status === "rejected") journal = reviewFeed(journal, added.id, { decision: "rejected", by: "andy" }).text;
    }
    const feeds = feedState(journal).feeds;
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    let index = 0;
    for (const format of ["markdown", "json"]) {
      for (const status of ["", ...statuses]) {
        const expected = feeds.filter((feed) => !status || feed.status === status).length;
        const baseArgs = ["export", "--format", format, "--root", root];
        if (status) baseArgs.push("--status", status);
        const baseline = runCli(baseArgs);
        assert.equal(baseline.status, 0, baseline.stderr);
        const target = join(root, `property-${index}.out`);
        index += 1;
        const write = runCli([...baseArgs, "--output", target]);
        assert.equal(write.status, 0, write.stderr);
        const bytes = readFileSync(target, "utf8");
        const expectedBytes = feedLib.exportFeeds(feeds, { format, status });
        assert.equal(bytes, expectedBytes, `file equals export bytes for ${format}/${status || "all"}`);
        assert.equal(baseline.stdout, expectedBytes + "\n", `stdout export unchanged for ${format}/${status || "all"}`);
        assert.ok(!bytes.includes(secret), "export file never leaks the stored secret");
        assert.equal(write.stdout, `wrote ${expected} feed(s) to ${target}\n`);
        assert.equal(readFileSync(journalPath, "utf8"), journal, "journal unchanged by file export");
        writeFileSync(target, "KEEP\n");
        const refuse = runCli([...baseArgs, "--output", target]);
        assert.equal(refuse.status, 1, `existing target refused for ${format}/${status || "all"}`);
        assert.equal(readFileSync(target, "utf8"), "KEEP\n");
        assert.equal(readFileSync(journalPath, "utf8"), journal);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* R-528: exercise the real entrypoint, never the actual checkout's state. */
function withExportFixture(run) {
  const scratch = mkdtempSync(join(tmpdir(), "ava-feed-protected-"));
  try {
    const root = join(scratch, "effective");
    for (const part of ["memory", "plans", ".internal", ".git", "docs", "exports"]) mkdirSync(join(root, part), { recursive: true });
    const journal = sampleJournal().journal;
    const journalPath = join(root, "memory", "feeds.jsonl");
    writeFileSync(journalPath, journal);
    writeFileSync(join(root, "docs", "andrew-rules.md"), "# Rules\n\n## Rules\n\n- synthetic only\n");
    return run({ scratch, root, journal, journalPath });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function exportCli(root, output, force = false, { cli = CLI, cwd = root, format = "markdown", timeout = 10000 } = {}) {
  const args = [cli, "export", "--root", root, "--format", format];
  if (output !== undefined) args.push("--output", output);
  if (force) args.push("--force");
  return spawnSync(process.execPath, args, { cwd, encoding: "utf8", timeout });
}

function fileSnapshot(path) {
  let st;
  try { st = lstatSync(path, { bigint: true }); } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  return { dev: st.dev, ino: st.ino, nlink: st.nlink, mode: st.mode,
    bytes: st.isFile() ? readFileSync(path) : null,
    link: st.isSymbolicLink() ? readlinkSync(path) : null };
}

function assertProtectedExport(run, context) {
  assert.ifError(run.error); // a timeout/hang is not a successful refusal
  assert.equal(run.status, 1, context);
  assert.equal(run.stdout, "", context);
  assert.match(run.stderr, /cannot write/, context);
  assert.doesNotMatch(run.stderr, /use --force/, context);
}

function tryLink(t, create) {
  try { create(); return true; } catch (error) {
    if (!["EPERM", "EACCES", "ENOSYS", "ENOTSUP", "EOPNOTSUPP"].includes(error.code)) throw error;
    t.skip(`host cannot create this link: ${error.code}`);
    return false;
  }
}

for (const [label, spelling] of [
  ["absolute", f => f.journalPath], ["relative", () => "memory/feeds.jsonl"],
  ["dot", () => "./memory/./feeds.jsonl"], ["parent", () => "exports/../memory/feeds.jsonl"],
]) {
  test(`R-528 refuses journal overwrite through ${label} path before truncation`, () => withExportFixture(f => {
    const before = fileSnapshot(f.journalPath);
    const ordinary = exportCli(f.root, spelling(f));
    const forced = exportCli(f.root, spelling(f), true);
    assertProtectedExport(forced, label);
    assertProtectedExport(ordinary, label);
    assert.deepEqual(fileSnapshot(f.journalPath), before, "live journal bytes and inode unchanged");
  }));
}

for (const name of ["memory/lessons.jsonl", "plans/jobs.json", ".internal/state.json", ".git/config", "docs/andrew-rules.md", "status.json", "avante.manifest.json", "package.json", "package-lock.json", ".env", ".env.local"]) {
  test(`R-528 refuses force and no-force export to protected ${name}`, () => withExportFixture(f => {
    const path = join(f.root, name);
    if (!existsSync(path)) writeFileSync(path, "SYNTHETIC KEEP\n");
    const before = fileSnapshot(path), journalBefore = fileSnapshot(f.journalPath);
    const ordinary = exportCli(f.root, name);
    const forced = exportCli(f.root, name, true);
    assertProtectedExport(forced, name);
    assertProtectedExport(ordinary, name);
    assert.deepEqual(fileSnapshot(path), before);
    assert.deepEqual(fileSnapshot(f.journalPath), journalBefore);
  }));
}

for (const name of ["memory/feeds.jsonl", "plans/jobs.json", ".internal/missing", ".git/missing", "docs/andrew-rules.md", "status.json", ".env.local"]) {
  for (const force of [false, true]) test(`R-528 refuses ${force ? "force" : "ordinary"} creation of absent protected ${name}`, () => withExportFixture(f => {
    const path = join(f.root, name);
    rmSync(path, { force: true });
    const before = fileSnapshot(path);
    assert.equal(before, null);
    assertProtectedExport(exportCli(f.root, name, force), name);
    assert.equal(fileSnapshot(path), null, "protected path remains absent");
  }));
}

test("R-528 rejects a target symlink before following it even to a legitimate ordinary file", t => withExportFixture(f => {
  const referent = join(f.root, "exports", "target.md"), link = join(f.root, "exports", "alias.md");
  writeFileSync(referent, "KEEP\n");
  if (!tryLink(t, () => symlinkSync(referent, link, "file"))) return;
  const before = [fileSnapshot(referent), fileSnapshot(link), fileSnapshot(f.journalPath)];
  const ordinary = exportCli(f.root, link);
  const forced = exportCli(f.root, link, true);
  assertProtectedExport(forced, link);
  assertProtectedExport(ordinary, link);
  assert.deepEqual([fileSnapshot(referent), fileSnapshot(link), fileSnapshot(f.journalPath)], before);
}));

test("R-528 rejects dangling target symlinks without creating their referent", t => withExportFixture(f => {
  const referent = join(f.root, "exports", "absent.md"), link = join(f.root, "exports", "dangling.md");
  if (!tryLink(t, () => symlinkSync(referent, link, "file"))) return;
  const before = fileSnapshot(link);
  const ordinary = exportCli(f.root, link);
  const forced = exportCli(f.root, link, true);
  assertProtectedExport(forced, link);
  assertProtectedExport(ordinary, link);
  assert.equal(fileSnapshot(referent), null);
  assert.deepEqual(fileSnapshot(link), before);
}));

test("R-528 refuses target hardlinks without corrupting journal or aliases", t => withExportFixture(f => {
  const link = join(f.root, "exports", "hardlink.md");
  if (!tryLink(t, () => linkSync(f.journalPath, link))) return;
  const before = [fileSnapshot(f.journalPath), fileSnapshot(link)];
  assert.equal(before[0].nlink, 2n);
  const ordinary = exportCli(f.root, link);
  const forced = exportCli(f.root, link, true);
  assertProtectedExport(forced, link);
  assertProtectedExport(ordinary, link);
  assert.deepEqual([fileSnapshot(f.journalPath), fileSnapshot(link)], before);
}));

test("R-528 refuses target symlink and symlinked-parent entry into protected memory", t => withExportFixture(f => {
  const link = join(f.root, "exports", "journal-link.md"), directory = join(f.root, "exports", "parent-link");
  if (!tryLink(t, () => symlinkSync(f.journalPath, link, "file"))) return;
  if (!tryLink(t, () => symlinkSync(join(f.root, "memory"), directory, "dir"))) return;
  const before = [fileSnapshot(f.journalPath), fileSnapshot(link), fileSnapshot(directory)];
  const parent = exportCli(f.root, join(directory, "feeds.jsonl"), true);
  const target = exportCli(f.root, link, true);
  assertProtectedExport(parent, directory);
  assertProtectedExport(target, link);
  assert.deepEqual([fileSnapshot(f.journalPath), fileSnapshot(link), fileSnapshot(directory)], before);
}));

test("R-528 protects an effective root's canonical alias and relocated protected directory", t => withExportFixture(f => {
  const alias = join(f.scratch, "effective-alias"), external = join(f.scratch, "relocated-memory");
  mkdirSync(external);
  const relocated = join(external, "feeds.jsonl"); writeFileSync(relocated, f.journal);
  rmSync(join(f.root, "memory"), { recursive: true });
  if (!tryLink(t, () => symlinkSync(external, join(f.root, "memory"), "dir"))) return;
  if (!tryLink(t, () => symlinkSync(f.root, alias, "dir"))) return;
  const before = [fileSnapshot(relocated), fileSnapshot(join(f.root, "memory")), fileSnapshot(alias)];
  const canonical = exportCli(alias, relocated, true, { cwd: f.root });
  const absent = join(external, "not-yet-created.jsonl");
  const missing = exportCli(alias, absent, false, { cwd: f.root });
  assertProtectedExport(canonical, relocated);
  assertProtectedExport(missing, absent);
  assert.deepEqual([fileSnapshot(relocated), fileSnapshot(join(f.root, "memory")), fileSnapshot(alias)], before);
  assert.equal(fileSnapshot(absent), null);
}));

for (const name of ["memory/feeds.jsonl", "memory/lessons.jsonl", "plans/jobs.json", "status.json", ".env.local"]) {
  test(`R-528 protects direct referent of relocated ${name}`, t => withExportFixture(f => {
    const external = join(f.scratch, "relocated-file");
    const path = join(f.root, name);
    writeFileSync(external, name === "memory/feeds.jsonl" ? f.journal : "SYNTHETIC KEEP\n");
    rmSync(path, { force: true });
    if (!tryLink(t, () => symlinkSync(external, path, "file"))) return;
    const before = [fileSnapshot(external), fileSnapshot(path)];
    assertProtectedExport(exportCli(f.root, external, true), name);
    assert.deepEqual([fileSnapshot(external), fileSnapshot(path)], before);
  }));
}

test("R-528 protects absent rules file under a symlinked docs parent", t => withExportFixture(f => {
  const external = join(f.scratch, "relocated-docs"), path = join(external, "andrew-rules.md");
  mkdirSync(external);
  rmSync(join(f.root, "docs"), { recursive: true });
  if (!tryLink(t, () => symlinkSync(external, join(f.root, "docs"), "dir"))) return;
  const before = fileSnapshot(join(f.root, "docs"));
  assertProtectedExport(exportCli(f.root, path), path);
  assert.equal(fileSnapshot(path), null);
  assert.deepEqual(fileSnapshot(join(f.root, "docs")), before);
}));

test("R-528 rejects nonregular FIFO targets without attempting to open them", t => withExportFixture(f => {
  const path = join(f.root, "exports", "fifo");
  const made = spawnSync("mkfifo", [path], { encoding: "utf8" });
  if (made.error?.code === "ENOENT" || /not supported|permission denied/i.test(made.stderr || "")) { t.skip("host cannot create FIFO"); return; }
  assert.equal(made.status, 0, made.stderr);
  assert.ok(lstatSync(path).isFIFO());
  const before = fileSnapshot(path);
  assertProtectedExport(exportCli(f.root, path, true, { timeout: 2500 }), path);
  assert.deepEqual(fileSnapshot(path), before);
}));

function copyDisposableCli(scratch) {
  // Copy code/dependencies only, with no actual memory, plans, config or .git.
  // The entrypoint's import.meta.url now defines a distinct synthetic default root.
  const defaultRoot = join(scratch, "default-checkout");
  for (const part of ["scripts", "packages", "vendor", "memory", "docs"]) mkdirSync(join(defaultRoot, part), { recursive: true });
  cpSync(CLI, join(defaultRoot, "scripts", "ava-feed.mjs"));
  cpSync(join(ROOT, "scripts", "lib"), join(defaultRoot, "scripts", "lib"), { recursive: true });
  const sdk = "packages/avante-engine-sdk";
  mkdirSync(join(defaultRoot, sdk), { recursive: true });
  cpSync(join(ROOT, sdk, "src"), join(defaultRoot, sdk, "src"), { recursive: true });
  cpSync(join(ROOT, sdk, "package.json"), join(defaultRoot, sdk, "package.json"));
  for (const dep of ["collapse-white-space", "email-regex", "fecha", "normalize-newline", "pluralize", "slash", "slugify"]) {
    cpSync(join(ROOT, "vendor", dep), join(defaultRoot, "vendor", dep), { recursive: true });
  }
  writeFileSync(join(defaultRoot, "package.json"), '{"type":"module","name":"synthetic-default"}\n');
  return { defaultRoot, cli: join(defaultRoot, "scripts", "ava-feed.mjs") };
}

test("R-528 protects distinct default checkout even with explicit --root, using disposable actual CLI code", () => withExportFixture(f => {
  const { defaultRoot, cli } = copyDisposableCli(f.scratch);
  const journal = join(defaultRoot, "memory", "feeds.jsonl"), absent = join(defaultRoot, ".env.local");
  writeFileSync(journal, "SYNTHETIC DEFAULT KEEP\n");
  const before = [fileSnapshot(journal), fileSnapshot(f.journalPath)];
  const force = exportCli(f.root, journal, true, { cli });
  const create = exportCli(f.root, absent, false, { cli });
  assertProtectedExport(force, "distinct default journal");
  assertProtectedExport(create, "distinct default absent config");
  assert.deepEqual([fileSnapshot(journal), fileSnapshot(f.journalPath)], before);
  assert.equal(fileSnapshot(absent), null);
}));

test("R-528 preserves exact stdout/projected bytes, CWD-relative and absolute allowed output, exclusive create and safe force", () => withExportFixture(f => {
  const backup = join(f.root, "memory-backup"), outside = join(f.scratch, "outside.json");
  mkdirSync(backup);
  const journalBefore = fileSnapshot(f.journalPath);
  for (const output of ["memory-backup/dots..v2.md", "docs/andrew-rules.md.bak", "exports/.env.local", outside]) {
    const format = output.endsWith(".json") ? "json" : "markdown";
    const expected = feedLib.exportFeeds(feedState(f.journal).feeds, { format, status: "" });
    const stdout = exportCli(f.root, undefined, false, { format });
    assert.equal(stdout.status, 0, stdout.stderr);
    assert.equal(stdout.stdout, expected + "\n");
    const created = exportCli(f.root, output, false, { format });
    assert.equal(created.status, 0, created.stderr);
    const path = output === outside ? outside : join(f.root, output);
    assert.equal(readFileSync(path, "utf8"), expected);
    const before = fileSnapshot(path);
    const refused = exportCli(f.root, output, false, { format });
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /already exists; use --force to overwrite/);
    assert.deepEqual(fileSnapshot(path), before);
    writeFileSync(path, "SYNTHETIC OLD OUTPUT\n");
    const previous = fileSnapshot(path);
    const forced = exportCli(f.root, output, true, { format });
    assert.equal(forced.status, 0, forced.stderr);
    const after = fileSnapshot(path);
    assert.equal(after.ino, previous.ino);
    assert.equal(after.mode, previous.mode);
    assert.equal(after.nlink, 1n);
    assert.equal(after.bytes.toString("utf8"), expected);
    assert.deepEqual(fileSnapshot(f.journalPath), journalBefore);
  }
}));

// A protected path with unresolved existing metadata is not a safe exception.
test("R-528 fails closed on a dangling protected metadata link", t => withExportFixture(f => {
  const link = join(f.root, ".env.local"), referent = join(f.scratch, "unresolved-config"), output = join(f.scratch, "allowed.md");
  if (!tryLink(t, () => symlinkSync(referent, link, "file"))) return;
  const before = fileSnapshot(link), journalBefore = fileSnapshot(f.journalPath);
  assertProtectedExport(exportCli(f.root, output), "unresolved protected metadata");
  assert.equal(fileSnapshot(output), null);
  assert.equal(fileSnapshot(referent), null);
  assert.deepEqual(fileSnapshot(link), before);
  assert.deepEqual(fileSnapshot(f.journalPath), journalBefore);
}));

test("R-528 rejects Windows alternate data stream spelling before opening a named config", t => {
  if (process.platform !== "win32") { t.skip("Windows alternate data streams are unavailable on this host"); return; }
  withExportFixture(f => {
    const path = join(f.root, "status.json");
    writeFileSync(path, "SYNTHETIC KEEP\n");
    const before = fileSnapshot(path);
    assertProtectedExport(exportCli(f.root, `${path}::$DATA`, true), "Windows default data stream alias");
    assert.deepEqual(fileSnapshot(path), before);
  });
});

for (const name of ["memory/settings.json", "memory/andy.md", "memory/rules.md", "memory/decisions.md",
  "memory/lessons.md", ".internal/SCHEDULE.json", ".internal/SYNC_LEDGER.md", ".internal/BUDGET.md",
  ".internal/AGENT_MEMORY.md", "plans/nightly-queue.md"]) {
  test(`R-528 protects relocated known config ${name}`, t => withExportFixture(f => {
    const external = join(f.scratch, "relocated-config"), path = join(f.root, name);
    writeFileSync(external, "SYNTHETIC KEEP\n");
    if (!tryLink(t, () => symlinkSync(external, path, "file"))) return;
    const before = [fileSnapshot(external), fileSnapshot(path), fileSnapshot(f.journalPath)];
    assertProtectedExport(exportCli(f.root, external, true), name);
    assert.deepEqual([fileSnapshot(external), fileSnapshot(path), fileSnapshot(f.journalPath)], before);
  }));
}

for (const name of ["memory/threads", "memory/sources", "memory/workspots", "memory/handoffs", "memory/reports", ".internal/TASKS", ".internal/ORDERS", ".internal/RECEIPTS"]) {
  test(`R-528 protects relocated known state directory ${name}`, t => withExportFixture(f => {
    const external = join(f.scratch, "relocated-store"), path = join(f.root, name);
    mkdirSync(external);
    const record = join(external, "record.jsonl"), absent = join(external, "not-yet-created.jsonl");
    writeFileSync(record, "SYNTHETIC KEEP\n");
    if (!tryLink(t, () => symlinkSync(external, path, "dir"))) return;
    const before = [fileSnapshot(record), fileSnapshot(path), fileSnapshot(f.journalPath)];
    const forced = exportCli(f.root, record, true);
    const ordinary = exportCli(f.root, absent);
    assertProtectedExport(forced, name);
    assertProtectedExport(ordinary, name);
    assert.deepEqual([fileSnapshot(record), fileSnapshot(path), fileSnapshot(f.journalPath)], before);
    assert.equal(fileSnapshot(absent), null);
  }));
}
