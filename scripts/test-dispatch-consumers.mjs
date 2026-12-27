import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("./dispatch-consumers.mjs", import.meta.url));
const mock = "globalThis.fetch = async (url, init = {}) => { const fixture = JSON.parse(process.env.R425_FIXTURE); const path = String(url); if (init.method === 'POST') { console.log('MOCK_POST ' + path + ' ' + init.body); return new Response(null, { status: 204 }); } if (path.endsWith('/repos/shycodelix/shycodelix-site/commits/main')) return Response.json({ sha: fixture.head }); if (path.endsWith('/repos/shycodelix/avante/commits/master')) return Response.json({ sha: fixture.target }); if (path.endsWith('/engine.lock.json') && (path.includes('/' + fixture.head + '/') || path.includes('/main/'))) return Response.json(fixture.lock); if (path.endsWith('/public/avante/build.json') && path.includes('/' + fixture.head + '/')) return Response.json(fixture.stamp); if (path.endsWith('/public/avante/avante_engine.wasm') && path.includes('/' + fixture.head + '/')) return new Response(Uint8Array.from(fixture.raw)); throw new Error('Unexpected mocked fetch: ' + path); };";

for (const large of [false, true]) test(large
  ? "R567 actual fanout CLI verifies large mirrored ledgers within a bounded budget"
  : "R425 actual fanout CLI defers proven Shy metadata and reviews SDK source sync, without suppressing real changes or Esports", t => {
  const root = mkdtempSync(join(tmpdir(), "r425-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const write = (path, value) => {
    const dst = join(root, path);
    mkdirSync(dirname(dst), { recursive: true });
    writeFileSync(dst, typeof value === "string" || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  };
  git(["init", "-q"]); git(["config", "user.name", "fixture"]); git(["config", "user.email", "fixture@invalid.test"]);
  const commit = name => { git(["add", "-A"]); git(["commit", "-qm", name]); return git(["rev-parse", "HEAD"]); };
  const raw = Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]);
  const sha256 = createHash("sha256").update(raw).digest("hex");
  const stamp = { bytes: raw.length, sha256, sources: "92f7a16116d3ff08", files: 25, exports: ["memory"] };
  write("public/avante/avante_engine.wasm", raw);
  write("public/avante/build.json", stamp);
  write("crates/avante-engine/src/lib.rs", "old");
  write("packages/avante-engine-sdk/src/video-edit.js", "old");
  write("packages/avante-embedded/src/video-edit.js", "old");
  const manifest = { format: 1, artifacts: { raw: { sha256 } }, upstream: { repo: "shycodelix/avante", commit: "old" }, sdk: { path: "packages/avante-engine-sdk", sha256: "old", modules: ["video-edit"] } };
  write("avante.manifest.json", manifest);
  const digest = text => createHash("sha256").update(text).digest("hex");
  const ledgerPath = "ROADMAP_LEDGER.md";
  const mirrorPath = "packages/avante-embedded/docs/ROADMAP_LEDGER.md";
  const embeddedManifest = "packages/avante-embedded/embedded.manifest.json";
  const ledgerContent = suffix => (large ? "x".repeat(1024 * 1024) : "") + suffix;
  const writeLedger = (content, source = "old", declared = digest(content)) => {
    write(ledgerPath, content);
    write(mirrorPath, content);
    write(embeddedManifest, { format: 1, files: { "src/video-edit.js": source, "docs/ROADMAP_LEDGER.md": declared } });
  };
  writeLedger(ledgerContent("old ledger"));
  write("scripts/dispatch-consumers.mjs", "old release script");
  const pin = commit("pin");
  writeLedger(ledgerContent("metadata"));
  const metadataOnly = commit("ledger metadata only");
  write("packages/avante-engine-sdk/src/video-edit.js", "new");
  write("packages/avante-embedded/src/video-edit.js", "new");
  write("scripts/ava-video.mjs", "new");
  write("scripts/test-ava-video-draft.mjs", "new");
  const sdk = commit("SDK code");
  write("avante.manifest.json", { ...manifest, upstream: { ...manifest.upstream, commit: sdk }, sdk: { ...manifest.sdk, sha256: "new" } });
  writeLedger(ledgerContent("new ledger"), "new");
  write("CHANGELOG.md", "notes");
  const target = commit("generated metadata");
  write("scripts/dispatch-consumers.mjs", "new release script");
  const selfChange = commit("release script-only");
  write("crates/avante-engine/src/lib.rs", "changed raw source");
  const rawChange = commit("source change");
  write("docs/roadmap.md", "docs only");
  const missedRaw = commit("docs-only after raw/pin drift");
  write("packages/avante-engine-sdk/src/video-edit.js", "third");
  write("LICENSE", "changed provenance");
  const provenance = commit("provenance");
  write("packages/avante-engine-sdk/src/video-edit.js", "fourth");
  write("unknown.config", "unknown");
  const unknown = commit("unknown input");

  const cases = {};
  if (large) {
    const branch = (base, name, mutate) => {
      git(["checkout", "--detach", "-q", base]);
      mutate();
      return commit(name);
    };
    cases.rootMismatch = branch(metadataOnly, "canonical differs", () => write(ledgerPath, ledgerContent("metadatA")));
    cases.digestMismatch = branch(metadataOnly, "well-formed but incorrect digest", () => writeLedger(ledgerContent("changed metadata"), "old", "0".repeat(64)));
    cases.malformedDigest = branch(metadataOnly, "malformed digest", () => writeLedger(ledgerContent("changed metadata"), "old", ["not-a-digest"]));
    cases.malformedJson = branch(metadataOnly, "malformed JSON", () => {
      writeLedger(ledgerContent("changed metadata"));
      write(embeddedManifest, "{");
    });
    cases.missingMirror = branch(metadataOnly, "missing mirror", () => rmSync(join(root, mirrorPath)));
    cases.missingRoot = branch(metadataOnly, "missing canonical ledger", () => {
      writeLedger(ledgerContent("changed metadata"));
      rmSync(join(root, ledgerPath));
    });
    cases.atBudget = branch(metadataOnly, "ledger exactly at comparison budget", () => writeLedger("x".repeat(8 * 1024 * 1024)));
    cases.overBudget = branch(metadataOnly, "ledger beyond comparison budget", () => writeLedger("x".repeat(8 * 1024 * 1024 + 1)));
    cases.overBudgetSdk = branch(cases.overBudget, "large ledger and SDK change", () => write("packages/avante-engine-sdk/src/video-edit.js", "updated"));
    cases.overBudgetPinTarget = branch(cases.overBudget, "target ledger back within budget", () => writeLedger(ledgerContent("bounded again")));
    cases.badPin = branch(pin, "pinned mirror differs from its canonical ledger", () => write(ledgerPath, ledgerContent("old ledgeR")));
    cases.repairedTarget = branch(cases.badPin, "target has valid proof but pin did not", () => writeLedger(ledgerContent("repaired ledger")));
    cases.badPinMalformedTarget = branch(cases.badPin, "readable old mismatch and malformed new proof", () => writeLedger(ledgerContent("new ledger"), "old", "invalid"));
    cases.unavailablePinTarget = branch(cases.missingRoot, "target valid but pinned canonical ledger missing", () => writeLedger(ledgerContent("restored ledger")));
  }

  const shim = join(root, "mock.mjs");
  writeFileSync(shim, mock); // untracked; no synthetic commit changes after this
  function run({ before = pin, after = target, revision = pin, manual = false, only = "shycodelix-site", corrupt = false, corruptRaw = false, missing = false } = {}) {
    // Consumer sources are deliberately DIFFERENT from upstream but agree with its own lock.
    const ownSources = "e357c43621b87250";
    const fixture = { head: "a".repeat(40), target: after, raw: corruptRaw ? [0, 1, 2] : [...raw],
      lock: { revision, repository: "shycodelix/avante", artifact: { path: "public/avante/avante_engine.wasm", origin: "upstream", bytes: raw.length, sha256, sources: ownSources } },
      stamp: { ...stamp, origin: "upstream", sources: corrupt ? "f".repeat(16) : ownSources, upstream: { repository: "shycodelix/avante", revision } },
    };
    const result = spawnSync(process.execPath, ["--import", shim, cli], {
      cwd: root, encoding: "utf8", env: { ...process.env, AVANTE_SYNC_TOKEN: "synthetic-only", BEFORE: manual ? "" : before, AFTER: manual ? "" : after, TARGET: missing ? "" : after, CONSUMERS: only, GITHUB_STEP_SUMMARY: "", R425_FIXTURE: JSON.stringify(fixture) },
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return { text: result.stdout, posts: result.stdout.split("\n").filter(line => line.startsWith("MOCK_POST")) };
  }
  const metadata = run({ after: metadataOnly });
  assert.equal(metadata.posts.length, 0);
  assert.match(metadata.text, /deferred metadata/);
  const selfOnly = run({ before: target, after: selfChange, revision: target });
  assert.equal(selfOnly.posts.length, 0, "release script-only change is not a browser release");
  assert.match(selfOnly.text, /deferred metadata/);
  const cumulative = run({ after: selfChange });
  assert.equal(cumulative.posts.length, 0, "release script and earlier SDK-only change stay batched");
  assert.match(cumulative.text, /SDK source-sync review/);
  const deferred = run();
  assert.equal(deferred.posts.length, 0);
  assert.match(deferred.text, /SDK source-sync review/);
  assert.match(deferred.text, new RegExp(pin + " -> " + target));
  assert.equal(run({ before: rawChange, after: missedRaw }).posts.length, 1, "docs-only push still catches an earlier missed raw release");
  for (const next of [rawChange, provenance, unknown]) {
    const changed = run({ after: next });
    assert.equal(changed.posts.length, 1);
    assert.match(changed.posts[0], /build-engine\.yml/);
  }
  assert.equal(run({ revision: "b".repeat(40) }).posts.length, 0);
  assert.match(run({ revision: "b".repeat(40) }).text, /review comparison/);
  assert.equal(run({ corrupt: true }).posts.length, 0);
  assert.match(run({ corrupt: true }).text, /review stamp mismatch/);
  const corrupted = run({ corruptRaw: true });
  assert.equal(corrupted.posts.length, 0);
  assert.match(corrupted.text, /review stamp mismatch/);
  const newer = run({ revision: rawChange });
  assert.equal(newer.posts.length, 0);
  assert.match(newer.text, /newer pin; no rollback/);
  assert.equal(run({ revision: rawChange, manual: true }).posts.length, 1);
  assert.equal(run({ manual: true, missing: true }).posts.length, 1, "manual default resolves Engine master");
  const both = run({ only: "shycodelix-site,avanteesports" });
  assert.equal(both.posts.length, 1);
  assert.match(both.posts[0], /avanteesports\/actions\/workflows\/engine-pin\.yml/);

  if (large) {
    // Readable, noneligible content must continue through the normal release
    // path. Unavailable or malformed proof must never silently dispatch Shy.
    for (const after of [cases.rootMismatch, cases.digestMismatch]) {
      const changed = run({ after });
      assert.equal(changed.posts.length, 1, changed.text);
      assert.match(changed.posts[0], /build-engine\.yml/);
    }
    const badPin = run({ revision: cases.badPin, after: cases.repairedTarget });
    assert.equal(badPin.posts.length, 1, badPin.text);
    assert.match(badPin.posts[0], /build-engine\.yml/);
    const mixed = run({ revision: cases.badPin, after: cases.badPinMalformedTarget });
    assert.equal(mixed.posts.length, 0, mixed.text);
    assert.match(mixed.text, /review comparison/);
    for (const after of [cases.malformedDigest, cases.malformedJson, cases.missingMirror, cases.missingRoot, cases.overBudget]) {
      const review = run({ after });
      assert.equal(review.posts.length, 0, review.text);
      assert.match(review.text, /review comparison/);
    }
    const missingPin = run({ revision: cases.missingRoot, after: cases.unavailablePinTarget });
    assert.equal(missingPin.posts.length, 0, missingPin.text);
    assert.match(missingPin.text, /review comparison/);
    const bounded = run({ after: cases.atBudget });
    assert.equal(bounded.posts.length, 0, bounded.text);
    assert.match(bounded.text, /deferred metadata/);
    const oversizedPin = run({ revision: cases.overBudget, after: cases.overBudgetPinTarget });
    assert.equal(oversizedPin.posts.length, 0, oversizedPin.text);
    assert.match(oversizedPin.text, /review comparison/);
    assert.match(oversizedPin.text, /ENOBUFS/);
    const overBudgetBoth = run({ after: cases.overBudgetSdk, only: "shycodelix-site,avanteesports" });
    assert.equal(overBudgetBoth.posts.length, 1, overBudgetBoth.text);
    assert.match(overBudgetBoth.posts[0], /avanteesports\/actions\/workflows\/engine-pin\.yml/);
    assert.match(overBudgetBoth.text, /review comparison/);
    assert.match(overBudgetBoth.text, /ENOBUFS/);
  }
});
