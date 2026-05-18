import React from "react";
import { View } from "react-native";
import Dropdown, { Option } from "@/components/common/Dropdown";
import Input from "@/components/common/Input";

const NumericTypeCheckOptions: Option[] = [
    { name: "Enable Range Check", value: "check" },
    { name: "Disable Range Check", value: "nocheck" },
];

const SeparatorOptions: Option[] = [
    { name: "Dot (.)", value: "." },
    { name: "Comma (,)", value: "," },
];

interface NumericOperationFormProps {
    edit: boolean;
    showSeparator: boolean;
    separator: string;
    typeCheck: string;
    minValue: number;
    maxValue: number;
    minValueError: string;
    onSeparatorChange: (value: string) => void;
    onTypeCheckChange: (value: string) => void;
    onMinValueChange: (value: number) => void;
    onMaxValueChange: (value: number) => void;
}

const NumericOperationForm = ({
    edit,
    showSeparator,
    separator,
    typeCheck,
    minValue,
    maxValue,
    minValueError,
    onSeparatorChange,
    onTypeCheckChange,
    onMinValueChange,
    onMaxValueChange,
}: NumericOperationFormProps) => {
    return (
        <>
            {showSeparator && (
                <Dropdown
                    title={"Separator Type"}
                    options={SeparatorOptions}
                    selectedValue={separator}
                    onSelected={onSeparatorChange}
                    disablePress={edit}
                    marginStyles={{ marginBottom: 10 }}
                />
            )}

            {!edit && (
                <Dropdown
                    title={"Numeric Value Check"}
                    options={NumericTypeCheckOptions}
                    selectedValue={typeCheck}
                    onSelected={onTypeCheckChange}
                    marginStyles={{ marginBottom: 10 }}
                />
            )}

            {typeCheck === "check" && (
                <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
                    <View style={{ width: "50%" }}>
                        <Input
                            error={minValueError}
                            value={minValue.toString()}
                            title="Min Value"
                            placeholder="0"
                            setValue={(value: string) => onMinValueChange(Number(value))}
                            editable={!edit}
                        />
                    </View>
                    <View style={{ width: "50%" }}>
                        <Input
                            error={""}
                            value={maxValue.toString()}
                            title="Max Value"
                            placeholder="100"
                            setValue={(value: string) => onMaxValueChange(Number(value))}
                            editable={!edit}
                        />
                    </View>
                </View>
            )}
        </>
    );
};

export default NumericOperationForm;
