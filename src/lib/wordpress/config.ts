/**
 * Headless WordPress configuration. Unset means the local desk is the only source.
 *
 * `WORDPRESS_API_URL` is forgiving about what gets pasted into it: a site root,
 * the root with `/wp-json` on the end (the most common paste), or a complete
 * REST base — including an install whose REST prefix has been renamed. All of
 * them reduce to the base the client appends `/posts` to, so a trailing slash
 * or a duplicated prefix cannot silently break the read.
 */
function restBase(raw: string | undefined): string | undefined {
  const value = raw?.trim().replace(/\/+$/, "");
  if (!value) return undefined;

  // Already a REST base, e.g. https://cms.example.com/wp-json/wp/v2
  if (/\/wp\/v2$/i.test(value)) return value;

  // Site root, with or without the /wp-json people tend to copy.
  return `${value.replace(/\/wp-json$/i, "")}/wp-json/wp/v2`;
}

export const wordpressConfig = {
  /** `${site}/wp-json/wp/v2`, derived from `WORDPRESS_API_URL`. */
  restBase: restBase(process.env.WORDPRESS_API_URL),
  /** ISR window for CMS reads. Editors' changes land within five minutes. */
  revalidateSeconds: 300,
  perPage: 12,
} as const;

export function wordpressEnabled(): boolean {
  return Boolean(wordpressConfig.restBase);
}
