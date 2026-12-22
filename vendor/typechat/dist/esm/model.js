import { success, error, withResponseMetadata } from "./result.js";
/**
 * Creates a language model encapsulation of an OpenAI or Azure OpenAI REST API endpoint
 * chosen by environment variables.
 *
 * If an `OPENAI_API_KEY` environment variable exists, the `createOpenAILanguageModel` function
 * is used to create the instance. The `OPENAI_ENDPOINT` and `OPENAI_MODEL` environment variables
 * must also be defined or an exception will be thrown.
 * To use the OpenAI Responses API, set `OPENAI_ENDPOINT` to a URL whose path ends with `/responses`
 * (e.g. `https://api.openai.com/v1/responses`); otherwise the Chat Completions API is used.
 *
 * If an `AZURE_OPENAI_API_KEY` environment variable exists, the `createAzureOpenAILanguageModel` function
 * is used to create the instance. The `AZURE_OPENAI_ENDPOINT` environment variable must also be defined
 * or an exception will be thrown.
 *
 * If none of these key variables are defined, an exception is thrown.
 * @returns An instance of `TypeChatLanguageModel`.
 */
export function createLanguageModel(env, options) {
    const proxy = proxySettingsFromEnv(env);
    const modelOptions = { ...options, ...(proxy ? { proxy } : {}) };
    if (env.OPENAI_API_KEY) {
        const apiKey = env.OPENAI_API_KEY ?? missingEnvironmentVariable("OPENAI_API_KEY");
        const model = env.OPENAI_MODEL ?? missingEnvironmentVariable("OPENAI_MODEL");
        const org = env.OPENAI_ORGANIZATION ?? "";
        const endPoint = env.OPENAI_ENDPOINT ?? "https://api.openai.com/v1/chat/completions";
        return createOpenAILanguageModel(apiKey, model, endPoint, org, modelOptions);
    }
    if (env.AZURE_OPENAI_API_KEY) {
        const apiKey = env.AZURE_OPENAI_API_KEY ?? missingEnvironmentVariable("AZURE_OPENAI_API_KEY");
        const endPoint = env.AZURE_OPENAI_ENDPOINT ?? missingEnvironmentVariable("AZURE_OPENAI_ENDPOINT");
        return createAzureOpenAILanguageModel(apiKey, endPoint, modelOptions);
    }
    missingEnvironmentVariable("OPENAI_API_KEY or AZURE_OPENAI_API_KEY");
}
/**
 * Creates a language model encapsulation of an OpenAI REST API endpoint.
 *
 * When `endPoint` (or `options.useResponsesApi`) indicates the Responses API the function routes through
 * the `/v1/responses` request/response format; otherwise the Chat Completions format is used.
 * The Responses API is auto-detected when the endpoint URL path ends with `/responses`
 * (e.g. `https://api.openai.com/v1/responses`).
 * @param apiKey The OpenAI API key, or `undefined` when using `options.tokenProvider`.
 * @param model The model name (e.g. `"gpt-4o"`).
 * @param endPoint The URL of the OpenAI REST API endpoint. Defaults to
 *   `"https://api.openai.com/v1/chat/completions"`. Supply a `/responses` URL to use the
 *   Responses API instead.
 * @param org The OpenAI organization id.
 * @param options Optional settings such as a proxy URL or the API variant to use.
 *   See {@link LanguageModelOptions}.
 * @returns An instance of `TypeChatLanguageModel`.
 */
export function createOpenAILanguageModel(apiKey, model, endPoint = "https://api.openai.com/v1/chat/completions", org = "", options) {
    const tokenProvider = options?.tokenProvider;
    validateAuthentication(apiKey, tokenProvider);
    if (apiKey === undefined) {
        return createFetchLanguageModel(endPoint, { "OpenAI-Organization": org }, { model }, resolveProxySettings(options), options?.useResponsesApi ?? isResponsesApiUrl(endPoint), tokenProvider, options?.temperature);
    }
    const headers = {
        "Authorization": `Bearer ${apiKey}`,
        "OpenAI-Organization": org
    };
    const proxy = resolveProxySettings(options);
    return createFetchLanguageModel(endPoint, headers, { model }, proxy, options?.useResponsesApi ?? isResponsesApiUrl(endPoint), undefined, options?.temperature);
}
/**
 * Creates a language model encapsulation of an Azure OpenAI REST API endpoint.
 * @param endPoint The URL of the OpenAI REST API endpoint. The URL must be in the format
 *   "https://{your-resource-name}.openai.azure.com/openai/deployments/{your-deployment-name}/chat/completions?api-version={API-version}".
 *   Example deployment names are "gpt-35-turbo" and "gpt-4". An example API versions is "2023-05-15".
 * @param apiKey The Azure OpenAI API key, or `undefined` when using `options.tokenProvider`.
 * @param options Optional settings such as a proxy URL. See {@link LanguageModelOptions}.
 * @returns An instance of `TypeChatLanguageModel`.
 */
