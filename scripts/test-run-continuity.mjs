/* ---------------------------------------------------------------------------
   R-471: truthful Ava run continuity and device handoff.

   Fail-before: on master `52b3b3f00` the SDK module does not exist, so this
   suite exits 1 with ERR_MODULE_NOT_FOUND for `src/run-continuity.js`.
   Pass-after: every property below holds.

   Invariants proved:
   - a truthful place label (local / offline / unsupported) is the only label;
     no input makes the view claim the run continues on another device;
   - reconnect replays by revision with submit:false, so two clients reading
     the same project/run never create a second task;
   - cancel is offered only on queued or leased runs and names the revision;
   - terminal notices are deduplicated by run/event and carry a minimized
     payload (no intent, request id, lease token or artifact bytes);
   - preview provenance is local-only and never hosted or shareable;
   - local scope is the default and no path selects paid or another model.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  RUN_PLACES,
  continuityPlace,
  continuityView,
  noticeOnce,
  previewProvenance,
  reconnectRead,
  routeScope,
  terminalNotice,
} from "../packages/avante-engine-sdk/src/run-continuity.js";

const runOf = (over = {}) => ({
  runId: "run-0123456789abcdef0123456789abcdef",
  projectId: "project-a",
  scope: ["verify"],
  state: "queued",
  revision: 1,
  fence: 0,
  leaseExpiresAt: null,
  updatedAt: 1000,
  ...over,
});
const eventOf = (over = {}) => ({ revision: 1, type: "submitted", at: 1000, state: "queued", fence: 0, ...over });

test("R-471: the place label is local, offline, or unsupported; it never says cloud or continues elsewhere", () => {
  assert.deepEqual(RUN_PLACES, { LOCAL: "local", OFFLINE: "offline", UNSUPPORTED: "unsupported" });
  assert.equal(continuityPlace({ platform: "darwin", store: "ready", cloudVerified: true }), "unsupported");
  assert.equal(continuityPlace({ platform: "win32", store: "ready", cloudVerified: true }), "unsupported");
  assert.equal(continuityPlace({ platform: "linux", store: "missing", cloudVerified: true }), "offline");
  assert.equal(continuityPlace({ platform: "linux", store: "ready", cloudVerified: true }), "local");
  assert.equal(continuityPlace({}), "unsupported");
  for (const place of ["local", "offline", "unsupported"]) {
    const view = continuityView({ place, run: runOf(), events: [eventOf()] });
    assert.equal(view.place, place);
    assert.equal(view.continuesElsewhere, false);
    assert.equal(view.cloud, false);
    assert.equal(view.label.includes("another device") || view.label.includes("Offline") || view.label.includes("Not supported"), true);
    assert.equal(view.remote.paid, false);
    assert.equal(view.remote.route, "local");
  }
});

test("R-471: offline or unsupported views carry no run, no cancel and no reconnect", () => {
  for (const place of ["offline", "unsupported"]) {
    const view = continuityView({ place, run: runOf(), events: [eventOf()] });
    assert.equal(view.runId, null);
    assert.equal(view.cancel, null);
    assert.equal(view.reconnect, null);
    assert.equal(view.canCancel, false);
  }
  assert.throws(() => continuityView({ place: "local", run: { ...runOf(), runId: "bad id" }, events: [] }), { code: "INVALID" });
  assert.throws(() => continuityView({ place: "cloud", run: runOf(), events: [] }), { code: "INVALID" });
});

test("R-471: local view offers cancel only on queued or leased runs and names the exact revision", () => {
  const queued = continuityView({ place: "local", run: runOf(), events: [eventOf()] });
  assert.equal(queued.canCancel, true);
  assert.deepEqual(queued.cancel, { projectId: "project-a", runId: runOf().runId, expectedRevision: 1 });
  const leased = continuityView({ place: "local", run: runOf({ state: "leased", revision: 2, fence: 1 }), events: [eventOf({ revision: 2, type: "claimed", state: "leased", fence: 1 })] });
  assert.equal(leased.canCancel, true);
  assert.equal(leased.cancel.expectedRevision, 2);
  for (const state of ["cancelled", "succeeded", "failed"]) {
    const done = continuityView({ place: "local", run: runOf({ state, revision: 4 }), events: [] });
    assert.equal(done.terminal, true);
    assert.equal(done.canCancel, false);
    assert.equal(done.cancel, null);
  }
  for (const state of ["queued", "leased"]) {
    const view = continuityView({ place: "local", run: runOf({ state }), events: [] });
    assert.equal(view.terminal, false);
  }
});

test("R-471: reconnect replays by revision with submit:false and never creates a second task", () => {
  const run = runOf({ revision: 3, state: "succeeded" });
  const events = [
    eventOf({ revision: 1, type: "submitted" }),
    eventOf({ revision: 2, type: "claimed", state: "leased", fence: 1 }),
    eventOf({ revision: 3, type: "finished", state: "succeeded", fence: 1 }),
  ];
  const first = reconnectRead({ seenRevision: 0, run, events });
  assert.deepEqual(first, {
    request: "replay",
    projectId: "project-a",
    runId: run.runId,
    afterRevision: 0,
    submit: false,
    caughtUp: true,
    nextRevision: 3,
    events: events.map((event) => ({ ...event })),
  });
  const tail = reconnectRead({ seenRevision: 2, run, events });
  assert.equal(tail.submit, false);
  assert.deepEqual(tail.events.map((event) => event.revision), [3]);
  assert.equal(tail.caughtUp, true);
  const current = reconnectRead({ seenRevision: 3, run, events });
  assert.deepEqual(current.events, []);
  assert.equal(current.caughtUp, true);
  assert.equal(current.submit, false);
  assert.throws(() => reconnectRead({ seenRevision: 4, run, events }), { code: "CONFLICT" });
  const view = continuityView({ place: "local", run, events });
  assert.deepEqual(view.reconnect, {
    request: "replay",
    projectId: "project-a",
    runId: run.runId,
    afterRevision: 3,
    submit: false,
  });
  assert.equal(JSON.stringify(view).includes("submitted\""), false);
});

test("R-471: terminal notices are deduplicated by run/event and carry a minimized payload", () => {
  const runId = runOf().runId;
  assert.equal(terminalNotice({ runId, projectId: "project-a", event: eventOf() }), null);
  assert.equal(terminalNotice({ runId, projectId: "project-a", event: eventOf({ type: "claimed", state: "leased" }) }), null);
  const ok = terminalNotice({ runId, projectId: "project-a", event: eventOf({ revision: 5, type: "finished", state: "succeeded" }) });
  assert.deepEqual(Object.keys(ok).sort(), ["key", "local", "projectId", "revision", "runId", "state", "title"]);
  assert.equal(ok.key, `${runId}:5:finished`);
  assert.equal(ok.title, "Ava run succeeded");
  assert.equal(ok.local, true);
  const failed = terminalNotice({ runId, projectId: "project-a", event: eventOf({ revision: 6, type: "finished", state: "failed" }) });
  assert.equal(failed.title, "Ava run failed");
  const cancelled = terminalNotice({ runId, projectId: "project-a", event: eventOf({ revision: 7, type: "cancelled", state: "cancelled" }) });
  assert.equal(cancelled.title, "Ava run cancelled");
  assert.equal(terminalNotice({ runId, projectId: "project-a", event: eventOf({ type: "finished", state: "queued" }) }), null);
  assert.throws(() => terminalNotice({ runId: "bad id", projectId: "project-a", event: eventOf() }), { code: "INVALID" });
  assert.throws(() => terminalNotice({ runId, projectId: "bad id", event: eventOf() }), { code: "INVALID" });

  const seen = [];
  const first = noticeOnce(seen, ok);
  const second = noticeOnce(seen, { ...ok });
  assert.deepEqual(first, ok);
  assert.equal(second, null);
  assert.deepEqual(seen, [ok.key]);
  assert.equal(noticeOnce(seen, failed).key, failed.key);
  assert.equal(noticeOnce(seen, failed), null);
  assert.equal(seen.length, 2);
  // Same event type and revision on another run or project is a different notice.
  const otherRun = terminalNotice({ runId: "run-ffffffffffffffffffffffffffffffff", projectId: "project-a", event: eventOf({ revision: 5, type: "finished", state: "succeeded" }) });
  assert.notEqual(otherRun.key, ok.key);
  assert.equal(noticeOnce(seen, otherRun).key, otherRun.key);
  assert.throws(() => noticeOnce("not-a-list", ok), { code: "INVALID" });
  assert.ok(!JSON.stringify([first, second, failed, cancelled]).includes("synthetic-private-prompt"));
});

test("R-471: preview provenance is local-only, never hosted and never shareable", () => {
  assert.equal(previewProvenance([]), null);
  const artifact = eventOf({ revision: 4, type: "artifact-recorded", state: "leased", fence: 1, artifactId: "artifact-0123456789abcdef0123456789abcdef", kind: "artifact" });
  assert.equal(previewProvenance([artifact]), null);
  const preview = eventOf({ revision: 5, type: "artifact-recorded", state: "leased", fence: 1, artifactId: "artifact-abcdef0123456789abcdef0123456789", kind: "preview" });
  assert.deepEqual(previewProvenance([artifact, preview]), {
    kind: "preview",
    artifactId: "artifact-abcdef0123456789abcdef0123456789",
    provenance: "local-fixture",
    hosted: false,
    shareLink: false,
    note: "Private local preview. Not published.",
  });
  const view = continuityView({ place: "local", run: runOf({ state: "leased", revision: 6, fence: 1 }), events: [preview] });
  assert.equal(view.preview.hosted, false);
  assert.equal(view.preview.shareLink, false);
});

test("R-471: local scope is the default and no input routes to paid or another model", () => {
  assert.deepEqual(routeScope(), { selected: "local", route: "local", paid: false, modelFallback: false, note: "Local project. Remote is not enabled." });
  const remote = routeScope({ scope: "remote" });
  assert.equal(remote.selected, "remote");
  assert.equal(remote.route, "local");
  assert.equal(remote.paid, false);
  assert.equal(remote.modelFallback, false);
  assert.ok(remote.note.includes("stays local"));
  for (const attempt of [{ scope: "local", paidFallback: true }, { scope: "remote", model: "paid" }]) {
    const out = routeScope(attempt);
    assert.equal(out.paid, false);
    assert.equal(out.route, "local");
  }
  assert.throws(() => routeScope({ scope: "cloud" }), { code: "INVALID" });
});

// Real local SQLite store with two independent handles: two "devices" on one
// trusted local store directory. Linux only, as the R-470 adapter itself.
const linuxTest = process.platform === "linux" ? test : test.skip;

linuxTest("R-471: two clients share one canonical run, reconnect without resubmitting, cancel and notify once", async (t) => {
  const { openPrivateRunStore } = await import("./lib/private-run-store.mjs");
  const directory = mkdtempSync(join(tmpdir(), "ava-r471-"));
  const handles = [];
  t.after(() => {
    for (const handle of handles) handle.close();
    rmSync(directory, { recursive: true, force: true });
  });
  let time = 1000;
  const open = () => {
    const handle = openPrivateRunStore({ directory, now: () => time });
    handles.push(handle);
    return handle;
  };
  const owner = { ownerId: "owner-a", grants: [{ projectId: "project-a", scopes: ["inspect", "verify"] }] };
  const other = { ownerId: "owner-b", grants: owner.grants };
  const intent = "synthetic-private-prompt-not-a-real-user-secret";
  const deviceA = open();
  const deviceB = open();
  const run = deviceA.submit(owner, { projectId: "project-a", requestId: "request-1", scope: ["verify"], intent });
  const place = continuityPlace({ platform: process.platform, store: "ready" });
  assert.equal(place, "local");

  // Reconnect from revision 0 on a second client: same canonical run, read-only replay.
  const replayB = deviceB.replay(owner, { projectId: "project-a", runId: run.runId, afterRevision: 0 });
  const catchUp = reconnectRead({ seenRevision: 0, run: replayB.run, events: replayB.events });
  assert.equal(catchUp.runId, run.runId);
  assert.equal(catchUp.submit, false);
  assert.deepEqual(catchUp.events.map((event) => event.type), ["submitted"]);
  assert.deepEqual(deviceB.submit(owner, { projectId: "project-a", requestId: "request-1", scope: ["verify"], intent }), run);

  // Cancel from the device B view is visible on device A and is terminal.
  const viewA = continuityView({ place, run: replayB.run, events: replayB.events });
  assert.equal(viewA.canCancel, true);
  time = 1001;
  const cancelled = deviceB.cancel(owner, viewA.cancel);
  assert.equal(cancelled.state, "cancelled");
  const afterA = deviceA.replay(owner, { projectId: "project-a", runId: run.runId, afterRevision: viewA.reconnect.afterRevision });
  assert.equal(afterA.run.state, "cancelled");
  assert.equal(afterA.events.at(-1).type, "cancelled");
  const terminalView = continuityView({ place, run: afterA.run, events: afterA.events });
  assert.equal(terminalView.canCancel, false);
  assert.equal(terminalView.terminal, true);

  // Terminal notice: once per run/event across both clients, minimized payload.
  const seen = [];
  const noticeA = noticeOnce(seen, terminalNotice({ runId: afterA.run.runId, projectId: afterA.run.projectId, event: afterA.events.at(-1) }));
  const noticeB = noticeOnce(seen, terminalNotice({ runId: afterA.run.runId, projectId: afterA.run.projectId, event: { ...afterA.events.at(-1) } }));
  assert.equal(noticeA.title, "Ava run cancelled");
  assert.equal(noticeB, null);
  assert.equal(seen.length, 1);
  const allVisible = JSON.stringify([viewA, terminalView, noticeA, previewProvenance(afterA.events)]);
  assert.ok(!allVisible.includes(intent));
  assert.ok(!allVisible.includes("request-1"));
  assert.ok(!allVisible.includes("token"));

  // Cross-owner access is still denied by the store, before any continuity view.
  assert.throws(() => deviceB.replay(other, { projectId: "project-a", runId: run.runId, afterRevision: 0 }), { code: "DENIED" });
  assert.throws(() => deviceB.status(other, { projectId: "project-a", runId: run.runId }), { code: "DENIED" });

  // A preview artifact is recorded under the same run and stays local-only.
  const run2 = deviceA.submit(owner, { projectId: "project-a", requestId: "request-2", scope: ["verify"], intent });
  time = 1002;
  const lease = deviceA.claim(owner, { projectId: "project-a", runId: run2.runId, expectedRevision: run2.revision, leaseMs: 100 });
  time = 1003;
  const art = deviceA.recordArtifact(owner, { projectId: "project-a", runId: run2.runId, expectedRevision: lease.run.revision, token: lease.lease.token, fence: lease.lease.fence, kind: "preview", bytes: Buffer.from("synthetic-preview-bytes") });
  const replay2 = deviceA.replay(owner, { projectId: "project-a", runId: run2.runId, afterRevision: 0 });
  const prov = previewProvenance(replay2.events);
  assert.equal(prov.artifactId, art.artifactId);
  assert.equal(prov.provenance, "local-fixture");
  assert.equal(prov.hosted, false);
  assert.equal(prov.shareLink, false);
});
