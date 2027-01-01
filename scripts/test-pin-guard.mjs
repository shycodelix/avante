#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-pin-guard — the guard that refuses a pin git cannot resolve.

   The failure this protects against shipped once: a consumer lock carrying a
   forty-character string built from a short hash. It compared clean in every
   diff and broke only where it was fetched. These cases are the ones a
   regression would have to break, so `npm test` runs them.

     node --test scripts/test-pin-guard.mjs
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { writeFixtureConsumers } from "./fixture-consumers.mjs";
import { assertRevision, describePin, describePinLine, onRef, resolveCommit, resolveRemoteTarget } from "./pin-guard.mjs";
import { SOURCES } from "./sources.mjs";

/* Fixture git must not depend on the runner's global config or clock. A runner
   whose `init.defaultBranch` is `main`, or with no identity configured, turned
   three subtests red on a commit every other job passed — the fixtures read
   fine and the answer changed with the machine. One branch name, one identity,
   one timestamp, for every git this suite spawns (the children inherit this
   process's environment, and the pin-guard the CLI spawns inherits it too). */
process.env.GIT_CONFIG_COUNT = "1";
process.env.GIT_CONFIG_KEY_0 = "init.defaultBranch";
process.env.GIT_CONFIG_VALUE_0 = "master";
process.env.GIT_AUTHOR_NAME = "pin guard";
process.env.GIT_AUTHOR_EMAIL = "guard@example.com";
process.env.GIT_COMMITTER_NAME = "pin guard";
process.env.GIT_COMMITTER_EMAIL = "guard@example.com";
process.env.GIT_AUTHOR_DATE = "2024-01-01T00:00:00Z";
process.env.GIT_COMMITTER_DATE = "2024-01-01T00:00:00Z";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEAD = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();