export function createAzureOpenAILanguageModel(apiKey, endPoint, options) {
    const tokenProvider = options?.tokenProvider;
    validateAuthentication(apiKey, tokenProvider);
    if (apiKey === undefined) {
        return createFetchLanguageModel(endPoint, {}, {}, resolveProxySettings(options), false, tokenProvider, options?.temperature);
    }
    const headers = {
        // Needed when using managed identity
        "Authorization": `Bearer ${apiKey}`,
        // Needed when using regular API key
        "api-key": apiKey
    };
    return createFetchLanguageModel(endPoint, headers, {}, resolveProxySettings(options), false, undefined, options?.temperature);
}
export function createOpenAILanguageModelFromClient(client, model, options) {
    if (!model.trim()) {
        throw new Error("The client model or deployment name must not be empty.");
    }
    const responsesApi = options?.useResponsesApi ?? false;
    const temperatureOptions = getTemperatureOptions(options?.temperature);
    const finish = (json) => {
        const metadata = responseMetadata(json, responsesApi);
        return withResponseMetadata(completionResult(json, responsesApi, metadata), [metadata]);
    };
    if (responsesApi) {
        if (!("responses" in client)) {
            throw new Error("Responses mode requires a client with responses.create.");
        }
        return {
            async complete(prompt) {
                const messages = normalizeMessages(prompt);
                if (!messages.success)
                    return messages;
                const input = typeof prompt === "string" ? prompt : responsesMessages(messages.data);
                return finish(await client.responses.create({ model, input, ...temperatureOptions, stream: false }));
            }
        };
    }
    if (!("chat" in client)) {
        throw new Error("Chat Completions mode requires a client with chat.completions.create.");
    }
    return {
        async complete(prompt) {
            const messages = normalizeMessages(prompt);
            if (!messages.success)
                return messages;
            return finish(await client.chat.completions.create({
                model, messages: messages.data, ...temperatureOptions, n: 1, stream: false
            }));
        }
    };
}
function getTemperatureOptions(temperature = 0) {
    if (temperature === null) {
        return {};
    }
    if (!Number.isFinite(temperature)) {
        throw new TypeError("Temperature must be a finite number or null.");
    }
    return { temperature };
}
function validateAuthentication(apiKey, provider) {
    if (provider !== undefined && typeof provider !== "function") {
        throw new TypeError("Token provider must be a function.");
    }
    if (apiKey !== undefined && provider !== undefined) {
        throw new Error("Specify either an API key or a token provider, not both.");
    }
    if (apiKey === undefined && provider === undefined) {
        throw new Error("Specify an API key or a token provider.");
    }
}
function responsesMessages(messages) {
    return messages.map(({ role, content }) => ({
        role,
        content: typeof content === "string" ? content :
            content.map((part) => part.type === "text" ?
                { type: role === "assistant" ? "output_text" : "input_text", text: part.text } :
                { type: "input_image", image_url: part.image_url.url, detail: part.image_url.detail ?? "auto" })
    }));
}
function normalizeMessages(prompt) {
    const sections = typeof prompt === "string" ? [{ role: "user", content: prompt }] : prompt;
    if (!Array.isArray(sections)) {
        return error("Prompt must be a string or an array of prompt sections.");
    }
    const messages = [];
    for (const section of sections) {
        const fields = record(section);
        if (!fields) {
            return error("Prompt section must be an object with a role and content.");
        }
        const { role, content } = fields;
        if (role !== "user" && role !== "system" && role !== "assistant") {
            return error("Unsupported prompt role.");
        }
        if (typeof content === "string") {
            messages.push({ role, content });
            continue;
        }
        if (!Array.isArray(content)) {
            return error("Prompt content must be a string or an array of text/image parts.");
        }
        const parts = [];
        for (const part of content) {
            if (typeof part === "string") {
                parts.push({ type: "text", text: part });
                continue;
            }
            const value = record(part);
            if (value?.type === "text" && typeof value.text === "string") {
                parts.push({ type: "text", text: value.text });
                continue;
            }
            const image = record(value?.image_url);
            const detail = image?.detail;
            if (value?.type !== "image_url" || typeof image?.url !== "string" ||
                detail !== undefined && detail !== "auto" && detail !== "low" && detail !== "high") {
                return error("Unsupported or malformed text/image prompt part.");
            }
            parts.push({ type: "image_url", image_url: { url: image.url, ...(detail !== undefined ? { detail } : {}) } });
        }
        if (role === "user") {
            messages.push({ role, content: parts });
        }
        else {
            const textParts = [];
            for (const part of parts) {
                if (part.type !== "text") {
                    return error("Image prompt parts are supported only in user messages.");
                }
                textParts.push(part);
            }
            messages.push({ role, content: textParts });
        }
    }
    return success(messages);
}
/**
 * Default per-request timeout applied when a model does not set {@link TypeChatLanguageModel.timeoutMs}.
 * Ten minutes matches common LLM client defaults, allowing slow completions while still preventing a
 * request from hanging indefinitely.
 */
