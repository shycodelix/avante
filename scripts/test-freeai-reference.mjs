/* R-577: evidence-only synthetic FreeAI reference matrix.
   This is test code, not a provider, router, request adapter or action runner.
   Every observation is an injected local fake; nothing here sends a prompt. */
import test from "node:test";
import assert from "node:assert/strict";

const fixture = Object.freeze({
  id: "synthetic-case", dataClass: "synthetic-fixture", explicitlyApproved: true,
  containsPrivate: false, intentLocalOnly: false,
  pricing: { input: 0, output: 0 }, availability: "fixture-available",
  quota: "not-confirmed-exhausted", requestedModel: "fixture-requested",
});

const completion = {
  status: 200, model: "fixture-requested",
  choices: [{ finish_reason: "stop", message: { content: "synthetic result" } }],
};

function countingFake(response) {
  const observations = [];
  return {
    observations,
    observe(request) { observations.push(request); return response; },
  };
}

function priceEvidence(pricing) {
  const input = pricing?.input;
  const output = pricing?.output;
  if (![input, output].every(value => typeof value === "number" && Number.isFinite(value) && value >= 0)) return "unknown";
  return input === 0 && output === 0 ? "zero" : "positive";
}

function usageEvidence(usage) {
  const counts = [usage?.prompt_tokens, usage?.completion_tokens, usage?.total_tokens];
  return counts.every(value => Number.isSafeInteger(value) && value >= 0)
    && counts[0] + counts[1] === counts[2]
    ? { state: "known-fixture-counts", prompt: counts[0], completion: counts[1], total: counts[2] }
    : { state: "unknown" };
}

function errorEvidence(response) {
  const status = response?.status;
  if (status === 403) return { outcome: "denied" };
  if (status === 401) return { outcome: "auth-unavailable" };
  if (status === 400) return { outcome: "invalid" };
  if (status === 429) {
    const taskLimit = response.code === "task_limit";
    const confirmedQuota = response.quotaConfirmed === true && response.remaining === 0;
    if (taskLimit && confirmedQuota) return { outcome: "conflicting-limit-evidence" };
    if (taskLimit) return {
      outcome: "task-limit",
      retryAfterSeconds: Number.isFinite(response.retryAfterSeconds) && response.retryAfterSeconds >= 0
        ? response.retryAfterSeconds : null,
    };
    return { outcome: confirmedQuota ? "confirmed-quota-exhausted" : "rate-limit-unconfirmed" };
  }
  if (status === 502 || status === 503) return { outcome: "temporary-unavailability" };
  if (status === 504) return { outcome: "timeout" };
  return { outcome: "unknown-response" };
}

// A pure test fixture, deliberately capped at one counting-fake observation.
// Privacy/class and cost/availability are independent preconditions. There is
// no network request, retry loop, executable tool or production side effect.
function evaluateFixture(candidate, fake) {
  const base = { retry: false, requestedModelSuccess: false, providerAttribution: "not-evidenced", action: "none" };
  const hold = outcome => ({ ...base, outcome });
  if (candidate.dataClass !== "synthetic-fixture" || candidate.explicitlyApproved !== true ||
      candidate.containsPrivate !== false || candidate.intentLocalOnly !== false) return hold("data-hold");
  const pricing = priceEvidence(candidate.pricing);
  if (pricing !== "zero") return hold(pricing === "positive" ? "positive-price-hold" : "unknown-price-hold");
  if (candidate.availability !== "fixture-available") return hold("availability-hold");
  if (candidate.quota === "confirmed-exhausted") return hold("confirmed-quota-exhausted");

  // Only synthetic metadata crosses this local fake boundary, not text.
  const response = fake.observe({ fixtureId: candidate.id, requestedModel: candidate.requestedModel });
  const action = candidate.simulatedActionReceipt === "completed"
    ? "record-only-no-replay" : "none";
  if (response?.status !== 200) return { ...base, ...errorEvidence(response), action };
  const returned = typeof response.model === "string" && response.model.trim() ? response.model : null;
  const attribution = returned === null ? "unknown" : returned === candidate.requestedModel ? "matched" : "substituted";
  const usage = usageEvidence(response.usage);
  const choice = Array.isArray(response.choices) && response.choices.length === 1 ? response.choices[0] : null;
  const message = choice?.message;
  // Present malformed tool_calls (including null) and any non-null legacy
  // function_call are evidence of uncertainty, never a complete text result.
  const actionEvidence = message != null && typeof message === "object" && (
    (Object.hasOwn(message, "tool_calls") && (!Array.isArray(message.tool_calls) || message.tool_calls.length > 0)) ||
    (Object.hasOwn(message, "function_call") && message.function_call != null)
  );
  const completeText = response.streamComplete !== false && response.partial !== true &&
    choice?.finish_reason === "stop" && typeof choice?.message?.content === "string" &&
    choice.message.content.trim().length > 0 && !actionEvidence;
  if (!completeText) return {
    ...base, outcome: "incomplete-result", attribution, usage,
    action: action === "record-only-no-replay" ? action : actionEvidence ? "discard-action-evidence" : "none",
  };
  return {
    ...base, outcome: "complete-text", attribution, usage, action,
    requestedModelSuccess: attribution === "matched",
  };
}

