export interface ImageLane {
  id: string;
  label: string;
  licence: string;
  local: boolean;
  paid: false;
  requires: string;
}

export interface ImagePixels {
  width: number;
  height: number;
  data: Uint8Array;
  prompt?: string;
  seed?: number;
  lane?: string;
  scene?: string;
}

export interface ImageOp {
  op: "flip-h" | "flip-v" | "rotate" | "invert" | "grayscale" | "posterize" | "crop" | "tint" | "brightness";
  turns?: number;
  levels?: number;
  delta?: number;
  color?: string;
  amount?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export declare const IMAGE_LANES: readonly ImageLane[];
export declare const DEFAULT_IMAGE_SIZE: number;
export declare const MIN_IMAGE_DIMENSION: number;
export declare const MAX_IMAGE_DIMENSION: number;
export declare const MAX_IMAGE_PIXELS: number;
export declare const ENGINE_LANE: string;
export declare const LOCAL_LANE_ID: string;
export declare const IMAGE_OPS: readonly string[];

export declare function laneById(id: string): ImageLane | null;
export declare function assertFreeLane(id?: string): ImageLane;
export declare function hash32(text?: string): number;
export declare function parseImageSize(input?: unknown, fallback?: number): { width: number; height: number };
export declare function generatePixels(options?: { prompt?: string; width?: number; height?: number; seed?: number }): ImagePixels;
export declare function crc32(bytes: Uint8Array, start?: number, end?: number): number;
export declare function adler32(bytes: Uint8Array): number;
export declare function zlibStore(data: Uint8Array): Uint8Array;
export declare function encodePng(image: { width: number; height: number; data: Uint8Array }): Uint8Array;
export declare function inflateDeflate(bytes: Uint8Array, offset?: number): Uint8Array;
export declare function inflateZlib(bytes: Uint8Array): Uint8Array;
export declare function decodePng(input: Uint8Array | ArrayBuffer): { width: number; height: number; channels: number; data: Uint8Array };
export declare function applyImageOps(image: ImagePixels, ops?: ImageOp[]): ImagePixels;
export declare function localBaseUrl(url: string): string;
export declare function probeLocalLane(options?: { url?: string; fetchImpl?: typeof fetch; timeoutMs?: number }): Promise<{ id: string; url: string; up: boolean; models?: string[]; reason?: string }>;
export declare function base64ToBytes(text: string): Uint8Array;
export declare function bytesToBase64(bytes: Uint8Array): string;
export declare function generateLocalImage(options?: { url?: string; prompt?: string; width?: number; height?: number; model?: string; fetchImpl?: typeof fetch; timeoutMs?: number }): Promise<{ bytes: Uint8Array; width: number; height: number; lane: string; model: string }>;
export declare function parseImageOps(tokens?: string[]): ImageOp[];
export declare function imageCommand(input: string, options?: { generate?: Function; edit?: Function; list?: Function }): Promise<{ reply: string; image: unknown }>;
export declare function describeImageLanes(local?: { up?: boolean; url?: string; models?: string[]; reason?: string } | null): string;
