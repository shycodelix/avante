import type {
  AgencyPillar,
  CaseHighlight,
  CreatorProfile,
  InquiryRoute,
  ProcessStep,
  ServiceLine,
} from "@/lib/types";

/**
 * The agency portfolio.
 *
 * Four pillars, the services that sit under them, the proof, and the roster.
 * Everything here is public-facing positioning; no commercial terms, no staff
 * detail beyond the published roster.
 */
export const agencyPillars: AgencyPillar[] = [
  {
    id: "events-production",
    index: "01",
    name: "Events Production & League Operations",
    lead: "We run the show, not just the stream.",
    summary:
      "End-to-end tournament operations for LAN and online: competition format, bracket and rulebook administration, broadcast gallery, stage and venue logistics, and the on-site crew that keeps a four-hour show on time.",
    capabilities: [
      "Tournament & league operations",
      "LAN and online broadcast production",
      "Bracket, seeding and rulebook administration",
      "Stage, venue and technical logistics",
      "Collegiate and brand activations",
    ],
    proof: [
      { label: "Show days run", value: "120+" },
      { label: "Largest LAN", value: "11.4k attendance" },
      { label: "Formats built", value: "Single-elim to Swiss + bracket reset" },
    ],
  },
  {
    id: "content-creation",
    index: "02",
    name: "Content Creation & Short-Form Media",
    lead: "Built to be watched to the end.",
    summary:
      "Short-form campaigns engineered for retention, tournament highlight packages cut the same night, stream-clip pipelines that turn a seven-hour broadcast into thirty verticals, and brand storytelling that does not look like an ad.",
    capabilities: [
      "Short-form vertical campaigns (TikTok, Reels, Shorts)",
      "Tournament highlight and recap packages",
      "Stream clip pipelines and operator tooling",
      "Brand films and documentary",
      "Social direction and channel programming",
    ],
    proof: [
      { label: "Turnaround", value: "Same-night recaps" },
      { label: "Cutdowns per show", value: "30+ verticals" },
      { label: "In-house", value: "Edit, motion, grade, sound" },
    ],
  },
  {
    id: "talent-management",
    index: "03",
    name: "Talent Management & Creator Roster",
    lead: "Representation that understands the game.",
    summary:
      "Representation, brand partnerships and growth strategy for competitive players and creators — plus the production support that keeps a channel publishing on schedule instead of whenever the edit is done.",
    capabilities: [
      "Player and creator representation",
      "Brand partnership negotiation",
      "Channel growth strategy and analytics",
      "Production and edit support",
      "Contract, compliance and player welfare",
    ],
    proof: [
      { label: "Roster", value: "5 creators & players" },
      { label: "Coverage", value: "FPS, MOBA, variety" },
      { label: "Support", value: "In-house production desk" },
    ],
  },
  {
    id: "esports-news",
    index: "04",
    name: "Esports & News Coverage",
    lead: "First, and then right.",
    summary:
      "Tournament reporting, roster and transfer tracking, data-backed match analysis and community coverage — all of it running on the same live news, scores and stats engine that powers this site.",
    capabilities: [
      "Tournament reporting and recaps",
      "Transfer and roster tracking with sourcing labels",
      "Data-backed match analysis and stats desks",
      "Interviews, features and community coverage",
      "Multi-title editorial across six games",
    ],
    proof: [
      { label: "Sourcing policy", value: "Confirmed / report / rumour" },
      { label: "Titles covered", value: "Six, one desk" },
      { label: "Engine", value: "Live feeds + editorial" },
    ],
  },
];

