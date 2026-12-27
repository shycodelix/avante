// R470 local Linux contract only. The trusted caller authenticates the owner and
// supplies project grants; this module neither authenticates nor launches work.
// All mutations and their revision events reside in one SQLite transaction.
import { createHash, randomBytes } from "node:crypto";
import { closeSync, lstatSync, openSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const SCOPES = new Set(["inspect", "verify"]); // No execution, publication or billing grant.
const MAX_ARTIFACT_BYTES = 1024 * 1024;
const MAX_LEASE_MS = 300_000;
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const TARGET = ["projectId", "runId"];
const REVISION = [...TARGET, "expectedRevision"];
const LEASE = [...REVISION, "token", "fence"];

function fail(code) {
  const messages = {
    INVALID: "Invalid local run request",
    DENIED: "Local run or grant unavailable",
    CONFLICT: "Local run revision, lease or intent conflicts",
    STORE_UNAVAILABLE: "Private local run store unavailable",
  };
  throw Object.assign(new Error(messages[code]), { code });
}

function fields(value, permitted, optional = []) {
  if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail("INVALID");
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!permitted.includes(key) || !Object.hasOwn(descriptor, "value")) fail("INVALID");
  }
  for (const key of permitted) {
    if (!Object.hasOwn(value, key) && (!optional.includes(key) || key in value)) fail("INVALID");
  }
  return value;
}

function id(value) {
  if (typeof value !== "string" || !ID.test(value)) fail("INVALID");
  return value;
}
function integer(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max) fail("INVALID");
  return value;
}
function scope(value) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype ||
      !value.length || value.length > SCOPES.size || Reflect.ownKeys(value).length !== value.length + 1) fail("INVALID");
  const items = [];
  for (let index = 0; index < value.length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !Object.hasOwn(descriptor, "value") || !SCOPES.has(descriptor.value)) fail("INVALID");
    items.push(descriptor.value);
  }
  return [...new Set(items)].sort();
}

const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const intrinsic = name => Object.getOwnPropertyDescriptor(typedArrayPrototype, name).get;
const intrinsicBuffer = intrinsic("buffer"), intrinsicOffset = intrinsic("byteOffset"), intrinsicLength = intrinsic("byteLength");
function copyArtifactBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || !ArrayBuffer.isView(bytes)) fail("INVALID");
  const length = intrinsicLength.call(bytes), buffer = intrinsicBuffer.call(bytes), offset = intrinsicOffset.call(bytes);
  if (!(buffer instanceof ArrayBuffer) || length < 1 || length > MAX_ARTIFACT_BYTES) fail("INVALID");
  // Copy only a fresh bounded view; no caller-controlled .length or iterator.
  return Buffer.from(new Uint8Array(buffer, offset, length));
}
const digest = value => createHash("sha256").update(value).digest("hex");
const opaque = prefix => prefix + randomBytes(16).toString("hex");

function approved(context, projectId) {
  try {
    fields(context, ["ownerId", "grants"]);
    const ownerId = id(context.ownerId);
    if (!Array.isArray(context.grants)) fail("DENIED");
    const grants = context.grants.filter(grant => {
      fields(grant, ["projectId", "scopes"]);
      return id(grant.projectId) === projectId;
    });
    if (grants.length !== 1) fail("DENIED");
    return { ownerId, scopes: scope(grants[0].scopes) };
  } catch {
    fail("DENIED");
  }
}

function covers(grant, requested) {
  if (!requested.every(item => grant.scopes.includes(item))) fail("DENIED");
}

// The directory is trusted configuration, never request data. On Linux require
// an existing owner-only directory outside the checkout, no symlink or linked
// database. This protects local fixture files, not callers sharing the OS uid.
function checkPrivateEntry(path, required = false) {
  let file;
  try { file = lstatSync(path); }
  catch (error) { if (!required && error.code === "ENOENT") return; throw error; }
  if (!file.isFile() || file.uid !== process.getuid() || file.nlink !== 1 ||
      (file.mode & 0o077) !== 0) fail("INVALID");
}

