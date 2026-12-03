import { describe, expect, it } from "vitest";

import { diffRoster } from "@/lib/esports/roster-diff";
import type { ProPlayer } from "@/lib/esports/types";

function player(ign: string, status: ProPlayer["status"] = "active"): ProPlayer {
  return { id: ign, ign, status, source: "vlr" };
}

describe("roster diff", () => {
  it("reports joins and departures by in-game name", () => {
    const change = diffRoster(
      [player("zeek"), player("nats"), player("oldguy")],
      [player("zeek"), player("nats"), player("newguy")],
    );

    expect(change.changed).toBe(true);
    expect(change.joined).toEqual(["newguy"]);
    expect(change.left).toEqual(["oldguy"]);
  });

  it("ignores a coach role change and an unchanged roster", () => {
    const change = diffRoster(
      [player("zeek"), player("coach", "coach")],
      [player("zeek"), player("coach", "manager")],
    );

    expect(change).toEqual({ joined: [], left: [], changed: false });
  });

  it("has nothing to report on the first sync", () => {
    expect(diffRoster(null, [player("zeek")]).changed).toBe(false);
  });
});
