export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

export interface PopLine {
  start: number;
  end: number;
  text: string;
  words: TimedWord[];
}

export declare const SAFE_AREA_916: Readonly<{ top: number; bottom: number; left: number; right: number }>;

export declare function popLines(words: TimedWord[], maxWords?: number, options?: { width?: number | null; fontSize?: number | null }): PopLine[];
export declare function activeWordIndex(line: PopLine, time: number): number;
export declare function safeAreaCharBudget(width: number, fontSize: number): number;
export declare function fitFontSize(text: string, width: number, fontSize: number): number;
export declare function fitsSafeArea(text: string, width: number, fontSize: number): boolean;
export declare function frameContrastRatio(a: [number, number, number], b: [number, number, number]): number;
export declare function captionContrast(frameRgb: [number, number, number]): number;