const defaultTimeoutMs = 600000;
/**
 * Default maximum response body size (100 MB) applied when a model does not set
 * {@link TypeChatLanguageModel.maxResponseBytes}. Generous enough for any legitimate completion while
 * still preventing an endpoint from exhausting memory with an unbounded response.
 */
const defaultMaxResponseBytes = 100 * 1024 * 1024;
/**
 * Common OpenAI REST API endpoint encapsulation using the fetch API.
 */
function createFetchLanguageModel(url, headers, defaultParams, proxy, responsesApi = false, tokenProvider, temperature = 0) {
    const temperatureOptions = getTemperatureOptions(temperature);
    let dispatcherPromise;
    const model = {
        complete
    };
    return model;
    async function complete(prompt) {
        const responses = [];
        const finish = (result) => withResponseMetadata(result, responses);
        const messages = normalizeMessages(prompt);
        if (!messages.success)
            return finish(messages);
        const payload = responsesApi ?
            { input: typeof prompt === "string" ? prompt : responsesMessages(messages.data) } :
            { messages: messages.data, n: 1 };
        dispatcherPromise ??= resolveProxyDispatcher(proxy);
        let dispatcher;
        try {
            dispatcher = await dispatcherPromise;
        }
        catch (e) {
            return finish(error(`REST API fetch error: ${getErrorMessage(e)}`));
        }
        let retryCount = 0;
        const retryMaxAttempts = model.retryMaxAttempts ?? 3;
        const retryPauseMs = model.retryPauseMs ?? 1000;
        const timeoutMs = model.timeoutMs ?? defaultTimeoutMs;
        const maxResponseBytes = model.maxResponseBytes ?? defaultMaxResponseBytes;
        while (true) {
            const options = {
                method: "POST",
                body: JSON.stringify({ ...defaultParams, ...payload, ...temperatureOptions }),
                headers: {
                    "content-type": "application/json",
                    ...headers
                }
            };
            if (dispatcher) {
                options.dispatcher = dispatcher;
            }
            let response;
            try {
                if (tokenProvider) {
                    const token = await tokenProvider();
                    if (typeof token !== "string" || !token || /[^\x21-\x7e]/.test(token)) {
                        return finish(error("Token provider must return a nonempty, header-safe bearer-token string."));
                    }
                    options.headers = { ...headers, "content-type": "application/json", "Authorization": `Bearer ${token}` };
                }
                response = await fetchWithTimeout(url, options, timeoutMs);
            }
            catch (e) {
                if (retryCount >= retryMaxAttempts) {
                    return finish(error(`REST API fetch error: ${getErrorMessage(e)}`));
                }
                await sleep(retryPauseMs);
                retryCount++;
                continue;
            }
            const parsed = await readModelResponse(response, maxResponseBytes, responsesApi, responses);
            if (!parsed.success && response.ok) {
                return finish(parsed);
            }
            const json = parsed.success ? parsed.data : undefined;
            if (response.ok) {
                return finish(completionResult(json, responsesApi, responses[responses.length - 1]));
            }
            if (!isTransientHttpError(response.status) || retryCount >= retryMaxAttempts) {
                return finish(error(`REST API error ${response.status}: ${response.statusText}`));
            }
            await sleep(getRetryDelayMs(response, retryPauseMs, retryPauseMs * retryMaxAttempts));
            retryCount++;
        }
    }
}
function completionResult(json, responsesApi, metadata) {
    let content;
    if (responsesApi) {
        const output = record(json)?.output;
        const message = Array.isArray(output) ? record(output.find(o => record(o)?.type === "message")) : undefined;
        const parts = message?.content;
        content = Array.isArray(parts) ? record(parts.find(c => record(c)?.type === "output_text"))?.text : undefined;
    }
    else {
        const choices = record(json)?.choices;
        const choice = record(Array.isArray(choices) ? choices[0] : undefined);
        content = record(choice?.message)?.content;
    }
    if (metadata.filtering?.blocked) {
        return error("REST API response was filtered or refused.", typeof content === "string" ? { responseText: content } : undefined);
    }
    if (responsesApi) {
        // Partial output (for example, cut off by max_output_tokens) is not a completed response,
        // so it is reported instead of being parsed and sent for repair.
        const status = record(json)?.status;
        // Any non-null incomplete_details marks the reply as incomplete, even when it is malformed.
        const details = record(json)?.incomplete_details;
        if ((status != null && status !== "completed") || details != null) {
            const detailsReason = record(details)?.reason;
            const reason = typeof detailsReason === "string" ? detailsReason : typeof status === "string" ? status : "unknown";
            const partialText = responsesOutputText(record(json)?.output);
            return error(`REST API response was not completed: ${reason}`, partialText !== undefined ? { responseText: partialText } : undefined);
        }
    }
    return typeof content === "string" ? success(content) : error(`REST API unexpected response format: ${JSON.stringify(json)}`);
}
/** Joins every output_text fragment of every output message, in order, or returns undefined if there is none. */
function responsesOutputText(output) {
    const fragments = [];
    for (const item of Array.isArray(output) ? output : []) {
        const message = record(item);
        if (message?.type !== "message" || !Array.isArray(message.content))
            continue;
        for (const part of message.content) {
            const value = record(part);
            if (value?.type === "output_text" && typeof value.text === "string")
                fragments.push(value.text);
        }
    }
    return fragments.length ? fragments.join("") : undefined;
}
function record(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value) ? value : undefined;
}
function responseMetadata(json, responsesApi) {
    const body = record(json);
    const metadata = {};
    const reported = record(body?.usage);
    const usage = {};
    const sourceKeys = responsesApi ? ["input_tokens", "output_tokens", "total_tokens"] : ["prompt_tokens", "completion_tokens", "total_tokens"];
    for (const [index, key] of ["inputTokens", "outputTokens", "totalTokens"].entries()) {
        const count = reported?.[sourceKeys[index]];
        if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) {
            usage[key] = count;
        }
    }
    if (Object.keys(usage).length) {
        metadata.usage = usage;
    }
    const choices = body?.choices;
    const choice = record(Array.isArray(choices) ? choices[0] : undefined);
    const failure = record(body?.error);
    const inner = record(failure?.innererror);
    const input = body?.prompt_filter_results ?? body?.prompt_annotations ?? inner?.content_filter_result;
    const output = choice?.content_filter_results;
    const filtering = {};
    if (input !== undefined)
        filtering.input = input;
    if (output !== undefined)
        filtering.output = output;
    const filtered = (rule) => record(rule)?.filtered === true;
    const blocked = (details) => Object.values(record(details) ?? {}).some(rule => filtered(rule) || Array.isArray(rule) && rule.some(filtered));
    if (blocked(output) || (Array.isArray(input) ? input.some(item => blocked(record(item)?.content_filter_results)) : blocked(input))) {
        filtering.blocked = true;
    }
    const reason = responsesApi ? record(body?.incomplete_details)?.reason : choice?.finish_reason;
    const code = failure?.code;
    if (reason === "content_filter" || code === "content_filter" || code === "content_policy_violation" || inner?.code === "ResponsibleAIPolicyViolation") {
        filtering.reason = typeof code === "string" ? code : "content_filter";
        filtering.blocked = true;
    }
    const refusals = [];
    const refusal = record(choice?.message)?.refusal;
    if (typeof refusal === "string" && refusal)
        refusals.push(refusal);
    if (responsesApi && Array.isArray(body?.output)) {
        for (const item of body.output) {
            const content = record(item)?.content;
            if (Array.isArray(content)) {
                for (const part of content) {
                    const value = record(part);
                    if (value?.type === "refusal") {
                        filtering.blocked = true;
                        if (typeof value.refusal === "string")
                            refusals.push(value.refusal);
                    }
                }
            }
        }
    }
    if (refusals.length) {
        filtering.refusals = refusals;
        filtering.blocked = true;
    }
    if (Object.keys(filtering).length)
        metadata.filtering = filtering;
    return metadata;
}
async function readModelResponse(response, maxBytes, responsesApi, responses) {
    let json;
    try {
        if (response.ok || response.headers.get("content-type")?.toLowerCase().includes("json")) {
            json = await readResponseJson(response, maxBytes);
        }
    }
    catch (e) {
        responses.push(response.ok ? {} : { error: e instanceof Error ? e.name : "ResponseReadError" });
        return error(`REST API response error: ${getErrorMessage(e)}`);
    }
    responses.push(responseMetadata(json, responsesApi));
    return success(json);
}
/**
 * Returns the number of milliseconds to wait before the next retry attempt.
 * When the response carries a `Retry-After` header (sent by servers on 429 Too Many Requests
 * and 503 Service Unavailable), its value (in seconds) is used as the delay, capped at
 * `maxMs` to avoid waiting longer than the configured total retry budget.
 * For all other transient errors the default pause is returned.
 */
