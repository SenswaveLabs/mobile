import type {
    AutomationConditionDto,
    AutomationConditionInput,
    AutomationDto,
    AutomationResultDto,
    AutomationResultInput,
    AutomationReview,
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

export const isReview = (value: unknown): value is AutomationReview | undefined =>
    value === undefined ||
    (isRecord(value) &&
        typeof value.requiresReview === "boolean" &&
        typeof value.type === "string" &&
        typeof value.description === "string");

/** Enabling an automation clears its review, so an enabled one never needs it. */
export const needsReview = (automation: { isEnabled: boolean; review?: AutomationReview }) =>
    !automation.isEnabled && automation.review?.requiresReview === true;

export const reviewReason = (review: AutomationReview): string =>
    review.type === "OperationDeleted"
        ? `Operations that this automation used were deleted, so it was disabled. ${review.description}`
        : "Something that this automation used has changed, so it was disabled.";

const NAMED_AUTOMATIONS = 5;

/**
 * Names the automations that deleting these operations disables. Without the operations it
 * only says what happens to automations that use them.
 */
export const reviewWarning = (automations: AutomationDto[], operationIds?: string[]): string => {
    if (!operationIds) return "Automations that use it will be disabled and need a review.";
    const names = automations
        .filter(({ triggers = [], conditions = [], results = [] }) =>
            [...triggers, ...conditions, ...results].some(({ operationId }) =>
                operationIds.includes(operationId),
            ),
        )
        .map(({ name }) => `“${name}”`);
    if (!names.length) return "No automation uses it.";
    const more = names.length - NAMED_AUTOMATIONS;
    const list =
        names.slice(0, NAMED_AUTOMATIONS).join(", ") + (more > 0 ? ` and ${more} more` : "");
    return names.length === 1
        ? `The automation ${list} will be disabled and needs a review.`
        : `These automations will be disabled and need a review: ${list}.`;
};

/** What is left to do before a reviewed automation can be enabled. */
export const reviewStep = (triggers: number, results: number): string => {
    if (triggers && results) return "Check its triggers, conditions and results, then enable it.";
    const missing = [!triggers && "a trigger", !results && "a result"].filter(Boolean);
    return `Add ${missing.join(" and ")}, then enable it.`;
};

export const formatOperationValue = (value: unknown): string =>
    value === true ? "True" : value === false ? "False" : String(value);

/** One line that states when a saved or draft condition matches. */
export const conditionSummary = (condition: AutomationConditionDto): string => {
    if (!isAutomationCondition(condition)) return "Configuration unavailable";
    const configuration = condition.configuration;
    switch (condition.type) {
        case "Boolean":
            return `Is ${formatOperationValue(configuration.value)}`;
        case "Number":
            return `Between ${configuration.min} and ${configuration.max}`;
        case "Text":
            return `Equals ${configuration.value}`;
        case "Option":
            return `Is one of ${configuration.values.join(", ")}`;
        default:
            return "Unsupported condition";
    }
};

/** The value a result sends, as shown after its operation name; a short note when unreadable. */
const resultValueText = (result: AutomationResultDto): string =>
    result.type === "Operation" && isAutomationResult(result)
        ? formatOperationValue(result.configuration.value)
        : resultSummary(result).toLowerCase();

/** One line that states what a result sends. */
export const resultSummary = (result: AutomationResultDto): string => {
    if (result.type !== "Operation") return "Unsupported result";
    if (!isAutomationResult(result)) return "Configuration unavailable";
    return `Value: ${formatOperationValue(result.configuration.value)}`;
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

/** A hex color a result sends, so the row can show a swatch; undefined for other values. */
export const hexColor = (value: unknown): string | undefined =>
    typeof value === "string" && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value)
        ? value
        : undefined;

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
              ? `${results[0].operationName || "1 result"}: ${resultValueText(results[0])}`
              : `${results.length} results`;
    return { when, if: condition, then };
};

const errorMessages: Record<string, string> = {
    // The same text as in requestFailure.ts; Node loads this file directly in tests, without imports.
    AccessDenied: "You don't have permission to do this. Ask the home owner for access.",
    NameAlreadyExists: "An automation with this name already exists in this home.",
    AutomationIncomplete: "Add a trigger and a result before you enable this automation.",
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
