export type Signal = Float32Array | number[];

export declare function peaks(samples: Signal, buckets: number): Float32Array;
export declare function rms(samples: Signal): number;
export declare function downmix(interleaved: Signal, channels: number): Float32Array;
export declare function meanAbsDiff(luma: Signal): Float32Array;
export declare function sceneCuts(luma: Signal, threshold?: number): number[];

export interface Segment {
  index: number;
  startFrame: number;
  endFrame: number;
  start: number;
  end: number;
  seconds: number;
}

export declare function timelineSegments(
  luma: Signal,
  options?: { duration?: number; threshold?: number; fps?: number },
): Segment[];

export declare function toTransferable(samples: Signal): ArrayBuffer;
export declare function fromTransferable(buffer: ArrayBuffer | Float32Array): Float32Array;
