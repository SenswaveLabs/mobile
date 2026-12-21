import { OperationType } from "@/types/DeviceTypes";

export type ConditionType =
    | "BooleanCondition"
    | "NumberCondition"
    | "TextCondition"
    | "InvalidCondition";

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
    conditionType: ConditionType;

    conditionConfiguration: any;
};

export type AutomationResultDto = {
    /** Saved results carry their ID; local drafts do not. */
    id?: string;
    operationId: string;
    operationName: string;

    valueToSend: any;
};

export type AutomationDto = {
    id: string;
    homeId: string;
    name: string;
    icon: string;
    isEnabled: boolean;
    /** Missing or null until the automation has run. */
    lastTriggeredAtUtc?: string | null;

    triggers?: AutomationTriggerDto[];
    conditions?: AutomationConditionDto[];
    results?: AutomationResultDto[];
};

export type AutomationConditionInput =
    | {
          operationId: string;
          conditionType: "BooleanCondition";
          conditionConfiguration: { isOn: boolean };
      }
    | {
          operationId: string;
          conditionType: "NumberCondition";
          conditionConfiguration: { minValue: number; maxValue: number };
      }
    | {
          operationId: string;
          conditionType: "TextCondition";
          conditionConfiguration: { requiredValue: string };
      };

export type AutomationConditionDraft = AutomationConditionInput & { operationName: string };

export interface AutomationResultDraft {
    operationId: string;
    operationName: string;
    valueToSend: string;
}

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
    results: { operationId: string; valueToSend: string }[];
}

export type PatchAutomationRequest = Partial<Pick<AutomationFormValues, "name" | "icon">>;

export interface PutAutomationResultRequest {
    operationId: string;
    value: string;
}

export interface AutomationSession {
    token: string;
    homeId: string;
    automationId?: string;
    triggers: AutomationTriggerDto[];
    conditions: AutomationConditionDto[];
    results: AutomationResultDto[];
}

export const OperationToConditionMap: Record<
    OperationType,
    Exclude<ConditionType, "InvalidCondition">
> = {
    Boolean: "BooleanCondition",
    Number: "NumberCondition",
    Integer: "NumberCondition",
    Text: "TextCondition",
    HexColor: "TextCondition",
    Options: "TextCondition",
};
