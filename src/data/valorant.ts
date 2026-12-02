/**
 * Avante Esports' VALORANT division.
 *
 * Read from the team's VLR.gg profile (team 25782) on 2 Dec 2026, which is the
 * public source for the roster and the results below. Portraits live in the
 * official Drive folder; their individual file ids cannot be read without the
 * folder's permission, so until those files are copied into
 * `public/images/avante/` a player renders a monogram. Roles and the staff line
 * are not published on the profile and are left empty rather than guessed.
 */

export const VALORANT_TEAM = {
  name: "Avante Esports",
  division: "VALORANT",
  country: "Philippines",
  region: "Asia-Pacific",
  vlrTeamId: 25782,
  vlrUrl: "https://www.vlr.gg/team/25782/avante-esports",
  driveUrl: "https://drive.google.com/drive/folders/1dTbVu21m9kPTyuj2HVste3itbz75hb1B",
  logo: "https://drive.google.com/drive/folders/1dTbVu21m9kPTyuj2HVste3itbz75hb1B",
  rating: 1489,
  rank: 184,
  record: { wins: 2, losses: 3 },
} as const;

export interface ValorantPlayer {
  handle: string;
  fullName?: string;
  country: string;
  vlrUrl: string;
  /** Local portrait stem under `public/images/avante/`, once the Drive copy lands. */
  portrait?: string;
}

export const VALORANT_ROSTER: ValorantPlayer[] = [
  {
    handle: "Mowtiii",
    fullName: "Raymart Juanitez",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/55905/mowtiii",
  },
  { handle: "moon", country: "PH", vlrUrl: "https://www.vlr.gg/player/61703/moon" },
  {
    handle: "Xty",
    fullName: "Ryan Louie Juanitez",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/11541/xty",
  },
  {
    handle: "Vill",
    fullName: "Timothy Villacorta",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/35039/vill",
  },
  {
    handle: "Aysii",
    fullName: "John Rodz Lomeda",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/55922/aysii",
  },
  {
    handle: "Astrizeth",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/63826/astrizeth",
  },
];

export interface ValorantResult {
  date: string;
  stage: string;
  opponent: string;
  series: string;
  map: string;
  mapScore: string;
  won: boolean;
}

/** Newest first, exactly as the profile lists them. */
export const VALORANT_RESULTS: ValorantResult[] = [
  {
    date: "2026-12-01",
    stage: "VCT 2027 Pacific Kickoff · SEA OQ2 R3",
    opponent: "Vault Dept.",
    series: "0–1",
    map: "Lotus",
    mapScore: "3–13",
    won: false,
  },
  {
    date: "2026-11-27",
    stage: "VCT 2027 Pacific Kickoff · SEA OQ1 R6",
    opponent: "MC3D Esports",
    series: "0–1",
    map: "Abyss",
    mapScore: "6–13",
    won: false,
  },
  {
    date: "2026-11-27",
    stage: "VCT 2027 Pacific Kickoff · SEA OQ1 R5",
    opponent: "To be announced",
    series: "1–0",
    map: "Sunset",
    mapScore: "13–7",
    won: true,
  },
  {
    date: "2026-11-26",
    stage: "VCT 2027 Pacific Kickoff · SEA OQ1 R4",
    opponent: "AdoboPadThai",
    series: "0–1",
    map: "Sunset",
    mapScore: "8–13",
    won: false,
  },
  {
    date: "2026-11-26",
    stage: "VCT 2027 Pacific Kickoff · SEA OQ1 R3",
    opponent: "RGL Solis",
    series: "1–0",
    map: "Haven",
    mapScore: "13–1",
    won: true,
  },
];
