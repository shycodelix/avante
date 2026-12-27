// R470: real local SQLite, two callers/processes, no hosted worker or user data.
import nodeTest from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, chmodSync, lstatSync, readdirSync, symlinkSync, linkSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";

// The adapter deliberately refuses non-Linux hosts; never skip on Linux.
const test = process.platform === "linux" ? nodeTest : nodeTest.skip;

const owner = { ownerId: "owner-a", grants: [
  { projectId: "project-a", scopes: ["inspect", "verify"] },
  { projectId: "project-b", scopes: ["inspect", "verify"] },
] };
const other = { ownerId: "owner-b", grants: owner.grants };
const narrowed = { ownerId: "owner-a", grants: [{ projectId: "project-a", scopes: ["inspect"] }] };
const project = { projectId: "project-a" };
const intent = "synthetic-private-prompt-not-a-real-user-secret";
const submit = { ...project, requestId: "request-1", scope: ["verify"], intent };
const denial = { code: "DENIED" };
const conflict = { code: "CONFLICT" };
const invalid = { code: "INVALID" };
const bytes = Buffer.from("synthetic-artifact-bytes");
const moduleURL = new URL("./lib/private-run-store.mjs", import.meta.url).href;
const target = run => ({ projectId: run.projectId, runId: run.runId });
const revision = run => ({ ...target(run), expectedRevision: run.revision });
const guarded = claim => ({ ...revision(claim.run), token: claim.lease.token, fence: claim.lease.fence });

async function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), "ava-private-run-r470-"));
  const handles = [];
  t.after(() => {
    for (const handle of handles) handle.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const { openPrivateRunStore } = await import(moduleURL);
  let time = 1_000;
  const open = () => {
    const handle = openPrivateRunStore({ directory, now: () => time });
    handles.push(handle);
    return handle;
  };
  return { directory, open, clock: value => { time = value; } };
}

test("R470: duplicate submit is scoped and atomic; changed intent or scope conflicts", async t => {
  const { open } = await fixture(t);
  const a = open(), b = open();
  const first = a.submit(owner, submit);
  assert.equal(first.state, "queued");
  assert.equal(first.revision, 1);
  assert.deepEqual(b.submit(owner, submit), first);
  assert.throws(() => b.submit(owner, { ...submit, intent: "different" }), conflict);
  assert.throws(() => b.submit(owner, { ...submit, scope: ["inspect"] }), conflict);
  assert.notEqual(a.submit(other, submit).runId, first.runId);
  assert.notEqual(a.submit(owner, { ...submit, projectId: "project-b" }).runId, first.runId);
  assert.deepEqual(a.replay(owner, { ...target(first), afterRevision: 0 }).events.map(e => e.type), ["submitted"]);
});

test("R470: reboot and second client replay ordered revisions, with payloads private", async t => {
  const { open, directory } = await fixture(t);
  let a = open();
  const run = a.submit(owner, submit);
  const claim = a.claim(owner, { ...revision(run), leaseMs: 100 });
  a.close();
  a = open();
  const resumed = a.status(owner, target(run));
  assert.equal(resumed.revision, 2);
  assert.equal(resumed.state, "leased");
  const firstPage = a.replay(owner, { ...target(run), afterRevision: 0, limit: 1 });
  assert.deepEqual(firstPage.events.map(e => e.revision), [1]);
  assert.equal(firstPage.nextRevision, 1);
  assert.equal(firstPage.hasMore, true);
  const tail = a.replay(owner, { ...target(run), afterRevision: 1 });
  assert.deepEqual(tail.events.map(e => e.revision), [2]);
  assert.equal(tail.hasMore, false);
  assert.equal(a.intent(owner, target(run)), intent);
  assert.throws(() => a.replay(owner, { ...target(run), afterRevision: 3 }), conflict);
  const visible = JSON.stringify([run, resumed, firstPage, tail]);
  assert.ok(!visible.includes(intent) && !visible.includes(claim.lease.token) && !visible.includes(submit.requestId));
  if (process.platform !== "win32") {
    assert.equal(lstatSync(directory).mode & 0o077, 0);
    for (const entry of readdirSync(directory)) assert.equal(lstatSync(join(directory, entry)).mode & 0o077, 0);
  }
});

test("R470: durable lease CAS, renewal, exact expiry and fenced takeover reject stale writes", async t => {
  const { open, clock } = await fixture(t);
  const a = open(), b = open();
  const run = a.submit(owner, submit);
  const lease1 = a.claim(owner, { ...revision(run), leaseMs: 10 });
  assert.throws(() => b.claim(owner, { ...revision(run), leaseMs: 10 }), conflict);
  assert.throws(() => b.claim(owner, { ...revision(lease1.run), leaseMs: 10 }), conflict);
  clock(1005);
  const renewed = a.renew(owner, { ...guarded(lease1), leaseMs: 20 });
  assert.equal(renewed.lease.fence, lease1.lease.fence);
  assert.equal(renewed.lease.expiresAt, 1025);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease1), kind: "artifact", bytes }), conflict);
  clock(1025);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(renewed), kind: "artifact", bytes }), conflict);
  assert.equal(b.status(owner, target(run)).revision, renewed.run.revision);
  const lease2 = b.claim(owner, { ...revision(renewed.run), leaseMs: 100 });
  assert.ok(lease2.lease.fence > lease1.lease.fence);
  assert.notEqual(lease2.lease.token, lease1.lease.token);
  const stale = { ...guarded(lease2), token: lease1.lease.token, fence: lease1.lease.fence };
  assert.throws(() => a.recordArtifact(owner, { ...stale, kind: "artifact", bytes }), conflict);
  assert.throws(() => a.finish(owner, { ...stale, outcome: "failed" }), conflict);
  const art = b.recordArtifact(owner, { ...guarded(lease2), kind: "artifact", bytes });
  assert.equal(art.run.revision, lease2.run.revision + 1);
  const done = b.finish(owner, { ...guarded({ run: art.run, lease: lease2.lease }), outcome: "succeeded", evidenceId: art.artifactId });
  assert.equal(done.state, "succeeded");
  assert.throws(() => b.cancel(owner, revision(done)), conflict);
  assert.throws(() => b.claim(owner, { ...revision(done), leaseMs: 10 }), conflict);
});

