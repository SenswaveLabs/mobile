import React, { useEffect, useState } from "react";
import Input from "@/components/common/Input";
import { useToast } from "@/contexts/ToastProvider";
import Text from "@/components/common/Text";
import { Switch } from "@/components/common/Switch";
import { useWidgetDetails } from "@/contexts/custom/WidgetDetailsProvider";
import { View } from "react-native";

interface ButtonFormProps {
    edit?: boolean;
}

const ButtonForm = ({ edit }: ButtonFormProps) => {
    const toast = useToast();
    const widgetDetails = useWidgetDetails();

    const configValue = widgetDetails.widget?.configuration?.value;

    const [booleanValue, setBooleanValue] = useState<boolean>(
        typeof configValue === "boolean" ? configValue : false,
    );

    const [numberValue, setNumberValue] = useState<string>(
        typeof configValue === "number" && !isNaN(configValue) ? String(configValue) : "0",
    );

    const [numberValueError, setNumberValueError] = useState<string>("");

    const validate = (): boolean => {
        let valid = true;

        console.info("[ButtonForm] Validating button widget.");

        if (widgetDetails.operation?.type === "BooleanValue") return true;

        if (
            widgetDetails.operation?.type === "NumberValue" ||
            widgetDetails.operation?.type === "IntegerValue"
        ) {
            const value = widgetDetails.widget?.configuration.value;

            if (widgetDetails.operation!.configuration.min > value) {
                setNumberValueError("Value is below minimum.");
                valid = false;
            } else if (widgetDetails.operation!.configuration.max < value) {
                setNumberValueError("Value is above maximum.");
                valid = false;
            } else {
                setNumberValueError("");
            }

            return valid;
        }

        if (widgetDetails.operation?.type === "TextValue") {
            toast.error("TextValue is not supported yet.");
            return false;
        }

        return false;
    };

    const onBooleanValueChange = () => {
        const newValue = !booleanValue;

        setBooleanValue(newValue);

        widgetDetails.setWidget({
            ...widgetDetails.widget!,
            configuration: {
                ...widgetDetails.widget?.configuration,
                value: newValue,
            },
        });
    };

    const onNumberValueChange = (value: string) => {
        try {
            if (!Number.isFinite(Number(value))) {
                console.error("[ButtonForm] Invalid value: NaN");
                return;
            }

            if (Number.isNaN(Number(value))) {
                console.error("[ButtonForm] Invalid value: NaN");
                return;
            }
        } catch (e) {
            console.error("[ButtonForm] Invalid value: ", e);
            return;
        }

        let number = Number(value);

        if (widgetDetails.operation?.type === "IntegerValue") {
            number = Math.round(number);
            value = number.toString();
        }

        setNumberValue(value);

        widgetDetails.setWidget({
            ...widgetDetails.widget!,
            configuration: {
                ...widgetDetails.widget?.configuration,
                value: number,
            },
        });
    };

    useEffect(() => {
        widgetDetails.setAdditionalValidation(validate);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widgetDetails.widget?.configuration.value]);

    useEffect(() => {
        widgetDetails.validateDto();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widgetDetails.widget?.configuration.value]);

    useEffect(() => {
        if (widgetDetails.operation?.type === "BooleanValue" && !edit) {
            widgetDetails.setWidget({
                ...widgetDetails.widget!,
                configuration: {
                    ...widgetDetails.widget?.configuration,
                    value: booleanValue,
                },
            });
        } else if (
            (widgetDetails.operation?.type === "NumberValue" ||
                widgetDetails.operation?.type === "IntegerValue") &&
            !edit
        ) {
            widgetDetails.setWidget({
                ...widgetDetails.widget!,
                configuration: {
                    ...widgetDetails.widget?.configuration,
                    value: Number(numberValue),
                },
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (widgetDetails.operation!.type === "TextValue") {
        toast.error("TextValue is not supported yet.");
        return <></>;
    }

    if (widgetDetails.operation!.type === "BooleanValue") {
        return (
            <View
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: 5,
                }}>
                <Text size="medium" color="onBackground" bold={true}>
                    Value to send
                </Text>
                <Switch
                    value={{ value: booleanValue }}
                    onPress={onBooleanValueChange}
                    orientation="horizontal"
                    disabled={edit}
                />
            </View>
        );
    }

    return (
        <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Input
                error={numberValueError}
                value={numberValue}
                title="Value to send"
                placeholder="value"
                setValue={onNumberValueChange}
                editable={!edit}
                keyboardType="numeric"
            />
        </View>
    );
};

export default ButtonForm;