test("R-577 reference preflight: private, unknown, mixed and local-only inputs make zero fake observations", () => {
  const barredClasses = [
    "private-repository-source", "private-crm", "private-file",
    "private-conversation", "private-history", "private-filename",
    "private-tool-result", "mixed-private", "unknown",
  ];
  for (const dataClass of [...barredClasses, undefined, null]) {
    const fake = countingFake(completion);
    assert.equal(evaluateFixture({ ...fixture, dataClass }, fake).outcome, "data-hold", String(dataClass));
    assert.deepEqual(fake.observations, [], String(dataClass));
  }
  for (const overrides of [
    { explicitlyApproved: false }, { explicitlyApproved: undefined },
    { containsPrivate: true }, { containsPrivate: undefined },
    { intentLocalOnly: true }, { intentLocalOnly: undefined },
  ]) {
    const fake = countingFake(completion);
    assert.equal(evaluateFixture({ ...fixture, ...overrides }, fake).outcome, "data-hold");
    assert.deepEqual(fake.observations, []);
  }
  const allowed = countingFake(completion);
  assert.equal(evaluateFixture(fixture, allowed).outcome, "complete-text");
  assert.deepEqual(allowed.observations, [{ fixtureId: "synthetic-case", requestedModel: "fixture-requested" }]);
});

test("R-577 reference preflight: zero-price evidence is independent of availability and confirmed quota", () => {
  for (const [overrides, expected] of [
    [{ pricing: { input: 0, output: 0.01 } }, "positive-price-hold"],
    [{ pricing: { input: 1, output: 0 } }, "positive-price-hold"],
    [{ pricing: { input: 0 } }, "unknown-price-hold"],
    [{ pricing: { input: "0", output: "0" } }, "unknown-price-hold"],
    [{ pricing: { input: NaN, output: 0 } }, "unknown-price-hold"],
    [{ pricing: undefined }, "unknown-price-hold"],
    [{ availability: "fixture-unavailable" }, "availability-hold"],
    [{ availability: "unknown" }, "availability-hold"],
    [{ quota: "confirmed-exhausted" }, "confirmed-quota-exhausted"],
  ]) {
    const fake = countingFake(completion);
    assert.equal(evaluateFixture({ ...fixture, ...overrides }, fake).outcome, expected);
    assert.equal(fake.observations.length, 0);
  }
});

test("R-577 reference response: complete stop, model attribution and usage are separate evidence", () => {
  const counts = { prompt_tokens: 12, completion_tokens: 3, total_tokens: 15 };
  for (const [model, attribution] of [
    ["fixture-requested", "matched"], ["fixture-substituted", "substituted"],
    [undefined, "unknown"], ["", "unknown"], [null, "unknown"], [42, "unknown"],
  ]) {
    const fake = countingFake({ ...completion, model, usage: counts, owned_by: "fixture-catalog-owner" });
    const evidence = evaluateFixture(fixture, fake);
    assert.equal(evidence.outcome, "complete-text");
    assert.equal(evidence.attribution, attribution);
    assert.equal(evidence.requestedModelSuccess, attribution === "matched");
    assert.equal(evidence.providerAttribution, "not-evidenced");
    assert.deepEqual(evidence.usage, { state: "known-fixture-counts", prompt: 12, completion: 3, total: 15 });
    assert.equal(fake.observations.length, 1);
  }
  for (const usage of [undefined, null, {}, { prompt_tokens: 0 }, { prompt_tokens: 1, completion_tokens: 2, total_tokens: 0 }, { prompt_tokens: -1, completion_tokens: 2, total_tokens: 1 }]) {
    const evidence = evaluateFixture(fixture, countingFake({ ...completion, usage }));
    assert.deepEqual(evidence.usage, { state: "unknown" }, "missing or malformed usage is not zero");
  }
  const explicitZero = evaluateFixture(fixture, countingFake({ ...completion, usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } }));
  assert.deepEqual(explicitZero.usage, { state: "known-fixture-counts", prompt: 0, completion: 0, total: 0 });
});

