import AddInput from "@/components/common/AddInput";
import Dropdown, { Option } from "@/components/common/Dropdown";
import ImageButton from "@/components/common/ImageButton";
import Input from "@/components/common/Input";
import { OptionInfo, useOperationForm } from "@/contexts/custom/OperationFormProvider";
import React, { useState } from "react";
import { View } from "react-native";
import Text from "@/components/common/Text";
import { shadowStyles } from "@/styles/shadowStyles";
import { useTheme } from "@/contexts/ThemeProvider";
import { Switch } from "@/components/common/Switch";

const TypeOptions: Option[] = [
    { name: "Boolean Value", value: "Boolean" },
    { name: "Number Value", value: "Number" },
    { name: "Text Value", value: "Text" },
];

interface OptionOperationFormProps {
    edit?: boolean;
}

const OptionOperationForm = ({ edit }: OptionOperationFormProps) => {
    const operationForm = useOperationForm();
    const theme = useTheme();

    const [name, setName] = useState<string>("");
    const [nameError, setNameError] = useState<string>("");

    const [type, setType] = useState<string>("Number");
    const [inputValue, setInputValue] = useState<number | boolean | string>("");
    const [error, setError] = useState<string>("");

    const validateInput = () => {
        if (name.length < 1) {
            setNameError("Name options is too short");
            return false;
        }

        if (name.length > 12) {
            setNameError("Option name is too long");
            return false;
        }

        setNameError("");

        if (type === "Number") {
            const num = Number(inputValue);

            if (isNaN(num)) {
                setInputValue(0);
                setError("Please enter a valid number.");
                return false;
            }

            setInputValue(num);
        } else if (type === "Text") {
            if (typeof inputValue !== "string" || inputValue.trim() === "") {
                setError("Text value cannot be empty.");
                return false;
            }

            if (inputValue.length >= 128) {
                setError("Too long value");
                return false;
            }
        }

        setError("");
        return true;
    };

    const addValuePressed = () => {
        if (!validateInput()) return;

        operationForm.addOption(name, inputValue);

        setName("");
        typeSelected(type);
    };

    const typeSelected = (type: string) => {
        setType(type);

        if (type === "Boolean") {
            setInputValue(false);
        } else if (type === "Number") {
            setInputValue(0);
        } else {
            setInputValue("");
        }

        setError("");
        setNameError("");
    };

    return (
        <View style={{ paddingHorizontal: 15 }}>
            {!edit && (
                <View>
                    <Input
                        value={name}
                        setValue={setName}
                        error={nameError}
                        title={"Option Name"}
                        placeholder={"Provide option name"}
                    />

                    <Dropdown
                        title={"Option Value"}
                        options={TypeOptions}
                        selectedValue={type}
                        onSelected={typeSelected}
                        marginStyles={{ marginBottom: 10 }}
                    />

                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <View style={{ flex: 1 }}>
                            {type === "Boolean" ? (
                                <View style={{ flexDirection: "row", width: "100%" }}>
                                    <View style={{ flex: 1 }}>
                                        <Switch
                                            value={{ value: Boolean(inputValue) }}
                                            onPress={() => {
                                                setInputValue(!Boolean(inputValue));
                                            }}
                                            orientation={"horizontal"}
                                        />
                                    </View>

                                    <View style={{ alignItems: "flex-end" }}>
                                        <ImageButton
                                            size={24}
                                            icon="add-outline"
                                            onPress={addValuePressed}
                                        />
                                    </View>
                                </View>
                            ) : type === "Number" ? (
                                <View>
                                    <AddInput
                                        value={inputValue.toString()}
                                        keyboardType="numeric"
                                        setValue={(value: string) => setInputValue(Number(value))}
                                        error={error}
                                        placeholder="Enter a number"
                                        onPressAdd={addValuePressed}
                                    />
                                </View>
                            ) : (
                                <AddInput
                                    value={inputValue as string}
                                    setValue={(value: string) => setInputValue(value)}
                                    error={error}
                                    placeholder="Enter text"
                                    onPressAdd={addValuePressed}
                                />
                            )}
                        </View>
                    </View>
                </View>
            )}

            {operationForm.getOptions().length > 0 && (
                <View style={{ marginTop: 10 }}>
                    <Text
                        size={"medium"}
                        color={"onBackground"}
                        bold={true}
                        style={{ marginBottom: 10 }}>
                        Configured Options
                    </Text>

                    {operationForm.getOptions().map((option: OptionInfo, idx: number) => (
                        <View
                            key={idx}
                            style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                            <View
                                style={[
                                    {
                                        marginTop: 0,
                                        marginBottom: 5,
                                        borderRadius: 12,
                                        padding: 8,
                                        height: 40,
                                        flex: 1,
                                        marginRight: 10,
                                        backgroundColor: theme.current.colors.primary,
                                        justifyContent: "center",
                                    },
                                    shadowStyles.default,
                                ]}>
                                <Text size={"medium"} color={"onPrimary"} bold={false}>
                                    Name: {option.name}
                                </Text>
                            </View>
                            <View
                                style={[
                                    {
                                        marginTop: 0,
                                        marginBottom: 5,
                                        borderRadius: 12,
                                        padding: 8,
                                        height: 40,
                                        flex: 1,
                                        marginRight: edit ? 0 : 10,
                                        backgroundColor: theme.current.colors.primary,
                                        justifyContent: "center",
                                    },
                                    shadowStyles.default,
                                ]}>
                                <Text size={"medium"} color={"onPrimary"} bold={false}>
                                    Value: {option.value.toString()}
                                </Text>
                            </View>
                            {!edit && (
                                <ImageButton
                                    size={24}
                                    icon="remove-outline"
                                    onPress={() => operationForm.removeOption(option.name)}
                                />
                            )}
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
};

export default OptionOperationForm;