/** Commits in this checkout: a consumer clones the engine with `fetch-depth: 1`. */
const HISTORY = Number(
  execFileSync("git", ["rev-list", "--count", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(),
);

/**
 * The cases below need more than one commit: a distance to measure, an ancestor
 * that ships the same engine, or a fixture that is not already current. A
 * shallow clone has one commit and cannot answer any of them, and a suite that
 * fails there breaks the CI of every repository that consumes the engine. This
 * repository's own CI checks out the full history, which is where these run.
 */
const needsHistory =
  HISTORY > 1 ? {} : { skip: `this checkout has ${HISTORY} commit; the case needs history` };

/** Forty characters, a plausible prefix, and no commit behind it. */
const INVENTED = "d92a46a3ef7ee4b4b7a4bc7b4b4b4c9d5f4a2b1c";

test("an invented sha is refused", () => {
  const check = resolveCommit(INVENTED, ROOT);
  assert.equal(check.ok, false, "a 40-character string that names no commit must not pass");
  assert.equal(check.commit, null);
  assert.match(check.reason, /is not a commit/);
});

test("a short hash is refused, because a short hash is a guess", () => {
  const check = resolveCommit(HEAD.slice(0, 8), ROOT);
  assert.equal(check.ok, false, "a short hash must not be accepted as a pin");
  assert.match(check.reason, /not a full 40-character sha/);
});

test("an empty revision is refused", () => {
  for (const value of ["", "   ", null, undefined]) {
    const check = resolveCommit(value, ROOT);
    assert.equal(check.ok, false, `${JSON.stringify(value)} must not pass`);
    assert.match(check.reason, /is empty/);
  }
});

test("a real sha is accepted and resolves to itself", () => {
  const check = resolveCommit(HEAD, ROOT);
  assert.equal(check.ok, true);
  assert.equal(check.commit, HEAD);
  assert.equal(check.reason, null);
});

test("assertRevision throws for every pin that names no commit", () => {
  assert.throws(
    () => assertRevision(INVENTED, "consumer lock", { cwd: ROOT }),
    /consumer lock: .*is not a commit/,
    "an invented sha must stop the write, not warn",
  );
  assert.throws(
    () => assertRevision(HEAD.slice(0, 8), "manifest upstream revision", { cwd: ROOT }),
    /not a full 40-character sha/,
  );
  assert.throws(() => assertRevision("", "build stamp", { cwd: ROOT }), /is empty/);
});

test("assertRevision returns the commit for a real pin", () => {
  assert.equal(assertRevision(HEAD, "manifest upstream revision", { cwd: ROOT }), HEAD);
});

test("reachability is unknown when the ref is absent, not true", () => {
  assert.equal(
    onRef(HEAD, "refs/heads/this-ref-does-not-exist", ROOT),
    null,
    "a checkout with no such ref cannot answer the question, and null is not a pass",
  );
});

test("describePin separates existence from reachability", () => {
  const real = describePin(HEAD, { cwd: ROOT, ref: "HEAD" });
  assert.equal(real.ok, true);
  assert.equal(real.reachable, true);

  const invented = describePin(INVENTED, { cwd: ROOT, ref: "HEAD" });
  assert.equal(invented.ok, false);
  assert.equal(invented.reachable, null, "a sha that is not a commit is not reachable either");
  assert.match(describePinLine(invented), /^unreachable — /);
});

test("describePin fetches once when the cached ref predates the pin", () => {
  const root = fixtureDir("pin-fixture-stale-");
  const remote = path.join(root, "remote.git");
  const seed = path.join(root, "seed");
  const git = (...args) =>
    execFileSync("git", args, { cwd: seed, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
    mkdirSync(seed);
    git("init", "--quiet");
    git("config", "user.email", "guard@example.com");
    git("config", "user.name", "pin guard");
    writeFileSync(path.join(seed, "first.txt"), "one\n");
    git("add", "first.txt");
    git("commit", "-qm", "first");
    git("remote", "add", "origin", remote);
    git("push", "-q", "origin", "HEAD:master");
    git("fetch", "-q", "origin");

    // A commit this checkout made and pushed after the fetch above: present in
    // the object database, absent from FETCH_HEAD. This is the shape of every
    // pin this workspace writes for itself.
    writeFileSync(path.join(seed, "second.txt"), "two\n");
    git("add", "second.txt");
    git("commit", "-qm", "second");
    const second = git("rev-parse", "HEAD").trim();
    git("push", "-q", "origin", "HEAD:master");

    assert.equal(onRef(second, "FETCH_HEAD", seed), false, "the fixture has to start stale to test staleness");

    const plain = describePin(second, { cwd: seed, ref: "FETCH_HEAD" });
    assert.equal(plain.reachable, false, "without `refresh` the scan reports the cache it was given");
    assert.equal(plain.stale, false);

    const refreshed = describePin(second, { cwd: seed, ref: "FETCH_HEAD", refresh: true });
    assert.equal(refreshed.reachable, true, "`refresh` must fetch rather than call a pushed pin unreachable");
    assert.equal(refreshed.stale, true, "and say the miss came from the cached ref, not the remote");
    assert.match(describePinLine(refreshed), /on the fetched remote after fetching \(the cached ref was stale\)/);
    assert.match(describePinLine(plain), /the remote does not serve it/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a fixture works from a checkout with no `.consumers/`", () => {
  const parent = path.join(cliFixture().workspace, ".consumers");
  rmSync(parent, { recursive: true, force: true });
  const fixture = consumerFixture(ROOT_COMMIT);
  try {
    assert.ok(
      existsSync(path.join(fixture.root, "avanteesports", "engine.lock.json")),
      "the fixture has to create `.consumers/` itself; `mkdtemp` does not",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("describePin fetches the pinned commit itself when the checkout lacks it", () => {
  const root = fixtureDir("pin-fixture-fetch-");
  const remote = path.join(root, "remote.git");
  const seed = path.join(root, "seed");
  const clone = path.join(root, "clone");
  const git = (cwd, ...args) =>
    execFileSync("git", ["-C", cwd, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  try {
    execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
    // A remote refuses a sha it does not advertise by default. This case is the
    // object being missing locally, not a hostile remote, so it is allowed here.
    git(remote, "config", "uploadpack.allowAnySHA1InWant", "true");

    mkdirSync(seed);
    git(seed, "init", "--quiet");
    git(seed, "config", "user.email", "guard@example.com");
    git(seed, "config", "user.name", "pin guard");
    git(seed, "remote", "add", "origin", remote);
    writeFileSync(path.join(seed, "first.txt"), "one\n");
    git(seed, "add", "first.txt");
    git(seed, "commit", "-qm", "first");
    git(seed, "push", "-q", "origin", "HEAD:master");
    execFileSync("git", ["clone", "--quiet", remote, clone], { stdio: "ignore" });

    writeFileSync(path.join(seed, "second.txt"), "two\n");
    git(seed, "add", "second.txt");
    git(seed, "commit", "-qm", "second");
    const second = git(seed, "rev-parse", "HEAD");
    git(seed, "push", "-q", "origin", "HEAD:master");

    assert.equal(resolveCommit(second, clone).ok, false, "the clone must start without the commit");
    const pin = describePin(second, { cwd: clone, refresh: true });
    assert.equal(pin.ok, true, pin.reason);
    assert.equal(pin.fetched, "sha", "the commit had to be fetched, not found");
    assert.equal(pin.reachable, true);
    assert.match(describePinLine(pin), /fetched the commit itself/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("describePinLine says what a refused fetch means, and what `null` means", () => {
  // Two entries with the same fields used to read identically, so the line could
  // not tell "the remote said no" from "this checkout has no remote ref".
  assert.match(
    describePinLine({ ok: true, reachable: false, fetchFailed: true }),
    /the remote refused a fetch, so reachability is unknown/,
    "a refused fetch is not evidence the remote lacks the pin",
  );
  assert.match(
    describePinLine({ ok: true, reachable: null }),
    /reachability not checked \(no remote ref\)/,
    "an absent ref is not a failure",
  );
  assert.match(
    describePinLine({ ok: false, reason: "nope" }),
    /^unreachable — nope$/,
    "the reason is passed through, not re-worded",
  );
});

test("describePin falls back to a full fetch when the remote refuses a bare sha", () => {
  const root = fixtureDir("pin-fixture-refuse-");
  const remote = path.join(root, "remote.git");
  const seed = path.join(root, "seed");
  const clone = path.join(root, "clone");
  const shim = path.join(root, "shim");
  const git = (cwd, ...args) =>
    execFileSync("git", ["-C", cwd, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  const savedPath = process.env.PATH;
  try {
    execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
    mkdirSync(seed);
    git(seed, "init", "--quiet");
    git(seed, "config", "user.email", "guard@example.com");
    git(seed, "config", "user.name", "pin guard");
    git(seed, "remote", "add", "origin", remote);
    writeFileSync(path.join(seed, "first.txt"), "one\n");
    git(seed, "add", "first.txt");
    git(seed, "commit", "-qm", "first");
    git(seed, "push", "-q", "origin", "HEAD:master");
    execFileSync("git", ["clone", "--quiet", remote, clone], { stdio: "ignore" });

    writeFileSync(path.join(seed, "middle.txt"), "two\n");
    git(seed, "add", "middle.txt");
    git(seed, "commit", "-qm", "middle");
    const middle = git(seed, "rev-parse", "HEAD");
    writeFileSync(path.join(seed, "tip.txt"), "three\n");
    git(seed, "add", "tip.txt");
    git(seed, "commit", "-qm", "tip");
    git(seed, "push", "-q", "origin", "HEAD:master");

    // This git refuses a fetch that names a sha and passes everything else
    // through. A file:// remote in this git version serves a reachable sha even
    // when it is not a tip, so the refusal is posed rather than found: the point
    // is the fallback branch, and a remote that will not serve a bare sha is
    // ordinary (GitHub serves one only when it is reachable).
    mkdirSync(shim);
    const realGit = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
    writeFileSync(
      path.join(shim, "git"),
      `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(shim, "git.cjs"))} "$@"\n`,
      { mode: 0o755 },
    );
    writeFileSync(
      path.join(shim, "git.cjs"),
      [
        'const { execFileSync } = require("node:child_process");',
        "const args = process.argv.slice(2);",
        'const sha = args.some((arg) => /^[0-9a-f]{40}$/.test(arg));',
        // Only a fetch by sha is refused; every other command has to work, or the
        // probe would be testing a broken git rather than a refusing one.
        'if (sha && args.includes("fetch") && !args.includes("--all")) process.exit(1);',
        `execFileSync(${JSON.stringify(realGit)}, args, { stdio: "inherit" });`,
        "",
      ].join("\n"),
    );
    process.env.PATH = `${shim}${path.delimiter}${savedPath}`;

    assert.equal(resolveCommit(middle, clone).ok, false, "the clone must start without the commit");
    const pin = describePin(middle, { cwd: clone, refresh: true });
    assert.equal(pin.ok, true, pin.reason);
    assert.equal(pin.fetched, "refs", "a refused sha fetch has to fall back to fetching refs");
    assert.equal(pin.reachable, true);
    assert.match(describePinLine(pin), /fetched the remote for it/);
  } finally {
    process.env.PATH = savedPath;
    rmSync(root, { recursive: true, force: true });
  }
});

/* ---------- the CLI path, not just the functions ---------- */

/** Freeze CLI tests to the checkout's own commit, in a temporary Git workspace.
 * The real checkout may be shallow and origin/master can advance during CI.
 * Read its objects and runtime files, but never fetch into it or update its refs. */
let cliSandbox;
function cliFixture() {
  if (cliSandbox) return cliSandbox;
  const root = mkdtempSync(path.join(tmpdir(), "avante-pin-cli-"));
  const remote = path.join(root, "remote.git");
  const workspace = path.join(root, "engine");
  const git = (cwd, ...args) => execFileSync("git", args, {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  try {
    execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
    mkdirSync(workspace);
    git(workspace, "init", "--quiet");
    // Git alternates read the checkout's objects without cloning its large
    // vendor tree or moving any real ref. Keep its shallow boundary as well.
    const objects = git(ROOT, "rev-parse", "--path-format=absolute", "--git-path", "objects");
    const shallow = git(ROOT, "rev-parse", "--path-format=absolute", "--git-path", "shallow");
    for (const directory of [remote, path.join(workspace, ".git")]) {
      writeFileSync(path.join(directory, "objects/info/alternates"), objects + "\n");
      if (existsSync(shallow)) cpSync(shallow, path.join(directory, "shallow"));
    }
    git(remote, "update-ref", "refs/heads/master", HEAD);
    git(workspace, "update-ref", "refs/heads/master", HEAD);
    git(workspace, "remote", "add", "origin", remote);
    git(workspace, "update-ref", "refs/remotes/origin/master", HEAD);
    for (const file of [
      "scripts/sync-avante.mjs", "scripts/pin-guard.mjs", "scripts/sources.mjs",
      "avante.manifest.json", "package.json", "crates/avante-engine/Cargo.toml",
      "crates/avante-runtime/Cargo.toml", "packages/avante-engine-sdk", "vendor/toml",
      "public/avante/avante_engine.wasm", "public/avante/build.json",
      "public/avante/pkg/avante_engine_bg.wasm", "public/avante/pkg/avante_engine.js",
    ]) {
      const target = path.join(workspace, file);
      mkdirSync(path.dirname(target), { recursive: true });
      cpSync(path.join(ROOT, file), target, { recursive: true });
    }
    cliSandbox = { root, workspace, remote };
    return cliSandbox;
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}
test.after(() => {
  if (cliSandbox) rmSync(cliSandbox.root, { recursive: true, force: true });
});

/** Scratch consumers live only inside that temporary workspace. */
function fixtureDir(prefix) {
  const parent = path.join(cliFixture().workspace, ".consumers");
  mkdirSync(parent, { recursive: true });
  return mkdtempSync(path.join(parent, prefix));
}

/**
 * A throwaway consumer checkout that pins `revision`. `.consumers/` is ignored by
 * git, so a fixture there can never be committed by accident.
 */
function consumerFixture(revision) {
  const root = fixtureDir("pin-fixture-");
  const consumer = path.join(root, "avanteesports");
  mkdirSync(consumer, { recursive: true });
  writeFileSync(path.join(consumer, "package.json"), '{"name":"pin-fixture"}\n');
  writeFileSync(
    path.join(consumer, "engine.lock.json"),
    `${JSON.stringify({ repository: "shycodelix/avante", revision }, null, 2)}\n`,
  );
  return { root, arg: root };
}

/** `sync-avante` reports through its exit code, so neither path may throw here. */
function runSync(args) {
  try {
    return {
      status: 0,
      stdout: execFileSync("node", ["scripts/sync-avante.mjs", ...args], {
        cwd: cliFixture().workspace,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }),
      stderr: "",
    };
  } catch (error) {
    return { status: error.status, stdout: String(error.stdout ?? ""), stderr: String(error.stderr ?? "") };
  }
}

test("CLI fixture roots resolve the TOML adapter's vendor dependency and keep real pin checks", async () => {
  const workspace = cliFixture().workspace;
  const shallowRoot = fixtureDir("sync-toml-fixture-");
  try {
    const adapter = await import(
      pathToFileURL(path.join(workspace, "packages/avante-engine-sdk/src/toml.js")).href
    );
    assert.equal(
      adapter.cargoPackageVersion('[package]\nversion = "0.2.130"\n'),
      "0.2.130",
      "the CLI fixture root must resolve the adapter's vendor dependency",
    );
    const shallowFixture = shallowDistanceFixture(shallowRoot);
    for (const root of [workspace, shallowFixture.shallow, shallowFixture.full]) {
      assert.ok(
        existsSync(path.join(root, "vendor/toml/index.js")),
        `${path.basename(root)} CLI fixture must include vendor/toml/index.js`,
      );
      const fixtureAdapter = await import(
        pathToFileURL(path.join(root, "packages/avante-engine-sdk/src/toml.js")).href
      );
      assert.equal(
        fixtureAdapter.cargoPackageVersion('[package]\nversion = "0.2.130"\n'),
        "0.2.130",
        `${path.basename(root)} TOML adapter must resolve vendor/toml from its fixture root`,
      );
    }

    const real = consumerFixture(HEAD);
    try {
      const scan = runSync(["--pins", "--json", "--root", real.arg]);
      assert.equal(scan.status, 0, scan.stderr);
      const [pin] = JSON.parse(scan.stdout).pins;
      assert.equal(pin.revision, HEAD, "a real pin still compares the full pinned SHA");
      assert.equal(pin.ok, true, "a real pinned SHA still resolves");
    } finally {
      rmSync(real.root, { recursive: true, force: true });
    }

    const invented = consumerFixture(INVENTED);
    try {
      const scan = runSync(["--pins", "--json", "--root", invented.arg]);
      assert.equal(scan.status, 1, "an invented SHA must still fail the pin check");
      assert.equal(JSON.parse(scan.stdout).pins[0].ok, false);
    } finally {
      rmSync(invented.root, { recursive: true, force: true });
    }
  } finally {
    rmSync(shallowRoot, { recursive: true, force: true });
  }
});

test("--check --json reports the distance to upstream and prints no table", needsHistory, () => {
  const fixture = consumerFixture(ROOT_COMMIT);
  try {
    const result = runSync(["--check", "--json", "--root", fixture.arg]);
    assert.equal(result.status, 1, "a fixture pinned to the root commit has drifted");
    assert.doesNotMatch(result.stdout, /in sync/, "a caller parsing JSON must not have to strip a table");
    const report = JSON.parse(result.stdout);
    assert.match(report.upstream, /^[0-9a-f]{40}$/);
    const consumer = report.consumers.find((entry) => entry.id === "avanteesports");
    assert.equal(consumer.state, "drift");
    assert.equal(
      typeof consumer.behind,
      "number",
      "the root commit is an ancestor of HEAD, so the distance has to be a number",
    );
    assert.ok(consumer.behind >= 0);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--pins exits 1 on an invented sha and names the file", () => {
  const fixture = consumerFixture(INVENTED);
  try {
    const result = runSync(["--pins", "--root", fixture.arg]);
    assert.equal(result.status, 1, "a scan that finds an unresolvable pin must fail the command");
    assert.match(
      result.stdout,
      /avanteesports\s+d92a46a3ef7e\s+engine\.lock\.json\s+unreachable — /,
      "the scan line must name the consumer, the file and why",
    );
    assert.match(result.stdout, /1 unreachable/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--check exits 1 on an invented sha and names the file", () => {
  const fixture = consumerFixture(INVENTED);
  try {
    const result = runSync(["--check", "--root", fixture.arg]);
    assert.equal(result.status, 1, "the consistency check must fail on a pin that names no commit");
    const report = `${result.stderr}${result.stdout}`;
    assert.match(report, /engine\.lock\.json/, "the error must say which file holds the bad pin");
    assert.match(report, /is not a commit/, "and why it is wrong");
    assert.match(report, /avanteesports/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("a hand-completed sha fails both the check and the scan and names every file", () => {
  // The incident this suite exists for: a sha built from a real short hash with
  // an invented tail, written into a lock. Nine characters of it resolve, so it
  // reads as pinned in every diff, and the rest names nothing.
  const fabricated = `${HEAD.slice(0, 9)}${"0".repeat(31)}`;
  const root = fixtureDir("sync-fabricated-");
  writeFixtureConsumers(root, HEAD);
  try {
    const lockPath = path.join(root, "shycodelix-site", "engine.lock.json");
    const before = readFileSync(lockPath, "utf8");
    assert.ok(before.includes(HEAD), "the fixture has to hold a real rev to replace");
    writeFileSync(lockPath, before.split(HEAD).join(fabricated));

    const check = runSync(["--check", "--root", root]);
    assert.equal(check.status, 1, "a lock that names no commit must fail the check");
    assert.match(check.stderr, /shycodelix-site: .*engine\.lock\.json/, "the check must name the file");
    assert.match(check.stderr, /is not a commit/, "and say the sha is not a commit, not that it is old");
    assert.doesNotMatch(check.stderr, /avanteesports:/, "the consumers that are current must not be blamed");

    const scan = runSync(["--pins", "--json", "--root", root]);
    assert.equal(scan.status, 1, "a scan that finds an unresolvable pin must fail the command");
    const entry = JSON.parse(scan.stdout).pins.find((pin) => pin.consumer === "shycodelix-site" && pin.file === "engine.lock.json");
    assert.equal(entry.ok, false);
    assert.equal(entry.revision, fabricated);
    assert.match(entry.reason, /is not a commit/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * The root commit: in this checkout's history, and therefore on the remote it
 * shares history with. The CLI tests fetch only the frozen local snapshot,
 * never live origin/master, so this ancestor stays reachable on each run.
 */
const ROOT_COMMIT = execFileSync("git", ["rev-list", "--max-parents=0", "HEAD"], {
  cwd: ROOT,
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .pop();

test("--pins --json says what the table says, and `--root` scopes the scan", () => {
  const fixture = consumerFixture(ROOT_COMMIT);
  try {
    const result = runSync(["--pins", "--json", "--root", fixture.arg]);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.checked, 1, "--root means one consumer here, not every checkout beside this one");
    assert.equal(report.unreachable, 0);
    assert.deepEqual(
      Object.keys(report.pins[0]).sort(),
      ["behind", "consumer", "file", "ok", "reachable", "reason", "revision", "sameEngine", "stale"],
      "a build reads these fields; adding or dropping one is a breaking change",
    );
    assert.equal(report.pins[0].consumer, "avanteesports");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--pins --root never reads a consumer outside the root", () => {
  const fixture = consumerFixture(INVENTED);
  try {
    const result = runSync(["--pins", "--json", "--root", fixture.arg]);
    assert.equal(result.status, 1, "the fixture's only pin names no commit");
    const report = JSON.parse(result.stdout);
    assert.equal(report.checked, 1, "the fixture holds one pin; a sibling checkout must not add its six");
    assert.equal(report.unreachable, 1);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--pins exits 0 on a fixture that pins a real commit", () => {
  const fixture = consumerFixture(ROOT_COMMIT);
  try {
    const result = runSync(["--pins", "--root", fixture.arg]);
    assert.equal(result.status, 0, `a real pin must scan clean, got ${result.status}: ${result.stderr}`);
    assert.match(result.stdout, /engine\.lock\.json\s+on the fetched remote/);
    assert.doesNotMatch(result.stdout, /unreachable/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--pins measures the distance to HEAD, and says nothing when there is none", needsHistory, () => {
  // Reachability says the remote serves the pin. It says nothing about whether
  // the pin is where the release is, and those two questions were the same
  // column until now.
  const behind = Number(
    execFileSync("git", ["rev-list", "--count", `${ROOT_COMMIT}..HEAD`], { cwd: ROOT, encoding: "utf8" }).trim(),
  );
  const fixture = consumerFixture(ROOT_COMMIT);
  try {
    const report = JSON.parse(runSync(["--pins", "--json", "--root", fixture.arg]).stdout);
    assert.equal(report.pins[0].behind, behind, "the scan has to count the commits between the pin and HEAD");

    const table = runSync(["--pins", "--root", fixture.arg]);
    assert.match(table.stdout, new RegExp(`${behind} behind`), "the table carries the same number as the JSON");
    // The root commit predates the engine HEAD builds, so the distance and the
    // engine question disagree here — which is exactly the case the marker must
    // not print.
    assert.equal(report.pins[0].sameEngine, false, "the root commit ships an older engine");
    assert.doesNotMatch(table.stdout, /same engine/);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/**
 * The newest commit in this checkout's history that ships the same engine as
 * `HEAD` — no fixture has to hard-code a sha, and none goes stale when the
 * engine is rebuilt next to it.
 */
function sameEngineAncestor(limit = 60) {
  const shas = execFileSync("git", ["rev-list", `--max-count=${limit}`, "HEAD"], { cwd: ROOT, encoding: "utf8" })
    .trim()
    .split("\n");
  for (const sha of shas) {
    if (sha === HEAD) continue;
    try {
      // The same rule `sync-avante` uses, read from the same list: a commit
      // that changed only a benchmark or a test is the same engine.
      execFileSync("git", ["diff", "--quiet", sha, "HEAD", "--", ...SOURCES, "public/avante"], {
        cwd: ROOT,
        stdio: "ignore",
      });
      return sha;
    } catch {
      // The engine moved in this commit; the next one back is the candidate.
    }
  }
  return null;
}

test("--max-behind fails a pin that ships the same engine from too far back", (t) => {
  const pin = sameEngineAncestor();
  if (!pin) {
    t.skip("no commit within 60 ships the same engine as HEAD");
    return;
  }
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  const behind = Number(
    execFileSync("git", ["rev-list", "--count", `${pin}..HEAD`], { cwd: ROOT, encoding: "utf8" }).trim(),
  );
  // The whole family, pinned one engine behind: `--check` reads all three, so a
  // fixture holding one consumer would fail on the two it could not find.
  const root = fixtureDir("sync-behind-");
  writeFixtureConsumers(root, pin);
  try {
    // The bytes match, so this is the case the limit exists for: nothing is
    // broken, the pin is merely old enough to be a release of its own.
    // `--at HEAD` because this test measures the distance from this checkout, and
    // the default target is the published branch.
    const tolerated = runSync(["--check", "--root", root, "--at", head, "--max-behind", String(behind)]);
    assert.equal(tolerated.status, 0, tolerated.stderr);
    assert.match(tolerated.stdout, /in sync\s+[0-9a-f]{12}\s+same engine/);

    const limited = runSync(["--check", "--root", root, "--at", head, "--max-behind", String(behind - 1)]);
    assert.equal(limited.status, 1, "a same-engine pin past the limit has to fail the check");
    assert.match(limited.stderr, new RegExp(`ships the same engine but is ${behind} commit`));
    assert.match(limited.stderr, new RegExp(`\\(limit ${behind - 1}\\)`));
    for (const id of ["shycodelix-site", "avanteesports"]) {
      assert.match(limited.stderr, new RegExp(`${id}: pinned`), `${id} has to be named, not just counted`);
    }

    // The scan has to make the same distinction, or the command that tells an
    // operator what to do would read "behind" and stop there.
    const scan = runSync(["--pins", "--json", "--root", root]);
    assert.equal(scan.status, 0, scan.stderr);
    const pins = JSON.parse(scan.stdout).pins;
    assert.equal(pins.length, 3, "two files for the site and one lock for avanteesports");
    for (const entry of pins) {
      assert.equal(entry.sameEngine, true, `${entry.consumer} ships the engine HEAD builds`);
      assert.equal(entry.behind, behind);
    }
    assert.match(runSync(["--pins", "--root", root]).stdout, /same engine/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a coherent fixture family checks clean, and one stale stamp does not", needsHistory, () => {
  const root = fixtureDir("sync-fixture-");
  writeFixtureConsumers(root, HEAD);
  try {
    const clean = runSync(["--check", "--root", root]);
    assert.equal(clean.status, 0, `both consumers pinned to HEAD are in sync: ${clean.stderr}`);
    assert.match(clean.stdout, /2\/2 consumers verified/, "every consumer in the fixture has to be read");

    // One file that disagrees with the lock the consumer holds: the family
    // check has to name it rather than report a clean sync at the commit.
    writeFileSync(
      path.join(root, "shycodelix-site", "public", "avante", "build.json"),
      `${JSON.stringify({ upstream: { revision: ROOT_COMMIT } }, null, 2)}\n`,
    );
    const stale = runSync(["--check", "--root", root]);
    assert.equal(stale.status, 1, "a consumer whose stamp names another revision must fail");
    assert.match(`${stale.stderr}${stale.stdout}`, /shycodelix-site: public\/avante\/build\.json stamp/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("--drift leaves exactly one consumer stale, and the check names it", needsHistory, () => {
  // A fixture that is coherent everywhere is the pass case; this is the one that
  // proves the check can still fail, and that it blames the consumer that moved
  // rather than the two that did not.
  const root = fixtureDir("sync-drift-");
  try {
    execFileSync(
      "node",
      ["scripts/fixture-consumers.mjs", root, HEAD, "--drift", "avanteesports", "--drift-to", ROOT_COMMIT],
      { cwd: ROOT, stdio: "ignore" },
    );

    const check = runSync(["--check", "--root", root]);
    assert.equal(check.status, 1, "a family with one stale consumer has drifted");
    assert.match(check.stderr, /avanteesports: revision /, "the drifted lock has to be named");
    for (const id of ["shycodelix-site"]) {
      assert.doesNotMatch(check.stderr, new RegExp(`${id}:`), `${id} is current and must not be reported`);
    }

    // The scan reads the same tree: the stale consumer carries the distance and
    // the two current ones carry none, because they are at the head.
    const scan = runSync(["--pins", "--json", "--root", root]);
    assert.equal(scan.status, 0, scan.stderr);
    const behind = Number(
      execFileSync("git", ["rev-list", "--count", `${ROOT_COMMIT}..HEAD`], { cwd: ROOT, encoding: "utf8" }).trim(),
    );
    for (const pin of JSON.parse(scan.stdout).pins) {
      if (pin.consumer === "avanteesports") {
        assert.equal(pin.behind, behind, "the drifted consumer's distance is the whole history");
        assert.equal(pin.sameEngine, false, "and it does not ship the engine HEAD builds");
      } else {
        assert.equal(pin.behind, null, `${pin.consumer} is at the head, so it has no distance`);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* ---------- the emit path, applied back to a tree ---------- */

/** A git repository, so `changed()` can list what the sync touched. */
function initRepo(directory) {
  const git = (...args) => execFileSync("git", ["-C", directory, ...args], { stdio: "ignore" });
  git("init", "--quiet");
  git("add", "-A");
  git("-c", "user.email=fixture@example.com", "-c", "user.name=fixture", "commit", "-qm", "fixture");
}

/**
 * The smallest script that reproduces the file each consumer's own build writes.
 * `--emit` runs those scripts before it has anything to emit, and a fixture that
 * skipped them would test a payload no real sync produces.
 */
function writeFixtureBuilders(root) {
  const write = (relative, contents) => {
    const file = path.join(root, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, contents, { mode: 0o755 });
  };
  write(
    "shycodelix-site/scripts/build-avante.sh",
    [
      "#!/usr/bin/env bash",
      "set -eu",
      "node -e '",
      'const fs = require("node:fs");',
      'const lock = JSON.parse(fs.readFileSync("engine.lock.json", "utf8"));',
      'fs.mkdirSync("public/avante", { recursive: true });',
      'fs.writeFileSync("public/avante/build.json", JSON.stringify({ upstream: { repository: lock.repository, revision: lock.revision } }, null, 2) + "\\n");',
      'fs.writeFileSync("public/avante/avante_engine.wasm", Buffer.from(lock.revision, "hex"));',
      "'",
      "",
    ].join("\n"),
  );
}

test("--emit writes a payload that reproduces the same consumer tree", needsHistory, () => {
  // The emit path is what a writer holding a GitHub credential instead of a git
  // remote consumes, and nothing read it back before: a payload with the wrong
  // encoding or a file left out would have been a broken release nobody saw.
  const root = fixtureDir("sync-emit-");
  const payloads = path.join(root, "payloads");
  const applied = path.join(root, "applied");
  const ids = ["shycodelix-site", "avanteesports"];
  try {
    writeFixtureConsumers(root, ROOT_COMMIT);
    writeFixtureBuilders(root);
    for (const id of ids) initRepo(path.join(root, id));
    // A payload replaces bytes on the branch it was written from, so the tree
    // it is applied to is the one that existed before the sync.
    mkdirSync(applied);
    for (const id of ids) execFileSync("cp", ["-a", path.join(root, id), path.join(applied, id)]);

    const emitted = runSync(["--build", "--emit", payloads, "--root", root]);
    assert.equal(emitted.status, 0, `${emitted.stdout}\n${emitted.stderr}`);

    for (const id of ids) {
      const file = path.join(payloads, `${id}.json`);
      // The sync reports a consumer it could not write as a warning and still
      // exits 0, so a missing payload has to carry that report with it.
      assert.ok(existsSync(file), `no payload for ${id}: ${emitted.stdout}\n${emitted.stderr}`);
      const payload = JSON.parse(readFileSync(file, "utf8"));
      assert.equal(payload.repo, `shycodelix/${id}`);
      assert.equal(payload.branch, "main");
      assert.match(payload.message, /^chore\(engine\): sync avante engine v/);
      assert.ok(payload.files.length > 0, `${id} emitted no files`);
      for (const entry of payload.files) {
        const bytes =
          entry.encoding === "base64" ? Buffer.from(entry.content, "base64") : Buffer.from(entry.content, "utf8");
        assert.ok(
          bytes.equals(readFileSync(path.join(root, id, entry.path))),
          `${id}:${entry.path} does not round-trip through the payload`,
        );
      }
    }

    // The site serves a module, so its payload has to carry binary as base64:
    // without this the base64 branch is a claim in a comment, not a tested path.
    const site = JSON.parse(readFileSync(path.join(payloads, "shycodelix-site.json"), "utf8"));
    assert.ok(
      site.files.some((file) => file.path.endsWith(".wasm") && file.encoding === "base64"),
      "the site payload has to carry its module as base64",
    );

    // `--apply` is the return half of the API path: it writes those payloads into
    // the tree the sync started from and has to leave it passing the same gate.
    const apply = runSync(["--apply", payloads, "--root", applied]);
    assert.equal(apply.status, 0, `${apply.stdout}\n${apply.stderr}`);
    assert.match(apply.stdout, /apply: 2\/2 payloads applied/);

    const check = runSync(["--check", "--root", applied]);
    assert.equal(check.status, 0, `applying the payloads must pass --check: ${check.stderr}\n${check.stdout}`);
    assert.match(check.stdout, /2\/2 consumers verified/);

    // A payload is a file on disk, so its paths are not trusted: one that walks
    // out of its checkout is refused, and nothing is written where it pointed.
    const escape = path.join(root, "escape");
    mkdirSync(escape, { recursive: true });
    const payload = JSON.parse(readFileSync(path.join(payloads, "avanteesports.json"), "utf8"));
    payload.files = [{ path: "../stepped-out.txt", encoding: "utf-8", content: "no\n" }];
    writeFileSync(path.join(escape, "avanteesports.json"), `${JSON.stringify(payload, null, 2)}\n`);
    const refused = runSync(["--apply", escape, "--root", applied]);
    assert.equal(refused.status, 1, "a path outside the checkout must fail the apply");
    assert.match(refused.stderr, /refused 1 path outside the checkout/);
    assert.equal(existsSync(path.join(applied, "stepped-out.txt")), false, "nothing may be written outside the checkout");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* ---------- the target a pin moves to ---------- */

/**
 * A remote with `count` commits on master, each a day later than the one before
 * so a refusal can show which commit is older. Returns the shas in order.
 */
function fixtureRemote(root, count = 3) {
  const remote = path.join(root, "remote.git");
  const seed = path.join(root, "seed");
  execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
  mkdirSync(seed);
  const git = (args, env = process.env) =>
    execFileSync("git", args, { cwd: seed, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env }).trim();
  git(["init", "--quiet"]);
  git(["config", "user.email", "guard@example.com"]);
  git(["config", "user.name", "pin guard"]);
  git(["remote", "add", "origin", remote]);
  const shas = [];
  for (let index = 1; index <= count; index += 1) {
    const date = `2024-01-0${index}T00:00:00Z`;
    writeFileSync(path.join(seed, `c${index}.txt`), `${index}\n`);
    git(["add", "."]);
    git(["commit", "-qm", `c${index}`], { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
    shas.push(git(["rev-parse", "HEAD"]));
  }
  git(["push", "-q", "origin", "HEAD:master"]);
  return { remote, seed, shas };
}

/** A consumer pinned to `revision`, beside a remote that serves the fixture. */
function pinFixture(revision) {
  const fixture = consumerFixture(revision);
  // The CLI's write path must see a consumer Git repo, not walk up into
  // the intentionally sparse temporary engine workspace to compute changes.
  initRepo(path.join(fixture.root, "avanteesports"));
  const remoteState = fixtureRemote(fixture.root);
  // The engine checkout has to hold the commits a consumer pins, or the
  // ancestor question cannot be asked at all.
  execFileSync("git", ["fetch", "--quiet", "--no-tags", remoteState.remote, "refs/heads/master"], {
    cwd: cliFixture().workspace,
    stdio: "ignore",
  });
  return { ...fixture, ...remoteState };
}

/** The revision a consumer lock holds, so a test can see whether it moved. */
function pinnedRevision(root) {
  return JSON.parse(readFileSync(path.join(root, "avanteesports", "engine.lock.json"), "utf8")).revision;
}

test("a target is resolved against the remote, not the cached tracking ref", () => {
  // The incident: this workspace fetched with no refspec, so `origin/master`
  // named a commit the default branch had left sixty commits behind, and `--at`
  // read that cache. The clone below is the same shape — its tracking ref is
  // stale by one commit — and the answer has to be the remote's tip.
  const root = fixtureDir("sync-fresh-");
  const { remote, seed, shas } = fixtureRemote(root, 2);
  const workspace = path.join(root, "workspace");
  try {
    execFileSync("git", ["clone", "--quiet", remote, workspace], { stdio: "ignore" });
    const stale = execFileSync("git", ["rev-parse", "refs/remotes/origin/master"], {
      cwd: workspace,
      encoding: "utf8",
    }).trim();
    assert.equal(stale, shas[1], "the clone has to start one commit behind the remote");

    writeFileSync(path.join(seed, "c3.txt"), "3\n");
    execFileSync("git", ["add", "."], { cwd: seed, stdio: "ignore" });
    execFileSync("git", ["commit", "-qm", "c3"], { cwd: seed, stdio: "ignore" });
    const tip = execFileSync("git", ["rev-parse", "HEAD"], { cwd: seed, encoding: "utf8" }).trim();
    execFileSync("git", ["push", "-q", "origin", "HEAD:master"], { cwd: seed, stdio: "ignore" });

    const fresh = resolveRemoteTarget("master", { cwd: workspace, remote: "origin" });
    assert.equal(fresh.ok, true, fresh.reason);
    assert.equal(fresh.commit, tip, "the answer has to be the remote's tip, not the cached ref");
    assert.notEqual(fresh.commit, stale);
    assert.equal(fresh.fresh, true);

    const absent = resolveRemoteTarget("no-such-branch", { cwd: workspace, remote: "origin" });
    assert.equal(absent.ok, false, "a name the remote does not serve must be refused, not guessed");
    assert.match(absent.reason, /has no no-such-branch/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("--at moves a pin forward", () => {
  const fixture = pinFixture(INVENTED);
  try {
    // The lock starts on the second commit and the target is the third: newer,
    // so nothing may object.
    writeFileSync(
      path.join(fixture.root, "avanteesports", "engine.lock.json"),
      `${JSON.stringify({ repository: "shycodelix/avante", revision: fixture.shas[1] }, null, 2)}\n`,
    );
    const result = runSync(["--at", fixture.shas[2], "--root", fixture.arg, "--remote", fixture.remote]);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.equal(pinnedRevision(fixture.root), fixture.shas[2], "a forward target has to be written");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--at refuses a target older than the pinned commit, and names both dates", () => {
  const fixture = pinFixture(INVENTED);
  try {
    writeFileSync(
      path.join(fixture.root, "avanteesports", "engine.lock.json"),
      `${JSON.stringify({ repository: "shycodelix/avante", revision: fixture.shas[2] }, null, 2)}\n`,
    );
    const result = runSync(["--at", fixture.shas[1], "--root", fixture.arg, "--remote", fixture.remote]);
    assert.equal(result.status, 1, "a target the pin already contains must stop the run");
    assert.match(result.stderr, /refusing to move 1 consumer pin backwards/);
    assert.match(result.stderr, /avanteesports: /, "the refusal has to name the consumer");
    assert.ok(result.stderr.includes(fixture.shas[1]), "the target sha has to be printed in full");
    assert.ok(result.stderr.includes(fixture.shas[2]), "and the pinned sha too");
    assert.match(result.stderr, /2024-01-02/, "with the target's date");
    assert.match(result.stderr, /2024-01-03/, "and the pinned commit's date");
    assert.match(result.stderr, /1 commit older/);
    assert.match(result.stderr, /--back/);
    assert.equal(pinnedRevision(fixture.root), fixture.shas[2], "a refused run must not touch the lock");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("--at --back moves a pin backwards on purpose", () => {
  const fixture = pinFixture(INVENTED);
  try {
    writeFileSync(
      path.join(fixture.root, "avanteesports", "engine.lock.json"),
      `${JSON.stringify({ repository: "shycodelix/avante", revision: fixture.shas[2] }, null, 2)}\n`,
    );
    const result = runSync([
      "--at",
      fixture.shas[1],
      "--back",
      "--root",
      fixture.arg,
      "--remote",
      fixture.remote,
    ]);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.equal(pinnedRevision(fixture.root), fixture.shas[1], "--back has to write the older commit");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/** A real sync CLI in a tiny local Git repo. No fixture reads or writes the
 * moving family remote; the WASM/SDK files here are hash-only fixture bytes,
 * not executable artifacts. */
function shallowDistanceFixture(root) {
  const seed = path.join(root, "seed");
  const remote = path.join(root, "remote.git");
  const shallow = path.join(root, "shallow");
  const full = path.join(root, "full");
  mkdirSync(seed);
  const git = (cwd, ...args) => execFileSync("git", args, {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  const write = (file, contents) => {
    const target = path.join(seed, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, contents);
  };
  for (const name of ["sync-avante.mjs", "pin-guard.mjs", "sources.mjs"]) {
    write("scripts/" + name, readFileSync(path.join(ROOT, "scripts", name)));
  }
  for (const file of ["package.json", "packages/avante-engine-sdk/package.json"]) {
    write(file, '{"version":"1.0.0","type":"module"}\n');
  }
  write("packages/avante-engine-sdk/src/index.js", "// fixture\n");
  write(
    "packages/avante-engine-sdk/src/toml.js",
    readFileSync(path.join(ROOT, "packages/avante-engine-sdk/src/toml.js")),
  );
  mkdirSync(path.join(seed, "vendor"), { recursive: true });
  cpSync(path.join(ROOT, "vendor/toml"), path.join(seed, "vendor/toml"), { recursive: true });
  for (const file of ["crates/avante-engine/Cargo.toml", "crates/avante-runtime/Cargo.toml"]) {
    write(file, '[package]\nversion = "1.0.0"\n');
  }
  const wasm = Buffer.from("hash-only fixture");
  for (const file of ["public/avante/avante_engine.wasm", "public/avante/pkg/avante_engine_bg.wasm", "public/avante/pkg/avante_engine.js"]) {
    write(file, wasm);
  }
  write("public/avante/build.json", JSON.stringify({ sha256: createHash("sha256").update(wasm).digest("hex") }));
  git(seed, "init", "--quiet");
  git(seed, "add", ".");
  git(seed, "commit", "-qm", "fixture engine");
  execFileSync("git", ["init", "--quiet", "--bare", remote], { stdio: "ignore" });
  git(seed, "remote", "add", "origin", remote);
  git(seed, "push", "-q", "origin", "HEAD:master");
  execFileSync("node", ["scripts/sync-avante.mjs", "--write"], { cwd: seed, stdio: "ignore" });
  git(seed, "add", "avante.manifest.json");
  git(seed, "commit", "-qm", "manifest");
  const ancestor = git(seed, "rev-parse", "HEAD");
  write("pin.txt", "pin\n");
  git(seed, "add", ".");
  git(seed, "commit", "-qm", "pin");
  const pin = git(seed, "rev-parse", "HEAD");
  git(seed, "push", "-q", "origin", "HEAD:master");
  execFileSync("git", ["clone", "--quiet", "--depth=1", pathToFileURL(remote).href, shallow], { stdio: "ignore" });
  assert.equal(git(shallow, "rev-parse", "--is-shallow-repository"), "true");
  git(seed, "checkout", "--quiet", "-b", "side", ancestor);
  write("side.txt", "side\n");
  git(seed, "add", ".");
  git(seed, "commit", "-qm", "side");
  git(seed, "checkout", "--quiet", "master");
  git(seed, "merge", "--no-ff", "-qm", "merge", "side");
  const target = git(seed, "rev-parse", "HEAD");
  git(seed, "push", "-q", "origin", "HEAD:master");
  execFileSync("git", ["clone", "--quiet", remote, full], { stdio: "ignore" });
  assert.equal(git(full, "rev-list", "--count", pin + ".." + target), "2");
  return { shallow, full, pin, target, git };
}

test("R441: unknown shallow distance fails closed while full local history gives the exact distance", () => {
  const root = fixtureDir("sync-shallow-distance-");
  try {
    const { shallow, full, pin, target, git } = shallowDistanceFixture(root);
    const consumers = path.join(root, "consumers");
    writeFixtureConsumers(consumers, pin);
    const run = (workspace, limit) => {
      try {
        return { status: 0, stdout: execFileSync("node", ["scripts/sync-avante.mjs", "--check", "--json", "--root", consumers, "--max-behind", String(limit)], {
          cwd: workspace, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
        }) };
      } catch (error) {
        return { status: error.status, stdout: String(error.stdout ?? ""), stderr: String(error.stderr ?? "") };
      }
    };
    const uncertain = run(shallow, 25);
    assert.equal(git(shallow, "rev-parse", "--is-shallow-repository"), "true");
    assert.equal(git(shallow, "rev-parse", "FETCH_HEAD"), target, "actual CLI resolved the advancing local upstream");
    assert.ok(Number(git(shallow, "rev-list", "--count", pin + ".." + target)) > 2,
      "the shallow side history overcounts relative to the complete graph");
    assert.equal(uncertain.status, 1, "incomplete history is not permission to approve a supposedly current pin");
    assert.match(uncertain.stderr, /distance unknown/);
    const summary = JSON.parse(uncertain.stdout);
    assert.equal(summary.consumers.find((row) => row.id === "avanteesports").behind, null,
      "the incomplete graph cannot yield a numeric distance");
    const known = run(full, 2);
    assert.equal(known.status, 0, known.stderr);
    const stale = run(full, 1);
    assert.equal(stale.status, 1, "complete history still refuses a genuinely stale pin");
    assert.equal(JSON.parse(stale.stdout).consumers.find((row) => row.id === "avanteesports").behind, 2);
    writeFixtureConsumers(consumers, target);
    const current = run(shallow, 25);
    assert.equal(current.status, 0, "the exact target pin needs no distance proof: " + current.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