export const serviceLines: ServiceLine[] = [
  {
    id: "sv-league-ops",
    name: "League & tournament operations",
    pillarId: "events-production",
    summary:
      "We take a circuit from an idea to a published rulebook, a seeded bracket and a broadcast rundown.",
    deliverables: ["Competition format", "Rulebook & rulings", "Bracket administration", "Broadcast rundown"],
  },
  {
    id: "sv-broadcast",
    name: "Broadcast production",
    pillarId: "events-production",
    summary:
      "Observer, replay, graphics and a gallery crew that can run a two-title show from one production desk.",
    deliverables: ["Show design", "Observer & replay", "Overlay package", "Gallery crewing"],
  },
  {
    id: "sv-activations",
    name: "Venue & brand activations",
    pillarId: "events-production",
    summary:
      "LAN builds, collegiate events and brand activations, with the signage, player services and crew to match.",
    deliverables: ["Venue technical", "Stage & dressing", "Player services", "Vendor management"],
  },
  {
    id: "sv-shortform",
    name: "Short-form campaigns",
    pillarId: "content-creation",
    summary:
      "Vertical-first campaigns planned as a series, not a one-off: hooks, formats and a publishing cadence.",
    deliverables: ["Format development", "Vertical edit", "Captions & sound", "Publishing cadence"],
  },
  {
    id: "sv-highlights",
    name: "Highlight & recap packages",
    pillarId: "content-creation",
    summary:
      "Match-day packages cut overnight, with the story of the series already written into the edit.",
    deliverables: ["Same-night recap", "Map-by-map cut", "Player features", "Thumbnail system"],
  },
  {
    id: "sv-clips",
    name: "Stream clip pipeline",
    pillarId: "content-creation",
    summary:
      "Operator tooling and a review loop that turns a full broadcast day into a week of verticals.",
    deliverables: ["Clip marking", "Operator tooling", "Review loop", "Channel scheduling"],
  },
  {
    id: "sv-representation",
    name: "Talent representation",
    pillarId: "talent-management",
    summary:
      "Roster representation with a production desk behind it, so a partnership comes with the content to match.",
    deliverables: ["Partnership negotiation", "Deal structuring", "Growth strategy", "Player welfare"],
  },
  {
    id: "sv-production-support",
    name: "Creator production support",
    pillarId: "talent-management",
    summary:
      "Edit, motion and thumbnail support on a retainer, so channels keep publishing through a tournament week.",
    deliverables: ["Editorial calendar", "Edit & motion", "Thumbnail design", "Performance review"],
  },
  {
    id: "sv-reporting",
    name: "Editorial & reporting",
    pillarId: "esports-news",
    summary:
      "A newsroom that files fast and labels its certainty — the same desk that runs this site.",
    deliverables: ["Match reporting", "Transfer wire", "Interviews & features", "Sourcing policy"],
  },
  {
    id: "sv-data",
    name: "Data & stats desks",
    pillarId: "esports-news",
    summary:
      "Normalised stats across titles, cached at the edge, rendered as tables people actually read.",
    deliverables: ["Normalised models", "Cached API routes", "Team & player tables", "Match analysis"],
  },
];

export const caseHighlights: CaseHighlight[] = [
  {
    id: "case-invitational",
    client: "Avante Esports",
    title: "Avante Invitational — a LAN from scratch",
    year: 2026,
    pillarId: "events-production",
    summary:
      "Eight invited teams, a double-elimination bracket, four show days and a sold-out arena in Cebu. We built the format, ran the broadcast and dressed the venue.",
    tags: ["LAN", "Broadcast", "League ops"],
    metrics: [
      { label: "Teams", value: "8" },
      { label: "Attendance", value: "11.4k" },
      { label: "Show days", value: "4" },
    ],
  },
  {
    id: "case-circuit",
    client: "Visayas grassroots circuit",
    title: "Six-event community circuit",
    year: 2026,
    pillarId: "events-production",
    summary:
      "A season-long circuit for community teams across three islands: one rulebook, one bracket system, one broadcast package that a three-person crew could operate.",
    tags: ["Circuit", "Grassroots", "Broadcast design"],
    metrics: [
      { label: "Events", value: "6" },
      { label: "Islands", value: "3" },
      { label: "Operators", value: "3" },
    ],
  },
  {
    id: "case-shortform",
    client: "Avante Creators",
    title: "Vertical campaign series",
    year: 2026,
    pillarId: "content-creation",
    summary:
      "A launch system for the creator roster, planned as a series: six formats, one visual language, and a production calendar that survives a tournament weekend.",
    tags: ["Short-form", "Identity", "Motion"],
    metrics: [
      { label: "Formats", value: "6" },
      { label: "Deliverables", value: "31" },
      { label: "Shoot days", value: "2" },
    ],
  },
  {
    id: "case-newsdesk",
    client: "Avante Newsroom",
    title: "A transfer wire that labels itself",
    year: 2026,
    pillarId: "esports-news",
    summary:
      "A roster wire built on an editorial rule instead of a vibe: confirmed means a club said it, a report means two sources, and a rumour stays labelled until it is signed.",
    tags: ["Editorial", "Transfer wire", "Data"],
    metrics: [
      { label: "Status labels", value: "3" },
      { label: "Titles covered", value: "6" },
      { label: "Wire entries", value: "Live" },
    ],
  },
];

