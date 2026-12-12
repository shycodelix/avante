export interface Lane {
  id: string;
  index: number;
  price_in?: number;
  price_out?: number;
  tier: "free" | "thirsty" | "paid";
  roles: string[];
  enabled: boolean;
  never_for?: string[];
  [key: string]: unknown;
}

export interface Policy {
  models: Lane[];
  modes?: { id: string; label: string }[];
  efforts?: { id: string }[];
}

/** The free-first order every pick walks: free, then cheap open-weight, then paid. */
export declare const LANE_RANK: readonly string[];

export declare function laneValue(lane: Lane): number;
export declare function rankLanes(policy: Policy, options?: { allowPaid?: boolean; role?: string | null }): Lane[];
export declare function nextLane(policy: Policy, currentId: string, options?: { allowPaid?: boolean; role?: string | null }): Lane | null;
export declare function laneReport(lane: Lane | null, options?: { why?: string }): string;
