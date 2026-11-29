/**
 * Configuration for the free esports data layer.
 *
 * Every value has a safe default, so the app runs with no environment at all:
 * `ESPORTS_LIVE` stays off, the adapters never call out, and every read is
 * served from the curated seed. Turning it on is opt-in, per environment.
 */

const DEFAULT_USER_AGENT =
  "AvanteEsportsSite/1.0 (+https://avante-inky-ten.vercel.app; studio@avante.gg)";

export const esportsConfig = {
  /**
   * Master switch for outbound provider calls.
   *
   * Off by default on purpose. A build must never depend on someone else's API
   * being up, so CI and preview deployments stay on seed data and a live
   * environment opts in explicitly.
   */
  live: process.env.ESPORTS_LIVE === "1",

  pandascore: {
    token: process.env.PANDASCORE_TOKEN?.trim() || undefined,
    baseUrl: "https://api.pandascore.co",
  },

  liquipedia: {
    /** LPDB v3 key. Without it only the MediaWiki read path is available. */
    key: process.env.LIQUIPEDIA_API_KEY?.trim() || undefined,
    baseUrl: "https://api.liquipedia.net/api/v3",
  },

  openDota: {
    baseUrl: "https://api.opendota.com/api",
  },

  vlr: {
    /**
     * The community mirror of vlr.gg's match list. Swap it for a self-hosted
     * mirror in production; the normaliser only needs the same field names.
     */
    baseUrl: process.env.VLR_API_URL?.trim() || "https://vlrggapi.vercel.app",
  },

  /** Liquipedia's terms require a descriptive UA; keep the contact address. */
  userAgent: process.env.ESPORTS_USER_AGENT?.trim() || DEFAULT_USER_AGENT,

  /** Hard ceiling per outbound request. */
  timeoutMs: 3_500,

  /**
   * Cache windows, in milliseconds, per collection.
   *
   * Free tiers are counted in requests per hour, so the live window is the only
   * aggressive one: 60s still keeps a 1,000/hour quota comfortable across a
   * handful of routes, and the stale window lets a page render instantly while
   * a refresh happens behind it.
   */
  ttl: {
    live: 60_000,
    upcoming: 300_000,
    results: 600_000,
    tournaments: 3_600_000,
  },
} as const;

export type EsportsConfig = typeof esportsConfig;
