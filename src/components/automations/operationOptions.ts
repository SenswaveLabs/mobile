import type { HttpResponse } from "@/utils/httpClient";

interface OperationReader {
    get(path: string): Promise<HttpResponse>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads the option names of an Options operation. Automations refer to an option by its name,
 * so the names are the values a condition matches and a result sends.
 */
export const readOperationOptions = async (
    httpClient: OperationReader,
    operationId: string,
): Promise<string[]> => {
    const response = await httpClient.get(
        `v1/devices/operations/${encodeURIComponent(operationId)}`,
    );
    if (!response.isSuccess || !response.response) throw new Error("operation request failed");
    const body: unknown = await response.response.json();
    const options = isRecord(body) && isRecord(body.configuration) && body.configuration.options;
    if (
        !isRecord(body) ||
        body.id !== operationId ||
        !Array.isArray(options) ||
        !options.every((option) => isRecord(option) && typeof option.name === "string")
    )
        throw new Error("invalid operation response");
    return options.map((option) => option.name as string).filter((name) => name.length > 0);
};
