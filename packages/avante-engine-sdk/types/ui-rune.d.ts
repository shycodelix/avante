/* Rune-shaped primitives: springs, tokens, a focus stack. See docs/RUNE.md. */

export interface SpringSpec {
  stiffness: number;
  damping: number;
  mass: number;
}

export declare const SPRINGS: Readonly<{
  SNAPPY: Readonly<SpringSpec>;
  SMOOTH: Readonly<SpringSpec>;
  GENTLE: Readonly<SpringSpec>;
}>;

export declare const TOKENS: Readonly<{
  bg: string;
  panel: string;
  raised: string;
  text: string;
  muted: string;
  accent: string;
  warning: string;
  controlOff: string;
  radii: Readonly<{ control: number; panel: number; pill: number }>;
  space: readonly number[];
  type: Readonly<{ title: number; body: number; caption: number }>;
}>;

export interface Colorway {
  readonly id: string;
  readonly label: string;
  /** Dark-ground channels: structural, counter-shape, third. */
  readonly accent: readonly [string, string, string];
  /** The same three, darkened to clear 4.5:1 on a light surface. */
  readonly paper: readonly [string, string, string];
}

export declare const COLORWAYS: Readonly<Record<string, Colorway>>;

export declare const DEFAULT_COLORWAY: "core";

/** The capsule ids in switcher order. */
export declare const COLORWAY_IDS: readonly string[];

/** Unknown or missing ids resolve to the default capsule. */
export declare function resolveColorway(id: string | null | undefined): Colorway;

export interface SpringState {
  value: number;
  velocity: number;
}

export declare function springStep(
  state: SpringState,
  target: number,
  spec: Partial<SpringSpec>,
  dt: number,
): SpringState;

export interface Spring {
  readonly value: number;
  readonly velocity: number;
  readonly target: number;
  readonly settled: boolean;
  /** Jump with no motion. Returns the new value. */
  snap(value: number): number;
  /** Retarget and keep the velocity. Returns the new target. */
  set(value: number): number;
  /** Advance by `dt` seconds. Returns the new value. */
  step(dt: number): number;
}

export declare function createSpring(
  options?: Partial<SpringSpec> & {
    value?: number;
    preset?: keyof typeof SPRINGS;
    settle?: number;
    velocityEpsilon?: number;
  },
): Spring;

export declare function springFor(
  motion: "full" | "reduced",
  preset?: keyof typeof SPRINGS,
): Pick<Spring, "value" | "settled" | "set" | "step">;

export interface FocusLayer {
  /** The element to focus when this layer opens. */
  focus?: { focus(): void } | null;
  [key: string]: unknown;
}

export interface FocusEventLike {
  key?: string;
  defaultPrevented?: boolean;
}

export interface FocusStack {
  readonly depth: number;
  readonly top: string | null;
  push(id: string, layer?: FocusLayer): string;
  /** Close a named layer, or the topmost one. Returns the id closed, or false. */
  pop(id?: string): string | false;
  /** Escape pops the top layer and reports whether it consumed the key. */
  handle(event: FocusEventLike | null): boolean;
  clear(): void;
}

export declare function createFocusStack(options?: {
  scope?: { activeElement?: unknown; focus?: () => void } | null;
  onChange?: (state: { depth: number; top: string | null }) => void;
}): FocusStack;

export declare function resolveMotion(prefersReduced: boolean): "reduced" | "full";
