import { OperationType } from "@/types/DeviceTypes";
import type { OperationValue } from "@/utils/operationValue";

export type ConditionType = "Boolean" | "Number" | "Text" | "Option";
export type ResultType = "Operation";
export type ConditionConnector = "And" | "Or";

export type AutomationConditionDto = {
    id?: string;
    operationId: string;
    operationName: string;
    type: string;
    configuration: Record<string, unknown>;
};

export type AutomationResultDto = {
    id?: string;
    type: string;
    operationId: string | null;
    operationName: string;
    configuration: Record<string, unknown>;
};

export type AutomationDto = {
    id: string;
    homeId: string;
    name: string;
    icon: string;
    conditionConnector: ConditionConnector;
    isEnabled: boolean;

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
    type: "Operation";
    operationId: string;
    configuration: { value: OperationValue };
}

export type AutomationResultDraft = AutomationResultInput & { operationName: string };

export interface AutomationFormValues {
    name: string;
    icon: string;
    conditionConnector: ConditionConnector;
    isEnabled: boolean;
}

export interface CreateAutomationRequest {
    homeId: string;
    name: string;
    icon: string;
    conditionConnector: ConditionConnector;
    conditions: AutomationConditionInput[];
    results: AutomationResultInput[];
}

export type PatchAutomationRequest = Partial<
    Pick<AutomationFormValues, "name" | "icon" | "conditionConnector">
>;

export type PutAutomationConditionRequest = AutomationConditionInput;
export type PutAutomationResultRequest = AutomationResultInput;

export interface AutomationSession {
    token: string;
    homeId: string;
    automationId?: string;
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
