import { describe, expect, it } from "vitest";

import { scoreEntry, searchEntries, type SearchEntry } from "@/lib/search";

const entry = (overrides: Partial<SearchEntry>): SearchEntry => ({
  id: "x",
  href: "/news/x",
  title: "A story",
  kind: "Story",
  meta: "",
  keywords: "",
  ...overrides,
});

describe("scoreEntry", () => {
  it("ranks a title prefix above a body match", () => {
    const strong = entry({ id: "1", title: "Valorant agent guide" });
    const weak = entry({ id: "2", title: "Map pool notes", keywords: "valorant" });

    const tokens = ["valorant"];
    expect(scoreEntry(strong, tokens)).toBeGreaterThan(scoreEntry(weak, tokens));
  });

  it("returns -1 when any token is missing", () => {
    expect(scoreEntry(entry({ title: "Valorant" }), ["valorant", "cs2"])).toBe(-1);
  });

  it("bonuses an exact title match", () => {
    const exact = scoreEntry(entry({ title: "News" }), ["news"]);
    const partial = scoreEntry(entry({ title: "Newsroom notes" }), ["news"]);
    expect(exact).toBeGreaterThan(partial);
  });
});

describe("searchEntries", () => {
  const index = [
    entry({ id: "1", title: "Avante Invitational guide", keywords: "events" }),
    entry({ id: "2", title: "LCP offseason tracker", keywords: "transfers" }),
    entry({ id: "3", title: "CS2 map pool", keywords: "gaming tech" }),
  ];

  it("returns the head of the index for an empty query", () => {
    expect(searchEntries(index, "", 2)).toHaveLength(2);
  });

  it("filters to matches and respects the limit", () => {
    const results = searchEntries(index, "tracker", 8);
    expect(results.map((result) => result.id)).toEqual(["2"]);
  });

  it("returns nothing for a query with no hits", () => {
    expect(searchEntries(index, "dota")).toEqual([]);
  });
});
