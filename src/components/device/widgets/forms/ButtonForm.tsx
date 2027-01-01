import React, { FC, useEffect, useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import OperationValueField from "@/components/device/widgets/forms/OperationValueField";
import { defaultOperationValue, validateOperationValue } from "@/utils/operationValue";
import { useWidgetDetails } from "@/contexts/custom/WidgetDetailsProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { OperationType } from "@/types/DeviceTypes";

export const ButtonOperationTypes: OperationType[] = [
    "Text",
    "Number",
    "Integer",
    "Boolean",
    "Options",
    "HexColor",
];

interface Props {
    disabled?: boolean;
}

const ButtonForm: FC<Props> = ({ disabled = false }) => {
    const widgetDetails = useWidgetDetails();
    const { colors } = useTheme().current;
    const operationType = widgetDetails.operation?.type;
    const configurationValue = widgetDetails.widget?.configuration?.value;
    const initialValue =
        configurationValue ??
        (widgetDetails.operation ? defaultOperationValue(widgetDetails.operation) : undefined);
    const [value, setValue] = useState<string | number | boolean | undefined>(initialValue);
    const valueRef = useRef(value);
    const [valueError, setValueError] = useState("");
    const lockedRef = useRef(disabled);
    lockedRef.current = disabled;
    const detailsRef = useRef(widgetDetails);
    detailsRef.current = widgetDetails;
    const initialValueRef = useRef(initialValue);
    initialValueRef.current = initialValue;

    const validate = () => {
        const current = valueRef.current;
        const operation = detailsRef.current.operation;
        const error =
            operation && ButtonOperationTypes.includes(operation.type)
                ? validateOperationValue(operation, current)
                : "This operation does not support a Button widget.";
        setValueError(error);
        return error === "";
    };
    const validateRef = useRef(validate);
    validateRef.current = validate;

    useEffect(() => {
        const details = detailsRef.current;
        valueRef.current = initialValueRef.current;
        setValue(initialValueRef.current);
        // A default belongs to a new widget. A saved one changes only when the user changes it.
        if (!details.widget?.id && details.widget?.configuration?.value === undefined) {
            details.setWidget({
                ...details.widget!,
                configuration: {
                    ...details.widget?.configuration,
                    value: initialValueRef.current,
                },
            });
        }
        details.setAdditionalValidation(() => validateRef.current());
        details.validateDto();
        return () => details.setAdditionalValidation(null);
    }, [operationType, widgetDetails.operation?.id, widgetDetails.widget?.id]);

    const changeValue = (nextValue: string | number | boolean | undefined) => {
        if (lockedRef.current) return;
        valueRef.current = nextValue;
        setValue(nextValue);
        const details = detailsRef.current;
        details.setWidget({
            ...details.widget!,
            configuration: { ...details.widget?.configuration, value: nextValue },
        });
        details.validateDto();
    };

    if (!widgetDetails.operation || !ButtonOperationTypes.includes(widgetDetails.operation.type))
        return <Text style={[styles.support, { color: colors.error }]}>{valueError}</Text>;

    return (
        <OperationValueField
            operation={widgetDetails.operation}
            value={value}
            onChange={changeValue}
            title={operationType === "HexColor" ? "Color to send" : "Value to send"}
            error={valueError}
            disabled={disabled}
        />
    );
};

export default ButtonForm;

const styles = StyleSheet.create({
    support: { fontSize: 14, lineHeight: 20 },
});
