export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

export interface CaptionLine {
  start: number;
  end: number;
  text: string;
  words: TimedWord[];
}

export declare const SAFE_AREA_916: Readonly<{ top: number; bottom: number; left: number; right: number }>;

export declare function popLines(words: TimedWord[], maxWords?: number): CaptionLine[];
export declare function activeWordIndex(line: CaptionLine, time: number): number;
export declare function fitsSafeArea(text: string, width: number, fontSize: number): boolean;
export declare function contrastRatio(a: [number, number, number], b: [number, number, number]): number;
export declare function captionContrast(frameRgb: [number, number, number]): number;
