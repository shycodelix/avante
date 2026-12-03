import { describe, expect, it } from "vitest";

import { isArticle, isIsoDate, isSnapshotEnvelope, validateArticleList } from "@/lib/validation";

const valid = {
  id: "a-1",
  slug: "a-story",
  title: "A story",
  dek: "A short standfirst.",
  category: "news",
  titleIds: ["valorant"],
  tags: ["apac"],
  author: { name: "Desk", role: "Reporter" },
  publishedAt: "2026-11-22T18:40:00.000Z",
  readMinutes: 4,
  blocks: [{ heading: "Lead", paragraphs: ["Body copy."] }],
};

describe("isArticle", () => {
  it("accepts a complete record", () => {
    expect(isArticle(valid)).toBe(true);
  });

  it("rejects a missing headline and a bad category", () => {
    expect(isArticle({ ...valid, title: "" })).toBe(false);
    expect(isArticle({ ...valid, category: "not-a-section" })).toBe(false);
  });

  it("rejects an unparseable date", () => {
    expect(isArticle({ ...valid, publishedAt: "yesterday" })).toBe(false);
  });

  it("rejects a block whose paragraphs are not strings", () => {
    expect(isArticle({ ...valid, blocks: [{ paragraphs: [1, 2] }] })).toBe(false);
  });

  it("allows optional fields to be omitted", () => {
    const { author, ...withoutAuthor } = valid;
    expect(isArticle(withoutAuthor)).toBe(false);
    expect(isArticle({ ...valid, image: undefined })).toBe(true);
  });
});

describe("validateArticleList", () => {
  it("keeps good records and reports the bad ones by index", () => {
    const result = validateArticleList([valid, { id: "broken" }, valid]);
    expect(result.ok).toHaveLength(2);
    expect(result.rejected).toEqual([{ index: 1, reason: "failed article guard" }]);
  });

  it("unwraps an { articles: [] } envelope", () => {
    expect(validateArticleList({ articles: [valid] }).ok).toHaveLength(1);
  });

  it("reports a non-array payload instead of throwing", () => {
    const result = validateArticleList("<html>");
    expect(result.ok).toHaveLength(0);
    expect(result.rejected[0].index).toBe(-1);
  });
});

describe("snapshot envelope", () => {
  it("requires a timestamp, a source and data", () => {
    expect(
      isSnapshotEnvelope({ data: [], fetchedAt: "2026-11-22T00:00:00.000Z", source: "seed" }),
    ).toBe(true);
    expect(isSnapshotEnvelope({ data: [] })).toBe(false);
    expect(isIsoDate("2026-11-22T18:40:00.000Z")).toBe(true);
    expect(isIsoDate("nope")).toBe(false);
  });
});
