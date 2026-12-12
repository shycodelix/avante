export declare const PAID_RESERVE_USD: number;
export declare const STAGE_EFFORT: Readonly<Record<string, string>>;

export type ScoreLane = "local-free" | "paid" | "queued-offline";

export interface Resolution {
  lane: ScoreLane;
  model: string;
  effort: string;
  reason: string;
  previousLane?: ScoreLane | null;
}

export interface RouterRequest {
  stage?: string;
  effort?: string;
  qaFailures?: number;
  online?: boolean;
  paid?: { model: string; balanceUsd: number } | null;
  localModel?: string;
}

export declare function resolveModel(request?: RouterRequest): Resolution;
export declare function onCreditError(
  request: RouterRequest | undefined,
  resolution?: Resolution,
): Resolution;

export declare function scoreMoment<T extends object>(
  window: T,
  options?: {
    scoreWindow: (window: T) => object;
    routerRequest?: RouterRequest;
    record?: boolean;
  },
): T & { model?: Resolution };
