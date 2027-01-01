export const missingRightMessage =
    "You don't have permission to do this. Ask the home owner for access.";

/** The text for a failed request: a 403 means that the user lacks the right, so Retry can't help. */
export const requestFailure = (response: { statusCode: number }, fallback: string): string =>
    response.statusCode === 403 ? missingRightMessage : fallback;

const NOT_LINKED = "This operation isn't linked to a topic. Choose one in its settings.";

/** The text for a refused command of a widget or a tile. */
export const commandFailure = async (
    response: Parameters<typeof errorCodes>[0] & { statusCode: number },
    fallback: string,
): Promise<string> =>
    (await errorCodes(response)).includes("OperationNotLinked")
        ? NOT_LINKED
        : requestFailure(response, fallback);

/** Codes from the `{ errors: [{ code }] }` body of a failed response. An unreadable body has none. */
export const errorCodes = async (response: {
    response?: { json(): Promise<unknown> } | null;
}): Promise<string[]> => {
    try {
        const body = (await response.response?.json()) as { errors?: unknown } | null | undefined;
        if (!Array.isArray(body?.errors)) return [];
        return body.errors
            .map((error: { code?: unknown } | null) => error?.code)
            .filter((code): code is string => typeof code === "string");
    } catch {
        return [];
    }
};
