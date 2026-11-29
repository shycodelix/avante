/**
 * Configuration for the free esports data layer.
 *
 * Runtime feeds are enabled by default; `ESPORTS_LIVE=0` disables them. The
 * production build phase skips providers and renders no competition feed data.
 */

const DEFAULT_USER_AGENT =
  "AvanteEsportsSite/1.0 (+https://avante-inky-ten.vercel.app; studio@avante.gg)";

export const esportsConfig = {
  /**
   * Master switch for outbound provider calls.
   *
   * Enabled after deployment by default so the free feeds start without a
   * separate switch. Build-time prerendering skips provider calls; set `0` to
   * disable them in a runtime environment.
   */
  live:
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.ESPORTS_LIVE !== "0",

  pandascore: {
    token:
      process.env.PANDASCORE_TOKEN?.trim() ||
      process.env.PandaScore?.trim() ||
      undefined,
    baseUrl: "https://api.pandascore.co",
  },

  liquipedia: {
    /** Approved LPDB v3 key; the provider is disabled without it. */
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
   * The five-minute live window keeps provider calls below free-tier quotas;
   * stale reads let pages render while a refresh happens behind the response.
   */
  ttl: {
    live: 300_000,
    upcoming: 300_000,
    results: 600_000,
    tournaments: 3_600_000,
  },
} as const;

export type EsportsConfig = typeof esportsConfig;
