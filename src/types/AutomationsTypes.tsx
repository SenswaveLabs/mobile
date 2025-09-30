export type ConditionType = "BooleanCondirion" | "NumberCondition" | "TextCondition";
export type ConditionConnector = "And" | "Or";

export type AutomationConditionDto = {
    operationId: string;
    operationName: string;
    conditionType: ConditionType;

    configuration: any;
};

export type AutomationResultDto = {
    operationId: string;
    operationName: string;

    valueToSend: any;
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