function getRetryDelayMs(response, defaultMs, maxMs) {
    const retryAfter = response.headers.get("retry-after");
    if (retryAfter) {
        const seconds = parseInt(retryAfter, 10);
        if (Number.isFinite(seconds) && seconds >= 0) {
            return Math.min(seconds * 1000, maxMs);
        }
    }
    return defaultMs;
}
/**
 * Returns true of the given HTTP status code represents a transient error.
 */
function isTransientHttpError(code) {
    switch (code) {
        case 429: // TooManyRequests
        case 500: // InternalServerError
        case 502: // BadGateway
        case 503: // ServiceUnavailable
        case 504: // GatewayTimeout
            return true;
    }
    return false;
}
/**
 * Returns true when the given URL targets the OpenAI Responses API.
 * Detection is based on whether the URL path ends with `/responses` (before any query string).
 * This covers both the standard OpenAI endpoint (`https://api.openai.com/v1/responses`) and
 * Azure OpenAI deployments that end with `/responses?api-version=...`.
 */
function isResponsesApiUrl(url) {
    try {
        return new URL(url).pathname.endsWith("/responses");
    }
    catch {
        // Fallback for relative or non-standard URLs
        return url.split("?")[0].endsWith("/responses");
    }
}
/**
 * Performs a `fetch` request that is aborted if it does not complete within `timeoutMs`
 * milliseconds. Because the abort signal stays attached to the returned response, the timeout also
 * bounds the time spent reading the response body. A non-positive `timeoutMs` disables the timeout.
 * Enforcing a timeout prevents a slow or unresponsive endpoint from causing the request to hang
 * indefinitely and exhaust resources.
 */
