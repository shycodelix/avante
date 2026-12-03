import type { TitleId } from "@/lib/types";

/**
 * What each title's competition actually measures.
 *
 * Stats are not one table across every game. VALORANT's season is split into
 * four regional leagues whose circuit points decide the seeds; Dota 2's circuit
 * runs on invites, a last-chance qualifier and eliminations; CS2 ranks through
 * Valve's regional standings. This file states those parameters so a stats view
 * can group by them — and says plainly where a figure would have to come from,
 * because a points table is not derivable from match scores.
 *
 * Nothing here is a standing. It is the frame a standing would arrive in.
 */

export interface CircuitParameter {
  label: string;
  detail: string;
}

export interface CircuitStatus {
  label: string;
  meaning: string;
}

export interface CircuitDefinition {
  titleId: TitleId;
  /** The season or circuit name, as the publisher writes it. */
  circuit: string;
  /** Where a points or standings figure would come from. */
  pointsSource: string;
  parameters: CircuitParameter[];
  /** The states a team can be in, for circuits that publish one. */
  statuses?: CircuitStatus[];
}

export const CIRCUITS: CircuitDefinition[] = [
  {
    titleId: "valorant",
    circuit: "VCT season",
    pointsSource:
      "Circuit points are published per regional league by the circuit; they are not derived from match scores here.",
    parameters: [
      {
        label: "Pacific",
        detail: "Asia-Pacific league — the region Avante's division plays in.",
      },
      { label: "EMEA", detail: "Europe, Middle East and Africa league." },
      { label: "China", detail: "China league." },
      { label: "Americas", detail: "North and South America league." },
    ],
  },
  {
    titleId: "dota-2",
    circuit: "Dota 2 pro circuit",
    pointsSource:
      "Circuit points and invite states come from the circuit's own standings; match results alone do not decide them.",
    parameters: [
      { label: "Regional qualifiers", detail: "Places decided per region." },
      { label: "Last chance", detail: "A final qualifier for the remaining places." },
    ],
    statuses: [
      {
        label: "Direct invite",
        meaning: "Qualified on circuit points, or a berth is clinched.",
      },
      {
        label: "Last chance / contention",
        meaning: "Still able to qualify through the last-chance qualifier.",
      },
      { label: "Eliminated", meaning: "Cannot qualify on the current standings." },
    ],
  },
  {
    titleId: "cs2",
    circuit: "CS2 tier-one calendar",
    pointsSource:
      "Ranking and invite slots follow Valve's regional standings, which this site reads from a provider when one is configured.",
    parameters: [
      { label: "Valve Regional Standings", detail: "The ranking invites are drawn from." },
      { label: "Invite slots", detail: "Event places awarded by ranking and qualifier." },
    ],
  },
  {
    titleId: "league-of-legends",
    circuit: "Regional leagues",
    pointsSource:
      "Each league publishes its own standings and championship points; they are not comparable across regions.",
    parameters: [
      { label: "LCP", detail: "Asia-Pacific league." },
      { label: "LEC", detail: "Europe." },
      { label: "LPL", detail: "China." },
      { label: "LCS", detail: "North America." },
    ],
  },
  {
    titleId: "mobile-legends",
    circuit: "MPL regional seasons",
    pointsSource:
      "MPL seasons publish their own standings per country; a season table is not comparable across them.",
    parameters: [
      { label: "MPL PH", detail: "Philippine season." },
      { label: "MPL ID", detail: "Indonesian season." },
      { label: "MPL MY / SG", detail: "Malaysian and Singaporean season." },
    ],
  },
];

export const circuitByTitle: Map<TitleId, CircuitDefinition> = new Map(
  CIRCUITS.map((circuit) => [circuit.titleId, circuit]),
);

export function circuitFor(titleId: TitleId): CircuitDefinition | undefined {
  return circuitByTitle.get(titleId);
}
