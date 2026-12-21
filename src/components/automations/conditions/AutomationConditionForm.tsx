import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import { getOperationLabel } from "@/utils/operationLabels";
import Button from "@/components/common/Button";
import FormSection from "@/components/common/FormSection";
import OptionSetField from "@/components/automations/conditions/OptionSetField";
import OperationValueField from "@/components/device/widgets/forms/OperationValueField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDeviceList, OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationConditionDraft, OperationToConditionMap } from "@/types/AutomationsTypes";
import type { OperationDto } from "@/types/DeviceTypes";
import { ListResponse } from "@/utils/httpClient";
import { isConsumedOperation } from "@/utils/operationValidation";
import {
    defaultOperationValue,
    hasBoundedRange,
    operationOptions as optionNames,
    validateOperationValue,
    type OperationValue,
} from "@/utils/operationValue";
import { CircleAlert } from "lucide-react-native";
import React, { FC, useRef, useState } from "react";
import {
    KeyboardAwareScrollView,
    type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import {
    AccessibilityInfo,
    findNodeHandle,
    StyleSheet,
    View,
    type ViewInstance,
} from "react-native";
import { keyboardOffset } from "@/styles/defaultStyles";

interface AutomationConditionFormProps {
    pending: boolean;
    accepted: boolean;
    actionError?: string;
    onSubmit(value: AutomationConditionDraft): Promise<void>;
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

const boundDefaults = (operation: OperationDto) => {
    if (!hasBoundedRange(operation)) return { min: undefined, max: undefined };
    const { min, max } = operation.configuration as { min: number; max: number };
    return { min, max };
};

const AutomationConditionForm: FC<AutomationConditionFormProps> = ({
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
    const [configuration, setConfiguration] = useState<OperationDto | undefined>(undefined);
    const [configStatus, setConfigStatus] = useState<"idle" | "loading" | "loaded" | "error">(
        "idle",
    );
    const [value, setValue] = useState<OperationValue | undefined>(undefined);
    const [minValue, setMinValue] = useState<number | undefined>(undefined);
    const [maxValue, setMaxValue] = useState<number | undefined>(undefined);
    const [optionValues, setOptionValues] = useState<string[]>([]);
    const [loadStatus, setLoadStatus] = useState<"idle" | "loading" | "loaded" | "error">("idle");
    const [deviceError, setDeviceError] = useState("");
    const [operationError, setOperationError] = useState("");
    const [valueError, setValueError] = useState("");
    const [minError, setMinError] = useState("");
    const [maxError, setMaxError] = useState("");
    const [localActionError, setLocalActionError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const requestVersion = useRef(0);
    const operationVersion = useRef(0);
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
    const selectedOperation = useRef("");
    const lastSubmitted = useRef<AutomationConditionDraft | undefined>(undefined);
    const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
    const contentRef = useRef<ViewInstance>(null);
    const deviceInput = useRef<ViewInstance>(null);
    const operationInput = useRef<ViewInstance>(null);
    const optionsInput = useRef<ViewInstance>(null);
    const valueInput = useRef<ViewInstance>(null);
    const minInput = useRef<ViewInstance>(null);
    const maxInput = useRef<ViewInstance>(null);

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
    const clearValues = () => {
        setValue(undefined);
        setMinValue(undefined);
        setMaxValue(undefined);
        setOptionValues([]);
        setValueError("");
        setMinError("");
        setMaxError("");
    };
    const resetValue = () => {
        operationVersion.current++;
        selectedOperation.current = "";
        setOperationId("");
        setConfiguration(undefined);
        setConfigStatus("idle");
        clearValues();
        setOperationError("");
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

    const loadConfiguration = async (requestedOperationId: string) => {
        const version = ++operationVersion.current;
        const current = () =>
            version === operationVersion.current &&
            selectedOperation.current === requestedOperationId;
        setConfigStatus("loading");
        setConfiguration(undefined);
        clearValues();
        try {
            const response = await httpClient.get(
                `v1/devices/operations/${encodeURIComponent(requestedOperationId)}`,
            );
            if (!current()) return;
            if (!response.isSuccess || !response.response) throw new Error("operation read failed");
            const data: unknown = await response.response.json();
            if (!current()) return;
            if (!isConsumedOperation(data, requestedOperationId))
                throw new Error("invalid operation");
            setConfiguration(data);
            const { min, max } = boundDefaults(data);
            setMinValue(min);
            setMaxValue(max);
            setValue(
                data.type === "Boolean" || data.type === "Text" || data.type === "HexColor"
                    ? defaultOperationValue(data)
                    : undefined,
            );
            setOptionValues([]);
            setOperationError("");
            setConfigStatus("loaded");
        } catch {
            if (current()) {
                setConfiguration(undefined);
                setConfigStatus("error");
            }
        }
    };

    const selectOperation = (nextOperationId: string) => {
        if (locked()) return;
        const operation = currentOperations.current.find((item) => item.id === nextOperationId);
        if (!operation) return;
        selectedOperation.current = operation.id;
        setOperationId(operation.id);
        setOperationError("");
        setLocalActionError("");
        void loadConfiguration(operation.id);
    };

    const edit = (apply: () => void) => {
        if (locked()) return;
        apply();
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
        setMinError("");
        setMaxError("");
        const device = currentDevices.current.find((item) => item.id === selectedDevice.current);
        const operation = currentOperations.current.find((item) => item.id === operationId);
        if (!device) setDeviceError("Select a current device.");
        if (!operation) setOperationError("Select an operation for this device.");
        if (!device || !operation) {
            focusSelection(!device ? deviceInput.current : operationInput.current);
            return;
        }
        if (configStatus !== "loaded" || !configuration || configuration.id !== operation.id) {
            setOperationError(
                configStatus === "loading"
                    ? "Wait for this operation to finish loading."
                    : "Load this operation before adding the condition.",
            );
            focusSelection(operationInput.current);
            return;
        }

        const identity = { operationId: operation.id, operationName: operation.name };
        let draft: AutomationConditionDraft;
        switch (OperationToConditionMap[configuration.type]) {
            case "Number": {
                const fromError = validateOperationValue(configuration, minValue);
                const toError = validateOperationValue(configuration, maxValue);
                if (!fromError && !toError && (minValue as number) >= (maxValue as number)) {
                    setMinError("Minimum must be less than maximum.");
                    setMaxError("Maximum must be greater than minimum.");
                    focusSelection(minInput.current);
                    return;
                }
                if (fromError || toError) {
                    setMinError(fromError);
                    setMaxError(toError);
                    focusSelection(fromError ? minInput.current : maxInput.current);
                    return;
                }
                draft = {
                    ...identity,
                    type: "Number",
                    configuration: { min: minValue as number, max: maxValue as number },
                };
                break;
            }
            case "Option": {
                const values = optionNames(configuration).filter((name) =>
                    optionValues.includes(name),
                );
                if (!values.length) {
                    setValueError("Choose at least one option.");
                    focusSelection(optionsInput.current);
                    return;
                }
                draft = { ...identity, type: "Option", configuration: { values } };
                break;
            }
            case "Boolean":
            case "Text": {
                const invalid = validateOperationValue(configuration, value);
                if (invalid) {
                    setValueError(invalid);
                    focusSelection(valueInput.current);
                    return;
                }
                draft =
                    configuration.type === "Boolean"
                        ? {
                              ...identity,
                              type: "Boolean",
                              configuration: { value: value as boolean },
                          }
                        : { ...identity, type: "Text", configuration: { value: value as string } };
                break;
            }
            default:
                setOperationError("This operation is not supported.");
                return;
        }

        lastSubmitted.current = draft;
        submitLock.current = true;
        submittingRef.current = true;
        setSubmitting(true);
        setLocalActionError("");
        try {
            await onSubmit(draft);
        } catch {
            setLocalActionError("Couldn't add this condition. Try again.");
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
    const conditionType = configuration ? OperationToConditionMap[configuration.type] : undefined;

    return (
        <KeyboardAwareScrollView
            ref={scrollRef}
            bottomOffset={keyboardOffset}
            keyboardShouldPersistTaps="handled"
            style={[styles.screen, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}>
            <View ref={contentRef} collapsable={false} style={styles.layout}>
                <FormSection
                    title="Add condition"
                    helper="Choose a device operation and the value that meets this condition.">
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
                        <BottomSheetSelect
                            title="Operation"
                            value={operationName}
                            multiline
                            options={operationOptions}
                            disabled={effectivePending || accepted}
                            error={operationError}
                            triggerRef={operationInput}
                        />
                    )}
                    {operationId !== "" && configStatus === "loading" && (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.message, { color: colors.authMuted }]}>
                            Loading operation…
                        </Text>
                    )}
                    {operationId !== "" && configStatus === "error" && (
                        <View style={styles.feedback}>
                            <Text
                                accessibilityRole="alert"
                                style={[styles.message, { color: colors.error }]}>
                                Couldn't load this operation. Try again.
                            </Text>
                            <Button
                                name="Retry"
                                type="brand-outline"
                                loading={false}
                                disabled={effectivePending || accepted}
                                onPress={() => {
                                    if (!locked()) void loadConfiguration(operationId);
                                }}
                            />
                        </View>
                    )}
                    {operationId !== "" &&
                        configStatus === "loaded" &&
                        configuration &&
                        (conditionType === "Boolean" || conditionType === "Text") && (
                            <OperationValueField
                                operation={configuration}
                                value={value}
                                onChange={(next) =>
                                    edit(() => {
                                        setValue(next);
                                        setValueError("");
                                    })
                                }
                                title="Required value"
                                error={valueError || undefined}
                                disabled={effectivePending}
                                readOnly={accepted}
                                fieldRef={valueInput}
                                onSubmitEditing={() => void submit()}
                            />
                        )}
                    {operationId !== "" &&
                        configStatus === "loaded" &&
                        configuration &&
                        conditionType === "Number" && (
                            <View style={styles.numericFields}>
                                <OperationValueField
                                    operation={configuration}
                                    value={minValue}
                                    onChange={(next) =>
                                        edit(() => {
                                            setMinValue(
                                                typeof next === "number" ? next : undefined,
                                            );
                                            setMinError("");
                                        })
                                    }
                                    title="From"
                                    error={minError || undefined}
                                    disabled={effectivePending}
                                    readOnly={accepted}
                                    fieldRef={minInput}
                                />
                                <OperationValueField
                                    operation={configuration}
                                    value={maxValue}
                                    onChange={(next) =>
                                        edit(() => {
                                            setMaxValue(
                                                typeof next === "number" ? next : undefined,
                                            );
                                            setMaxError("");
                                        })
                                    }
                                    title="To"
                                    error={maxError || undefined}
                                    disabled={effectivePending}
                                    readOnly={accepted}
                                    fieldRef={maxInput}
                                />
                            </View>
                        )}
                    {operationId !== "" &&
                        configStatus === "loaded" &&
                        configuration &&
                        conditionType === "Option" && (
                            <OptionSetField
                                title="Required values"
                                options={optionNames(configuration)}
                                values={optionValues}
                                onChange={(next) =>
                                    edit(() => {
                                        setOptionValues(next);
                                        setValueError("");
                                    })
                                }
                                error={valueError || undefined}
                                disabled={effectivePending || accepted}
                                triggerRef={optionsInput}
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
                        name={accepted ? "Return to automation" : "Add condition"}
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

export default AutomationConditionForm;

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
    numericFields: { gap: 24 },
    message: { fontSize: 14, lineHeight: 20 },
    feedback: { gap: 12 },
});
