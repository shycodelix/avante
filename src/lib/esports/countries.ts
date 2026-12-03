/**
 * Country normalisation.
 *
 * Upstream pages are inconsistent: three-letter codes, full names, flag emoji,
 * "International". Everything that reaches the UI is normalised to a lowercase
 * ISO-3166-1 alpha-2 code (or the non-country pseudo-codes `eu` / `un`), because
 * that is what the flag CDN keys on.
 */

const ALPHA3: Record<string, string> = {
  phl: "ph", kor: "kr", usa: "us", jpn: "jp", sgp: "sg", idn: "id", mys: "my",
  tha: "th", vnm: "vn", chn: "cn", bra: "br", deu: "de", gbr: "gb", fra: "fr",
  swe: "se", pol: "pl", rus: "ru", tur: "tr", can: "ca", aus: "au", ind: "in",
  twn: "tw", hkg: "hk", mac: "mo", arg: "ar", mex: "mx", esp: "es", ita: "it",
  nld: "nl", dnk: "dk", fin: "fi", nor: "no", cze: "cz", ukr: "ua", rou: "ro",
  hun: "hu", bel: "be", aut: "at", che: "ch", prt: "pt", irl: "ie", nzl: "nz",
  zaf: "za", egy: "eg", mar: "ma", sau: "sa", ksa: "sa", are: "ae", isr: "il",
  pak: "pk", bgd: "bd", lka: "lk", npl: "np", mmr: "mm", khm: "kh", lao: "la",
  mng: "mn", kaz: "kz", chl: "cl", per: "pe", col: "co", ury: "uy", ven: "ve",
};

/** Full names and common variants → alpha-2. */
const NAMES: Record<string, string> = {
  philippines: "ph", "the philippines": "ph", pilipinas: "ph",
  "south korea": "kr", korea: "kr", "republic of korea": "kr", "korea, republic of": "kr",
  "united states": "us", "united states of america": "us", america: "us", usa: "us",
  japan: "jp", singapore: "sg", indonesia: "id", malaysia: "my", thailand: "th",
  vietnam: "vn", "viet nam": "vn", china: "cn", "people's republic of china": "cn",
  brazil: "br", germany: "de", "united kingdom": "gb", england: "gb", scotland: "gb",
  wales: "gb", "great britain": "gb", france: "fr", sweden: "se", poland: "pl",
  russia: "ru", turkey: "tr", türkiye: "tr", canada: "ca", australia: "au",
  india: "in", taiwan: "tw", "hong kong": "hk", macau: "mo", argentina: "ar",
  mexico: "mx", spain: "es", italy: "it", netherlands: "nl", denmark: "dk",
  finland: "fi", norway: "no", "czech republic": "cz", czechia: "cz", ukraine: "ua",
  romania: "ro", hungary: "hu", belgium: "be", austria: "at", switzerland: "ch",
  portugal: "pt", ireland: "ie", "new zealand": "nz", "south africa": "za",
  egypt: "eg", morocco: "ma", "saudi arabia": "sa", "united arab emirates": "ae",
  israel: "il", pakistan: "pk", bangladesh: "bd", "sri lanka": "lk", nepal: "np",
  myanmar: "mm", cambodia: "kh", laos: "la", mongolia: "mn", kazakhstan: "kz",
  chile: "cl", peru: "pe", colombia: "co", uruguay: "uy", venezuela: "ve",
  // Not countries, but they appear in esports rosters.
  international: "un", world: "un", global: "un", "european union": "eu",
  europe: "eu", emea: "eu", apac: "un", sea: "un", "southeast asia": "un",
};

/** Display names for the codes we expect to render. */
const LABELS: Record<string, string> = {
  ph: "Philippines", kr: "South Korea", us: "United States", jp: "Japan",
  sg: "Singapore", id: "Indonesia", my: "Malaysia", th: "Thailand", vn: "Vietnam",
  cn: "China", br: "Brazil", de: "Germany", gb: "United Kingdom", fr: "France",
  se: "Sweden", pl: "Poland", ru: "Russia", tr: "Türkiye", ca: "Canada",
  au: "Australia", in: "India", tw: "Taiwan", hk: "Hong Kong", mo: "Macau",
  ar: "Argentina", mx: "Mexico", es: "Spain", it: "Italy", nl: "Netherlands",
  dk: "Denmark", fi: "Finland", no: "Norway", cz: "Czechia", ua: "Ukraine",
  ro: "Romania", hu: "Hungary", be: "Belgium", at: "Austria", ch: "Switzerland",
  pt: "Portugal", ie: "Ireland", nz: "New Zealand", za: "South Africa",
  eg: "Egypt", ma: "Morocco", sa: "Saudi Arabia", ae: "United Arab Emirates",
  il: "Israel", pk: "Pakistan", bd: "Bangladesh", lk: "Sri Lanka", np: "Nepal",
  mm: "Myanmar", kh: "Cambodia", la: "Laos", mn: "Mongolia", kz: "Kazakhstan",
  cl: "Chile", pe: "Peru", co: "Colombia", uy: "Uruguay", ve: "Venezuela",
  eu: "Europe", un: "International",
};

export interface NormalizedCountry {
  /** Lowercase ISO-3166-1 alpha-2, or `eu` / `un`. */
  iso2: string;
  /** Human-readable name for `title`/`aria-label`. */
  label: string;
}

const ISO2 = /^[a-z]{2}$/;

function fromEmoji(value: string): string | null {
  const match = value.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
  if (!match) return null;
  const points = [...match[0]].map((char) => char.codePointAt(0) ?? 0);
  if (points.length !== 2) return null;
  return String.fromCharCode(points[0] - 0x1f1e6 + 97, points[1] - 0x1f1e6 + 97);
}

/**
 * Normalises any of: `PH`, `ph`, `PHL`, `Philippines`, `🇵🇭`, `Korea`,
 * `International`. Returns null for anything unrecognised so the caller can
 * render an explicit "unknown" state instead of a wrong flag.
 */
export function normalizeCountry(input: string | null | undefined): NormalizedCountry | null {
  if (!input) return null;

  const raw = input.trim();
  if (!raw) return null;

  const emoji = fromEmoji(raw);
  const stripped = raw.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "").trim();
  const key = (stripped || raw)
    .toLowerCase()
    .replace(/[._]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const iso2 = emoji
    ?? (ISO2.test(key) ? key : undefined)
    ?? ALPHA3[key]
    ?? NAMES[key]
    ?? (key.includes(",") ? NAMES[key.split(",")[0].trim()] : undefined);

  if (!iso2) return null;

  return { iso2, label: LABELS[iso2] ?? iso2.toUpperCase() };
}

/** Flag image URL on the CDN, at a 2x-friendly width. */
export function flagUrl(iso2: string, width: 20 | 40 | 80 = 40): string {
  return `https://flagcdn.com/w${width}/${iso2}.png`;
}

export { LABELS as COUNTRY_LABELS };
