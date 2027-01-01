import React, { FC, ReactNode, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import Button from "@/components/common/Button";
import ContentSection from "@/components/common/ContentSection";
import FormSection from "@/components/common/FormSection";
import Input from "@/components/common/Input";
import { useWidgetDetails, type AddWidgetDto } from "@/contexts/custom/WidgetDetailsProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { keyboardOffset } from "@/styles/defaultStyles";
import type { WidgetType } from "@/types/DeviceTypes";
import ButtonForm from "./forms/ButtonForm";
import DisplayForm from "./forms/DisplayForms";
import SliderForm from "./forms/SliderForm";
import RadioForm from "./forms/Radio/RadioForm";
import SwitchForm from "./forms/SwitchForm";
import ColorForm from "./forms/ColorForm";

interface WidgetFormProps {
    /** May return the reason why the API refused the name. */
    onSubmit: (values: AddWidgetDto) => Promise<string | void>;
    /** Changes a saved widget. Its operation and type are fixed. */
    edit?: boolean;
    pending?: boolean;
    disabled?: boolean;
    feedback?: ReactNode;
    returnAction?: ReactNode;
    onChange?: () => void;
    children?: ReactNode;
}

const WidgetForm: FC<WidgetFormProps> = ({
    onSubmit,
    edit = false,
    pending = false,
    disabled = false,
    feedback,
    returnAction,
    onChange,
    children,
}) => {
    const details = useWidgetDetails();
    const { colors } = useTheme().current;
    const nameRef = useRef<TextInputInstance>(null);
    const submitting = useRef(false);
    const [submittingState, setSubmittingState] = useState(false);
    const [refusedName, setRefusedName] = useState({ name: "", reason: "" });
    const busy = pending || submittingState;
    const widget = details.widget;
    const operation = details.operation;
    const { available = [], unavailable = [] } = details.widgetTypes ?? {};
    const unchanged = edit && Object.keys(details.toUpdateDto()).length === 0;
    const nameError =
        details.errors.nameError || (widget?.name === refusedName.name ? refusedName.reason : "");

    useEffect(() => {
        details.validateDto();
        // The provider owns validation; only changed base fields trigger it here.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widget?.name, widget?.type]);

    useEffect(() => {
        onChange?.();
    }, [widget?.configuration, onChange]);

    const submit = async () => {
        if (disabled || pending || submitting.current || unchanged) return;
        if (!details.validateDto(true)) {
            const length = widget?.name.trim().length ?? 0;
            if (length < 3 || length > 64) nameRef.current?.focus();
            return;
        }
        submitting.current = true;
        setSubmittingState(true);
        try {
            const reason = await onSubmit(details.toAddDto());
            if (reason) {
                setRefusedName({ name: widget?.name ?? "", reason });
                nameRef.current?.focus();
            }
        } finally {
            submitting.current = false;
            setSubmittingState(false);
        }
    };

    const changeType = (type: WidgetType) => {
        if (edit || disabled || busy || submitting.current || !widget || type === widget.type)
            return;
        if (!available.includes(type)) return;
        details.setAdditionalValidation(null);
        details.setWidget({ ...widget, type, configuration: {} });
        onChange?.();
    };

    if (!widget || !operation) return null;

    const field = (label: string, value: string, helper?: string) => (
        <View style={styles.summary}>
            <Text style={[styles.label, { color: colors.authForeground }]}>{label}</Text>
            <Text style={[styles.value, { color: colors.authForeground }]}>{value}</Text>
            {!!helper && <Text style={[styles.helper, { color: colors.authMuted }]}>{helper}</Text>}
        </View>
    );

    const formProps = { disabled: disabled || busy };
    const submitAction = (
        <>
            {feedback}
            {returnAction ?? (
                <Button
                    name={edit ? "Save changes" : "Create widget"}
                    type="auth"
                    loading={busy}
                    disabled={busy || disabled || unchanged}
                    onPress={submit}
                />
            )}
        </>
    );

    return (
        <KeyboardAwareScrollView
            bottomOffset={keyboardOffset}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
                <FormSection
                    title={edit ? undefined : "Create widget"}
                    helper={
                        edit ? undefined : "Choose how this operation appears on your dashboards."
                    }
                    actions={edit && submitAction}>
                    {!edit && field("Operation", operation.name, operation.type)}
                    <Input
                        title="Name"
                        placeholder="Widget name"
                        value={widget.name}
                        error={nameError}
                        variant="auth"
                        inputRef={nameRef}
                        editable={!disabled}
                        accessibilityState={{ busy }}
                        returnKeyType="go"
                        submitBehavior="submit"
                        onSubmitEditing={submit}
                        setValue={(name) => {
                            if (disabled || busy || submitting.current) return;
                            details.setWidget({ ...widget, name });
                            onChange?.();
                        }}
                    />
                    {!edit && (
                        <BottomSheetSelect
                            title="Widget type"
                            sheetTitle="Choose widget type"
                            value={widget.type}
                            disabled={disabled || busy}
                            options={available.map((type) => ({
                                label: type,
                                selected: widget.type === type,
                                onPress: () => changeType(type),
                            }))}
                            more={{
                                showLabel: "Show unavailable types",
                                hideLabel: "Hide unavailable types",
                                options: unavailable.map(({ type, reason }) => ({
                                    label: type,
                                    description: reason,
                                    disabled: true,
                                    selected: false,
                                    onPress: () => {},
                                })),
                            }}
                        />
                    )}
                    <View key={widget.type}>
                        {widget.type === "Button" && <ButtonForm {...formProps} />}
                        {widget.type === "Display" && <DisplayForm {...formProps} />}
                        {widget.type === "Slider" && <SliderForm {...formProps} />}
                        {widget.type === "Radio" && <RadioForm {...formProps} />}
                        {widget.type === "Switch" && <SwitchForm />}
                        {widget.type === "Color" && <ColorForm />}
                    </View>
                </FormSection>
                {edit && (
                    <ContentSection
                        title="Operation and type"
                        helper="These are fixed after creation."
                        separated>
                        <View style={styles.fixed}>
                            {field("Operation", `${operation.name} · ${operation.type}`)}
                            {field("Widget type", widget.type)}
                        </View>
                    </ContentSection>
                )}
                {!edit && <View style={styles.actions}>{submitAction}</View>}
                {children}
            </View>
        </KeyboardAwareScrollView>
    );
};

export default WidgetForm;

const styles = StyleSheet.create({
    scrollContent: {
        flexGrow: 1,
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 24,
    },
    content: { flexGrow: 1, width: "100%", maxWidth: 448 },
    actions: { paddingTop: 32, gap: 12, marginTop: "auto" },
    summary: { gap: 4 },
    fixed: { gap: 16, paddingTop: 8 },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    value: { fontSize: 16, lineHeight: 24 },
    helper: { fontSize: 14, lineHeight: 20 },
});
