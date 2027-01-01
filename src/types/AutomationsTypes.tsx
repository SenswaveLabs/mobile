import { OperationType } from "@/types/DeviceTypes";
import type { OperationValue } from "@/utils/operationValue";

/** Backend condition types; a condition with another type is kept and shown as unsupported. */
export type ConditionType = "Boolean" | "Number" | "Text" | "Option";
export type ResultType = "Operation";
/** A result sends exactly what its operation accepts: JSON true/false, a number, or text. */
export type AutomationValue = OperationValue;

export type TriggerType = "Operation";

export type AutomationTriggerDto = {
    /** Saved triggers carry their ID; local drafts do not. */
    id?: string;
    /** "Operation" today; other values are kept and shown as unsupported. */
    type: string;
    operationId: string;
    operationName: string;
    configuration?: Record<string, unknown>;
};

export interface AutomationTriggerDraft {
    type: TriggerType;
    operationId: string;
    operationName: string;
}

export interface AutomationTriggerInput {
    type: TriggerType;
    operationId: string;
    configuration: Record<string, never>;
}

export type AutomationConditionDto = {
    /** Saved conditions carry their ID; local drafts do not. */
    id?: string;
    operationId: string;
    operationName: string;
    type: string;
    /** Boolean `{ value }`, Number `{ min, max }`, Text `{ value }`, Option `{ values }`. */
    configuration: any;
};

export type AutomationResultDto = {
    /** Saved results carry their ID; local drafts do not. */
    id?: string;
    type: string;
    operationId: string;
    operationName: string;
    /** Operation results: `{ value }`. */
    configuration: any;
};

/** Limits of one automation. Days are UTC days. */
export interface AutomationRunLimits {
    cooldownSeconds: number;
    /** Missing or null when the automation may run now. */
    cooldownEndsAtUtc?: string | null;
    runsToday: number;
    runsPerDay: number;
}

/** Runs of all automations of one home, per UTC day. */
export interface HomeRunLimits {
    runsToday: number;
    runsPerDay: number;
}

/** Why the backend turned an automation off. Enabling the automation clears it. */
export interface AutomationReview {
    requiresReview: boolean;
    /** "OperationDeleted" today; other values get a general text. */
    type: string;
    description: string;
}

export type AutomationDto = {
    id: string;
    homeId: string;
    name: string;
    icon: string;
    isEnabled: boolean;
    /** Missing or null until the automation has run. */
    lastTriggeredAtUtc?: string | null;
    runLimits?: AutomationRunLimits;
    review?: AutomationReview;

    triggers?: AutomationTriggerDto[];
    conditions?: AutomationConditionDto[];
    results?: AutomationResultDto[];
};

export type AutomationConditionInput =
    | { operationId: string; type: "Boolean"; configuration: { value: boolean } }
    | { operationId: string; type: "Number"; configuration: { min: number; max: number } }
    | { operationId: string; type: "Text"; configuration: { value: string } }
    | { operationId: string; type: "Option"; configuration: { values: string[] } };

export type AutomationConditionDraft = AutomationConditionInput & { operationName: string };

export interface AutomationResultInput {
    type: ResultType;
    operationId: string;
    configuration: { value: OperationValue };
}

export type AutomationResultDraft = AutomationResultInput & { operationName: string };

export interface AutomationFormValues {
    name: string;
    icon: string;
    isEnabled: boolean;
}

export interface CreateAutomationRequest {
    homeId: string;
    name: string;
    icon: string;
    triggers: AutomationTriggerInput[];
    conditions: AutomationConditionInput[];
    results: AutomationResultInput[];
}

export type PatchAutomationRequest = Partial<Pick<AutomationFormValues, "name" | "icon">>;

export type PutAutomationConditionRequest = AutomationConditionInput;
export type PutAutomationResultRequest = AutomationResultInput;

export interface AutomationSession {
    token: string;
    homeId: string;
    automationId?: string;
    triggers: AutomationTriggerDto[];
    conditions: AutomationConditionDto[];
    results: AutomationResultDto[];
}

export const OperationToConditionMap: Record<OperationType, ConditionType> = {
    Boolean: "Boolean",
    Number: "Number",
    Integer: "Number",
    Text: "Text",
    HexColor: "Text",
    Options: "Option",
};
