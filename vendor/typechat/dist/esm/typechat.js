import { success, error, withResponseMetadata } from "./result.js";
import { typeChatSchemaValidation } from "./schemaValidation.js";
export { typeChatSchemaValidation } from "./schemaValidation.js";
/**
 * Creates an object that can translate natural language requests into JSON objects of the given type.
 * @param model The language model to use for translating requests into JSON.
 * @param validator Supplies the schema and validates the translated object.
 * @param options Selects the prompt layout.
 * @returns A `TypeChatJsonTranslator<T>` instance.
 */
export function createJsonTranslator(model, validator, { promptLayout = "schema-first" } = {}) {
    if (promptLayout !== "schema-first" && promptLayout !== "legacy") {
        throw new Error(`Unknown promptLayout: ${promptLayout}. Expected "schema-first" or "legacy".`);
    }
    const typeChat = {
        model,
        validator,
        attemptRepair: true,
        stripNulls: false,
        createSystemPrompt,
        createRequestPrompt,
        createRepairPrompt,
        validateInstance: success,
        translate
    };
    return typeChat;
    function createSystemPrompt() {
        return `Translate user requests into JSON objects of type "${validator.getTypeName()}" using the following TypeScript definitions:\n` +
            `\`\`\`\n${validator.getSchemaText()}\n\`\`\`\n` +
            `Return only the JSON object with 2 spaces of indentation and no properties with the value undefined.`;
    }
    function legacyPromptParts() {
        if (typeChat.getLegacyPromptParts)
            return typeChat.getLegacyPromptParts();
        return [
            `You are a service that translates user requests into JSON objects of type "${validator.getTypeName()}" according to the following TypeScript definitions:\n` +
                `\`\`\`\n${validator.getSchemaText()}\`\`\`\n` +
                `The following is a user request:\n"""\n`,
            `\n"""\nThe following is the user request translated into a JSON object with 2 spaces of indentation and no properties with the value undefined:\n`
        ];
    }
    function createRequestPrompt(request) {
        const [prefix, suffix] = legacyPromptParts();
        return prefix + request + suffix;
    }
    function createRepairPrompt(validationError) {
        return `The JSON object is invalid for the following reason:\n` +
            `"""\n${validationError}\n"""\n` +
            `The following is a revised JSON object:\n`;
    }
    async function translate(request, promptPreamble) {
        const schemaValidator = validator;
        const preflight = schemaValidator[typeChatSchemaValidation]?.();
        if (preflight && !preflight.success) {
            return error(`Schema validation failed before model request: ${preflight.message}`);
        }
        if (typeof request !== "string" && !Array.isArray(request)) {
            return error("Translation request must be a string or an array of text/image parts.");
        }
        const preamble = typeof promptPreamble === "string" ? [{ role: "user", content: promptPreamble }] : promptPreamble ?? [];
        let prompt;
        if (promptLayout === "legacy") {
            let content;
            if (typeof request === "string") {
                content = typeChat.createRequestPrompt(request);
            }
            else {
                if (typeChat.createRequestPrompt !== createRequestPrompt) {
                    return error("A custom createRequestPrompt accepts string requests. Use getLegacyPromptParts instead for multipart requests, or pass images in promptPreamble with a string request.");
                }
                const [prefix, suffix] = legacyPromptParts();
                content = [{ type: "text", text: prefix }, ...request, { type: "text", text: suffix }];
            }
            prompt = [...preamble, { role: "user", content }];
        }
        else {
            if (typeChat.createRequestPrompt !== createRequestPrompt) {
                return error('A custom createRequestPrompt requires { promptLayout: "legacy" }. To migrate, move application instructions to createSystemPrompt() and pass context as promptPreamble.');
            }
            prompt = [{ role: "system", content: typeChat.createSystemPrompt() }, ...preamble, { role: "user", content: request }];
        }
        let attemptRepair = typeChat.attemptRepair;
        let failureContext;
        const responses = [];
        const finish = (result) => withResponseMetadata(result, responses);
        while (true) {
            const response = await model.complete(prompt);
            responses.push(...(response.metadata?.responses ?? [{}]));
            if (!response.success) {
                return finish(failureContext ? {
                    ...failureContext,
                    ...response,
                    success: false,
                    message: response.message,
                    ...("data" in response ? { data: response.data } : {}),
                    responseText: response.responseText ?? failureContext.responseText
                } : response);
            }
            const responseText = response.data;
            failureContext = { ...failureContext, responseText };
            const startIndex = responseText.indexOf("{");
            const endIndex = responseText.lastIndexOf("}");
            const jsonText = startIndex >= 0 && endIndex > startIndex ? responseText.slice(startIndex, endIndex + 1) : undefined;
            let parsed = false;
            let jsonObject = {};
            let failure;
            if (!jsonText) {
                failure = { ...error(`Response is not JSON:\n${responseText}`, failureContext), responseText };
            }
            else {
                try {
                    jsonObject = JSON.parse(jsonText, (key, value) => {
                        if (typeof value === "number" && !Number.isFinite(value)) {
                            throw new SyntaxError(`JSON number at property ${JSON.stringify(key)} must be finite.`);
                        }
                        return value;
                    });
                    parsed = true;
                }
                catch (e) {
                    failure = { ...error(e instanceof SyntaxError ? e.message : "JSON parse error", failureContext), responseText };
                }
            }
            if (parsed) {
                if (typeChat.stripNulls) {
                    stripNulls(jsonObject);
                }
                const schemaValidation = validator.validate(jsonObject);
                const validation = schemaValidation.success ? typeChat.validateInstance(schemaValidation.data) : schemaValidation;
                if (validation.success) {
                    return finish(validation);
                }
                failure = {
                    ...validation,
                    success: false,
                    message: validation.message,
                    data: "data" in validation ? validation.data : schemaValidation.success ? schemaValidation.data : jsonObject,
                    responseText: validation.responseText ?? responseText
                };
                if (!attemptRepair) {
                    return finish({ ...failure, message: `JSON validation failed: ${failure.message}\n${jsonText}` });
                }
            }
            else if (!attemptRepair) {
                return finish(failure);
            }
            failureContext = {
                ...("data" in failure ? { data: failure.data } : {}),
                responseText: failure.responseText
            };
            prompt.push({ role: "assistant", content: responseText });
            prompt.push({ role: "user", content: typeChat.createRepairPrompt(failure.message) });
            attemptRepair = false;
        }
    }
}
/**
 * Recursively delete properties with null values from the given object. This function assumes there are no
 * circular references in the object.
 * @param obj The object in which to strip null valued properties.
 */
function stripNulls(obj) {
    let keysToDelete;
    for (const k in obj) {
        let value = obj[k];
        if (value === null) {
            (keysToDelete ??= []).push(k);
        }
        else {
            if (Array.isArray(value)) {
                if (value.some(x => x === null)) {
                    value = obj[k] = value.filter(x => x !== null);
                }
            }
            if (typeof value === "object") {
                stripNulls(value);
            }
        }
    }
    if (keysToDelete) {
        for (const k of keysToDelete) {
            delete obj[k];
        }
    }
}
