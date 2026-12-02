/**
 * Avante Esports' VALORANT division.
 *
 * Read from the team's VLR.gg profile (team 25782) on 2 Dec 2026, which is the
 * public source for the roster, the results and the links below. The portraits are
 * filed by the desk in `public/images/avante/`; a missing file falls back to a
 * monogram on the page rather than a broken image.
 */

export const VALORANT_TEAM = {
  name: "Avante Esports",
  division: "VALORANT",
  country: "Philippines",
  region: "Asia-Pacific",
  vlrTeamId: 25782,
  vlrUrl: "https://www.vlr.gg/team/25782/avante-esports",
  /** Official mark from the Drive folder; the mono Avante mark is the fallback. */
  logoUrl: "https://drive.google.com/file/d/1gIIM806mpDc4Ekpc8WIJktWTeAMAo50b/view",
  driveUrl: "https://drive.google.com/drive/folders/1dTbVu21m9kPTyuj2HVste3itbz75hb1B",
  playerPhotosUrl:
    "https://drive.google.com/drive/folders/1-Jow7j8yBmwPx7vFW97bKAMd5pTqtSa3",
  staffPhotosUrl:
    "https://drive.google.com/drive/folders/18mYDl2g70zUnvshBuBtWja-9gDh8Xtj0",
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/avanteesports.gg" },
    { label: "Instagram", href: "https://www.instagram.com/avanteesports.gg" },
    { label: "TikTok", href: "https://www.tiktok.com/@avanteesports.gg" },
    { label: "YouTube", href: "https://www.youtube.com/@avanteesports" },
  ],
  rating: 1489,
  rank: 184,
  record: { wins: 2, losses: 3 },
} as const;

export interface ValorantPlayer {
  handle: string;
  fullName?: string;
  aliases?: string[];
  role?: string;
  country: string;
  vlrUrl: string;
  /** File under `public/images/avante/`, exactly as the desk saved it. */
  photo?: string;
}

export const VALORANT_ROSTER: ValorantPlayer[] = [
  {
    handle: "Mowtiii",
    fullName: "Raymart Juanitez",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/55905/mowtiii",
    photo: "Mowtiii.png",
  },
  {
    handle: "moon",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/61703/moon",
    photo: "mooncheri.png",
  },
  {
    handle: "Xty",
    fullName: "Ryan Louie Juanitez",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/11541/xty",
    photo: "Xty.png",
  },
  {
    handle: "Vill",
    fullName: "Timothy Villacorta",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/35039/vill",
    photo: "Vill.png",
  },
  {
    handle: "Rodz",
    fullName: "John Rodz Lomeda",
    aliases: ["Aysii"],
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/55922/aysii",
    // The desk's file is named for the alias, spaces and all.
    photo: "Rodz - Aysii.png",
  },
  {
    handle: "Astrizeth",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/63826/astrizeth",
    photo: "Astrizeth.png",
  },
];

export interface ValorantStaffMember {
  handle: string;
  fullName?: string;
  role: string;
  country: string;
  vlrUrl?: string;
  /** File under `public/images/avante/`, exactly as the desk saved it. */
  photo?: string;
}

export const VALORANT_STAFF: ValorantStaffMember[] = [
  {
    handle: "Kana",
    fullName: "Manue Leo Dumagat",
    role: "Head coach",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/35096/kana",
    photo: "Kana.png",
  },
  {
    handle: "shycodelix",
    fullName: "Adam B. Aseniero",
    role: "Manager",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/35519/shycodelix",
    photo: "shycodelix.png",
  },
  {
    handle: "gelii",
    fullName: "Frances Angeli",
    role: "Manager",
    country: "PH",
    vlrUrl: "https://www.vlr.gg/player/36829/gelii",
    // No photo in the folder yet; the card shows a monogram.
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
