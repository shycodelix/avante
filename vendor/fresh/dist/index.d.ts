/*!
 * fresh
 * Copyright(c) 2012 TJ Holowaychuk
 * Copyright(c) 2016-2017 Douglas Christopher Wilson
 * MIT Licensed
 */
export type HeaderValue = string | readonly string[] | number | null | undefined;
/** Lowercase request headers read by {@link fresh} when checking for a 304. */
export interface FreshHeaders {
    /**
     * An HTTP-date. The response is fresh if Last-Modified is at or before this
     * date. If-None-Match takes precedence.
     */
    "if-modified-since"?: HeaderValue;
    /**
     * An ETag list or `*`. The response is fresh if an ETag matches using weak
     * comparison, or if `*` matches the selected representation.
     */
    "if-none-match"?: HeaderValue;
}
/** Lowercase request headers read by {@link preconditionFailed} when checking for a 412. */
export interface PreconditionHeaders {
    /**
     * An ETag list or `*`. The precondition passes if an ETag matches using strong
     * comparison, or if `*` matches the selected representation. This header takes
     * precedence over If-Unmodified-Since.
     */
    "if-match"?: HeaderValue;
    /**
     * An HTTP-date. The precondition fails if Last-Modified is later than this
     * date. If-Match takes precedence.
     */
    "if-unmodified-since"?: HeaderValue;
}
/** Lowercase request headers read by {@link allowsRange} when evaluating If-Range. */
export interface RangeHeaders {
    /**
     * A single strong ETag or HTTP-date. An exact match lets the caller continue
     * processing Range. Date matching requires `lastModifiedIsStrong`.
     */
    "if-range"?: HeaderValue;
}
/**
 * A lowercase-keyed request header map, such as Node.js `req.headers` or
 * `req.headersDistinct`. Each helper reads only the fields it needs.
 */
export type Headers = Readonly<Record<string, HeaderValue>>;
/** A response that provides validators through a header getter. */
export interface Response {
    /** Read `etag` or `last-modified` by its lowercase name as needed. */
    getHeader(name: string): HeaderValue;
}
/**
 * Check freshness of the response using request and response headers.
 */
export declare function fresh(headers: FreshHeaders | Headers, res: Response): boolean;
/**
 * Return true when a GET or HEAD precondition calls for a 412 response.
 */
export declare function preconditionFailed(headers: PreconditionHeaders | Headers, res: Response): boolean;
export interface AllowsRangeOptions {
    /**
     * Allow an exact date match for If-Range. Set this to true only when the
     * representation could not have changed twice in the second indicated by
     * Last-Modified. Otherwise, a date-based If-Range falls back to a full response.
     *
     * @defaultValue false
     * @see https://www.rfc-editor.org/rfc/rfc9110.html#section-8.8.2.2
     */
    lastModifiedIsStrong?: boolean;
}
/**
 * Return true when If-Range is absent or matches the selected representation.
 */
export declare function allowsRange(headers: RangeHeaders | Headers, res: Response, options?: AllowsRangeOptions): boolean;
