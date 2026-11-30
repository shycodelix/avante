/** Headless WordPress configuration. Unset means the local desk is the only source. */

export const wordpressConfig = {
  /** Base URL of the WordPress install, without a trailing slash. */
  apiUrl: (process.env.WORDPRESS_API_URL ?? "").trim().replace(/\/+$/, "") || undefined,
  /** ISR window for CMS reads. Editors' changes land within five minutes. */
  revalidateSeconds: 300,
  perPage: 12,
} as const;

export function wordpressEnabled(): boolean {
  return Boolean(wordpressConfig.apiUrl);
}
