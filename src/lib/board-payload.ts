import type { LiveBoard } from "@/lib/esports/types";

/**
 * What the ticker strip is sent.
 *
 * The strip under the header shows live rows and upcoming ones, so the payload
 * is shaped here rather than in the route: the cap is the contract a poller
 * depends on, and it can be asserted without a running server. Live rows are
 * already capped by the board itself, so they pass through untouched.
 */

export const TICKER_UPCOMING_LIMIT = 8;

export function tickerPayload(board: LiveBoard): {
  generatedAt: string;
  degraded: boolean;
  live: LiveBoard["live"];
  upcoming: LiveBoard["upcoming"];
} {
  return {
    generatedAt: board.generatedAt,
    degraded: board.degraded,
    live: board.live,
    upcoming: board.upcoming.slice(0, TICKER_UPCOMING_LIMIT),
  };
}
