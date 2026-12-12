export interface SponsorSlot {
  readonly enabled: boolean;
  readonly cpmCents: number;
  readonly cpcCents: number;
  readonly label: string;
}

/** The sponsor slot's configuration. Off by default; Andrew supplies the slot. */
export declare const SPONSOR_SLOT: SponsorSlot;

export interface AdsRow {
  day: string;
  impressions: number;
  clicks: number;
  spendCents: number;
  lane: string;
}

export interface AdsLedger {
  readonly rows: AdsRow[];
  balance(): number;
  earned(): number;
  report(input: { day?: string; impressions?: number; clicks?: number }): AdsRow;
  charge(lane: string, cents: number, options?: { day?: string }): { ok: boolean; balance: number; charged?: number; reason?: string };
}

export declare function sponsorCents(input?: { impressions?: number; clicks?: number; cpmCents?: number; cpcCents?: number }): number;
export declare function createAdsLedger(options?: { slot?: SponsorSlot; rows?: Partial<AdsRow>[] }): AdsLedger;
export declare function paidUnlock(ledger: AdsLedger | null): { allowed: boolean; balance: number };
export declare function balanceLine(ledger: AdsLedger | null): string;
