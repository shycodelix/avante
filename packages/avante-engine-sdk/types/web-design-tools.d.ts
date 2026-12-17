export interface DesignSite {
  id: string;
  link: number;
  site: string;
  url: string;
  status: "vendored" | "idea-only";
  licence: string;
  repo: string;
  commit: string;
  partId: string | null;
  idea: string;
}

export interface WebDesignPart {
  id: string;
  name: string;
  repo: string;
  commit: string;
  folder: string;
  licence: string;
  keyEnvs: readonly string[];
  capabilities: readonly string[];
  summary: string;
}

export interface WebDesignPartStatus {
  id: string;
  loaded: true;
  ready: true;
  keyNeeded: false;
  keyPresent: false;
  line: string;
}

export interface DialConfig {
  id?: string;
  label?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  value: number;
}

export interface NormalizedDial {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  angle: number;
}

export interface AnimatedBackground {
  id: "aurora-orange" | "grid-drift" | "halftone-sweep" | "orange-scan";
  name: string;
  duration: number;
}

export interface IconDefinition {
  id: string;
  name: string;
  body: string;
}

export interface SlidePattern {
  id: "cover" | "split-proof" | "tier-cards" | "timeline" | "next-step";
  name: string;
  slots: readonly string[];
  columns: number;
}

export declare const MOTION_POLICY: string;
export declare const NO_CODE_COMMIT: string;
export declare const DESIGN_SITES: readonly DesignSite[];
export declare const WEB_DESIGN_PART_IDS: readonly string[];
export declare const WEB_DESIGN_PARTS: readonly WebDesignPart[];
export declare const DESIGN_CONTROLS: readonly string[];
export declare const ANIMATED_BACKGROUNDS: readonly AnimatedBackground[];
export declare const ICON_SET: readonly IconDefinition[];
export declare const SLIDE_PATTERNS: readonly SlidePattern[];

export declare function designSite(siteId: string): DesignSite | null;
export declare function designNotes(): Array<{ id: string; site: string; licence: string; idea: string }>;
export declare function designSiteLine(siteId: string): string;
export declare function webDesignPartLine(partId: string): string;
export declare function webDesignPartStatus(): WebDesignPartStatus[];
export declare function webDesignStatusLines(): string[];
export declare function dialAngle(value: number, options?: { min?: number; max?: number }): number;
export declare function dialErrors(config: unknown): string[];
export declare function normalizeDial(config?: Partial<DialConfig>): NormalizedDial;
export declare function dialStep(value: number, config?: Omit<Partial<DialConfig>, "value">, direction?: 1 | -1): number;
export declare function dialFromPointer(input: { x: number; y: number; cx?: number; cy?: number; config?: Omit<Partial<DialConfig>, "value"> }): number;
export declare function textToAscii(text: string, options?: { ramp?: string; invert?: boolean; maxChars?: number }): string;
export declare function asciiStudioHtml(text: string, options?: { ramp?: string; invert?: boolean; maxChars?: number }): string;
export declare function animatedBackgroundCss(id: string, options?: { duration?: number | null }): string;
export declare function animatedBackgroundHtml(id: string): string;
export declare function iconSvg(id: string, options?: { size?: number; title?: string }): string;
export declare function iconGridHtml(options?: { selected?: string }): string;
export declare function slidePatternHtml(patternId: string, content?: { title?: string; kicker?: string; body?: string; meta?: string }): string;
export declare function renderDesktopControlsHtml(options?: { dialConfig?: Partial<DialConfig>; asciiText?: string; background?: string }): string;
