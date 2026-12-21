import type {
    AutomationConditionDto,
    AutomationConditionInput,
    AutomationResultDto,
    AutomationResultInput,
    AutomationRunLimits,
    AutomationTriggerDto,
    AutomationValue,
    HomeRunLimits,
} from "../types/AutomationsTypes";

/** The backend accepts at most seven triggers, conditions and results per automation. */
export const AUTOMATION_CHILD_LIMIT = 7;

export type AutomationChildKind = "trigger" | "condition" | "result";

export const childCollection: Record<AutomationChildKind, "triggers" | "conditions" | "results"> = {
    trigger: "triggers",
    condition: "conditions",
    result: "results",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** Accepts unknown trigger types, so a newer backend does not make the automation unreadable. */
export const isAutomationTrigger = (value: unknown): boolean =>
    isRecord(value) &&
    (value.id === undefined || typeof value.id === "string") &&
    typeof value.type === "string" &&
    value.type.length > 0 &&
    typeof value.operationId === "string" &&
    typeof value.operationName === "string" &&
    (value.configuration === undefined ||
        value.configuration === null ||
        isRecord(value.configuration));

export const isAutomationTriggerList = (value: unknown): boolean =>
    value === undefined || (Array.isArray(value) && value.every(isAutomationTrigger));

export const isLastTriggered = (value: unknown): boolean =>
    value === undefined ||
    value === null ||
    (typeof value === "string" && !Number.isNaN(Date.parse(value)));

const isChild = (value: Record<string, unknown>): boolean =>
    (value.id === undefined || typeof value.id === "string") &&
    typeof value.type === "string" &&
    value.type.length > 0 &&
    typeof value.operationId === "string" &&
    typeof value.operationName === "string";

const isValue = (value: unknown): value is AutomationValue =>
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));

/** Known condition types need their fields; unknown types only need to be readable. */
export const isAutomationCondition = (value: unknown): boolean => {
    if (!isRecord(value) || !isChild(value)) return false;
    const configuration = value.configuration;
    if (!isRecord(configuration)) return configuration === undefined || configuration === null;
    switch (value.type) {
        case "Boolean":
            return typeof configuration.value === "boolean";
        case "Number":
            return (
                typeof configuration.min === "number" &&
                Number.isFinite(configuration.min) &&
                typeof configuration.max === "number" &&
                Number.isFinite(configuration.max)
            );
        case "Text":
            return typeof configuration.value === "string";
        case "Option":
            return (
                Array.isArray(configuration.values) &&
                configuration.values.length > 0 &&
                configuration.values.every(isValue)
            );
        default:
            return true;
    }
};

export const isAutomationResult = (value: unknown): boolean => {
    if (!isRecord(value) || !isChild(value)) return false;
    const configuration = value.configuration;
    if (value.type !== "Operation")
        return configuration === undefined || configuration === null || isRecord(configuration);
    return isRecord(configuration) && isValue(configuration.value);
};

const isList = (value: unknown, item: (entry: unknown) => boolean): boolean =>
    value === undefined || (Array.isArray(value) && value.every(item));

export const isAutomationConditionList = (value: unknown): boolean =>
    isList(value, isAutomationCondition);
export const isAutomationResultList = (value: unknown): boolean =>
    isList(value, isAutomationResult);

const isCount = (value: unknown): value is number =>
    typeof value === "number" && Number.isInteger(value) && value >= 0;

export const isRunLimits = (value: unknown): value is AutomationRunLimits | undefined =>
    value === undefined ||
    (isRecord(value) &&
        isCount(value.cooldownSeconds) &&
        isLastTriggered(value.cooldownEndsAtUtc) &&
        isCount(value.runsToday) &&
        isCount(value.runsPerDay));

export const isHomeRunLimits = (value: unknown): value is HomeRunLimits | undefined =>
    value === undefined ||
    (isRecord(value) && isCount(value.runsToday) && isCount(value.runsPerDay));

const quoted = (value: unknown) => (typeof value === "string" ? `"${value}"` : String(value));

/** One line that states when a saved or draft condition matches. */
export const conditionSummary = (condition: AutomationConditionDto): string => {
    if (!isAutomationCondition(condition)) return "Configuration unavailable";
    const configuration = condition.configuration;
    switch (condition.type) {
        case "Boolean":
            return configuration.value ? "Is on" : "Is off";
        case "Number":
            return `Between ${configuration.min} and ${configuration.max}`;
        case "Text":
            return `Equals ${configuration.value}`;
        case "Option":
            return configuration.values.length === 1
                ? `Is ${configuration.values[0]}`
                : `Is one of ${configuration.values.join(", ")}`;
        default:
            return "Unsupported condition";
    }
};

/** One line that states what a result sends; text is quoted so "5" and 5 differ. */
export const resultSummary = (result: AutomationResultDto): string => {
    if (result.type !== "Operation") return "Unsupported result";
    if (!isAutomationResult(result)) return "Configuration unavailable";
    const value = result.configuration.value;
    return typeof value === "boolean" ? `Turns ${value ? "on" : "off"}` : `Sends ${quoted(value)}`;
};

