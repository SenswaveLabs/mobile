import { View } from "react-native";
import Dropdown from "@/components/common/Dropdown";
import IconSelector from "@/components/common/IconSelector";
import Input from "@/components/common/Input";
import { useModal } from "@/contexts/ModalProvider";
import { useWidgetDetails } from "@/contexts/custom/WidgetDetailsProvider";
import { useState } from "react";
import { RadioOption } from "./RadioForm";
import { OptionInfo } from "@/contexts/custom/OperationFormProvider";
import { useToast } from "@/contexts/ToastProvider";
import PressableText from "@/components/common/PressableText";
interface RadioOptionFormModalProps {
    onAddOption: (option: RadioOption) => void;
    currentRadioOptions: RadioOption[];
}

const DefaultIcons = [
    "bulb-outline",
    "flash-outline",
    "power-outline",
    "checkmark-outline",
    "close-outline",
    "play-outline",
    "pause-outline",
    "stop-outline",
    "moon-outline",
    "sunny-outline",
    "snow-outline",
    "flame-outline",
    "thermometer-outline",
    "water-outline",
    "leaf-outline",
] as string[];

const RadioOptionFormModal = ({ onAddOption, currentRadioOptions }: RadioOptionFormModalProps) => {
    const modal = useModal();
    const toast = useToast();
    const widgetDetails = useWidgetDetails();

    const options = (widgetDetails.operation?.configuration?.options as OptionInfo[]).map((x) => ({
        name: x.name,
        value: x.name,
    }));

    const [name, setName] = useState<string>("");
    const [nameError, setNameError] = useState<string>("");
    const [icon, setIcon] = useState<string>("bulb-outline");
    const [selectedOption, setSelectedOption] = useState<string>(options[0].value);

    const validateNewOption = () => {
        if (name.length < 1) {
            setNameError("Name options is too short");
            return false;
        }

        if (name.length > 12) {
            setNameError("Option name is too long");
            return false;
        }

        setNameError("");

        if (currentRadioOptions.some((option) => option.optionName === selectedOption)) {
            toast.error("Option already used.");
            return false;
        }

        if (currentRadioOptions.some((option) => option.displayName === name)) {
            toast.error("Option display name already used.");
            return false;
        }

        return true;
    };

    const addOptionPressed = () => {
        if (!validateNewOption()) return;

        const option: RadioOption = {
            optionName: selectedOption,
            displayName: name,
            icon: icon,
        };

        onAddOption(option);
        modal.close();
    };

    return (
        <View>
            <Dropdown
                title={"Operation Option"}
                options={options}
                selectedValue={selectedOption}
                onSelected={setSelectedOption}
                style={{ marginBottom: 10 }}
            />

            <Input
                value={name}
                setValue={setName}
                error={nameError}
                title={"Radio Display Name"}
                placeholder={"Provide option name"}
            />

            <IconSelector
                onIconSelected={(x) => {
                    setIcon(x);
                }}
                iconList={DefaultIcons}
                defaultIcon="bulb-outline"
            />

            <View
                style={{
                    flexDirection: "row",
                    marginTop: 16,
                    justifyContent: "flex-end",
                    width: "96%",
                }}>
                <View style={{ width: "50%" }}>
                    <PressableText
                        onPress={() => modal.close()}
                        size={"medium"}
                        color={"error"}
                        bold>
                        Cancel
                    </PressableText>
                </View>
                <View style={{ width: "50%" }}>
                    <PressableText
                        onPress={addOptionPressed}
                        size={"medium"}
                        color={"onBackground"}
                        bold>
                        Add Option
                    </PressableText>
                </View>
            </View>
        </View>
    );
};

export default RadioOptionFormModal;
