import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import { getOperationLabel } from "@/utils/operationLabels";
import Button from "@/components/common/Button";
import FormSection from "@/components/common/FormSection";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDeviceList, OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationTriggerDraft } from "@/types/AutomationsTypes";
import { OperationToConditionMap } from "@/types/AutomationsTypes";
import { ListResponse } from "@/utils/httpClient";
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

interface AutomationTriggerFormProps {
    /** Operations that already trigger this automation; they are not offered again. */
    usedOperationIds: string[];
    pending: boolean;
    accepted: boolean;
    actionError?: string;
    onSubmit(value: AutomationTriggerDraft): Promise<void>;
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

const AutomationTriggerForm: FC<AutomationTriggerFormProps> = ({
    usedOperationIds,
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
    const [loadStatus, setLoadStatus] = useState<"idle" | "loading" | "loaded" | "error">("idle");
    const [deviceError, setDeviceError] = useState("");
    const [operationError, setOperationError] = useState("");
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
    const lastSubmitted = useRef<AutomationTriggerDraft | undefined>(undefined);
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
    const resetOperation = () => {
        setOperationId("");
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
        resetOperation();
        if (currentDevices.current.some((device) => device.id === nextDeviceId))
            void loadOperations(nextDeviceId);
        else setLoadStatus("idle");
    };

    const selectOperation = (nextOperationId: string) => {
        if (locked()) return;
        const operation = currentOperations.current.find((item) => item.id === nextOperationId);
        if (!operation) return;
        setOperationId(operation.id);
        setOperationError("");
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
        const device = currentDevices.current.find((item) => item.id === selectedDevice.current);
        const operation = currentOperations.current.find(
            (item) => item.id === operationId && !usedOperationIds.includes(item.id),
        );
        if (!device) setDeviceError("Select a current device.");
        if (!operation) setOperationError("Select an operation for this device.");
        if (!device || !operation) {
            focusSelection(!device ? deviceInput.current : operationInput.current);
            return;
        }

        const value: AutomationTriggerDraft = {
            type: "Operation",
            operationId: operation.id,
            operationName: operation.name,
        };
        lastSubmitted.current = value;
        submitLock.current = true;
        submittingRef.current = true;
        setSubmitting(true);
        setLocalActionError("");
        try {
            await onSubmit(value);
        } catch {
            setLocalActionError("Couldn't add this trigger. Try again.");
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
    // Labels are built from the full list, so a name keeps the same marker when others are hidden.
    const available = operations.filter((operation) => !usedOperationIds.includes(operation.id));
    const operationOptions = available.map((operation) => ({
        label: getOperationLabel(operation, operations),
        selected: operation.id === operationId,
        onPress: () => selectOperation(operation.id),
    }));
    const deviceName = devices.find((device) => device.id === deviceId)?.name ?? "Select a device";
    const operationName =
        operationOptions.find((option) => option.selected)?.label ?? "Select an operation";

    return (
        <KeyboardAwareScrollView
            ref={scrollRef}
            bottomOffset={keyboardOffset}
            keyboardShouldPersistTaps="handled"
            style={[styles.screen, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}>
            <View ref={contentRef} collapsable={false} style={styles.layout}>
                <FormSection
                    title="Add trigger"
                    helper="Choose a device operation. The automation is checked each time its value changes.">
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
                    {deviceId !== "" &&
                        loadStatus === "loaded" &&
                        operations.length > 0 &&
                        available.length === 0 && (
                            <Text style={[styles.message, { color: colors.authMuted }]}>
                                Every operation of this device already triggers this automation.
                                Select another device.
                            </Text>
                        )}
                    {deviceId !== "" && loadStatus === "loaded" && available.length > 0 && (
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
                        name={accepted ? "Return to automation" : "Add trigger"}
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

export default AutomationTriggerForm;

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
    feedback: { gap: 12 },
});
