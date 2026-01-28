import Input from "@/components/common/Input";
import UserNote from "@/components/common/UserNote";
import { OperationType } from "@/contexts/custom/DeviceListProvider";
import { useWidgetDetails } from "@/contexts/custom/WidgetDetailsProvider";
import { useFocusEffect } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

interface SliderFormProps {
    edit?: boolean;
}

export const SliderOperationTypes: OperationType[] = ["Number", "Integer"];

const SliderForm = ({ edit }: SliderFormProps) => {
    const widgetDetails = useWidgetDetails();

    const configurationMin = widgetDetails.operation?.configuration?.min ?? 0;
    const configurationMax = widgetDetails.operation?.configuration?.max ?? 100;

    const [step, setStep] = useState<string>(String(widgetDetails.widget?.configuration.step));
    const [stepError, setStepError] = useState<string>("");

    const validate = (): boolean => {
        const value = step;
        if (widgetDetails.operation?.type === "Integer") {
            const intValue = parseInt(value);

            if (isNaN(intValue)) {
                setStepError("Invalid step value. Must be an integer.");
                return false;
            }

            if (intValue < 1) {
                setStepError("Step value must be at least 1.");
                return false;
            } else if (intValue > configurationMax - configurationMin) {
                setStepError(
                    `Step value must be less than or equal to ${configurationMax - configurationMin}.`,
                );
                return false;
            } else {
                setStepError("");
            }

            widgetDetails.setWidget({
                ...widgetDetails.widget!,
                configuration: {
                    ...widgetDetails.widget?.configuration,
                    step: intValue,
                },
            });

            return true;
        } else {
            const floatValue = parseFloat(value);
            if (isNaN(floatValue)) {
                setStepError("Invalid step value. Must be a number.");
                return false;
            }

            if (floatValue < 0.0001) {
                setStepError("Step value must be at least 0.0001.");
                return false;
            } else if (floatValue > configurationMax - configurationMin) {
                setStepError(
                    `Step value must be less than or equal to ${configurationMax - configurationMin}.`,
                );
                return false;
            } else {
                setStepError("");
            }

            widgetDetails.setWidget({
                ...widgetDetails.widget!,
                configuration: {
                    ...widgetDetails.widget?.configuration,
                    step: floatValue,
                },
            });

            return true;
        }
    };

    useEffect(() => {
        validate();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step]);

    useFocusEffect(() => {
        widgetDetails.setAdditionalValidation(validate);
    });

    return (
        <View
            style={{
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
            }}>
            <UserNote
                text={
                    "Verify if selected operation has values range. Otherwise, slider will fail to validate."
                }
                style={{ paddingHorizontal: 0, paddingTop: 5, paddingBottom: 10 }}
            />

            <Input
                title="Slider Step"
                value={step}
                keyboardType="numeric"
                setValue={setStep}
                error={stepError}
                editable={!edit}
                placeholder={`Value between lower than ${configurationMax - configurationMin}`}
            />
        </View>
    );
};

export default SliderForm;
