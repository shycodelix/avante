/**
 * One clock for the whole app.
 *
 * The events calendar uses a fixed reference instant so static rendering stays
 * deterministic. Provider adapters use `Date.now()` for competition status.
 */
export const SEED_NOW = new Date("2026-11-22T12:00:00.000Z");
