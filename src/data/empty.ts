/**
 * Empty editorial collections.
 *
 * The site no longer ships invented articles, fixtures, standings or transfer
 * rows. These are the honest defaults: when no verified upstream source is
 * configured, a section has zero items and the UI hides it.
 *
 * Kept as a module rather than inline literals so the "no seed data" rule has one
 * obvious home, and so a regression that reintroduces fixtures shows up here.
 */
export const articles: [] = [];
