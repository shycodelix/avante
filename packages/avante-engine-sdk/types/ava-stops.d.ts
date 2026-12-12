export interface Stop {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly patterns: readonly RegExp[];
}

export interface StopHit {
  id: string;
  label: string;
  match: string;
}

export interface Refusal {
  refused: boolean;
  stop: string | null;
  line: string;
}

/** Andrew's four stops — the only refusals Ava may give. */
export declare const STOPS: readonly Stop[];
/** The four stops as one prompt line. */
export declare const STOPS_PROMPT: string;

export declare function stopFor(text: string): StopHit | null;
export declare function isStopped(text: string): boolean;
export declare function refusalFor(text: string): Refusal;
