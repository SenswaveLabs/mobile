import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import ColorPickerField from "@/components/common/ColorPickerField";
import Input from "@/components/common/Input";
import InputNumber from "@/components/common/InputNumber";
import Slider from "@/components/common/Slider";
import { useTheme } from "@/contexts/ThemeProvider";
import {
    OperationValue,
    operationOptions,
    roundSliderValue,
    sliderFits,
    sliderStep,
    ValueOperation,
} from "@/utils/operationValue";
import React, { FC, useEffect, useState } from "react";
import { StyleSheet, Text, View, type TextInputInstance, type ViewInstance } from "react-native";

export interface OperationValueFieldProps {
    operation: ValueOperation;
    value: OperationValue | undefined;
    onChange(value: OperationValue | undefined): void;
    title: string;
    error?: string;
    /** Busy: shows the state and blocks changes. */
    disabled?: boolean;
    /** Saved value: blocks changes. */
    readOnly?: boolean;
    /** Receives the field's focusable control, so forms can focus the first invalid field. */
    fieldRef?: React.RefObject<ViewInstance | null>;
    /** Text keyboard "done" action. */
    onSubmitEditing?(): void;
}

const OperationValueField: FC<OperationValueFieldProps> = ({
    operation,
    value,
    onChange,
    title,
    error,
    disabled = false,
    readOnly = false,
    fieldRef,
    onSubmitEditing,
}) => {
    const { colors } = useTheme().current;
    const locked = disabled || readOnly;
    const change = (next: OperationValue | undefined) => {
        if (!locked) onChange(next);
    };
    const slider = sliderFits(operation);
    const inputRef = fieldRef as React.Ref<TextInputInstance> | undefined;
    const [sliding, setSliding] = useState<number | undefined>(
        typeof value === "number" ? value : undefined,
    );
    useEffect(() => setSliding(typeof value === "number" ? value : undefined), [value]);

    const support = !!error && (
        <Text accessibilityLiveRegion="polite" style={[styles.support, { color: colors.error }]}>
            {error}
        </Text>
    );

    if (operation.type === "Text")
        return (
            <Input
                variant="auth"
                title={title}
                placeholder="Enter a value"
                value={typeof value === "string" ? value : ""}
                setValue={change}
                error={error ?? ""}
                editable={!readOnly}
                accessibilityState={{ busy: disabled }}
                autoCapitalize="none"
                inputRef={inputRef}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={onSubmitEditing ? () => onSubmitEditing() : undefined}
            />
        );

    if ((operation.type === "Number" || operation.type === "Integer") && slider) {
        const { min, max } = operation.configuration as {
            min: number;
            max: number;
        };
        return (
            <View style={styles.field}>
                <View style={styles.sliderHeader}>
                    <Text ref={fieldRef} style={[styles.label, { color: colors.authForeground }]}>
                        {title}
                    </Text>
                    {/* The slider announces its own value; this readout is visual only. */}
                    <Text style={[styles.readout, { color: colors.authForeground }]}>
                        {sliding === undefined ? "—" : String(sliding)}
                    </Text>
                </View>
                <Slider
                    min={min}
                    max={max}
                    step={sliderStep(operation)}
                    initialValue={typeof value === "number" ? value : min}
                    value={sliding ?? min}
                    unknown={value === undefined}
                    onValueChange={(next: number) => {
                        if (!locked) setSliding(roundSliderValue(operation, next));
                    }}
                    onValueSlided={(next: number) => change(roundSliderValue(operation, next))}
                    accessibilityLabel={title}
                    disabled={locked}
                />
                {support}
            </View>
        );
    }

    if (operation.type === "Number" || operation.type === "Integer") {
        const { min, max } = (operation.configuration ?? {}) as {
            min?: number;
            max?: number;
        };
        return (
            <InputNumber
                variant="auth"
                title={title}
                placeholder="Enter a number"
                value={typeof value === "number" ? value : undefined}
                onChange={change}
                error={error}
                integer={operation.type === "Integer"}
                min={min}
                max={max}
                required
                editable={!readOnly}
                disabled={disabled}
                inputRef={inputRef}
            />
        );
    }

    if (operation.type === "Boolean" || operation.type === "Options") {
        const choices: { label: string; value: OperationValue }[] =
            operation.type === "Boolean"
                ? [
                      { label: "True", value: true },
                      { label: "False", value: false },
                  ]
                : operationOptions(operation).map((name) => ({
                      label: name,
                      value: name,
                  }));
        const selected = choices.find((choice) => choice.value === value);
        return (
            <View style={styles.field}>
                <BottomSheetSelect
                    title={title}
                    value={selected?.label ?? String(value || "Choose an option")}
                    disabled={readOnly || disabled || choices.length === 0}
                    busy={disabled}
                    triggerRef={fieldRef}
                    options={choices.map((choice) => ({
                        label: choice.label,
                        selected: choice.value === value,
                        onPress: () => change(choice.value),
                    }))}
                />
                {support}
            </View>
        );
    }

    if (operation.type === "HexColor")
        return (
            <View ref={fieldRef} collapsable={false}>
                <ColorPickerField
                    title={title}
                    value={typeof value === "string" ? value : ""}
                    disabled={disabled}
                    readOnly={readOnly}
                    error={error}
                    onConfirm={(hex: string) => {
                        if (locked) return false;
                        onChange(hex);
                        return true;
                    }}
                />
            </View>
        );

    return null;
};

export default OperationValueField;

const styles = StyleSheet.create({
    field: { gap: 6 },
    sliderHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    readout: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: "600",
        fontVariant: ["tabular-nums"],
    },
    support: { fontSize: 14, lineHeight: 20 },
});