test("R470: cancel is monotonic, idempotent after restart, and prevents late commits", async t => {
  const { open, clock } = await fixture(t);
  const a = open(), b = open();
  const run = a.submit(owner, submit);
  const lease = a.claim(owner, { ...revision(run), leaseMs: 100 });
  assert.throws(() => b.cancel(owner, revision(run)), conflict);
  const cancelled = b.cancel(owner, revision(lease.run));
  assert.equal(cancelled.state, "cancelled");
  b.close();
  const restarted = open();
  assert.deepEqual(restarted.cancel(owner, revision(run)), cancelled);
  assert.throws(() => restarted.cancel(owner, { ...target(run), expectedRevision: cancelled.revision + 1 }), conflict);
  assert.deepEqual(restarted.submit(owner, submit), cancelled);
  assert.throws(() => a.recordArtifact(owner, { ...guarded({run:cancelled, lease:lease.lease}), kind: "preview", bytes }), conflict);
  clock(10_000);
  assert.throws(() => a.claim(owner, { ...revision(cancelled), leaseMs: 10 }), conflict);
  assert.throws(() => a.finish(owner, { ...guarded({run:cancelled, lease:lease.lease}), outcome: "failed" }), conflict);
  assert.equal(restarted.replay(owner, { ...target(run), afterRevision: 0 }).events.filter(e => e.type === "cancelled").length, 1);
});

