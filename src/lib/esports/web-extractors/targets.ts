import type { TitleId } from "@/lib/types";

import type { TeamTarget } from "./types";

/**
 * Which pages the extraction pipeline reads.
 *
 * A direct fetcher needs an address, so the pipeline is driven by a seed list
 * plus anything an operator adds through `TEAM_EXTRACTOR_TARGETS`. Adding a
 * team is a URL, never a page component: `/teams/[slug]` renders whatever the
 * extractor found.
 */

/** Liquipedia's game wikis, and the title each one covers. */
const WIKI_TITLES: Record<string, TitleId> = {
  valorant: "valorant",
  dota2: "dota-2",
  counterstrike: "cs2",
  counterstrike2: "cs2",
  leagueoflegends: "league-of-legends",
  mobilelegends: "mobile-legends",
  rocketleague: "rocket-league",
  overwatch: "overwatch-2",
  pubg: "pubg",
  callofduty: "call-of-duty",
  rainbow6: "rainbow-six-siege",
  easportsfc: "fifa",
  fifa: "fifa",
  honorofkings: "king-of-glory",
  wildrift: "wild-rift",
  starcraft2: "starcraft-2",
  starcraft: "starcraft-brood-war",
  tekken: "tekken-8",
};

export function titleIdForWiki(wiki: string): TitleId | undefined {
  return WIKI_TITLES[wiki.trim().toLowerCase()];
}

/**
 * Avante's own division. The curated page under `/teams/avante-esports` owns
 * the route, so the extracted profile is the page's live cross-check and the
 * directory's entry for the same team — never a second, competing page.
 */
const AVANTE_SLUG = "avante-esports";

const SEED_TARGETS: TeamTarget[] = [
  {
    source: "vlr",
    url: "https://www.vlr.gg/team/25782/avante-esports",
    game: "valorant",
    slug: AVANTE_SLUG,
  },
  {
    source: "vlr",
    url: "https://www.vlr.gg/team/2/sentinels",
    game: "valorant",
    slug: "sentinels",
  },
  {
    source: "liquipedia",
    url: "https://liquipedia.net/valorant/Paper_Rex",
    game: "valorant",
    slug: "paper-rex",
  },
  {
    source: "liquipedia",
    url: "https://liquipedia.net/dota2/Team_Spirit",
    game: "dota-2",
    slug: "team-spirit",
  },
  {
    source: "liquipedia",
    url: "https://liquipedia.net/leagueoflegends/T1",
    game: "league-of-legends",
    slug: "t1",
  },
  {
    source: "hltv",
    url: "https://www.hltv.org/team/6667/faze",
    game: "cs2",
    slug: "faze-clan",
  },
];

function gameForUrl(url: URL): TitleId | undefined {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  if (host === "vlr.gg") return "valorant";
  if (host === "hltv.org") return "cs2";
  if (host === "liquipedia.net") return titleIdForWiki(segments[0] ?? "");
  return undefined;
}

/** A single configured URL, or nothing when it names no page we can read. */
function parseTarget(raw: string): TeamTarget | undefined {
  const value = raw.trim();
  if (!value) return undefined;

  try {
    let url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);

    // Every host this pipeline reads is served over https; an operator entry
    // typed as http is upgraded rather than passed through, so a plain-text
    // page fetch never leaves the gate.
    if (url.protocol === "http:") url = new URL(`https://${url.host}${url.pathname}${url.search}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    // A Liquipedia page address is `/{wiki}/{Page}`; the API is built from it.
    if (host === "liquipedia.net" && url.pathname.split("/").filter(Boolean).length < 2) {
      return undefined;
    }

    const game = gameForUrl(url);
    if (!game) return undefined;

    const source = host === "vlr.gg" ? "vlr" : host === "hltv.org" ? "hltv" : "liquipedia";
    const slug = url.pathname.split("/").filter(Boolean).at(-1)?.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();

    return { source, url: url.toString(), game, slug: slug && slug !== String(Number(slug)) ? slug : undefined };
  } catch {
    return undefined;
  }
}

/** The configured targets, seeds first, one entry per URL. */
export function teamTargets(): TeamTarget[] {
  const configured = (process.env.TEAM_EXTRACTOR_TARGETS ?? "")
    .split(/[\s,]+/)
    .map((entry) => parseTarget(entry))
    .filter((entry): entry is TeamTarget => entry !== undefined);

  const seen = new Set<string>();
  return [...SEED_TARGETS, ...configured].filter((target) => {
    if (seen.has(target.url)) return false;
    seen.add(target.url);
    return true;
  });
}
