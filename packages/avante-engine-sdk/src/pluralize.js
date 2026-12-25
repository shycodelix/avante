/* Adapter for the whole MIT pluralize part in vendor/pluralize. */

import pluralizeBase from "../../../vendor/pluralize/pluralize.js";

/** Singular for exactly one, plural for every other count; returns just the word. */
export function pluralize(word, count = 2) {
  return pluralizeBase(word, Number(count));
}

/** Natural count label: `1 request`, `0 requests`, `2 people`. */
export function countLabel(count, singular) {
  const n = Number.isFinite(Number(count)) ? Number(count) : 0;
  return `${n} ${pluralize(singular, n)}`;
}
