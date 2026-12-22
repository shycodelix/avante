/* ---------------------------------------------------------------------------
   Kanda stability gate. No merge without a passing gate: frame pacing, memory
   budget, deterministic state checks, crash capture and regression checks.

   The gate records observations; `result()` returns the first failed invariant
   in a fixed priority order and `allowsMerge()` is true only when none failed.
   --------------------------------------------------------------------------- */

export const STABILITY_FAIL_CODES = Object.freeze({
  NO_FRAMES: "NO_FRAMES",
  CRASH: "CRASH",
  FRAME_BUDGET: "FRAME_BUDGET",
  MEMORY_BUDGET: "MEMORY_BUDGET",
  NON_DETERMINISTIC: "NON_DETERMINISTIC",
  REGRESSION: "REGRESSION",
});

export const DEFAULT_STABILITY_BUDGETS = Object.freeze({
  frameMs: 16.7,
  p95Ms: 16,
  memoryMB: 512,
});

export function createStabilityGate({ budgets = {} } = {}) {
  const limits = { ...DEFAULT_STABILITY_BUDGETS, ...budgets };
  const frames = [];
  const states = new Map();
  const crashes = [];
  const regressions = [];
  let memoryPeak = 0;

  const gate = {
    budgets: limits,
    frame(ms) {
      const value = Number(ms);
      if (!Number.isFinite(value) || value < 0) throw new Error("stability-gate: frame ms must be non-negative");
      frames.push(value);
      return gate;
    },
    memory(megabytes) {
      const value = Number(megabytes);
      if (!Number.isFinite(value) || value < 0) throw new Error("stability-gate: memory must be non-negative");
      memoryPeak = Math.max(memoryPeak, value);
      return gate;
    },
    state(name, hash) {
      const key = String(name);
      const value = String(hash);
      if (!states.has(key)) states.set(key, value);
      else if (states.get(key) !== value) states.set(key, { conflict: [states.get(key), value] });
      return gate;
    },
    crash(message) {
      crashes.push(String(message || "crash"));
      return gate;
    },
    regression(name, before, after) {
      const beforeNum = Number(before);
      const afterNum = Number(after);
      if (!Number.isFinite(beforeNum) || !Number.isFinite(afterNum)) throw new Error("stability-gate: regression values must be numeric");
      if (afterNum > beforeNum) regressions.push({ name: String(name), before: beforeNum, after: afterNum });
      return gate;
    },
    result() {
      const failures = [];
      let code = null;
      const fail = (nextCode, task, detail) => {
        if (code === null) code = nextCode;
        failures.push({ code: nextCode, task, detail });
      };

      if (frames.length === 0) fail(STABILITY_FAIL_CODES.NO_FRAMES, "stability gate", "no frames recorded");
      if (crashes.length > 0) fail(STABILITY_FAIL_CODES.CRASH, "automated crash check", crashes.join("; "));

      let p95 = 0;
      let maxFrame = 0;
      if (frames.length > 0) {
        const sorted = frames.slice().sort((a, b) => a - b);
        p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
        maxFrame = sorted[sorted.length - 1];
        if (maxFrame > limits.frameMs || p95 > limits.p95Ms) {
          fail(
            STABILITY_FAIL_CODES.FRAME_BUDGET,
            "frame-pacing budget",
            `max ${maxFrame}ms (limit ${limits.frameMs}), p95 ${p95}ms (limit ${limits.p95Ms})`,
          );
        }
      }
      if (memoryPeak > limits.memoryMB) {
        fail(STABILITY_FAIL_CODES.MEMORY_BUDGET, "memory budget", `peak ${memoryPeak}MB (limit ${limits.memoryMB})`);
      }
      for (const [name, value] of states) {
        if (typeof value === "object" && value?.conflict) {
          fail(STABILITY_FAIL_CODES.NON_DETERMINISTIC, "deterministic state check", `${name}: ${value.conflict[0]} != ${value.conflict[1]}`);
        }
      }
      for (const item of regressions) {
        fail(STABILITY_FAIL_CODES.REGRESSION, "regression check", `${item.name}: ${item.before} -> ${item.after}`);
      }
      return {
        ok: failures.length === 0,
        code,
        failures,
        frames: frames.length,
        p95Ms: p95,
        maxFrameMs: maxFrame,
        memoryPeakMB: memoryPeak,
        states: states.size,
        crashes: crashes.length,
        regressions: regressions.length,
        budgets: { ...limits },
      };
    },
    allowsMerge() {
      return gate.result().ok;
    },
  };
  return gate;
}
