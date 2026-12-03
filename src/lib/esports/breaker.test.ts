import { beforeEach, describe, expect, it } from "vitest";

import {
  FAILURE_THRESHOLD,
  isProviderOpen,
  providerBreaker,
  recordProviderResult,
  resetBreakers,
} from "@/lib/esports/breaker";

describe("provider circuit breaker", () => {
  beforeEach(() => resetBreakers());

  it("opens after the failure threshold and reports a retry window", () => {
    expect(isProviderOpen("pandascore")).toBe(false);

    for (let index = 0; index < FAILURE_THRESHOLD; index += 1) {
      recordProviderResult("pandascore", false, "HTTP 500");
    }

    expect(isProviderOpen("pandascore")).toBe(true);
    const readout = providerBreaker("pandascore");
    expect(readout.status).toBe("open");
    expect(readout.retryInMs).toBeGreaterThan(0);
    expect(readout.lastError).toBe("HTTP 500");
  });

  it("closes again on a success", () => {
    recordProviderResult("opendota", false);
    recordProviderResult("opendota", false);
    recordProviderResult("opendota", true);

    expect(isProviderOpen("opendota")).toBe(false);
    expect(providerBreaker("opendota").failures).toBe(0);
    expect(providerBreaker("opendota").status).toBe("closed");
  });
});
