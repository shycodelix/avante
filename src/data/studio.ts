import type { Capability } from "@/lib/types";

/**
 * What the studio actually offers. These are service descriptions, not case
 * studies: the fabricated project tiles, metrics and talent roster are gone until
 * real work is published.
 */
export const capabilities: Capability[] = [
  {
    id: "broadcast",
    name: "Broadcast & live production",
    summary:
      "We run shows end to end: gallery, replay, observer, graphics and the run-of-show that keeps a four-hour broadcast on time.",
    items: ["Show design", "Observer & replay", "Gallery crewing", "Venue technical"],
  },
  {
    id: "brand",
    name: "Brand & identity systems",
    summary:
      "Marks, type, colour and the rules that hold them together across a season, a jersey and a 16:9 lower third.",
    items: ["Naming & marks", "Type systems", "Guidelines", "Kit & merchandise"],
  },
  {
    id: "motion",
    name: "Motion & graphics packages",
    summary:
      "Scoreboards, brackets, transitions and show opens built in code first, so what we preview is what goes to air.",
    items: ["Show opens", "Overlay systems", "3D & simulation", "Tooling for operators"],
  },
  {
    id: "film",
    name: "Film & photography",
    summary:
      "Documentary, announcement films and editorial photography with a small crew and available light wherever possible.",
    items: ["Direction", "Documentary", "Studio photography", "Post & grade"],
  },
  {
    id: "ops",
    name: "Tournament operations",
    summary:
      "The unglamorous half: scheduling, brackets, broadcast coordination and the on-site crew that makes a LAN run.",
    items: ["Competition format", "Brackets & seeding", "Player services", "Vendor management"],
  },
];