async function fetchWithTimeout(url, options, timeoutMs) {
    if (timeoutMs > 0) {
        options.signal = AbortSignal.timeout(timeoutMs);
    }
    return fetch(url, options);
}
/**
 * Reads and JSON-parses a response body while enforcing a maximum size in bytes. When the runtime
 * exposes a readable stream body (as Node's `fetch` does) and `maxBytes` is positive, the body is
 * read incrementally and the read is aborted as soon as the accumulated size exceeds `maxBytes`, so
 * an oversized response is never fully buffered in memory. When no stream body is available or the
 * limit is disabled, this falls back to `response.json()`.
 */
async function readResponseJson(response, maxBytes) {
    const body = response.body;
    if (maxBytes > 0 && body && typeof body.getReader === "function") {
        const reader = body.getReader();
        const decoder = new TextDecoder();
        let received = 0;
        let text = "";
        while (true) {
            const result = await reader.read();
            if (result.done) {
                break;
            }
            received += result.value.byteLength;
            if (received > maxBytes) {
                await reader.cancel().catch(() => { });
                throw new Error(`REST API response exceeded the maximum allowed size of ${maxBytes} bytes`);
            }
            text += decoder.decode(result.value, { stream: true });
        }
        text += decoder.decode();
        return JSON.parse(text);
    }
    return response.json();
}
/**
 * Extracts a human-readable message from a value thrown by `fetch` or response processing.
 */
