/* R-536 (pass 66): the vendored MIT quick-lru part backs the cron-set cache. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import QuickLRU from "../vendor/quick-lru/index.js";
import { createBoundedCache } from "../packages/avante-engine-sdk/src/quick-lru.js";
import { cronSets } from "../packages/avante-engine-sdk/src/reminders.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const registry = JSON.parse(read("registry", "vendor-repos.json"));
const licences = JSON.parse(read("licenses.json"));

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

test("R-536 absorb: quick-lru is whole at the pinned MIT commit and licence", () => {
  const entry = registry.repos.find((repo) => repo.name === "quick-lru");
  assert.ok(entry, "registry has quick-lru");
  assert.equal(entry.repo, "https://github.com/sindresorhus/quick-lru");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "651b51f02e3bae95918c51d8f4fd4fb5d8effda2");
  assert.equal(entry.version, "8.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/quick-lru");
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 131806);
  assert.ok(existsSync(join(root, "vendor", "quick-lru", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "quick-lru", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "quick-lru", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "quick-lru", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "quick-lru", "package.json"));
  assert.equal(pkg.name, "quick-lru");
  assert.equal(pkg.version, "8.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.postinstall, undefined);
  const provenance = read("vendor", "quick-lru", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "quick-lru", file))), digest, `${file} hash`);
  }
  assert.ok(licences.entries.some((item) => item.id === "quick-lru" && item.licence === "MIT" && item.paths.includes("vendor/quick-lru/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("quick-lru 8.0.0"));
  assert.ok(read("docs", "absorb-quick-lru.md").includes("vendor/quick-lru"));
});

test("R-536 invariant: the bounded cache matches vendored QuickLRU and keeps every bound over 1200 seeded operations", () => {
  const rng = seeded(536);
  const maxSize = 8;
  const cache = createBoundedCache(maxSize);
  const reference = new QuickLRU({ maxSize });
  assert.ok(cache instanceof QuickLRU);
  for (let i = 0; i < 1200; i += 1) {
    const key = `k${Math.floor(rng() * 12)}`;
    const op = Math.floor(rng() * 5);
    if (op <= 2) {
      const value = rng() < 0.2 ? null : Math.floor(rng() * 1000);
      cache.set(key, value);
      reference.set(key, value);
    } else if (op === 3) {
      assert.equal(cache.get(key), reference.get(key), `sample ${i} get ${key}`);
    } else if (rng() < 0.2) {
      assert.equal(cache.delete(key), reference.delete(key), `sample ${i} delete ${key}`);
    } else {
      assert.equal(cache.has(key), reference.has(key), `sample ${i} has ${key}`);
    }
    assert.equal(cache.size, reference.size, `sample ${i} size`);
    assert.ok(cache.size <= maxSize, `sample ${i} size stays within the bound`);
    assert.deepEqual([...cache.keys()], [...reference.keys()], `sample ${i} key order`);
  }
  const stress = createBoundedCache(maxSize);
  for (let i = 0; i < 1200; i += 1) {
    stress.set(`k${i % 37}`, i);
    const keys = [...stress.keys()];
    assert.ok(stress.size <= maxSize, `stress ${i} reported size stays within maxSize`);
    assert.ok(keys.length <= maxSize * 2 - 1, `stress ${i} stored keys stay within upstream 2*maxSize-1`);
    assert.equal(new Set(keys).size, keys.length, `stress ${i} keys are unique`);
  }
  const read = createBoundedCache(3);
  read.set("a", 1);
  read.set("b", 2);
  read.set("c", 3);
  assert.equal(read.get("a"), 1);
  read.set("d", 4);
  read.set("e", 5);
  assert.equal(read.has("a"), true, "a read key survives the oldest writes");
  assert.equal(read.has("b"), false, "an unread old key is evicted");
  assert.equal(read.has("c"), false, "the other unread old key is evicted");
  assert.equal(read.size, 3);
  const nullCache = createBoundedCache(2);
  nullCache.set("invalid", null);
  assert.equal(nullCache.has("invalid"), true, "a cached null still reports a hit");
  assert.equal(nullCache.get("invalid"), null, "a cached null value is returned");
});

test("R-538 invariant: after 2000 inserts reported size stays <= 500, stored entries <= 999, and the newest key is present", () => {
  const maxSize = 500;
  const cache = createBoundedCache(maxSize);
  for (let i = 0; i < 2000; i += 1) {
    cache.set(`key-${i}`, i);
    assert.ok(cache.size <= maxSize, `insert ${i}: reported size ${cache.size} stays <= ${maxSize}`);
    assert.ok([...cache.keys()].length <= maxSize * 2 - 1, `insert ${i}: stored entries stay <= ${maxSize * 2 - 1}`);
  }
  assert.equal(cache.size, 500);
  assert.equal([...cache.keys()].length <= 999, true);
  assert.equal(cache.has("key-1999"), true, "the newest key is still present");
  assert.equal(cache.get("key-1999"), 1999);
});

test("R-536 property: cronSets stays correct after 620 lines turn over the 500-entry cache", () => {
  const specs = Array.from({ length: 620 }, (_, i) => `${i % 60} ${Math.floor(i / 60) % 24} * * *`);
  for (const spec of specs) {
    const sets = cronSets(spec);
    assert.equal(sets.length, 5, `${spec} has five sets`);
    const [minute, hour] = spec.split(" ").map(Number);
    assert.ok(sets[0].has(minute), `${spec} minute set`);
    assert.ok(sets[1].has(hour), `${spec} hour set`);
  }
  for (const spec of [...specs.slice(0, 100), ...specs.slice(-100)]) {
    const [minute, hour] = spec.split(" ").map(Number);
    assert.ok(cronSets(spec)[0].has(minute), `${spec} still correct after turnover`);
    assert.ok(cronSets(spec)[1].has(hour), `${spec} hour still correct after turnover`);
  }
  assert.equal(cronSets("nope"), null, "an invalid line caches null and stays null");
  assert.equal(cronSets("nope"), null);
});

test("R-536 call site: reminders.js uses the adapter and has no hand-written cron-set Map cap", () => {
  const source = read("packages", "avante-engine-sdk", "src", "reminders.js");
  const adapter = read("packages", "avante-engine-sdk", "src", "quick-lru.js");
  assert.match(source, /import \{ createBoundedCache \} from "\.\/quick-lru\.js";/);
  assert.match(source, /const CRON_SETS = createBoundedCache\(500\);/);
  assert.doesNotMatch(source, /const CRON_SETS = new Map\(\);/);
  assert.doesNotMatch(source, /CRON_SETS\.size > 500/);
  assert.doesNotMatch(source, /CRON_SETS\.clear\(\)/);
  assert.match(adapter, /import QuickLRU from "\.\.\/\.\.\/\.\.\/vendor\/quick-lru\/index\.js";/);
});
