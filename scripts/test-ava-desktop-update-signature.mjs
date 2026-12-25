import test from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MANIFEST = join(ROOT, "apps", "ava-desktop", "Cargo.toml");
const CARGO = process.env.CARGO || (existsSync(join(homedir(), ".cargo", "bin", "cargo")) ? join(homedir(), ".cargo", "bin", "cargo") : "cargo");

/** A throwaway Ed25519 key pair for this test run. Never committed. */
function testKey() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const jwk = publicKey.export({ format: "jwk" });
  const raw = Buffer.from(jwk.x, "base64url");
  const keyId = randomBytes(8);
  const publicKeyB64 = Buffer.concat([Buffer.from("Ed"), keyId, raw]).toString("base64");
  return { publicKeyB64, privateKey, keyId };
}

/** A local minisign pre-hashed signature fixture made with the test key. */
function signInstaller(key, name, bytes) {
  const digest = createHash("blake2b512").update(bytes).digest();
  const signature = sign(null, digest, key.privateKey);
  const packet = Buffer.concat([Buffer.from("ED"), key.keyId, signature]).toString("base64");
  const trustedBody = `timestamp:${Math.floor(Date.now() / 1000)}\tfile:${name}\tprehashed`;
  const global = sign(null, Buffer.concat([signature, Buffer.from(trustedBody)]), key.privateKey).toString("base64");
  return `untrusted comment: signature from local test key\n${packet}\ntrusted comment: ${trustedBody}\n${global}\n`;
}

function runAccept(dir, downloaded, signatureFile, publicKeyB64) {
  const env = { ...process.env, PATH: `${join(homedir(), ".cargo", "bin")}:${process.env.PATH || ""}` };
  return spawnSync(
    CARGO,
    ["run", "--quiet", "--manifest-path", MANIFEST, "-p", "ava-core", "--example", "accept_update", "--", dir, "ava-desktop-linux.deb", "v9.9.9", downloaded, signatureFile, publicKeyB64],
    { cwd: ROOT, encoding: "utf8", env },
  );
}

test("an installer with a bad or missing signature never replaces the current build", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-update-signature-"));
  try {
    const key = testKey();
    const updates = join(root, "updates");
    const dest = join(updates, "ava-desktop-linux.deb");
    const updateJson = join(updates, "update.json");
    const goodBytes = Buffer.from("new signed installer bytes\n");
    const tamperedBytes = Buffer.from("new signed installer bytes tampered\n");
    const oldBuild = "old good build\n";
    const oldUpdate = "{\"version\":\"0.1.0\"}\n";

    const reset = () => {
      spawnSync("rm", ["-rf", updates]);
      spawnSync("mkdir", ["-p", updates]);
      writeFileSync(dest, oldBuild);
      writeFileSync(updateJson, oldUpdate);
    };
    const download = (name, bytes) => {
      const path = join(updates, name);
      writeFileSync(path, bytes);
      return path;
    };

    reset();
    const goodFile = download("good.download", goodBytes);
    const goodSig = join(root, "good.minisig");
    writeFileSync(goodSig, signInstaller(key, "ava-desktop-linux.deb", goodBytes));
    const good = runAccept(updates, goodFile, goodSig, key.publicKeyB64);
    assert.equal(good.status, 0, good.stderr);
    assert.equal(readFileSync(dest, "utf8"), goodBytes.toString());
    assert.match(readFileSync(updateJson, "utf8"), /v9\.9\.9/);

    reset();
    const tamperedFile = download("tampered.download", tamperedBytes);
    const bad = runAccept(updates, tamperedFile, goodSig, key.publicKeyB64);
    assert.equal(bad.status, 1, bad.stderr);
    assert.match(bad.stderr, /signature/);
    assert.equal(readFileSync(dest, "utf8"), oldBuild, "tampered installer replaced the current build");
    assert.equal(readFileSync(updateJson, "utf8"), oldUpdate, "tampered installer rewrote update.json");

    reset();
    const missingFile = download("missing.download", goodBytes);
    const emptySig = join(root, "empty.minisig");
    writeFileSync(emptySig, "");
    const missing = runAccept(updates, missingFile, emptySig, key.publicKeyB64);
    assert.equal(missing.status, 1, missing.stderr);
    assert.match(missing.stderr, /signature/);
    assert.equal(readFileSync(dest, "utf8"), oldBuild, "missing signature replaced the current build");
    assert.equal(readFileSync(updateJson, "utf8"), oldUpdate, "missing signature rewrote update.json");

    reset();
    const otherKey = testKey();
    const wrongFile = download("wrong.download", goodBytes);
    const wrong = runAccept(updates, wrongFile, goodSig, otherKey.publicKeyB64);
    assert.equal(wrong.status, 1, wrong.stderr);
    assert.equal(readFileSync(dest, "utf8"), oldBuild, "wrong key replaced the current build");
    assert.equal(readFileSync(updateJson, "utf8"), oldUpdate, "wrong key rewrote update.json");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
