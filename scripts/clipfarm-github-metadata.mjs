// Preload only for Windows Clipfarm CI. Keep the workflow token out of the
// vendored fetcher's generic headers (also used for non-GitHub checksums).
const token = process.env.CLIPFARM_METADATA_TOKEN;
delete process.env.CLIPFARM_METADATA_TOKEN;

if (token) {
  const fetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.origin !== "https://api.github.com" ||
        !/^\/repos\/[^/]+\/[^/]+\/releases\/tags\/[^/]+$/.test(url.pathname)) {
      return fetch(input, init);
    }
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers, redirect: "error" });
  };
}
