export type AspectName = "9:16" | "16:9" | "1:1";

export declare const ASPECTS: Readonly<Record<AspectName, number>>;
export declare const LOUDNESS_TARGETS: Readonly<Record<string, number>>;

export interface SourceSize {
  width: number;
  height: number;
}

export interface CropRectOut {
  x: number;
  y: number;
  width: number;
  height: number;
}

export declare function cropRect(
  source: SourceSize,
  aspect: AspectName | string,
  focus?: { x: number; y: number },
): CropRectOut;

export declare function loudnormFilter(platformOrLufs?: string | number): string;

export interface ExportPlan {
  aspect: string;
  crop: CropRectOut;
  videoFilter: string;
  audioFilter: string;
  codec: string;
  container: string;
  fileName: string;
  subtitleName: string;
}

export declare function planExport(options?: {
  source: SourceSize;
  aspect?: AspectName | string;
  focus?: { x: number; y: number };
  platform?: string;
  index?: number;
  slug?: string;
}): ExportPlan;
