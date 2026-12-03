import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { getRefreshHistory, MAX_HISTORY, recordRefresh, type RefreshRun } from "@/lib/esports/history";

process.env.CONTENT_CACHE_DIR = mkdtempSync(join(tmpdir(), "avante-history-"));

function run(at: string, ok = true): RefreshRun {
  return {
    at,
    ok,
    source: "fallback",
    durationMs: 120,
    degraded: !ok,
    counts: { fixtures: 3, live: 1, stats: 4, circuits: 1 },
    providers: [{ id: "opendota", ok, skipped: false, latencyMs: 80, items: 7 }],
  };
}

describe("refresh history", () => {
  beforeEach(() => {
    process.env.CONTENT_CACHE_DIR = mkdtempSync(join(tmpdir(), "avante-history-"));
  });

  it("stores newest first", async () => {
    await recordRefresh(run("2026-11-05T00:00:00.000Z"));
    await recordRefresh(run("2026-11-05T01:00:00.000Z", false));

    const history = await getRefreshHistory();
    expect(history[0]?.at).toBe("2026-11-05T01:00:00.000Z");
    expect(history[0]?.ok).toBe(false);
    expect(history[1]?.at).toBe("2026-11-05T00:00:00.000Z");
  });

  it("caps the ring at its documented size", async () => {
    for (let index = 0; index < MAX_HISTORY + 3; index += 1) {
      await recordRefresh(run(`2026-11-05T00:00:0${index % 10}.000Z`));
    }

    expect(await getRefreshHistory()).toHaveLength(MAX_HISTORY);
  });
});