export const creators: CreatorProfile[] = [
  {
    id: "cr-taqo2k",
    handle: "Taqo2k",
    role: "Creator",
    titleId: "valorant",
    focus: "FPS gameplay and commentary",
    channels: ["TikTok", "Facebook", "YouTube Shorts"],
    bio: "Gameplay-first creator working the tactical-shooter side of the roster: match breakdowns, ranked climbs and the kind of clip that gets re-shared without the watermark.",
    accent: "#2f4bff",
    kind: "creator",
  },
  {
    id: "cr-babysquidfps",
    handle: "Babysquidfps",
    role: "Creator",
    titleId: "cs2",
    focus: "Counter-Strike 2 highlights",
    channels: ["TikTok", "YouTube Shorts"],
    bio: "Short-form CS2 specialist. Fast cuts, honest comms, and highlight packages cut from ranked and scrim footage rather than staged lobbies.",
    accent: "#e4553d",
    kind: "creator",
  },
  {
    id: "cr-mellowflare",
    handle: "Mellowflare",
    role: "Creator",
    focus: "Variety and community",
    channels: ["Facebook", "TikTok"],
    bio: "Variety streamer and community host — the roster's bridge to the casual side of the scene, and a regular on watch-party duty.",
    accent: "#f2d23c",
    kind: "creator",
  },
  {
    id: "cr-r0biceps",
    handle: "R0biceps",
    role: "Creator",
    focus: "Competitive and variety",
    channels: ["TikTok", "Facebook", "YouTube Shorts"],
    bio: "Competitive player turned creator. Plays the ladder seriously, makes content about why it is hard, and does both in the same week.",
    accent: "#37c98a",
    kind: "creator",
  },
  {
    id: "cr-shycodelix",
    handle: "Shycodelix",
    role: "Founder & Creative Director",
    focus: "Studio direction and production",
    channels: ["Instagram", "Threads"],
    bio: "Founded the studio desk and still runs it: brand systems, broadcast packages and the editorial direction behind this site.",
    accent: "#4f9ad6",
    kind: "leadership",
  },
];

export const processSteps: ProcessStep[] = [
  {
    id: "pr-scope",
    name: "Scope",
    detail:
      "One call, one written brief. We say what the deliverable is, what it costs to make, and what we cannot do in the time available.",
  },
  {
    id: "pr-format",
    name: "Format",
    detail:
      "Competition format, campaign structure or editorial plan — decided before anything is designed, because a good format survives a bad week.",
  },
  {
    id: "pr-produce",
    name: "Production",
    detail:
      "Crew, gallery, edit and publishing on one schedule. You get a rundown, not a status meeting.",
  },
  {
    id: "pr-publish",
    name: "Publish & review",
    detail:
      "Delivered on the platform it was made for, then reviewed against the numbers that were agreed at scope.",
  },
];

export const inquiryRoutes: InquiryRoute[] = [
  {
    id: "in-partnership",
    name: "Partnerships & brand work",
    detail:
      "Campaigns, sponsorships, activations and anything that puts a brand in front of the scene without embarrassing either of them.",
    email: "avanteesports@gmail.com",
  },
  {
    id: "in-production",
    name: "Production & events",
    detail:
      "Tournament operations, broadcast production and venue builds — for leagues, publishers, schools and teams.",
    email: "avanteesports@gmail.com",
  },
  {
    id: "in-roster",
    name: "Roster & talent inquiries",
    detail:
      "Representation, tryouts and creator onboarding. Send a channel link, a role and what you are looking for next.",
    email: "avanteesports@gmail.com",
  },
];
