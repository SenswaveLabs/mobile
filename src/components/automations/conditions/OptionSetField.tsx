import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import React, { FC } from "react";
import type { ViewInstance } from "react-native";

export interface OptionSetFieldProps {
    title: string;
    options: string[];
    values: string[];
    onChange(values: string[]): void;
    error?: string;
    disabled?: boolean;
    triggerRef?: React.RefObject<ViewInstance | null>;
}

/** Chooses several operation option names; `values` keep the operation's option order. */
const OptionSetField: FC<OptionSetFieldProps> = ({
    title,
    options,
    values,
    onChange,
    error,
    disabled = false,
    triggerRef,
}) => {
    const chosen = options.filter((name) => values.includes(name));
    const toggle = (name: string) => {
        if (disabled) return;
        const selected = values.includes(name);
        onChange(
            options.filter((option) => (option === name ? !selected : values.includes(option))),
        );
    };

    return (
        <BottomSheetSelect
            title={title}
            value={chosen.length ? chosen.join(", ") : "Choose options"}
            multiple
            multiline
            disabled={disabled || options.length === 0}
            error={error}
            triggerRef={triggerRef}
            options={options.map((name) => ({
                label: name,
                selected: values.includes(name),
                onPress: () => toggle(name),
            }))}
        />
    );
};

export default OptionSetField;