test("R470: owner, exact project, grant, run and artifact authorization enforced on every operation", async t => {
  const { open } = await fixture(t);
  const a = open();
  const run = a.submit(owner, submit);
  const lease = a.claim(owner, { ...revision(run), leaseMs: 100 });
  const artifact = a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes });
  const args = { ...target(run), artifactId: artifact.artifactId };
  assert.deepEqual(Buffer.from(a.readArtifact(owner, args).bytes), bytes);
  const forbidden = [
    [other, target(run)],
    [owner, { ...target(run), projectId: "project-b" }],
    [narrowed, target(run)],
    [owner, { ...target(run), runId: "missing-run" }],
  ];
  for (const [context, key] of forbidden) {
    const stale = { ...key, expectedRevision: artifact.run.revision };
    const guardedArgs = { ...stale, token: lease.lease.token, fence: lease.lease.fence };
    for (const attempt of [
      () => a.status(context, key),
      () => a.intent(context, key),
      () => a.replay(context, { ...key, afterRevision: 0 }),
      () => a.claim(context, { ...stale, leaseMs: 10 }),
      () => a.renew(context, { ...guardedArgs, leaseMs: 10 }),
      () => a.finish(context, { ...guardedArgs, outcome: "failed" }),
      () => a.cancel(context, stale),
      () => a.recordArtifact(context, { ...guardedArgs, kind: "preview", bytes }),
      () => a.readArtifact(context, { ...key, artifactId: artifact.artifactId }),
    ]) assert.throws(attempt, denial);
  }
  const otherRun = a.submit(owner, { ...submit, requestId: "request-2" });
  assert.throws(() => a.readArtifact(owner, { ...target(otherRun), artifactId: artifact.artifactId }), denial);
  assert.throws(() => a.submit(narrowed, submit), denial);
  // A retry cannot probe an intent whose original grant was revoked, even if
  // the requested replacement scope is authorized by the newer grant.
  assert.throws(() => a.submit(narrowed, { ...submit, scope: ["inspect"] }), denial);
  assert.throws(() => a.submit(owner, { ...submit, projectId: "project" }), denial);
  assert.equal(a.status(owner, target(run)).revision, artifact.run.revision);
});

test("R470: exact approved scope and evidence; no payload paths, URIs or identity override", async t => {
  const { open } = await fixture(t);
  const a = open();
  assert.throws(() => a.submit(owner, { ...submit, ownerId: "owner-b" }), invalid);
  assert.throws(() => a.submit(owner, { ...submit, scope: ["publish"] }), invalid);
  assert.throws(() => a.submit(owner, { ...submit, scope: [] }), invalid);
  assert.throws(() => a.submit(owner, { ...submit, scope: Array(1) }), invalid);
  assert.throws(() => a.submit(owner, { ...submit, scope: Object.assign(["verify"], { every: () => true }) }), invalid);
  const run = a.submit(owner, { ...submit, scope: ["verify", "inspect"] });
  assert.deepEqual(a.submit(owner, { ...submit, scope: ["inspect", "verify"] }), run);
  const lease = a.claim(owner, { ...revision(run), leaseMs: 100 });
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes, path: "/tmp/not-allowed" }), invalid);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes, url: "https://example.invalid/not-allowed" }), invalid);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes: "not-binary" }), invalid);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes: Buffer.alloc(1024*1024+1) }), invalid);
  assert.throws(() => a.finish(owner, { ...guarded(lease), outcome: "succeeded" }), invalid);
  const foreign = a.submit(owner, { ...submit, requestId: "foreign" });
  const foreignLease = a.claim(owner, { ...revision(foreign), leaseMs: 100 });
  const foreignArtifact = a.recordArtifact(owner, { ...guarded(foreignLease), kind: "artifact", bytes });
  assert.throws(() => a.finish(owner, { ...guarded(lease), outcome: "succeeded", evidenceId: foreignArtifact.artifactId }), denial);
  assert.equal(a.status(owner, target(run)).revision, 2);
  const art = a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes });
  assert.equal(a.readArtifact(owner, { ...target(run), artifactId: art.artifactId }).kind, "preview");
  assert.ok(!JSON.stringify(a.replay(owner, { ...target(run), afterRevision: 0 })).includes(bytes.toString()));
});

test("R470: private run store refuses unsafe directory and invalid local clocks", async t => {
  const { directory, open, clock } = await fixture(t);
  const { openPrivateRunStore } = await import(moduleURL);
  assert.throws(() => openPrivateRunStore({ directory: "relative" }), invalid);
  if (process.platform !== "win32") {
    symlinkSync(directory, join(directory, "alias"));
    assert.throws(() => openPrivateRunStore({ directory: join(directory, "alias") }), invalid);
    chmodSync(directory, 0o755);
    try { assert.throws(() => openPrivateRunStore({ directory }), invalid); }
    finally { chmodSync(directory, 0o700); }
  }
  const a = open();
  const run = a.submit(owner, submit);
  clock(NaN);
  assert.throws(() => a.claim(owner, { ...revision(run), leaseMs: 10 }), invalid);
  clock(999);
  assert.throws(() => a.claim(owner, { ...revision(run), leaseMs: 10 }), conflict);
  clock(1000);
  assert.equal(a.status(owner, target(run)).revision, 1);
});

