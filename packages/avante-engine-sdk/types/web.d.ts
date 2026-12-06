/* Web-development entry point: selectors, dirty regions, idle work, write budget. */

export interface StoreLike {
  subscribe(listener: (state: unknown, changed?: string[]) => void): () => void;
  snapshot?(): unknown;
}

export interface Selector<T> {
  readonly value: T;
  subscribe(listener: (value: T) => void): () => void;
  refresh(): T;
}

export declare function isServer(scope?: unknown): boolean;

export declare function createSelector<T>(
  store: StoreLike,
  select: (state: unknown) => T,
  options?: {
    equal?: (a: T, b: T) => boolean;
    /** Keys this selector reads; a change to none of them skips the evaluation. */
    keys?: string[];
  },
): Selector<T>;

export interface DirtyRegions {
  readonly size: number;
  mark(region: string | number): number;
  has(region: string | number): boolean;
  /** Everything marked so far, in mark order, cleared. */
  drain(): (string | number)[];
  clear(): void;
}

export declare function createDirtyRegions(): DirtyRegions;

export declare function onIdle(
  callback: (deadline: { timeRemaining(): number; didTimeout: boolean }) => void,
  options?: { scope?: unknown; timeout?: number },
): () => void;

export interface WriteBudget {
  /** Whether a write may go out now; consumes the budget when it may. */
  take(): boolean;
  readonly used: number;
}

export declare function createWriteBudget(options?: {
  perFrame?: number;
  gapMs?: number;
  now?: () => number;
}): WriteBudget;
