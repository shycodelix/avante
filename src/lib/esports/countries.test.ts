import { describe, expect, it } from "vitest";

import { flagUrl, normalizeCountry } from "@/lib/esports/countries";

describe("normalizeCountry", () => {
  it("accepts alpha-2 codes in any case", () => {
    expect(normalizeCountry("PH")?.iso2).toBe("ph");
    expect(normalizeCountry("ph")?.iso2).toBe("ph");
  });

  it("maps alpha-3 codes used by Liquipedia and HLTV", () => {
    expect(normalizeCountry("PHL")?.iso2).toBe("ph");
    expect(normalizeCountry("KOR")?.iso2).toBe("kr");
    expect(normalizeCountry("USA")?.iso2).toBe("us");
  });

  it("maps full names and common variants", () => {
    expect(normalizeCountry("Philippines")?.iso2).toBe("ph");
    expect(normalizeCountry("South Korea")?.iso2).toBe("kr");
    expect(normalizeCountry("Korea")?.iso2).toBe("kr");
    expect(normalizeCountry("Republic of Korea")?.iso2).toBe("kr");
  });

  it("decodes a flag emoji", () => {
    expect(normalizeCountry("🇵🇭")?.iso2).toBe("ph");
    expect(normalizeCountry("🇰🇷")?.iso2).toBe("kr");
  });

  it("maps non-country roster tags to the pseudo-codes the CDN serves", () => {
    expect(normalizeCountry("International")?.iso2).toBe("un");
    expect(normalizeCountry("Europe")?.iso2).toBe("eu");
  });

  it("returns a human label, never a bare code", () => {
    expect(normalizeCountry("PH")?.label).toBe("Philippines");
  });

  it("rejects values it cannot map instead of guessing", () => {
    expect(normalizeCountry("")).toBeNull();
    expect(normalizeCountry(null)).toBeNull();
    expect(normalizeCountry("Narnia")).toBeNull();
  });
});

describe("flagUrl", () => {
  it("builds a CDN URL at the requested width", () => {
    expect(flagUrl("ph")).toBe("https://flagcdn.com/w40/ph.png");
    expect(flagUrl("ph", 20)).toBe("https://flagcdn.com/w20/ph.png");
  });
});