/** The request form of a condition, or undefined when it cannot be sent. */
export const toConditionInput = (
    condition: AutomationConditionDto,
): AutomationConditionInput | undefined => {
    if (!isAutomationCondition(condition)) return undefined;
    const { operationId, configuration } = condition;
    switch (condition.type) {
        case "Boolean":
            return { operationId, type: "Boolean", configuration: { value: configuration.value } };
        case "Number":
            return configuration.min < configuration.max
                ? {
                      operationId,
                      type: "Number",
                      configuration: { min: configuration.min, max: configuration.max },
                  }
                : undefined;
        case "Text":
            return configuration.value.length > 0
                ? { operationId, type: "Text", configuration: { value: configuration.value } }
                : undefined;
        case "Option":
            return configuration.values.every((entry: unknown) => typeof entry === "string")
                ? { operationId, type: "Option", configuration: { values: configuration.values } }
                : undefined;
        default:
            return undefined;
    }
};

export const toResultInput = (result: AutomationResultDto): AutomationResultInput | undefined =>
    result.type === "Operation" && result.operationId && isAutomationResult(result)
        ? {
              type: "Operation",
              operationId: result.operationId,
              configuration: { value: result.configuration.value },
          }
        : undefined;

/**
 * Converts the entered text to the value an operation of this type accepts. Boolean and
 * Options values are chosen, not typed, so they never reach this function.
 */
export const parseResultValue = (
    operationType: string,
    text: string,
): { value: AutomationValue } | { error: string } => {
    if (operationType === "Number" || operationType === "Integer") {
        const number = text.trim() ? Number(text.trim()) : Number.NaN;
        if (!Number.isFinite(number)) return { error: "Enter a number." };
        if (operationType === "Integer" && !Number.isInteger(number))
            return { error: "Enter a whole number." };
        return { value: number };
    }
    return text.length > 0 ? { value: text } : { error: "Enter a value to send." };
};

/** "3 of 20 runs today", for an automation or a whole home. */
export const runsTodayText = (limits: { runsToday: number; runsPerDay: number }): string =>
    `${limits.runsToday} of ${limits.runsPerDay} runs today`;

export const dailyLimitReached = (limits?: { runsToday: number; runsPerDay: number }): boolean =>
    !!limits && limits.runsPerDay > 0 && limits.runsToday >= limits.runsPerDay;

export const triggerTitle = (trigger: AutomationTriggerDto): string =>
    trigger.type === "Operation" && trigger.operationName
        ? trigger.operationName
        : trigger.type === "Operation"
          ? "Operation not found"
          : "Unsupported trigger";

export const lastRunText = (value: string | null | undefined, locale?: string): string => {
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return "Has not run yet";
    const formatted = new Date(value).toLocaleString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
    return `Last run ${formatted}`;
};

export interface RuleSummary {
    when: string;
    if: string;
    then: string;
}

export const ruleSummary = (rules: {
    triggers: AutomationTriggerDto[];
    conditions: AutomationConditionDto[];
    results: AutomationResultDto[];
}): RuleSummary => {
    const { triggers, conditions, results } = rules;
    const when =
        triggers.length === 0
            ? "No trigger yet"
            : triggers.length <= 2
              ? `${triggers.map(triggerTitle).join(" or ")} changes`
              : `${triggers.length} triggers, any change`;
    const condition =
        conditions.length === 0
            ? "No conditions, always runs"
            : conditions.length === 1
              ? "1 condition must match"
              : `${conditions.length} conditions, all must match`;
    const then =
        results.length === 0
            ? "No result yet"
            : results.length === 1
              ? `${results[0].operationName || "1 result"}: ${resultSummary(results[0]).toLowerCase()}`
              : `${results.length} results`;
    return { when, if: condition, then };
};

const errorMessages: Record<string, string> = {
    NameAlreadyExists: "An automation with this name already exists in this home.",
    AutomationsLimitReached:
        "This home has reached its automation limit. Delete an automation to add another.",
    DuplicateTrigger: "This automation already has a trigger on this operation.",
    DeleteLastTrigger: "Add another trigger before you remove this one.",
    ValueNotAcceptedByOperation: "The operation does not accept this value.",
    ConditionNotSupportedForOperation: "This kind of condition does not fit the operation.",
    InvalidConditionConfiguration: "The values of this condition are not valid.",
    InvalidResultConfiguration: "The value of this result is not valid.",
    OperationNotFound: "This operation no longer exists. Select another one.",
};

/**
 * The text for the first backend error code this app knows, otherwise `fallback`. Reads the
 * `{ errors: [{ code }] }` body of a failed response; an unreadable body gives the fallback.
 */
export const automationErrorMessage = async (
    response: { response: { json(): Promise<unknown> } | null },
    fallback: string,
): Promise<string> => {
    try {
        const body: unknown = await response.response?.json();
        const errors = isRecord(body) && Array.isArray(body.errors) ? body.errors : [];
        for (const error of errors) {
            const code = isRecord(error) ? error.code : undefined;
            if (
                typeof code === "string" &&
                Object.prototype.hasOwnProperty.call(errorMessages, code)
            )
                return errorMessages[code];
        }
    } catch {
        // The status alone is enough for the general text.
    }
    return fallback;
};
