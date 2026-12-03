import { describe, expect, it } from "vitest";

import { etagFor, jsonWithEtag } from "@/lib/esports/etag";

describe("snapshot ETag", () => {
  const body = { generatedAt: "2026-11-05T00:00:00.000Z", fixtures: [] };
  const options = { maxAge: 30, staleWhileRevalidate: 300 };

  it("serves the body with a strong ETag and the tier cache policy", async () => {
    const response = jsonWithEtag(new Request("https://example.test/api"), body, options);

    expect(response.status).toBe(200);
    expect(response.headers.get("etag")).toBe(etagFor(body));
    expect(response.headers.get("cache-control")).toBe(
      "public, s-maxage=30, stale-while-revalidate=300",
    );
    expect(await response.json()).toEqual(body);
  });

  it("answers 304 with no body for a matching If-None-Match", async () => {
    const response = jsonWithEtag(
      new Request("https://example.test/api", {
        headers: { "if-none-match": etagFor(body) },
      }),
      body,
      options,
    );

    expect(response.status).toBe(304);
    expect(await response.text()).toBe("");
  });

  it("changes the ETag when the payload changes", () => {
    expect(etagFor({ ...body, fixtures: [{ id: "1" }] })).not.toBe(etagFor(body));
  });
});