// Independent real processes wait at a pipe barrier, then attempt a write against one database.
// No worker/inference, network, environment credentials or user files.
async function race(directory, operation, args, count = 4) {
  const worker = `
    import { openPrivateRunStore } from ${JSON.stringify(moduleURL)};
    import { once } from "node:events";
    const [directory, operation, caller, args] = process.argv.slice(1);
    const store = openPrivateRunStore({directory, now:()=>1000});
    console.log("ready");
    await once(process.stdin, "data");
    try { console.log(JSON.stringify({result:store[operation](JSON.parse(caller), JSON.parse(args))})); }
    catch (e) { console.log(JSON.stringify({code:e.code || "unexpected"})); }
    finally { store.close(); }
  `;
  const children = Array.from({length: count}, () => {
    const child = spawn(process.execPath, ["--input-type=module", "-e", worker, directory, operation, JSON.stringify(owner), JSON.stringify(args)], { stdio: ["pipe","pipe","pipe"] });
    let out = "", err = "";
    let readyResolve, readyReject;
    const ready = new Promise((res, rej)=>{readyResolve=res;readyReject=rej;});
    child.on("error", readyReject);
    child.stdout.on("data", c => { out += c; if(out.includes("ready\n"))readyResolve(); });
    child.stderr.on("data", c => { err += c; });
    const result = once(child,"close").then(([code])=>{
      if(code !== 0 || !out.includes("ready\n")) { const e=new Error(`child failed: ${code}; ${err}`); readyReject(e); throw e; }
      return JSON.parse(out.trim().split("\n").at(-1));
    });
    // Avoid unhandled rejection while the barrier is still assembling.
    result.catch(()=>{});
    return {child,ready,result};
  });
  const deadline = setTimeout(() => {
    for (const c of children) if (c.child.exitCode === null) c.child.kill();
  }, 15000);
  try {
    await Promise.all(children.map(c=>c.ready));
    for(const c of children)c.child.stdin.end("go");
    return await Promise.all(children.map(c=>c.result));
  } finally {
    clearTimeout(deadline);
    for(const c of children) if(c.child.exitCode===null)c.child.kill();
  }
}

test("R470: concurrent independent process submit and lease races have one winner", {timeout: 20000}, async t => {
  const {directory,open}=await fixture(t);
  const first=await race(directory,"submit",submit);
  assert.equal(new Set(first.map(x=>x.result?.runId)).size,1);
  assert.ok(first.every(x=>x.result?.revision===1));
  const run=first[0].result;
  const leases=await race(directory,"claim",{...revision(run),leaseMs:100});
  assert.equal(leases.filter(x=>x.result).length,1);
  assert.equal(leases.filter(x=>x.code==="CONFLICT").length,3);
  const a=open();
  assert.deepEqual(a.replay(owner,{...target(run),afterRevision:0}).events.map(e=>e.type),["submitted","claimed"]);
  const renewed=leases.find(x=>x.result).result;
  assert.equal(a.status(owner,target(run)).revision,renewed.run.revision);
});


// Reproduce committed-submit / lost response with actual process termination,
// not a simulated exception or a gracefully closed database connection.
test("R470: abrupt process loss after commit reconciles the same submit on reopen", { timeout: 10000 }, async t => {
  const { directory, open } = await fixture(t);
  const worker = `
    import { openPrivateRunStore } from ${JSON.stringify(moduleURL)};
    const [dir, caller, args] = process.argv.slice(1);
    const store = openPrivateRunStore({directory:dir, now:()=>1000});
    const created = store.submit(JSON.parse(caller), JSON.parse(args));
    // A test oracle, not the reconnecting caller, observes the canonical ID.
    console.log("committed:" + created.runId);
    setInterval(()=>{},1000);
  `;
  const child = spawn(process.execPath, ["--input-type=module", "-e", worker, directory, JSON.stringify(owner), JSON.stringify(submit)], { stdio: ["ignore", "pipe", "pipe"] });
  const closed = once(child, "close");
  let output = "";
  const written = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", () => { if (!/committed:run-[a-f0-9]{32}\n/.test(output)) reject(new Error("child did not commit")); });
    child.stdout.on("data", chunk => {
      output += chunk;
      const match = output.match(/committed:(run-[a-f0-9]{32})\n/);
      if (match) resolve(match[1]);
    });
  });
  const deadline = setTimeout(() => child.kill(), 8000);
  try {
    const originalRunId = await written;
    child.kill("SIGKILL");
    const [code, signal] = await closed;
    assert.equal(code, null);
    assert.equal(signal, "SIGKILL");
    const a = open();
    const recovered = a.submit(owner, submit);
    assert.equal(recovered.runId, originalRunId);
    assert.equal(recovered.revision, 1);
    assert.deepEqual(a.replay(owner, { ...target(recovered), afterRevision: 0 }).events.map(e=>e.type), ["submitted"]);
  } finally {
    clearTimeout(deadline);
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
});


