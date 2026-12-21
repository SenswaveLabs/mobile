import type {
    AutomationConditionDto,
    AutomationResultDto,
    AutomationTriggerDto,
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
              ? results[0].operationName || "1 result"
              : `${results.length} results`;
    return { when, if: condition, then };
};
