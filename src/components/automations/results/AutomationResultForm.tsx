import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import { getOperationLabel } from "@/utils/operationLabels";
import { readOperationOptions } from "@/components/automations/operationOptions";
import { parseResultValue } from "@/utils/automationRules";
import Button from "@/components/common/Button";
import FormSection from "@/components/common/FormSection";
import Input from "@/components/common/Input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDeviceList, OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationResultDraft } from "@/types/AutomationsTypes";
import { OperationToConditionMap } from "@/types/AutomationsTypes";
import { ListResponse } from "@/utils/httpClient";
import { Check, CircleAlert } from "lucide-react-native";
import React, { FC, useRef, useState } from "react";
import {
    KeyboardAwareScrollView,
    type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import {
    AccessibilityInfo,
    findNodeHandle,
    Pressable,
    StyleSheet,
    View,
    type ViewInstance,
} from "react-native";
import { keyboardOffset } from "@/styles/defaultStyles";

interface AutomationResultFormProps {
    pending: boolean;
    accepted: boolean;
    actionError?: string;
    onSubmit(value: AutomationResultDraft): Promise<void>;
}

const isOperation = (value: unknown): value is OperationListDto => {
    if (!value || typeof value !== "object") return false;
    const operation = value as OperationListDto;
    return (
        typeof operation.id === "string" &&
        operation.id.length > 0 &&
        typeof operation.name === "string" &&
        typeof operation.type === "string" &&
        Object.prototype.hasOwnProperty.call(OperationToConditionMap, operation.type)
    );
};

const AutomationResultForm: FC<AutomationResultFormProps> = ({
    pending,
    accepted,
    actionError,
    onSubmit,
}) => {
    const { colors } = useTheme().current;
    const httpClient = useHttpClient();
    const { devices, loading: devicesLoading, error: devicesError, refresh } = useDeviceList();
    const [deviceId, setDeviceId] = useState("");
    const [operations, setOperations] = useState<OperationListDto[]>([]);
    const [operationId, setOperationId] = useState("");
    const [valueToSend, setValueToSend] = useState("");
    const [isOn, setIsOn] = useState(true);
    const [optionNames, setOptionNames] = useState<string[]>([]);
    const [optionStatus, setOptionStatus] = useState<"idle" | "loading" | "loaded" | "error">(
        "idle",
    );
    const optionVersion = useRef(0);
    const selectedOperation = useRef("");
    const [loadStatus, setLoadStatus] = useState<"idle" | "loading" | "loaded" | "error">("idle");
    const [deviceError, setDeviceError] = useState("");
    const [operationError, setOperationError] = useState("");
    const [valueError, setValueError] = useState("");
    const [localActionError, setLocalActionError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const requestVersion = useRef(0);
    const selectedDevice = useRef(deviceId);
    selectedDevice.current = deviceId;
    const currentDevices = useRef(devices);
    currentDevices.current = devices;
    const currentOperations = useRef(operations);
    currentOperations.current = operations;
    const pendingRef = useRef(pending);
    pendingRef.current = pending;
    const acceptedRef = useRef(accepted);
    acceptedRef.current = accepted;
    const submittingRef = useRef(false);
    const submitLock = useRef(false);
    const lastSubmitted = useRef<AutomationResultDraft | undefined>(undefined);
    const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
    const contentRef = useRef<ViewInstance>(null);
    const deviceInput = useRef<ViewInstance>(null);
    const operationInput = useRef<ViewInstance>(null);

    const locked = () => pendingRef.current || submittingRef.current || acceptedRef.current;
    const focusSelection = (input: ViewInstance | null) => {
        if (!input || !contentRef.current) return;
        input.measureLayout(contentRef.current, (_left, top) => {
            if (!contentRef.current || locked()) return;
            // Leave space above the trigger for its label.
            scrollRef.current?.scrollTo({ y: Math.max(0, top - 32), animated: false });
            const tag = findNodeHandle(input);
            if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
        });
    };
    const resetOptions = () => {
        optionVersion.current++;
        setOptionNames([]);
        setOptionStatus("idle");
    };
    const loadOptions = async (requestedOperationId: string) => {
        const version = ++optionVersion.current;
        const current = () =>
            version === optionVersion.current && selectedOperation.current === requestedOperationId;
        setOptionStatus("loading");
        try {
            const names = await readOperationOptions(httpClient, requestedOperationId);
            if (!current()) return;
            setOptionNames(names);
            setOptionStatus("loaded");
        } catch {
            if (current()) setOptionStatus("error");
        }
    };
    const resetValue = () => {
        selectedOperation.current = "";
        resetOptions();
        setIsOn(true);
        setOperationId("");
        setValueToSend("");
        setOperationError("");
        setValueError("");
        setLocalActionError("");
    };

    const loadOperations = async (requestedDeviceId: string) => {
        const version = ++requestVersion.current;
        setLoadStatus("loading");
        setOperations([]);
        currentOperations.current = [];
        try {
            const response = await httpClient.get(
                `v1/devices/operations/display?deviceId=${encodeURIComponent(requestedDeviceId)}&size=2147483647`,
            );
            if (version !== requestVersion.current || selectedDevice.current !== requestedDeviceId)
                return;
            if (!response.isSuccess || !response.response)
                throw new Error("operation request failed");
            const data = (await response.response.json()) as ListResponse<OperationListDto>;
            if (version !== requestVersion.current || selectedDevice.current !== requestedDeviceId)
                return;
            if (!Array.isArray(data?.items) || !data.items.every(isOperation))
                throw new Error("invalid operation collection");
            currentOperations.current = data.items;
            setOperations(data.items);
            setLoadStatus("loaded");
        } catch {
            if (
                version === requestVersion.current &&
                selectedDevice.current === requestedDeviceId
            ) {
                setOperations([]);
                currentOperations.current = [];
                setLoadStatus("error");
            }
        }
    };

    const selectDevice = (nextDeviceId: string) => {
        if (locked()) return;
        selectedDevice.current = nextDeviceId;
        requestVersion.current++;
        setDeviceId(nextDeviceId);
        setOperations([]);
        currentOperations.current = [];
        setLoadStatus(nextDeviceId ? "loading" : "idle");
        setDeviceError("");
        resetValue();
        if (currentDevices.current.some((device) => device.id === nextDeviceId))
            void loadOperations(nextDeviceId);
        else setLoadStatus("idle");
    };

    const selectOperation = (nextOperationId: string) => {
        if (locked()) return;
        const operation = currentOperations.current.find((item) => item.id === nextOperationId);
        if (!operation) return;
        selectedOperation.current = operation.id;
        resetOptions();
        setIsOn(true);
        setOperationId(operation.id);
        if (operation.type === "Options") void loadOptions(operation.id);
        setValueToSend("");
        setOperationError("");
        setValueError("");
        setLocalActionError("");
    };

    const changeValue = (value: string) => {
        if (locked()) return;
        setValueToSend(value);
        setValueError("");
        setLocalActionError("");
    };

    const submit = async () => {
        if (acceptedRef.current) {
            if (!submitLock.current && lastSubmitted.current) {
                submitLock.current = true;
                try {
                    await onSubmit(lastSubmitted.current);
                } finally {
                    submitLock.current = false;
                }
            }
            return;
        }
        if (locked() || submitLock.current) return;
        setDeviceError("");
        setOperationError("");
        setValueError("");
        const device = currentDevices.current.find((item) => item.id === selectedDevice.current);
        const operation = currentOperations.current.find((item) => item.id === operationId);
        if (!device) setDeviceError("Select a current device.");
        if (!operation) setOperationError("Select an operation for this device.");
        if (!device || !operation) {
            if (valueToSend.length === 0) setValueError("Enter a value to send.");
            focusSelection(!device ? deviceInput.current : operationInput.current);
            return;
        }
        // The backend accepts only what the operation accepts: true/false, a number, or text.
        let sent: AutomationResultDraft["configuration"]["value"];
        if (operation.type === "Boolean") sent = isOn;
        else if (operation.type === "Options") {
            if (optionStatus !== "loaded") return;
            if (!optionNames.includes(valueToSend)) {
                setValueError("Select an option to send.");
                return;
            }
            sent = valueToSend;
        } else {
            const parsed = parseResultValue(operation.type, valueToSend);
            if ("error" in parsed) {
                setValueError(parsed.error);
                return;
            }
            sent = parsed.value;
        }

        const value: AutomationResultDraft = {
            type: "Operation",
            operationId: operation.id,
            operationName: operation.name,
            configuration: { value: sent },
        };
        lastSubmitted.current = value;
        submitLock.current = true;
        submittingRef.current = true;
        setSubmitting(true);
        setLocalActionError("");
        try {
            await onSubmit(value);
        } catch {
            setLocalActionError("Couldn't add this result. Try again.");
        } finally {
            submittingRef.current = false;
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const effectivePending = pending || submitting;
    const activeActionError = actionError || localActionError;
    const deviceOptions = devices.map((device) => ({
        label: device.name,
        selected: device.id === deviceId,
        onPress: () => selectDevice(device.id),
    }));
    const operationOptions = operations.map((operation) => ({
        label: getOperationLabel(operation, operations),
        selected: operation.id === operationId,
        onPress: () => selectOperation(operation.id),
    }));
    const deviceName = devices.find((device) => device.id === deviceId)?.name ?? "Select a device";
    const operationName =
        operationOptions.find((option) => option.selected)?.label ?? "Select an operation";
    const operationType = operations.find((operation) => operation.id === operationId)?.type;
    const numeric = operationType === "Number" || operationType === "Integer";
    const choiceStyle = (selected: boolean) => [
        styles.choice,
        {
            backgroundColor: selected ? colors.authPrimary : colors.authFieldBackground,
            borderColor: selected ? colors.authOnPrimary : colors.authBorder,
            borderWidth: selected ? 2 : 1,
        },
    ];

    return (
        <KeyboardAwareScrollView
            ref={scrollRef}
            bottomOffset={keyboardOffset}
            keyboardShouldPersistTaps="handled"
            style={[styles.screen, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}>
            <View ref={contentRef} collapsable={false} style={styles.layout}>
                <FormSection
                    title="Add result"
                    helper="Choose a device operation and the value it should receive.">
                    <BottomSheetSelect
                        title="Device"
                        value={deviceName}
                        options={deviceOptions}
                        disabled={effectivePending || accepted}
                        error={deviceError}
                        triggerRef={deviceInput}
                    />
                    {devicesLoading && (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.message, { color: colors.authMuted }]}>
                            Loading devices…
                        </Text>
                    )}
                    {!devicesLoading && !!devicesError && (
                        <View style={styles.feedback}>
                            <Text
                                accessibilityRole="alert"
                                style={[styles.message, { color: colors.error }]}>
                                {devicesError}
                            </Text>
                            <Button
                                name="Retry devices"
                                type="brand-outline"
                                loading={false}
                                disabled={effectivePending || accepted}
                                onPress={() => void refresh()}
                            />
                        </View>
                    )}
                    {!devicesLoading && !devicesError && !devices.length && (
                        <Text style={[styles.message, { color: colors.authMuted }]}>
                            No devices available.
                        </Text>
                    )}
                    {deviceId !== "" && loadStatus === "loading" && (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.message, { color: colors.authMuted }]}>
                            Loading operations…
                        </Text>
                    )}
                    {deviceId !== "" && loadStatus === "error" && (
                        <View style={styles.feedback}>
                            <Text
                                accessibilityRole="alert"
                                style={[styles.message, { color: colors.error }]}>
                                Couldn't load operations. Try again.
                            </Text>
                            <Button
                                name="Retry"
                                type="brand-outline"
                                loading={false}
                                disabled={effectivePending || accepted}
                                onPress={() => void loadOperations(deviceId)}
                            />
                        </View>
                    )}
                    {deviceId !== "" && loadStatus === "loaded" && operations.length === 0 && (
                        <Text style={[styles.message, { color: colors.authMuted }]}>
                            This device does not have any operations. Select another device or
                            create an operation for it.
                        </Text>
                    )}
                    {deviceId !== "" && loadStatus === "loaded" && operations.length > 0 && (
                        <>
                            <BottomSheetSelect
                                title="Operation"
                                value={operationName}
                                multiline
                                options={operationOptions}
                                disabled={effectivePending || accepted}
                                error={operationError}
                                triggerRef={operationInput}
                            />
                        </>
                    )}
                    {operationType === "Boolean" && (
                        <View style={styles.valueField}>
                            <Text style={[styles.label, { color: colors.authForeground }]}>
                                Value to send
                            </Text>
                            <View
                                accessibilityRole="radiogroup"
                                accessibilityLabel="Value to send"
                                style={styles.choices}>
                                {[true, false].map((value) => {
                                    const label = value ? "On" : "Off";
                                    const selected = isOn === value;
                                    return (
                                        <Pressable
                                            key={label}
                                            accessibilityRole="radio"
                                            accessibilityLabel={label}
                                            accessibilityState={{
                                                checked: selected,
                                                selected,
                                                disabled: effectivePending || accepted,
                                            }}
                                            disabled={effectivePending || accepted}
                                            onPress={() => {
                                                if (locked()) return;
                                                setIsOn(value);
                                                setLocalActionError("");
                                            }}
                                            style={choiceStyle(selected)}>
                                            {selected && (
                                                <Check
                                                    size={18}
                                                    color={colors.authOnPrimary}
                                                    accessible={false}
                                                />
                                            )}
                                            <Text
                                                style={{
                                                    color: selected
                                                        ? colors.authOnPrimary
                                                        : colors.authForeground,
                                                }}>
                                                {label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    )}
                    {operationType === "Options" && optionStatus === "loading" && (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.message, { color: colors.authMuted }]}>
                            Loading options…
                        </Text>
                    )}
                    {operationType === "Options" && optionStatus === "error" && (
                        <View style={styles.feedback}>
                            <Text
                                accessibilityRole="alert"
                                style={[styles.message, { color: colors.error }]}>
                                Couldn't load the options of this operation. Try again.
                            </Text>
                            <Button
                                name="Retry options"
                                type="brand-outline"
                                loading={false}
                                disabled={effectivePending || accepted}
                                onPress={() => void loadOptions(operationId)}
                            />
                        </View>
                    )}
                    {operationType === "Options" && optionStatus === "loaded" && (
                        <BottomSheetSelect
                            title="Option to send"
                            value={valueToSend || "Select an option"}
                            options={optionNames.map((name) => ({
                                label: name,
                                selected: name === valueToSend,
                                onPress: () => changeValue(name),
                            }))}
                            disabled={effectivePending || accepted}
                            error={valueError}
                        />
                    )}
                    {operationType !== "Boolean" && operationType !== "Options" && (
                        <Input
                            title="Value to send"
                            placeholder={numeric ? "Enter a number" : "Enter exact value"}
                            value={valueToSend}
                            setValue={changeValue}
                            error={valueError}
                            variant="auth"
                            keyboardType={numeric ? "numeric" : undefined}
                            editable={!accepted}
                            returnKeyType="done"
                            submitBehavior="submit"
                            onSubmitEditing={submit}
                        />
                    )}
                </FormSection>
                <View style={styles.actions}>
                    {!!activeActionError && (
                        <Alert
                            icon={CircleAlert}
                            variant="destructive"
                            accessibilityRole="alert"
                            accessibilityLiveRegion="polite">
                            <AlertDescription>{activeActionError}</AlertDescription>
                        </Alert>
                    )}
                    <Button
                        name={accepted ? "Return to automation" : "Add result"}
                        type="auth"
                        loading={effectivePending}
                        disabled={effectivePending}
                        onPress={submit}
                    />
                </View>
            </View>
        </KeyboardAwareScrollView>
    );
};

export default AutomationResultForm;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: {
        flexGrow: 1,
        width: "100%",
        maxWidth: 448,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 16,
    },
    layout: { flexGrow: 1 },
    actions: { marginTop: "auto", paddingTop: 24, gap: 12 },
    message: { fontSize: 14, lineHeight: 20 },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    valueField: { gap: 8 },
    choices: { flexDirection: "row", gap: 8 },
    choice: {
        flex: 1,
        minWidth: 0,
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
    },
    feedback: { gap: 12 },
});
