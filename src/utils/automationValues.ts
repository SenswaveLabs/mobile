import type { AutomationConditionDto, AutomationResultDto } from "@/types/AutomationsTypes";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
const finite = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value);
const scalar = (value: unknown) =>
    typeof value === "string" || typeof value === "boolean" || finite(value);

export const isConditionDto = (value: unknown): value is AutomationConditionDto => {
    if (
        !isRecord(value) ||
        typeof value.operationId !== "string" ||
        typeof value.operationName !== "string"
    )
        return false;
    const configuration = value.configuration;
    if (!isRecord(configuration)) return false;
    switch (value.type) {
        case "Boolean":
            return typeof configuration.value === "boolean";
        case "Number":
            return finite(configuration.min) && finite(configuration.max);
        case "Text":
            return typeof configuration.value === "string";
        case "Option":
            return (
                Array.isArray(configuration.values) &&
                configuration.values.length > 0 &&
                configuration.values.every((name) => typeof name === "string")
            );
        default:
            return false;
    }
};

export const isResultDto = (value: unknown): value is AutomationResultDto =>
    isRecord(value) &&
    value.type === "Operation" &&
    typeof value.operationId === "string" &&
    typeof value.operationName === "string" &&
    isRecord(value.configuration) &&
    scalar(value.configuration.value);

export const formatOperationValue = (value: unknown): string =>
    value === true ? "True" : value === false ? "False" : String(value);

export const hexColor = (value: unknown): string | undefined =>
    typeof value === "string" && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value)
        ? value
        : undefined;

export const conditionSummary = (item: AutomationConditionDto): string => {
    const configuration = item.configuration;
    switch (item.type) {
        case "Boolean":
            return `Is ${formatOperationValue(configuration.value)}`;
        case "Number":
            return `Between ${configuration.min} and ${configuration.max}`;
        case "Text":
            return `Equals ${configuration.value}`;
        case "Option":
            return `Is one of ${(configuration.values as string[]).join(", ")}`;
        default:
            return "Configuration unavailable";
    }
};

export const resultSummary = (item: AutomationResultDto): string =>
    `Value: ${formatOperationValue(item.configuration.value)}`;