test("R470: reject lossy Unicode intent and disguised oversized binary before persistence", async t => {
  const { open } = await fixture(t);
  let a = open();
  assert.throws(() => a.submit(owner, { ...submit, intent: "a\ud800b" }), invalid);
  const validIntent = "한글 🌐 \u0000 exact";
  const run = a.submit(owner, { ...submit, intent: validIntent });
  assert.equal(a.intent(owner, target(run)), validIntent);
  a.close();
  a = open();
  assert.equal(a.intent(owner, target(run)), validIntent);
  assert.deepEqual(a.submit(owner, { ...submit, intent: validIntent }), run);
  const lease = a.claim(owner, { ...revision(run), leaseMs: 100 });
  const oversized = new Uint8Array(1024 * 1024 + 1);
  Object.defineProperty(oversized, "byteLength", { value: 1 });
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes: oversized }), invalid);
  assert.equal(a.status(owner, target(run)).revision, 2);
  const bounded = new Uint8Array([1, 2, 3]);
  Object.defineProperty(bounded, "length", { value: 1 });
  const stored=a.recordArtifact(owner, { ...guarded(lease), kind: "preview", bytes: bounded });
  assert.deepEqual([...a.readArtifact(owner, { ...target(run), artifactId: stored.artifactId }).bytes], [1, 2, 3]);
});

test("R470: an observed lease expiry cannot resurrect after clock rollback and restart", async t => {
  const { open, clock } = await fixture(t);
  const a = open();
  const run = a.submit(owner, submit);
  const lease = a.claim(owner, { ...revision(run), leaseMs: 10 });
  clock(1010);
  assert.throws(() => a.recordArtifact(owner, { ...guarded(lease), kind: "artifact", bytes }), conflict);
  a.close();
  clock(1005);
  const b = open();
  assert.throws(() => b.recordArtifact(owner, { ...guarded(lease), kind: "artifact", bytes }), conflict);
  assert.equal(b.status(owner, target(run)).revision, 2);
  clock(1010);
  const newer = b.claim(owner, { ...revision(lease.run), leaseMs: 10 });
  assert.equal(newer.lease.fence, 2);
});

test("R470: unsafe existing SQLite sidecars cannot alter separately owned fixture bytes", async t => {
  const { directory, open } = await fixture(t);
  const a = open();
  a.submit(owner, submit);
  a.close();
  const control = join(directory, "synthetic-control");
  const original = "synthetic-local-control";
  writeFileSync(control, original, { mode: 0o600 });
  const { openPrivateRunStore } = await import(moduleURL);
  for (const suffix of ["wal", "journal", "shm"]) {
    const sidecar = join(directory, "runs.sqlite-" + suffix);
    linkSync(control, sidecar);
    try {
      assert.throws(() => {
        const handle = openPrivateRunStore({ directory, now: () => 1000 });
        try { handle.submit(owner, { ...submit, requestId: "unexpected-" + suffix }); }
        finally { handle.close(); }
      }, invalid);
      assert.equal(readFileSync(control, "utf8"), original);
    } finally { try { unlinkSync(sidecar); } catch (error) { if (error.code !== "ENOENT") throw error; } }
    symlinkSync(control, sidecar);
    try {
      assert.throws(() => openPrivateRunStore({ directory }), invalid);
      assert.equal(readFileSync(control, "utf8"), original);
    } finally { unlinkSync(sidecar); }
  }
  assert.deepEqual(open().submit(owner, submit).revision, 1);
});
