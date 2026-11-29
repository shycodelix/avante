/**
 * One clock for the whole app.
 *
 * The seed dataset is anchored to a fixed instant so builds are deterministic:
 * "upcoming" means the same thing in CI as it does locally, and a static export
 * does not drift. Producers that need real time (the provider adapters) read
 * `Date.now()` themselves — only the seed fixtures use this.
 */
export const SEED_NOW = new Date("2026-11-22T12:00:00.000Z");
