import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchJson, HttpError, readSnapshot, withSnapshot, writeSnapshot } from "@/lib/http";

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "avante-test-"));
  process.env.CONTENT_CACHE_DIR = dir;
});

afterEach(() => {
  delete process.env.CONTENT_CACHE_DIR;
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchJson", () => {
  it("returns parsed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })),
    );
    await expect(fetchJson<{ ok: boolean }>("https://example.test/x")).resolves.toEqual({
      ok: true,
    });
  });

  it("raises HttpError on a 500 after retrying", async () => {
    const spy = vi.fn(async () => new Response("boom", { status: 500 }));
    vi.stubGlobal("fetch", spy);

    await expect(fetchJson("https://example.test/x", { retries: 1 })).rejects.toBeInstanceOf(
      HttpError,
    );
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("runs the validator and fails on a bad payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ nope: 1 }), { status: 200 })),
    );

    await expect(
      fetchJson("https://example.test/x", {
        retries: 0,
        validate: () => {
          throw new Error("shape");
        },
      }),
    ).rejects.toThrow("shape");
  });
});

describe("snapshots", () => {
  it("round-trips a payload and marks it stale on read", async () => {
    await writeSnapshot("articles", [{ id: "a" }], "test");
    const snapshot = await readSnapshot<{ id: string }[]>("articles");
    expect(snapshot?.data).toEqual([{ id: "a" }]);
    expect(snapshot?.stale).toBe(true);
  });

  it("serves the last good snapshot when the source fails", async () => {
    await writeSnapshot("articles", { items: 3 }, "test");

    const result = await withSnapshot({
      key: "articles",
      source: "test",
      load: async () => {
        throw new Error("upstream down");
      },
    });

    expect(result.stale).toBe(true);
    expect(result.data).toEqual({ items: 3 });
  });

  it("rethrows when the source fails and nothing is cached", async () => {
    await expect(
      withSnapshot({
        key: "empty",
        source: "test",
        load: async () => {
          throw new Error("upstream down");
        },
      }),
    ).rejects.toThrow("upstream down");
  });

  it("rejects a key that could escape the cache directory", async () => {
    await expect(writeSnapshot("../escape", {}, "test")).resolves.toBeUndefined();
    await expect(readSnapshot("../escape")).resolves.toBeNull();
  });
});
