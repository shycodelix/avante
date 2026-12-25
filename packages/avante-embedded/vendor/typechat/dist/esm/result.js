/**
 * Returns a `Success<T>` object.
 * @param data The value for the `data` property of the result.
 * @returns A `Success<T>` object.
 */
export function success(data) {
    return { success: true, data };
}
/**
 * Returns an `Error` object.
 * @param message The value for the `message` property of the result.
 * @param details Optional unvalidated data, original model response text, and metadata.
 * @returns An `Error` object.
 */
export function error(message, details) {
    const result = { success: false, message };
    if (details) {
        if ("data" in details) {
            result.data = details.data;
        }
        const responseText = details.responseText;
        if (responseText !== undefined) {
            result.responseText = responseText;
        }
        const metadata = details.metadata;
        if (metadata !== undefined) {
            result.metadata = metadata;
        }
    }
    return result;
}
/** Attaches response records and sums only explicitly reported counts without mutating the result. */
export function withResponseMetadata(result, responses) {
    if (!responses.some(response => response.usage !== undefined || response.filtering !== undefined || response.error !== undefined)) {
        return result;
    }
    const metadata = { responses: [...responses] };
    const usage = {};
    const reporting = {};
    for (const key of ["inputTokens", "outputTokens", "totalTokens"]) {
        let total = 0;
        let reported = 0;
        let overflow = false;
        for (const response of responses) {
            const count = response.usage?.[key];
            if (count !== undefined) {
                reported++;
                if (!overflow) {
                    if (count > Number.MAX_SAFE_INTEGER - total) {
                        overflow = true;
                    }
                    else {
                        total += count;
                    }
                }
            }
        }
        if (reported) {
            if (overflow) {
                reporting[key] = "overflow";
            }
            else {
                usage[key] = total;
                reporting[key] = reported === responses.length ? "complete" : "partial";
            }
        }
    }
    if (Object.keys(usage).length) {
        metadata.usage = usage;
    }
    if (Object.keys(reporting).length) {
        metadata.usageReporting = reporting;
    }
    if (result.success) {
        return { ...result, success: true, data: result.data, metadata };
    }
    return {
        ...result,
        success: false,
        message: result.message,
        ...("data" in result ? { data: result.data } : {}),
        ...(result.responseText !== undefined ? { responseText: result.responseText } : {}),
        metadata
    };
}
/**
 * Obtains the value associated with a successful `Result<T>` or throws an exception if
 * the result is an error.
 * @param result The `Result<T>` from which to obtain the `data` property.
 * @returns The value of the `data` property.
 */
export function getData(result) {
    if (result.success) {
        return result.data;
    }
    throw new Error(result.message);
}
