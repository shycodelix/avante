import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TTL, deleteCache, readCache, writeCache } from "@/lib/esports/cache";

/**
 * The cache tiers are the part of this system a wrong change makes silently
 * stale, so their state machine is asserted directly: fresh → stale → miss.
 */

let startedAt: number;

beforeEach(async () => {
  process.env.CONTENT_CACHE_DIR = await mkdtemp(join(tmpdir(), "avante-cache-test-"));
  vi.useFakeTimers();
  startedAt = Date.parse("2026-12-03T00:00:00Z");
  vi.setSystemTime(startedAt);
  // The in-process map is module state; a fresh directory alone is not enough.
  await deleteCache();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("cache tiers", () => {
  it("serves fresh, then stale, then reports a miss — keeping the data until the stale window ends", async () => {
    await writeCache("live", { value: 1 }, "test");

    const fresh = await readCache<{ value: number }>("live");
    expect(fresh.hit).toBe("fresh");
    expect(fresh.data).toEqual({ value: 1 });
    expect(fresh.ageMs).toBe(0);

    vi.setSystemTime(startedAt + TTL.live.freshMs + 1_000);
    const stale = await readCache<{ value: number }>("live");
    expect(stale.hit).toBe("stale");
    expect(stale.data).toEqual({ value: 1 });
  });

  it("uses a different window per tier", async () => {
    await writeCache("fixtures", { value: 2 }, "test");
    vi.setSystemTime(startedAt + TTL.live.freshMs + 1_000);

    // Past the live window, still inside the fixtures window.
    expect((await readCache("live")).hit).toBe("miss");
    expect((await readCache("fixtures")).hit).toBe("fresh");
  });

  it("never returns data older than the tier's stale window", async () => {
    await writeCache("standings", { value: 3 }, "test");
    vi.setSystemTime(startedAt + TTL.standings.staleMs + 1_000);

    const read = await readCache<{ value: number }>("standings");
    expect(read.hit).toBe("miss");
  });

  it("rejects a cached payload that fails its validator", async () => {
    await writeCache("fixtures", { fixtures: [] }, "test");

    const read = await readCache("fixtures", (value) => {
      return typeof value === "object" && value !== null && "fixtures" in value;
    });

    const invalid = await readCache("fixtures", () => false);
    expect(read.hit).toBe("fresh");
    expect(invalid.data).toBeNull();
    expect(invalid.hit).toBe("miss");
  });
});
