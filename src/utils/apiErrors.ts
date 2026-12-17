import type { HttpResponse } from "./httpClient";

/** Backend error codes the app reacts to. Problem responses carry them in `errors[].code`. */
export const ApiErrorCodes = {
    OperationNotLinked: "OperationNotLinked",
    AutomationHasMissingOperations: "AutomationHasMissingOperations",
} as const;

export const operationNotLinkedMessage = "This operation is not linked to a topic.";
export const automationMissingOperationsMessage =
    "Fix the broken conditions and results first: delete them or add ones with another operation. Then enable the automation again.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** Returns every error code in a backend problem body; unknown shapes return none. */
export const parseErrorCodes = (body: unknown): string[] => {
    if (!isRecord(body) || !Array.isArray(body.errors)) return [];
    return body.errors
        .map((error) => (isRecord(error) ? (error.code ?? error.Code) : undefined))
        .filter((code): code is string => typeof code === "string" && code.length > 0);
};

/** Reads the problem body of a failed response once; parsing failures return no codes. */
export const readErrorCodes = async (response: HttpResponse): Promise<string[]> => {
    if (response.isSuccess || !response.response) return [];
    try {
        return parseErrorCodes(await response.response.json());
    } catch {
        return [];
    }
};

/** True when a failed response is a 409 carrying the given backend error code. */
export const isConflictWithCode = async (response: HttpResponse, code: string) =>
    response.statusCode === 409 && (await readErrorCodes(response)).includes(code);
