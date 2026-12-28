/* ---------------------------------------------------------------------------
   run-continuity — the truthful view a UI shows for a local Ava run (R-471).

   The R-470 local store keeps runs on one trusted local Linux fixture. There
   is no verified cloud storage, worker or authorized transport, so this
   module never claims a run continues on another device. It turns store
   metadata (status snapshots and replay events) into a small frozen view:

   - place: "local" (store ready), "offline" (store missing) or "unsupported"
     (other platform). No input selects a cloud place.
   - reconnect: read-only replay after the last seen revision with
     submit:false, so a second client never creates a duplicate task.
   - cancel: only a queued or leased run, naming the exact revision.
   - terminalNotice: one minimized notice per run/event (no intent, request
     id, lease token or artifact bytes), deduplicated by noticeOnce.
   - previewProvenance: local fixture only, never hosted and never shareable.
   - routeScope: local by default; remote needs explicit selection and still
     stays local; paid and model fallback are always false.

   Pure functions over plain data. No filesystem, clock, network or model.
   --------------------------------------------------------------------------- */

export const RUN_PLACES = Object.freeze({ LOCAL: "local", OFFLINE: "offline", UNSUPPORTED: "unsupported" });

const PLACES = new Set(Object.values(RUN_PLACES));
const STATES = new Set(["queued", "leased", "cancelled", "succeeded", "failed"]);
const TERMINAL = new Set(["cancelled", "succeeded", "failed"]);
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;
const ARTIFACT = /^artifact-[a-f0-9]{32}$/;

function fail(code) {
  const messages = {
    INVALID: "Invalid run continuity input",
    CONFLICT: "Run revision is ahead of the local record",
  };
  throw Object.assign(new Error(messages[code]), { code });
}
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const id = (value) => {
  if (typeof value !== "string" || !ID.test(value)) fail("INVALID");
  return value;
};
const nonNegative = (value) => {
  if (!Number.isSafeInteger(value) || value < 0) fail("INVALID");
  return value;
};

const LABELS = Object.freeze({
  local: "On this device only. Work does not continue on another device.",
  offline: "Offline. The local run store is not available.",
  unsupported: "Not supported on this device.",
});

/** The only place label a UI may show. Verified cloud is never assumed. */
export function continuityPlace({ platform = "unsupported", store = "missing" } = {}) {
  if (typeof platform !== "string" || typeof store !== "string") fail("INVALID");
  if (platform !== "linux") return RUN_PLACES.UNSUPPORTED;
  return store === "ready" ? RUN_PLACES.LOCAL : RUN_PLACES.OFFLINE;
}

function checkEvents(events) {
  if (!Array.isArray(events)) fail("INVALID");
  for (const event of events) {
    if (!isObject(event)) fail("INVALID");
    nonNegative(event.revision);
    if (event.revision < 1) fail("INVALID");
    if (typeof event.type !== "string" || !event.type) fail("INVALID");
  }
  return events;
}

function checkRun(run) {
  if (!isObject(run)) fail("INVALID");
  id(run.projectId);
  id(run.runId);
  if (!STATES.has(run.state)) fail("INVALID");
  nonNegative(run.revision);
  if (run.revision < 1) fail("INVALID");
  return run;
}

/** Read-only catch-up from the last seen revision. Never submits a task. */
export function reconnectRead({ seenRevision, run, events }) {
  const checked = checkRun(run);
  const seen = nonNegative(seenRevision);
  const list = checkEvents(events);
  if (seen > checked.revision) fail("CONFLICT");
  const replay = list.filter((event) => event.revision > seen).map((event) => ({ ...event }));
  const nextRevision = replay.at(-1)?.revision ?? seen;
  return Object.freeze({
    request: "replay",
    projectId: checked.projectId,
    runId: checked.runId,
    afterRevision: seen,
    submit: false,
    caughtUp: nextRevision >= checked.revision,
    nextRevision,
    events: Object.freeze(replay),
  });
}

/** The last private preview recorded for this run, labelled local-only. */
export function previewProvenance(events) {
  const list = checkEvents(events);
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const event = list[index];
    if (event.type !== "artifact-recorded" || event.kind !== "preview") continue;
    if (typeof event.artifactId !== "string" || !ARTIFACT.test(event.artifactId)) fail("INVALID");
    return Object.freeze({
      kind: "preview",
      artifactId: event.artifactId,
      provenance: "local-fixture",
      hosted: false,
      shareLink: false,
      note: "Private local preview. Not published.",
    });
  }
  return null;
}

/** The whole UI view for one run. Never says cloud or continues elsewhere. */
export function continuityView({ place, run, events = [] }) {
  if (!PLACES.has(place)) fail("INVALID");
  const label = LABELS[place];
  if (place !== RUN_PLACES.LOCAL) {
    return Object.freeze({
      place, label, cloud: false, continuesElsewhere: false,
      runId: null, projectId: null, state: null, revision: null,
      canCancel: false, terminal: false, cancel: null, reconnect: null,
      preview: null, remote: routeScope(),
    });
  }
  const checked = checkRun(run);
  const list = checkEvents(events);
  const canCancel = checked.state === "queued" || checked.state === "leased";
  return Object.freeze({
    place,
    label,
    cloud: false,
    continuesElsewhere: false,
    runId: checked.runId,
    projectId: checked.projectId,
    state: checked.state,
    revision: checked.revision,
    canCancel,
    terminal: TERMINAL.has(checked.state),
    cancel: canCancel
      ? Object.freeze({ projectId: checked.projectId, runId: checked.runId, expectedRevision: checked.revision })
      : null,
    reconnect: Object.freeze({
      request: "replay",
      projectId: checked.projectId,
      runId: checked.runId,
      afterRevision: checked.revision,
      submit: false,
    }),
    preview: previewProvenance(list),
    remote: routeScope(),
  });
}

/** One minimized terminal notice for a run/event, or null when not terminal. */
export function terminalNotice({ runId, projectId, event }) {
  id(runId);
  id(projectId);
  if (!isObject(event)) fail("INVALID");
  const revision = nonNegative(event.revision);
  if (revision < 1) fail("INVALID");
  const state = event.state;
  let title;
  if (event.type === "finished" && (state === "succeeded" || state === "failed")) {
    title = state === "succeeded" ? "Ava run succeeded" : "Ava run failed";
  } else if (event.type === "cancelled" && state === "cancelled") {
    title = "Ava run cancelled";
  } else {
    return null;
  }
  return Object.freeze({
    key: `${runId}:${revision}:${event.type}`,
    title,
    runId,
    projectId,
    revision,
    state,
    local: true,
  });
}

/** Deduplicate terminal notices by run/event key. Returns null on a repeat. */
export function noticeOnce(seen, notice) {
  if (!Array.isArray(seen)) fail("INVALID");
  if (notice === null) return null;
  if (!isObject(notice) || typeof notice.key !== "string" || !notice.key) fail("INVALID");
  if (seen.includes(notice.key)) return null;
  seen.push(notice.key);
  return notice;
}

/**
 * Scope a project's route. Local is the default. Remote needs explicit
 * selection and still stays local while verified cloud is absent. Paid lanes
 * and model fallback are never selected.
 */
export function routeScope({ scope = "local" } = {}) {
  if (scope !== "local" && scope !== "remote") fail("INVALID");
  return Object.freeze({
    selected: scope,
    route: "local",
    paid: false,
    modelFallback: false,
    note: scope === "remote"
      ? "Remote scope is selected, but verified cloud is not verified, so this stays local."
      : "Local project. Remote is not enabled.",
  });
}
