/* ---------------------------------------------------------------------------
   Creator-talent toolkit metadata and status lines.

   Independent Avante code. No vendor file is copied here. Each part stays
   whole under vendor/<id> with its own licence and provenance. A tool that
   needs an optional token (Instagram/Meta) loads without it and reports one
   plain line instead of throwing.
   --------------------------------------------------------------------------- */

export const META_TOKEN_ENVS = Object.freeze([
  "INSTAGRAM_ACCESS_TOKEN",
  "META_ACCESS_TOKEN",
  "FACEBOOK_ACCESS_TOKEN",
  "META_ADS_ACCESS_TOKEN",
]);

export const CREATOR_PARTS = Object.freeze([
  Object.freeze({
    id: "influencex",
    name: "InfluenceX",
    repo: "https://github.com/oratis/influencex",
    commit: "97d3bcc0c650d6702b6c92b1378a380a5617a04e",
    folder: "vendor/influencex",
    licence: "MIT",
    needsToken: false,
    capabilities: Object.freeze(["discovery", "contacts", "outreach", "roi", "reach-tracking"]),
    summary: "KOL discovery on YouTube, TikTok, Instagram and Twitch, email enrichment, outreach pipeline and ROI/reach tracking.",
  }),
  Object.freeze({
    id: "viral-scout",
    name: "viral-scout",
    repo: "https://github.com/disit-tech/viral-scout",
    commit: "005598a007e81664fcb8b017fae74f5dc2cd2253",
    folder: "vendor/viral-scout",
    licence: "MIT",
    needsToken: false,
    capabilities: Object.freeze(["discovery", "viral-outliers", "growth-tracking", "reach-tracking", "markdown-report"]),
    summary: "Finds what is going viral on a topic on Shorts, Reels and TikTok; outliers, growth per run and a Markdown report.",
  }),
  Object.freeze({
    id: "creator-analytics",
    name: "Creator Analytics",
    repo: "https://github.com/BenAbdou1001/creator-analytics",
    commit: "3c17dc8638fe3543fc00b3de0ae338652eae4ac6",
    folder: "vendor/creator-analytics",
    licence: "MIT",
    needsToken: false,
    capabilities: Object.freeze(["analytics", "csv-archive", "reporting", "mcp-server"]),
    summary: "Self-hosted archive of YouTube, TikTok, Instagram and LinkedIn numbers from platform CSV exports, with an MCP server.",
  }),
  Object.freeze({
    id: "instagram-analytics-mcp",
    name: "Instagram Analytics MCP",
    repo: "https://github.com/BilalTariq01/instagram-analytics-mcp",
    commit: "82c3017c52915b71fa884ef789edeea86364bbb8",
    folder: "vendor/instagram-analytics-mcp",
    licence: "MIT",
    needsToken: true,
    capabilities: Object.freeze(["instagram-analytics", "facebook-analytics", "reach-tracking", "mcp-server"]),
    summary: "Read-only Instagram and Facebook analytics over the official Meta Graph API; an optional access token enables live calls.",
  }),
]);

export const CREATOR_PART_IDS = Object.freeze(CREATOR_PARTS.map((part) => part.id));

function clean(value) {
  try {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function readEnv(env, key) {
  if (!env || (typeof env !== "object" && typeof env !== "function")) return null;
  try {
    return clean(env[key]);
  } catch {
    return null;
  }
}

/** The first present Meta token in the order the upstream README names. */
export function findMetaToken(env = process.env) {
  for (const key of META_TOKEN_ENVS) {
    const value = readEnv(env, key);
    if (value) return { key, value };
  }
  return null;
}

export function hasMetaToken(env = process.env) {
  return Boolean(findMetaToken(env));
}

/** One plain line for a part, including a missing optional token. Never throws. */
export function creatorTokenLine(partId, env = process.env) {
  const part = CREATOR_PARTS.find((item) => item.id === partId);
  if (!part) return `${String(partId)}: unknown creator part`;
  if (!part.needsToken) return `${part.id}: ready; no token needed`;
  const token = findMetaToken(env);
  if (token) return `${part.id}: token present (${token.key}); part loaded`;
  return `${part.id}: token missing; set ${META_TOKEN_ENVS.join(", ")}; part loaded without network`;
}

export function creatorPartStatus(env = process.env) {
  return CREATOR_PARTS.map((part) => ({
    id: part.id,
    loaded: true,
    ready: part.needsToken ? hasMetaToken(env) : true,
    needsToken: part.needsToken,
    line: creatorTokenLine(part.id, env),
  }));
}

export function creatorStatusLines(env = process.env) {
  return creatorPartStatus(env).map((item) => item.line);
}

/** Match a plain need or topic against part names, capabilities and summaries. */
export function discoverCreatorParts(query, env = process.env) {
  const words = String(query ?? "")
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter(Boolean);
  return creatorPartStatus(env)
    .map((status, index) => ({ ...status, part: CREATOR_PARTS[index] }))
    .filter(({ part }) => {
      if (words.length === 0) return true;
      const haystack = [part.id, part.name, part.summary, ...part.capabilities].join(" ").toLowerCase();
      return words.some((word) => haystack.includes(word));
    });
}
