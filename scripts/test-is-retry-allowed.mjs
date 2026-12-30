#!/usr/bin/env node
/* R-671: whole MIT sindresorhus/is-retry-allowed v3.0.0 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/is-retry-allowed.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/is-retry-allowed/index.js")).href);
const { isRetryAllowed } = adapter;

const PIN = "6f5ef8c4b28d9d333f9a796d31ec68377a0c826e";
const LICENSE_SHA = "f1a592365975e533851daadd56db86e5739764b713a3afba65dd660415832243";
const PUBLISHED = {
  "index.d.ts": "58b8ad85d63100cd4572b30f3d2e5c962c310eee31055d3b76e8f3b1e77b8a7e",
  "index.js": "5b4fea2c622ff3bc2d2b0b2b5ea866d7c20782bc787c187796c2c47fdb7c9d7f",
  "license": LICENSE_SHA,
  "package.json": "ed45f18903e14473493e6d7bc1fac4acc43963a75ebbf5ff9a886b8a6dab1e70",
  "readme.md": "ceb3257c52a5f044ba54848b74e63e561a7b0820eb211aee30292c8e540d2746",
};
const DENIED = [
  "ENOTFOUND", "ENETUNREACH", "UNABLE_TO_GET_ISSUER_CERT", "UNABLE_TO_GET_CRL",
  "UNABLE_TO_DECRYPT_CERT_SIGNATURE", "UNABLE_TO_DECRYPT_CRL_SIGNATURE",
  "UNABLE_TO_DECODE_ISSUER_PUBLIC_KEY", "CERT_SIGNATURE_FAILURE", "CRL_SIGNATURE_FAILURE",
  "CERT_NOT_YET_VALID", "CERT_HAS_EXPIRED", "CRL_NOT_YET_VALID", "CRL_HAS_EXPIRED",
  "ERROR_IN_CERT_NOT_BEFORE_FIELD", "ERROR_IN_CERT_NOT_AFTER_FIELD",
  "ERROR_IN_CRL_LAST_UPDATE_FIELD", "ERROR_IN_CRL_NEXT_UPDATE_FIELD", "OUT_OF_MEM",
  "DEPTH_ZERO_SELF_SIGNED_CERT", "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "CERT_CHAIN_TOO_LONG", "CERT_REVOKED", "INVALID_CA", "PATH_LENGTH_EXCEEDED",
  "INVALID_PURPOSE", "CERT_UNTRUSTED", "CERT_REJECTED", "HOSTNAME_MISMATCH",
];

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function randomError(random) {
  const mode = Math.floor(random() * 7);
  if (mode === 0) return null;
  if (mode === 1) return undefined;
  if (mode === 2) return ["", "x", 0, 1, true, false][Math.floor(random() * 6)];
  const code = random() < 0.6
    ? DENIED[Math.floor(random() * DENIED.length)]
    : ["ECONNRESET", "ETIMEDOUT", "EPIPE", "ENOENT", "EACCES", "", undefined][Math.floor(random() * 8)];
  const error = new Error("seeded");
  if (code !== undefined) error.code = code;
  if (random() < 0.2) error.statusCode = Math.floor(random() * 600);
  return error;
}

test("R-671 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/is-retry-allowed/license"), true);
  assert.equal(sha256(read("vendor/is-retry-allowed/license")), LICENSE_SHA);
  assert.match(read("vendor/is-retry-allowed/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "is-retry-allowed");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-retry-allowed");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 8567);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", "readme.md",
    ".github/workflows/main.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/is-retry-allowed/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/is-retry-allowed/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "is-retry-allowed");
  assert.ok(licence);
  assert.equal(licence.name, "is-retry-allowed 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/is-retry-allowed/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/is-retry-allowed/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /is-retry-allowed 3\.0\.0/);
  assert.equal(adapter.IS_RETRY_ALLOWED_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.IS_RETRY_ALLOWED_PROVENANCE.commit, PIN);
  assert.equal(adapter.IS_RETRY_ALLOWED_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.IS_RETRY_ALLOWED_PROVENANCE.nested, {});
  assert.equal(adapter.default, isRetryAllowed);
  assert.equal(isRetryAllowed, raw.default);
});

test("R-671 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/is-retry-allowed/package.json"));
  assert.equal(upstream.name, "is-retry-allowed");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports, "./index.js");
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}), ["test"]);
});

test("R-671 adapter: fixed deny-list, missing codes and non-string inputs", () => {
  for (const code of DENIED) assert.equal(isRetryAllowed({ code }), false, code);
  for (const code of ["ECONNRESET", "ETIMEDOUT", "EPIPE", "ENOENT", "EACCES", "", undefined, "enotfound"]) {
    assert.equal(isRetryAllowed({ code }), true, String(code));
  }
  assert.equal(isRetryAllowed({}), true);
  assert.equal(isRetryAllowed(new Error("plain")), true);
  assert.equal(isRetryAllowed(null), true);
  assert.equal(isRetryAllowed(undefined), true);
  assert.equal(isRetryAllowed(0), true);
  assert.equal(isRetryAllowed("ENOTFOUND"), true);
  assert.equal(isRetryAllowed(Object.create(null)), true);
  const input = { code: "ECONNRESET", statusCode: 503 };
  assert.equal(isRetryAllowed(input), true);
  assert.deepEqual(input, { code: "ECONNRESET", statusCode: 503 });
});

test("R-671 property: 400 seeded errors match raw vendor and preserve boolean deny-list invariant", () => {
  const random = seeded(671);
  const deniedSet = new Set(DENIED);
  for (let i = 0; i < 400; i += 1) {
    const input = randomError(random);
    const actual = isRetryAllowed(input);
    const expected = raw.default(input);
    assert.equal(actual, expected, `raw parity ${i} for ${JSON.stringify(input)}`);
    assert.equal(typeof actual, "boolean", `boolean result ${i}`);
    assert.equal(actual, !deniedSet.has(input?.code), `deny-list invariant ${i}`);
    assert.equal(actual, input?.code === undefined || !deniedSet.has(input.code), `missing code allowed ${i}`);
  }
});

test("R-671 call-site evaluation: no production is-retry-allowed adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/is-retry-allowed.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/is-retry-allowed|src\/is-retry-allowed\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-is-retry-allowed.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-is-retry-allowed.md"), /nothing can\s+be safely halved/);
  assert.match(read("docs/absorb-is-retry-allowed.md"), /path-is-absolute[\s\S]*already\s+vendored/);
});

test("R-671 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/is-retry-allowed/index.js");
  assert.match(vendor, /export default function isRetryAllowed/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/is-retry-allowed.js");
  assert.match(adapterText, /vendor\/is-retry-allowed\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/is-retry-allowed/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-is-retry-allowed.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-is-retry-allowed.md"), /No browser\s+run was made/);
});

test("R-671 embedded mirror: adapter and vendor ESM classify outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-is-retry-allowed-embedded-"));
  try {
    const manifest = build({ out, revision: "r671-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/is-retry-allowed.js", "vendor/is-retry-allowed/index.js",
      "vendor/is-retry-allowed/package.json", "vendor/is-retry-allowed/license",
      "vendor/is-retry-allowed/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/is-retry-allowed.js")).href);
      assert.equal(embedded.isRetryAllowed({ code: "ENOTFOUND" }), false);
      assert.equal(embedded.default({ code: "ECONNRESET" }), true);
      assert.equal(embedded.IS_RETRY_ALLOWED_PROVENANCE.version, "3.0.0");
      assert.equal(embedded.default, embedded.isRetryAllowed);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