test("R-577 partial finish and action evidence remain incomplete; simulated completed receipt is record-only", () => {
  const samples = [
    { ...completion, choices: [] },
    { ...completion, choices: [{ message: { content: "partial" } }] },
    { ...completion, choices: [{ finish_reason: "length", message: { content: "partial" } }] },
    { ...completion, choices: [{ finish_reason: "stop", message: { content: "" } }] },
    { ...completion, partial: true },
    { ...completion, streamComplete: false },
    { ...completion, choices: [{ message: { tool_calls: [{ id: "fixture-fragment" }] } }] },
    { ...completion, choices: [{ finish_reason: "tool_calls", message: { tool_calls: [{ id: "fixture-receipt" }] } }] },
  ];
  for (const sample of samples) {
    const fake = countingFake(sample);
    const result = evaluateFixture(fixture, fake);
    assert.equal(result.outcome, "incomplete-result");
    assert.equal(result.requestedModelSuccess, false);
    assert.equal(result.retry, false);
    assert.equal(fake.observations.length, 1);
  }
  const malformedActions = [null, {}, { id: "fixture-fragment" }, "", "fixture-fragment", 0];
  const actionResponses = malformedActions.map(tool_calls => ({
    ...completion, choices: [{ finish_reason: "stop", message: { content: "synthetic result", tool_calls } }],
  }));
  actionResponses.push({ ...completion, choices: [{ finish_reason: "stop", message: { content: "synthetic result", function_call: { name: "fixture", arguments: "partial" } } }] });
  for (const response of actionResponses) {
    const observed = countingFake(response);
    const result = evaluateFixture(fixture, observed);
    assert.equal(result.outcome, "incomplete-result", "malformed or incomplete action signal");
    assert.equal(result.action, "discard-action-evidence");
    assert.equal(result.requestedModelSuccess, false);
    assert.equal(result.retry, false);
    assert.equal(observed.observations.length, 1);
    const completedReceipt = evaluateFixture({ ...fixture, simulatedActionReceipt: "completed" }, countingFake(response));
    assert.equal(completedReceipt.outcome, "incomplete-result");
    assert.equal(completedReceipt.action, "record-only-no-replay");
  }
  for (const message of [
    { content: "synthetic result", tool_calls: [] },
    { content: "synthetic result", function_call: null },
  ]) {
    const result = evaluateFixture(fixture, countingFake({ ...completion, choices: [{ finish_reason: "stop", message }] }));
    assert.equal(result.outcome, "complete-text");
    assert.equal(result.requestedModelSuccess, true);
    assert.equal(result.action, "none");
  }
  const incompleteAction = evaluateFixture(fixture, countingFake(samples.at(-1)));
  assert.equal(incompleteAction.action, "discard-action-evidence");
  for (const sample of [completion, samples.at(-1), { status: 403 }, { status: 504 }]) {
    const fake = countingFake(sample);
    const result = evaluateFixture({ ...fixture, simulatedActionReceipt: "completed" }, fake);
    assert.equal(result.action, "record-only-no-replay");
    assert.equal(result.retry, false);
    assert.equal(fake.observations.length, 1, "no replay or second observation");
  }
});

test("R-577 response labels distinguish task-limit, unconfirmed 429, quota, denial and availability without retry", () => {
  for (const [response, outcome] of [
    [{ status: 429, code: "task_limit", retryAfterSeconds: 3 }, "task-limit"],
    [{ status: 429, code: "task_limit", retryAfterSeconds: "unknown" }, "task-limit"],
    [{ status: 429 }, "rate-limit-unconfirmed"],
    [{ status: 429, remaining: 0 }, "rate-limit-unconfirmed"],
    [{ status: 429, quotaConfirmed: true, remaining: 0 }, "confirmed-quota-exhausted"],
    [{ status: 429, code: "task_limit", quotaConfirmed: true, remaining: 0 }, "conflicting-limit-evidence"],
    [{ status: 403, quotaConfirmed: true, remaining: 0 }, "denied"],
    [{ status: 401 }, "auth-unavailable"],
    [{ status: 400 }, "invalid"],
    [{ status: 502 }, "temporary-unavailability"],
    [{ status: 503 }, "temporary-unavailability"],
    [{ status: 504 }, "timeout"],
    [{ status: 500 }, "unknown-response"],
  ]) {
    const fake = countingFake(response);
    const result = evaluateFixture(fixture, fake);
    assert.equal(result.outcome, outcome);
    assert.equal(result.retry, false);
    assert.equal(result.requestedModelSuccess, false);
    assert.equal(fake.observations.length, 1);
    if (outcome === "task-limit") assert.equal(result.retryAfterSeconds, Number.isFinite(response.retryAfterSeconds) ? response.retryAfterSeconds : null);
  }
});