function privateFile(directory) {
  if (process.platform !== "linux" || typeof directory !== "string" || !isAbsolute(directory)) fail("INVALID");
  try {
    const canonical = realpathSync(directory);
    const stat = lstatSync(canonical);
    const relation = relative(realpathSync(ROOT), canonical);
    if (canonical !== resolve(directory) || !stat.isDirectory() ||
        stat.uid !== process.getuid() || (stat.mode & 0o077) !== 0 ||
        !relation || (!relation.startsWith(".." + sep) && relation !== "..")) fail("INVALID");
    const path = join(canonical, "runs.sqlite");
    const sidecars = ["-journal", "-wal", "-shm"].map(suffix => path + suffix);
    for (const sidecar of sidecars) checkPrivateEntry(sidecar);
    try { closeSync(openSync(path, "ax", 0o600)); }
    catch (error) { if (error.code !== "EEXIST") throw error; }
    checkPrivateEntry(path, true);
    // A legitimate private single-link sidecar can be recovered by SQLite.
    // Never follow a pre-existing linked or publicly readable sidecar.
    for (const sidecar of sidecars) checkPrivateEntry(sidecar);
    return path;
  } catch {
    fail("INVALID");
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS clock_state (
  singleton INTEGER PRIMARY KEY CHECK (singleton=1), observed_at INTEGER NOT NULL CHECK (observed_at >= 0)
);
INSERT OR IGNORE INTO clock_state (singleton,observed_at) VALUES (1,0);
CREATE TABLE IF NOT EXISTS runs (
  run_id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, project_id TEXT NOT NULL,
  request_id TEXT NOT NULL, intent BLOB NOT NULL CHECK (typeof(intent)='blob'), intent_hash TEXT NOT NULL, scope TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('queued','leased','cancelled','succeeded','failed')),
  revision INTEGER NOT NULL CHECK (revision >= 1), fence INTEGER NOT NULL CHECK (fence >= 0),
  lease_hash TEXT, lease_until INTEGER, updated_at INTEGER NOT NULL,
  UNIQUE (owner_id, project_id, request_id)
);
CREATE TABLE IF NOT EXISTS events (
  run_id TEXT NOT NULL REFERENCES runs(run_id), revision INTEGER NOT NULL, event TEXT NOT NULL,
  PRIMARY KEY (run_id, revision)
);
CREATE TABLE IF NOT EXISTS artifacts (
  artifact_id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES runs(run_id),
  fence INTEGER NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('artifact','preview')),
  bytes BLOB NOT NULL
);
`;

// Snapshots and journal events are deliberately metadata-only, even for the owner.
// Intent is available only through the explicit private intent() read.
function snapshot(run) {
  return {
    runId: run.run_id, projectId: run.project_id, scope: JSON.parse(run.scope),
    state: run.state, revision: run.revision, fence: run.fence,
    leaseExpiresAt: run.lease_until, updatedAt: run.updated_at,
  };
}

/**
 * Internal fixture adapter, Node 22.13+ on Linux. Directory and clock come from
 * trusted setup; each method takes trusted caller context separately from data.
 * No network, dispatch, process execution, public API or alternate storage.
 */
export function openPrivateRunStore({ directory, now = Date.now } = {}) {
  if (typeof now !== "function") fail("INVALID");
  const path = privateFile(directory);
  let db;
  let closed = false;
  let observation;
  const recordClock = () => {
    if (observation !== undefined) db.prepare("UPDATE clock_state SET observed_at=? WHERE singleton=1 AND observed_at<?")
      .run(observation, observation);
  };
  const transaction = (write, fn) => {
    if (closed) fail("STORE_UNAVAILABLE");
    observation = undefined;
    let began = false, savepoint = false;
    try {
      db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
      began = true;
      if (write) { db.exec("SAVEPOINT mutation"); savepoint = true; }
      const result = fn();
      if (savepoint) { db.exec("RELEASE mutation"); savepoint = false; recordClock(); }
      db.exec("COMMIT");
      return result;
    } catch (error) {
      const domainError = ["INVALID", "DENIED", "CONFLICT", "STORE_UNAVAILABLE"].includes(error.code);
      // An authorized, valid time observation at expiry must survive a rejected
      // lease write. Retain only that internal watermark, never the mutation.
      if (began && savepoint && domainError && observation !== undefined) {
        try {
          db.exec("ROLLBACK TO mutation; RELEASE mutation");
          recordClock();
          db.exec("COMMIT");
          began = false;
        } catch {
          if (began) { try { db.exec("ROLLBACK"); } catch { /* Never retry unknown writes. */ } }
          fail("STORE_UNAVAILABLE");
        }
      }
      if (began) { try { db.exec("ROLLBACK"); } catch { /* Never retry an uncertain write. */ } }
      if (domainError) throw error;
      fail("STORE_UNAVAILABLE");
    } finally { observation = undefined; }
  };
  try {
    db = new DatabaseSync(path);
    db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF");
    transaction(true, () => {
      const version = db.prepare("PRAGMA user_version").get().user_version;
      if (version === 0) { db.exec(SCHEMA); db.exec("PRAGMA user_version=2"); }
      else if (version !== 2) fail("STORE_UNAVAILABLE");
    });
  } catch {
    if (db) db.close();
    fail("STORE_UNAVAILABLE");
  }

  const get = (context, input) => {
    const projectId = id(input.projectId), runId = id(input.runId);
    const grant = approved(context, projectId);
    const run = db.prepare("SELECT * FROM runs WHERE run_id=? AND owner_id=? AND project_id=?")
      .get(runId, grant.ownerId, projectId);
    if (!run) fail("DENIED");
    covers(grant, JSON.parse(run.scope));
    return run;
  };
  const timestamp = run => {
    const at = integer(now());
    const highWater = db.prepare("SELECT observed_at FROM clock_state WHERE singleton=1").get().observed_at;
    if (at < highWater || (run && at < run.updated_at)) fail("CONFLICT");
    observation = at;
    return at;
  };
  const cas = (run, input) => {
    if (integer(input.expectedRevision, 1) !== run.revision) fail("CONFLICT");
  };
  const active = (run, input, at) => {
    cas(run, input);
    if (typeof input.token !== "string" || !TOKEN.test(input.token)) fail("INVALID");
    if (run.state !== "leased" || integer(input.fence, 1) !== run.fence ||
        run.lease_until <= at || digest(input.token) !== run.lease_hash) fail("CONFLICT");
  };
  const expiry = (input, at) => integer(at + integer(input.leaseMs, 1, MAX_LEASE_MS));
  const append = (run, type, extra = {}) => {
    const event = { revision: run.revision, type, at: run.updated_at, state: run.state, fence: run.fence, ...extra };
    db.prepare("INSERT INTO events (run_id, revision, event) VALUES (?, ?, ?)")
      .run(run.run_id, run.revision, JSON.stringify(event));
  };
  const advance = (run, at, change, type, extra) => {
    const next = { ...run, ...change, revision: integer(run.revision + 1, 1), updated_at: at };
    const updated = db.prepare(`
      UPDATE runs SET state=?, revision=?, fence=?, lease_hash=?, lease_until=?, updated_at=?
      WHERE run_id=? AND owner_id=? AND project_id=? AND revision=?
    `).run(next.state, next.revision, next.fence, next.lease_hash, next.lease_until, at,
      run.run_id, run.owner_id, run.project_id, run.revision);
    if (updated.changes !== 1) fail("CONFLICT");
    append(next, type, extra);
    return snapshot(next);
  };
  const artifact = (run, artifactId) => {
    const stored = db.prepare("SELECT artifact_id, kind, bytes, fence FROM artifacts WHERE run_id=? AND artifact_id=?")
      .get(run.run_id, id(artifactId));
    if (!stored) fail("DENIED");
    return stored;
  };

  return Object.freeze({
    submit(context, input) {
      fields(input, ["projectId", "requestId", "intent", "scope"]);
      const projectId = id(input.projectId), requestId = id(input.requestId), requested = scope(input.scope);
      const grant = approved(context, projectId);
      covers(grant, requested);
      if (typeof input.intent !== "string" || !input.intent.isWellFormed() || !input.intent.trim() ||
          Buffer.byteLength(input.intent) > 8192) fail("INVALID");
      const intentHash = digest(JSON.stringify([input.intent, requested]));
      return transaction(true, () => {
        const existing = db.prepare("SELECT * FROM runs WHERE owner_id=? AND project_id=? AND request_id=?")
          .get(grant.ownerId, projectId, requestId);
        if (existing) {
          covers(grant, JSON.parse(existing.scope));
          if (existing.intent_hash !== intentHash) fail("CONFLICT");
          return snapshot(existing);
        }
        const run = {
          run_id: opaque("run-"), owner_id: grant.ownerId, project_id: projectId, request_id: requestId,
          intent: Buffer.from(input.intent, "utf8"), intent_hash: intentHash, scope: JSON.stringify(requested),
          state: "queued", revision: 1, fence: 0, lease_hash: null, lease_until: null, updated_at: timestamp(),
        };
        db.prepare(`
          INSERT INTO runs (run_id,owner_id,project_id,request_id,intent,intent_hash,scope,state,revision,fence,lease_hash,lease_until,updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(run.run_id, run.owner_id, run.project_id, run.request_id, run.intent, run.intent_hash,
          run.scope, run.state, run.revision, run.fence, run.lease_hash, run.lease_until, run.updated_at);
        append(run, "submitted");
        return snapshot(run);
      });
    },

    status(context, input) {
      fields(input, TARGET);
      return transaction(false, () => snapshot(get(context, input)));
    },
    intent(context, input) {
      fields(input, TARGET);
      // Node22 SQLite TEXT reads truncate at embedded NUL; BLOB preserves
      // the validated UTF-8 bytes exactly across runtimes and restarts.
      return transaction(false, () => {
        const stored = get(context, input).intent;
        if (!(stored instanceof Uint8Array)) fail("STORE_UNAVAILABLE");
        return Buffer.from(stored).toString("utf8");
      });
    },
    replay(context, input) {
      fields(input, [...TARGET, "afterRevision", "limit"], ["limit"]);
      return transaction(false, () => {
        const run = get(context, input), after = integer(input.afterRevision), limit = integer(input.limit ?? 100, 1, 100);
        if (after > run.revision) fail("CONFLICT");
        const events = db.prepare("SELECT event FROM events WHERE run_id=? AND revision>? ORDER BY revision LIMIT ?")
          .all(run.run_id, after, limit).map(row => JSON.parse(row.event));
        const nextRevision = events.at(-1)?.revision ?? after;
        return { run: snapshot(run), events, nextRevision, hasMore: nextRevision < run.revision };
      });
    },

    claim(context, input) {
      fields(input, [...REVISION, "leaseMs"]);
      return transaction(true, () => {
        const run = get(context, input), at = timestamp(run);
        cas(run, input);
        if (run.state !== "queued" && !(run.state === "leased" && run.lease_until <= at)) fail("CONFLICT");
        const token = randomBytes(32).toString("hex"), fence = integer(run.fence + 1, 1), expiresAt = expiry(input, at);
        const updated = advance(run, at, { state: "leased", fence, lease_hash: digest(token), lease_until: expiresAt },
          "claimed", { expiresAt });
        return { run: updated, lease: { token, fence, expiresAt } };
      });
    },
    renew(context, input) {
      fields(input, [...LEASE, "leaseMs"]);
      return transaction(true, () => {
        const run = get(context, input), at = timestamp(run);
        active(run, input, at);
        const expiresAt = expiry(input, at);
        if (expiresAt <= run.lease_until) fail("CONFLICT");
        const updated = advance(run, at, { lease_until: expiresAt }, "renewed", { expiresAt });
        return { run: updated, lease: { token: input.token, fence: run.fence, expiresAt } };
      });
    },
    cancel(context, input) {
      fields(input, REVISION);
      return transaction(true, () => {
        const run = get(context, input);
        if (integer(input.expectedRevision, 1) > run.revision) fail("CONFLICT");
        // Response-loss retry is safe even with the previous revision; no new event.
        if (run.state === "cancelled") return snapshot(run);
        cas(run, input);
        if (!["queued", "leased"].includes(run.state)) fail("CONFLICT");
        return advance(run, timestamp(run), { state: "cancelled", lease_hash: null, lease_until: null }, "cancelled");
      });
    },
    recordArtifact(context, input) {
      fields(input, [...LEASE, "kind", "bytes"]);
      return transaction(true, () => {
        const run = get(context, input), at = timestamp(run);
        active(run, input, at);
        if (!["artifact", "preview"].includes(input.kind)) fail("INVALID");
        const artifactId = opaque("artifact-"), bytes = copyArtifactBytes(input.bytes);
        db.prepare("INSERT INTO artifacts (artifact_id,run_id,fence,kind,bytes) VALUES (?, ?, ?, ?, ?)")
          .run(artifactId, run.run_id, run.fence, input.kind, bytes);
        const updated = advance(run, at, {}, "artifact-recorded", { artifactId, kind: input.kind });
        return { run: updated, artifactId };
      });
    },
    readArtifact(context, input) {
      fields(input, [...TARGET, "artifactId"]);
      return transaction(false, () => {
        const stored = artifact(get(context, input), input.artifactId);
        return { artifactId: stored.artifact_id, kind: stored.kind, bytes: stored.bytes };
      });
    },
    finish(context, input) {
      fields(input, [...LEASE, "outcome", "evidenceId"], ["evidenceId"]);
      return transaction(true, () => {
        const run = get(context, input), at = timestamp(run);
        active(run, input, at);
        if (!["succeeded", "failed"].includes(input.outcome)) fail("INVALID");
        if (input.outcome === "succeeded" || input.evidenceId !== undefined) {
          if (artifact(run, input.evidenceId).fence !== run.fence) fail("CONFLICT");
        }
        const extra = input.evidenceId === undefined ? {} : { evidenceId: input.evidenceId };
        return advance(run, at, { state: input.outcome, lease_hash: null, lease_until: null }, "finished", extra);
      });
    },
    close() {
      if (!closed) { db.close(); closed = true; }
    },
  });
}
