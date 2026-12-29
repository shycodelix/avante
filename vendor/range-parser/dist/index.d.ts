/*!
 * range-parser
 * Copyright(c) 2012-2014 TJ Holowaychuk
 * Copyright(c) 2015-2016 Douglas Christopher Wilson
 * MIT Licensed
 */
/**
 * Range object contains normalized start and end positions.
 */
export interface Range {
    start: number;
    end: number;
}
/**
 * Result object contains a status code, type, and array of Range objects.
 */
export interface Result {
    code: number;
    type: string;
    ranges: readonly Range[];
}
/**
 * Format normalized ranges as a "Range" header value.
 */
export declare function format(obj: Pick<Result, "type" | "ranges">): string;
/**
 * Parse "Range" header `str` relative to the given file `size`.
 */
export declare function parse(size: number, str: string): Result;
export interface RangeWithIndex extends Range {
    index: number;
}
/**
 * Combine overlapping & adjacent ranges.
 */
export declare function combineRanges(ranges: readonly Range[]): readonly RangeWithIndex[];