function getErrorMessage(e) {
    return e instanceof Error ? e.message : String(e);
}
/**
 * Sleeps for the given number of milliseconds.
 */
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Collects proxy configuration from the standard proxy environment variables, or returns
 * `undefined` when none are set. `HTTPS_PROXY`/`HTTP_PROXY` select the proxy per request protocol,
 * `ALL_PROXY` is the fallback for both, and `NO_PROXY` lists hosts that bypass the proxy. Both
 * upper- and lower-case names are recognized; matching is applied per request by an
 * `EnvHttpProxyAgent`.
 */
function proxySettingsFromEnv(env) {
    const allProxy = env.ALL_PROXY ?? env.all_proxy;
    const httpsProxy = env.HTTPS_PROXY ?? env.https_proxy ?? allProxy;
    const httpProxy = env.HTTP_PROXY ?? env.http_proxy ?? allProxy;
    if (!httpsProxy && !httpProxy) {
        return undefined;
    }
    return { kind: "env", httpProxy, httpsProxy, noProxy: env.NO_PROXY ?? env.no_proxy };
}
/**
 * Resolves the {@link ProxySettings} for a set of options: an explicit `proxyUrl` becomes a
 * single-URL proxy, while {@link createLanguageModel} passes pre-resolved environment settings.
 */
function resolveProxySettings(options) {
    const internal = options;
    if (internal?.proxy) {
        return internal.proxy;
    }
    if (options?.proxyUrl) {
        return { kind: "url", url: options.proxyUrl };
    }
    return undefined;
}
/**
 * Dynamically imports the optional `undici` package, translating a missing-module error into an
 * actionable message. `undici` also powers Node's built-in `fetch`, so it is the natural choice for
 * proxy dispatching and is imported only when a proxy is actually configured.
 */
async function importUndici() {
    try {
        return await import("undici");
    }
    catch (e) {
        if (e instanceof Error && "code" in e && e.code === "ERR_MODULE_NOT_FOUND" &&
            /Cannot find (?:module|package) ['"]undici['"]/.test(e.message)) {
            throw new Error(`A proxy was configured, but the optional "undici" package is not installed. ` +
                `Run "npm install undici" to enable proxy support.`);
        }
        throw e;
    }
}
/**
 * Lazily constructs an `undici` dispatcher for the given proxy settings, or returns `undefined`
 * when no proxy is configured. Absent settings are a no-op, so an agent is never accidentally
 * constructed from an empty proxy string. Node's `fetch` honors an undici `dispatcher` per request.
 */
async function resolveProxyDispatcher(proxy) {
    if (!proxy) {
        return undefined;
    }
    const { ProxyAgent, EnvHttpProxyAgent } = await importUndici();
    // `undici` bundles its own dispatcher types, which are structurally identical to the
    // `undici-types` copy that Node's global `fetch`/`RequestInit` use but nominally distinct;
    // bridge the two with a cast.
    if (proxy.kind === "url") {
        return new ProxyAgent(proxy.url);
    }
    // Env-driven: EnvHttpProxyAgent applies NO_PROXY and the http/https split per request.
    const envOptions = {
        ...(proxy.httpProxy ? { httpProxy: proxy.httpProxy } : {}),
        ...(proxy.httpsProxy ? { httpsProxy: proxy.httpsProxy } : {}),
        ...(proxy.noProxy ? { noProxy: proxy.noProxy } : {})
    };
    return new EnvHttpProxyAgent(envOptions);
}
/**
 * Throws an exception for a missing environment variable.
 */
function missingEnvironmentVariable(name) {
    throw new Error(`Missing environment variable: ${name}`);
}
