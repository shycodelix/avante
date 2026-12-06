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
import { execFileSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { assertRevision, describePin, describePinLine, onRef, resolveCommit } from "./pin-guard.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HEAD = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();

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
