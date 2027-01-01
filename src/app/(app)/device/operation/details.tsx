import { reviewWarning } from "@/utils/automationRules";
import { errorCodes, requestFailure } from "@/utils/requestFailure";
import Button from "@/components/common/Button";
import ResourceHeader from "@/components/headers/ResourceHeader";
import ContentSection from "@/components/common/ContentSection";
import Loading from "@/components/common/Loading";
import Text from "@/components/common/Text";
import OperationForm, { type OperationChanges } from "@/components/device/operation/OperationForm";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { PortalHost } from "@rn-primitives/portal";
import { CircleAlert, Info } from "lucide-react-native";
import React, { FC, useCallback, useEffect, useId, useRef, useState } from "react";
import {
    AccessibilityInfo,
    Modal as NativeModal,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import type { OperationListDto } from "@/contexts/custom/DeviceListProvider";
import type { OperationDto, OperationType } from "@/types/DeviceTypes";
import { useDevicePermissions } from "@/hooks/useDevicePermissions";

interface OperationRead {
    operationId: string;
    operation?: OperationDto;
    loading: boolean;
    error?: string;
}

interface OperationCatalogRead {
    key: string;
    operations?: OperationListDto[];
    loading: boolean;
    error?: string;
}

type DeviceRole = "Owner" | "Manage" | "Display" | "Unknown";

interface DeleteTarget {
    operationId: string;
    deviceId: string;
    homeId: string;
    role: Exclude<DeviceRole, "Display" | "Unknown">;
}

const operationTypes: OperationType[] = [
    "Boolean",
    "Number",
    "Integer",
    "Text",
    "HexColor",
    "Options",
];

const SAVED = "Operation saved.";
const SAVE_FAILED = "Couldn't save this operation. Check your connection and try again.";
const saveFailures: Record<string, string> = {
    DataSourceReferenceAlreadyInUse: "Another device now uses this topic. Choose a different one.",
    DataSourceReferenceNotFound: "This topic no longer exists. Choose a different one.",
    BrokerNotFound: "This home has no data source. Connect one in the home settings.",
    OperationNotFound: "This operation no longer exists.",
    OperationValidationFailed: "These values can't be saved. Check the JSON path.",
};

const normalizeId = (value?: string | string[]) => {
    const id = Array.isArray(value) ? value[0] : value;
    return typeof id === "string" && id.trim() ? id : undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === "object" && !Array.isArray(value);

const isOperationConfiguration = (value: unknown, type: OperationType) => {
    if (value == null) return true;
    if (!isRecord(value)) return false;

    const isScalar = (item: unknown) =>
        typeof item === "string" ||
        typeof item === "boolean" ||
        (typeof item === "number" && Number.isFinite(item));
    if (
        (value.isJson !== undefined && typeof value.isJson !== "boolean") ||
        (value.saveOnUserAction !== undefined && typeof value.saveOnUserAction !== "boolean") ||
        (value.jsonNames !== undefined &&
            (!Array.isArray(value.jsonNames) ||
                !value.jsonNames.every((name) => typeof name === "string")))
    )
        return false;

    if (type === "Number" || type === "Integer") {
        if (
            (value.min !== undefined &&
                (typeof value.min !== "number" || !Number.isFinite(value.min))) ||
            (value.max !== undefined &&
                (typeof value.max !== "number" || !Number.isFinite(value.max)))
        )
            return false;
    }
    if (type === "Number" && value.decimalSeparator !== undefined) {
        if (typeof value.decimalSeparator !== "string") return false;
    }
    if (type === "Boolean") {
        if (
            (value.trueValue !== undefined && !isScalar(value.trueValue)) ||
            (value.falseValue !== undefined && !isScalar(value.falseValue))
        )
            return false;
    }
    if (
        type === "Options" &&
        value.options !== undefined &&
        (!Array.isArray(value.options) ||
            !value.options.every(
                (option) =>
                    isRecord(option) && typeof option.name === "string" && isScalar(option.value),
            ))
    )
        return false;

    return true;
};

const isOperationDto = (value: unknown, operationId: string): value is OperationDto => {
    if (!isRecord(value)) return false;
    const type = value.type as OperationType;
    return (
        value.id === operationId &&
        typeof value.name === "string" &&
        typeof value.topic === "string" &&
        operationTypes.includes(type) &&
        isOperationConfiguration(value.configuration, type)
    );
};

const isOperationListDto = (value: unknown): value is OperationListDto =>
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    operationTypes.includes(value.type as OperationType);

const catalogKey = (deviceId: string, homeId: string, role: DeviceRole) =>
    JSON.stringify([deviceId, homeId, role]);

const Details: FC = () => {
    const router = useRouter();
    const httpClient = useHttpClient();
    const { operationId: operationParam, deviceId: deviceParam } = useLocalSearchParams<{
        operationId?: string | string[];
        deviceId?: string | string[];
    }>();
    const operationId = normalizeId(operationParam);
    const deviceId = normalizeId(deviceParam);
    const home = useHomes();
    const devices = useDeviceList();
    const device = useDevice();
    const automationList = useAutomationList();
    const homeId = home.current?.id;
    const permissions = useDevicePermissions(deviceId);
    const role: DeviceRole = permissions.owns
        ? "Owner"
        : permissions.manages
          ? "Manage"
          : home.current
            ? "Display"
            : "Unknown";
    const canManage = role === "Owner" || role === "Manage";
    const deviceIsCurrentHomeMember =
        !!deviceId && devices.devices.some((device) => device.id === deviceId);
    const canReadOperationCatalog =
        !!deviceId &&
        !!homeId &&
        !home.loading &&
        canManage &&
        !devices.loading &&
        !devices.error &&
        deviceIsCurrentHomeMember;
    const currentCatalogKey =
        canManage && deviceId && homeId ? catalogKey(deviceId, homeId, role) : undefined;
    const dialogHost = `operation-delete-${useId()}`;

    const active = useRef(false);
    const focusGeneration = useRef(0);
    const pending = useRef(false);
    const recoveryPending = useRef(false);
    const returnPending = useRef(false);
    const acceptedDelete = useRef<DeleteTarget | null>(null);
    const refreshedAfterDelete = useRef(false);
    const returnedAfterDelete = useRef(false);
    const saves = useRef(0);
    const operationReadRef = useRef<OperationRead | undefined>(undefined);
    const catalogReadRef = useRef<OperationCatalogRead | undefined>(undefined);
    const confirmationRef = useRef<DeleteTarget | null>(null);
    const routeContextRef = useRef({
        operationId,
        deviceId,
        homeId,
        role,
        homeLoading: home.loading,
    });
    const devicesRef = useRef(devices);
    const deviceRef = useRef(device);
    const [operationRead, setOperationRead] = useState<OperationRead>();
    const [catalogRead, setCatalogRead] = useState<OperationCatalogRead>();
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [catalogAttempt, setCatalogAttempt] = useState(0);
    const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteTarget | null>(null);
    const [mutationPending, setMutationPending] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveFeedback, setSaveFeedback] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const [deleteRetryTarget, setDeleteRetryTarget] = useState<DeleteTarget | null>(null);
    const [returnError, setReturnError] = useState("");
    const [recoveryLoading, setRecoveryLoading] = useState(false);

    operationReadRef.current = operationRead;
    catalogReadRef.current = catalogRead;
    confirmationRef.current = deleteConfirmation;
    routeContextRef.current = { operationId, deviceId, homeId, role, homeLoading: home.loading };
    devicesRef.current = devices;
    deviceRef.current = device;

    const detail = operationRead?.operationId === operationId ? operationRead : undefined;
    const currentCatalog = catalogRead?.key === currentCatalogKey ? catalogRead : undefined;
    const operationIsOnDevice =
        currentCatalog?.loading === false &&
        !currentCatalog.error &&
        currentCatalog.operations?.some((item) => item.id === operationId) === true;
    // A repeated catalog read keeps the known rows, so it never closes an open draft.
    const canEdit =
        canManage &&
        deviceIsCurrentHomeMember &&
        currentCatalog?.operations?.some((item) => item.id === operationId) === true;
    const sameFocus = (generation: number) =>
        active.current && focusGeneration.current === generation;
    const sameRoute = (target: DeleteTarget) => {
        const current = routeContextRef.current;
        return (
            current.operationId === target.operationId &&
            current.deviceId === target.deviceId &&
            current.homeId === target.homeId &&
            current.role === target.role &&
            !current.homeLoading
        );
    };
    const hasTarget = (target: DeleteTarget, accepted = false) => {
        const currentDetail = operationReadRef.current;
        const currentCatalogRead = catalogReadRef.current;
        const devicesNow = devicesRef.current;
        return (
            sameRoute(target) &&
            currentDetail?.operationId === target.operationId &&
            currentDetail.operation?.id === target.operationId &&
            !devicesNow.loading &&
            !devicesNow.error &&
            devicesNow.devices.some((device) => device.id === target.deviceId) &&
            (accepted ||
                (currentCatalogRead?.key ===
                    catalogKey(target.deviceId, target.homeId, target.role) &&
                    !currentCatalogRead.loading &&
                    !currentCatalogRead.error &&
                    currentCatalogRead.operations?.some(
                        (item) => item.id === target.operationId,
                    ) === true))
        );
    };
    const captureTarget = (): DeleteTarget | undefined =>
        operationId && deviceId && homeId && (role === "Owner" || role === "Manage")
            ? { operationId, deviceId, homeId, role }
            : undefined;

    const loadOperation = async (requestedId: string, generation: number) => {
        const previous = operationReadRef.current;
        const savesBefore = saves.current;
        setOperationRead({
            operationId: requestedId,
            operation: previous?.operationId === requestedId ? previous.operation : undefined,
            loading: true,
        });
        try {
            const response = await httpClient.get(
                `v1/devices/operations/${encodeURIComponent(requestedId)}`,
            );
            if (!response.isSuccess || !response.response)
                throw new Error("Operation request failed");
            const body: unknown = await response.response.json();
            if (!isOperationDto(body, requestedId)) throw new Error("Invalid operation response");
            // This answer may be older than a save that finished in the meantime.
            if (saves.current !== savesBefore) {
                setOperationRead((read) => read && { ...read, loading: false });
                return;
            }
            if (!sameFocus(generation) || routeContextRef.current.operationId !== requestedId)
                return;
            setOperationRead({ operationId: requestedId, operation: body, loading: false });
        } catch {
            if (!sameFocus(generation) || routeContextRef.current.operationId !== requestedId)
                return;
            setOperationRead({
                operationId: requestedId,
                operation: previous?.operationId === requestedId ? previous.operation : undefined,
                loading: false,
                error: "Failed to load operation details. Try again.",
            });
        }
    };

    const loadOperationCatalog = async (
        targetDeviceId: string,
        targetHomeId: string,
        targetRole: Exclude<DeviceRole, "Display" | "Unknown">,
        generation: number,
    ) => {
        const key = catalogKey(targetDeviceId, targetHomeId, targetRole);
        const previous = catalogReadRef.current;
        setCatalogRead({
            key,
            operations: previous?.key === key ? previous.operations : undefined,
            loading: true,
        });
        try {
            const response = await httpClient.get(
                `v1/devices/operations/display?deviceId=${encodeURIComponent(targetDeviceId)}&size=2147483647`,
            );
            if (!response.isSuccess || !response.response)
                throw new Error("Operation catalog request failed");
            const body: unknown = await response.response.json();
            if (
                !isRecord(body) ||
                !Array.isArray(body.items) ||
                !body.items.every(isOperationListDto)
            )
                throw new Error("Invalid operation catalog response");
            const items: OperationListDto[] = body.items;
            if (
                !sameFocus(generation) ||
                routeContextRef.current.deviceId !== targetDeviceId ||
                routeContextRef.current.homeId !== targetHomeId ||
                routeContextRef.current.role !== targetRole
            )
                return;
            setCatalogRead({ key, operations: items, loading: false });
        } catch {
            if (
                !sameFocus(generation) ||
                routeContextRef.current.deviceId !== targetDeviceId ||
                routeContextRef.current.homeId !== targetHomeId ||
                routeContextRef.current.role !== targetRole
            )
                return;
            setCatalogRead({
                key,
                operations: previous?.key === key ? previous.operations : undefined,
                loading: false,
                error: "Couldn't verify the operation on this device. Try again.",
            });
        }
    };

    const returnAfterDelete = async (target: DeleteTarget, generation: number) => {
        if (
            acceptedDelete.current !== target ||
            returnedAfterDelete.current ||
            returnPending.current ||
            !sameFocus(generation) ||
            !hasTarget(target, true)
        )
            return;
        returnPending.current = true;
        setReturnError("");
        try {
            if (router.canGoBack()) router.back();
            else
                router.replace({
                    pathname: "/device/widget/list",
                    params: { deviceId: target.deviceId },
                });
            returnedAfterDelete.current = true;
        } catch {
            if (sameFocus(generation) && hasTarget(target, true))
                setReturnError("Operation deleted. Couldn't return to operations. Try again.");
        } finally {
            returnPending.current = false;
        }
    };

    const recoverAcceptedDelete = async (target: DeleteTarget, generation: number) => {
        if (
            acceptedDelete.current !== target ||
            returnedAfterDelete.current ||
            recoveryPending.current ||
            !sameFocus(generation) ||
            !hasTarget(target, true)
        )
            return;
        recoveryPending.current = true;
        setRecoveryLoading(true);
        setReturnError("");
        try {
            if (!refreshedAfterDelete.current) {
                let refreshed = false;
                try {
                    refreshed = await devicesRef.current.refreshDevice(target.deviceId);
                } catch {
                    // Deletion was accepted; refresh failure cannot reopen it.
                }
                if (!refreshed) {
                    if (sameFocus(generation) && hasTarget(target, true))
                        setReturnError(
                            "Operation deleted. Couldn't refresh this device. Try again.",
                        );
                    return;
                }
                refreshedAfterDelete.current = true;
            }
            if (sameFocus(generation) && hasTarget(target, true))
                await returnAfterDelete(target, generation);
        } finally {
            recoveryPending.current = false;
            setRecoveryLoading(false);
            resumeAfterFocusChanged(generation);
        }
    };

    const recoverAcceptedDeleteRef = useRef(recoverAcceptedDelete);
    recoverAcceptedDeleteRef.current = recoverAcceptedDelete;

    const resumeAfterFocusChanged = (attemptedGeneration: number) => {
        const target = acceptedDelete.current;
        const generation = focusGeneration.current;
        if (
            generation === attemptedGeneration ||
            !target ||
            !sameFocus(generation) ||
            pending.current ||
            recoveryPending.current ||
            returnedAfterDelete.current ||
            !hasTarget(target, true)
        )
            return;
        void recoverAcceptedDeleteRef.current(target, generation);
    };

    const deleteOperation = async (target: DeleteTarget, generation: number) => {
        if (
            pending.current ||
            !sameFocus(generation) ||
            acceptedDelete.current === target ||
            !hasTarget(target)
        )
            return;
        pending.current = true;
        setMutationPending(true);
        setDeleteError("");
        setDeleteRetryTarget(null);
        let accepted = false;
        let failure = "Couldn't delete this operation. Try again.";
        try {
            const response = await httpClient.delete(
                `v1/devices/operations/${encodeURIComponent(target.operationId)}`,
            );
            if (!response.isSuccess) {
                failure = requestFailure(response, failure);
                throw new Error("Operation deletion failed");
            }
            acceptedDelete.current = target;
            accepted = true;
            refreshedAfterDelete.current = false;
            returnedAfterDelete.current = false;
            const key = catalogKey(target.deviceId, target.homeId, target.role);
            setCatalogRead((previous) =>
                previous?.key === key
                    ? {
                          ...previous,
                          operations: previous.operations?.filter(
                              (item) => item.id !== target.operationId,
                          ),
                      }
                    : previous,
            );
            setReturnError("");
        } catch {
            if (sameFocus(generation) && hasTarget(target)) {
                setDeleteError(failure);
                setDeleteRetryTarget(target);
            }
        } finally {
            pending.current = false;
            setMutationPending(false);
            resumeAfterFocusChanged(generation);
        }
        if (accepted) await recoverAcceptedDelete(target, generation);
    };

    const saveOperation = async (changes: OperationChanges, topic?: string) => {
        const target = captureTarget();
        const generation = focusGeneration.current;
        if (!target || pending.current || acceptedDelete.current || !sameFocus(generation)) return;
        pending.current = true;
        setSaving(true);
        setSaveFeedback("");
        let feedback = SAVE_FAILED;
        try {
            const response = await httpClient.patch(
                `v1/devices/operations/${encodeURIComponent(target.operationId)}`,
                changes,
            );
            if (response.isSuccess) {
                saves.current++;
                const { name, dataPointId, ...configuration } = changes;
                setOperationRead(
                    (read) =>
                        read?.operation && {
                            ...read,
                            operation: {
                                ...read.operation,
                                name: name ?? read.operation.name,
                                topic: dataPointId && topic ? topic : read.operation.topic,
                                configuration: {
                                    ...read.operation.configuration,
                                    ...configuration,
                                },
                            },
                        },
                );
                feedback = SAVED;
                // The save stays accepted when these reads fail.
                void devicesRef.current.refreshDevice(target.deviceId).catch(() => {});
                if (deviceRef.current.deviceId === target.deviceId)
                    void deviceRef.current.refresh(false).catch(() => {});
            } else {
                const code = (await errorCodes(response)).find((item) => item in saveFailures);
                feedback = code ? saveFailures[code] : requestFailure(response, SAVE_FAILED);
            }
        } catch {
            // The message for a failed connection is already set.
        } finally {
            pending.current = false;
            setSaving(false);
        }
        if (!sameRoute(target)) return;
        setSaveFeedback(feedback);
        if (feedback === SAVED) AccessibilityInfo.announceForAccessibility(SAVED);
    };

    const openDeleteConfirmation = () => {
        const target = captureTarget();
        if (
            !target ||
            !active.current ||
            pending.current ||
            acceptedDelete.current ||
            !hasTarget(target)
        )
            return;
        setDeleteError("");
        setDeleteRetryTarget(null);
        setDeleteConfirmation(target);
    };

    const confirmDelete = (target: DeleteTarget | null) => {
        if (
            !target ||
            confirmationRef.current !== target ||
            pending.current ||
            !sameFocus(focusGeneration.current) ||
            !hasTarget(target)
        )
            return;
        setDeleteConfirmation(null);
        return deleteOperation(target, focusGeneration.current);
    };

    const retryDelete = () => {
        if (pending.current || !active.current) return;
        const accepted = acceptedDelete.current;
        if (accepted && sameRoute(accepted) && hasTarget(accepted, true))
            return void recoverAcceptedDeleteRef.current(accepted, focusGeneration.current);
        if (deleteRetryTarget && hasTarget(deleteRetryTarget))
            void deleteOperation(deleteRetryTarget, focusGeneration.current);
    };

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            const generation = ++focusGeneration.current;
            setDeleteConfirmation(null);
            const accepted = acceptedDelete.current;
            if (accepted && sameRoute(accepted)) {
                void recoverAcceptedDeleteRef.current(accepted, generation);
            } else if (operationId) {
                void loadOperation(operationId, generation);
                if (canReadOperationCatalog && currentCatalogKey && deviceId && homeId)
                    void loadOperationCatalog(
                        deviceId,
                        homeId,
                        role as Exclude<DeviceRole, "Display" | "Unknown">,
                        generation,
                    );
            }
            return () => {
                active.current = false;
                focusGeneration.current++;
                setDeleteConfirmation(null);
            };
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [
            operationId,
            deviceId,
            homeId,
            role,
            home.loading,
            canReadOperationCatalog,
            currentCatalogKey,
            loadAttempt,
            catalogAttempt,
        ]),
    );

    useEffect(() => setSaveFeedback(""), [operationId]);

    useEffect(() => {
        setDeleteConfirmation(null);
        setDeleteError("");
        setDeleteRetryTarget(null);
        const accepted = acceptedDelete.current;
        if (!accepted || !sameRoute(accepted)) setReturnError("");
    }, [
        operationId,
        deviceId,
        homeId,
        role,
        home.loading,
        devices.loading,
        devices.error,
        deviceIsCurrentHomeMember,
        operationIsOnDevice,
    ]);

    if (!operationId) {
        return (
            <View style={styles.recovery}>
                <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                    <AlertDescription>Operation not found.</AlertDescription>
                </Alert>
            </View>
        );
    }

    // Managers wait for the catalog too, so the form does not change from text to fields.
    const checkingAccess =
        permissions.loading ||
        (canReadOperationCatalog && !currentCatalog?.operations && !currentCatalog?.error);
    if (!detail || (detail.loading && !detail.operation)) return <Loading />;
    if (detail.operation && checkingAccess) return <Loading />;
    if (!detail.operation) {
        return (
            <View style={styles.recovery}>
                <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                    <AlertDescription>Failed to load operation details.</AlertDescription>
                </Alert>
                <Button
                    name="Retry"
                    type="brand-outline"
                    loading={detail.loading}
                    disabled={!active.current}
                    onPress={() => {
                        if (active.current && routeContextRef.current.operationId === operationId)
                            setLoadAttempt((attempt) => attempt + 1);
                    }}
                />
            </View>
        );
    }

    const operation = detail.operation;
    const acceptedTarget = acceptedDelete.current;
    const acceptedForCurrentRoute =
        acceptedTarget?.operationId === operationId &&
        acceptedTarget.deviceId === deviceId &&
        acceptedTarget.homeId === homeId &&
        acceptedTarget.role === role &&
        hasTarget(acceptedTarget, true);
    const returnLabel = refreshedAfterDelete.current ? "Return to operations" : "Retry";

    const readRecovery = detail.error ? (
        <View style={styles.actionSlot}>
            <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                <AlertDescription>
                    Couldn't refresh operation details. Showing the saved details.
                </AlertDescription>
            </Alert>
            <Button
                name="Retry"
                type="brand-outline"
                loading={detail.loading}
                disabled={!active.current}
                onPress={() => {
                    if (active.current && routeContextRef.current.operationId === operationId)
                        setLoadAttempt((attempt) => attempt + 1);
                }}
            />
        </View>
    ) : null;

    const managementContent =
        canManage && deviceId ? (
            <ContentSection
                title="Delete operation"
                helper="Delete this operation with its history and widgets."
                separated
                actions={
                    <View style={styles.actionSlot}>
                        {acceptedForCurrentRoute ? (
                            <>
                                <Text size="small" color="onBackground">
                                    Operation deleted.
                                </Text>
                                {returnError ? (
                                    <Alert
                                        icon={CircleAlert}
                                        variant="destructive"
                                        accessibilityRole="alert">
                                        <AlertDescription>{returnError}</AlertDescription>
                                    </Alert>
                                ) : null}
                                <Button
                                    name={returnLabel}
                                    type="brand-outline"
                                    loading={recoveryLoading || returnPending.current}
                                    disabled={
                                        recoveryLoading || returnPending.current || !active.current
                                    }
                                    onPress={() =>
                                        void recoverAcceptedDeleteRef.current(
                                            acceptedTarget!,
                                            focusGeneration.current,
                                        )
                                    }
                                />
                            </>
                        ) : devices.loading || home.loading ? (
                            <Text size="small" color="onBackground">
                                Checking that this device belongs to the current home.
                            </Text>
                        ) : devices.error ? (
                            <>
                                <Alert
                                    icon={CircleAlert}
                                    variant="destructive"
                                    accessibilityRole="alert">
                                    <AlertDescription>
                                        Couldn't verify that this device belongs to the current
                                        home.
                                    </AlertDescription>
                                </Alert>
                                <Button
                                    name="Retry"
                                    type="brand-outline"
                                    loading={devices.loading}
                                    disabled={pending.current || !active.current || devices.loading}
                                    onPress={() => {
                                        if (active.current && !pending.current)
                                            void devices.refresh();
                                    }}
                                />
                            </>
                        ) : !deviceIsCurrentHomeMember ? (
                            <Alert
                                icon={CircleAlert}
                                variant="destructive"
                                accessibilityRole="alert">
                                <AlertDescription>
                                    This device isn't available in the current home.
                                </AlertDescription>
                            </Alert>
                        ) : currentCatalog?.loading || !currentCatalog ? (
                            <Text size="small" color="onBackground">
                                Checking this device's operations.
                            </Text>
                        ) : currentCatalog.error ? (
                            <>
                                <Alert
                                    icon={CircleAlert}
                                    variant="destructive"
                                    accessibilityRole="alert">
                                    <AlertDescription>
                                        Couldn't verify this operation on the device.
                                    </AlertDescription>
                                </Alert>
                                <Button
                                    name="Retry"
                                    type="brand-outline"
                                    loading={currentCatalog.loading}
                                    disabled={
                                        pending.current || !active.current || currentCatalog.loading
                                    }
                                    onPress={() => {
                                        if (active.current && !pending.current)
                                            setCatalogAttempt((attempt) => attempt + 1);
                                    }}
                                />
                            </>
                        ) : !operationIsOnDevice ? (
                            <Alert
                                icon={CircleAlert}
                                variant="destructive"
                                accessibilityRole="alert">
                                <AlertDescription>
                                    This operation isn't available on the bound device.
                                </AlertDescription>
                            </Alert>
                        ) : deleteError ? (
                            <>
                                <Alert
                                    icon={CircleAlert}
                                    variant="destructive"
                                    accessibilityRole="alert">
                                    <AlertDescription>{deleteError}</AlertDescription>
                                </Alert>
                                <Button
                                    name="Retry"
                                    type="brand-outline"
                                    loading={mutationPending}
                                    disabled={mutationPending || !active.current}
                                    onPress={retryDelete}
                                />
                            </>
                        ) : (
                            <Button
                                name="Delete operation"
                                type="brand-destructive"
                                loading={mutationPending}
                                disabled={mutationPending || saving || !active.current}
                                onPress={openDeleteConfirmation}
                            />
                        )}
                    </View>
                }
            />
        ) : null;

    const target = captureTarget();
    const isConfirming = !!deleteConfirmation;
    const closeConfirmation = () => setDeleteConfirmation(null);

    return (
        <AlertDialog
            open={isConfirming}
            onOpenChange={(open) => {
                if (!open) closeConfirmation();
                else openDeleteConfirmation();
            }}
            asChild>
            <View collapsable={false} style={styles.screen}>
                <ResourceHeader
                    name={operation.name}
                    kind="Operation"
                    context={[
                        operation.type,
                        devices.devices.find((item) => item.id === deviceId)?.name,
                    ]}
                />
                <NativeModal
                    visible={isConfirming}
                    transparent
                    statusBarTranslucent
                    navigationBarTranslucent
                    accessibilityViewIsModal
                    onRequestClose={closeConfirmation}>
                    <PortalHost name={dialogHost} />
                </NativeModal>
                <AlertDialogContent
                    portalHost={dialogHost}
                    accessibilityViewIsModal
                    className="max-w-md"
                    style={styles.dialogContent}>
                    <ScrollView style={styles.dialogBody}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete “{operation.name}”?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {[
                                    "Its history and its widgets will be permanently deleted. A device tile or presence that uses it goes back to default.",
                                    reviewWarning(
                                        automationList.automations,
                                        automationList.error ? undefined : [operationId],
                                    ),
                                    "This action cannot be undone.",
                                ].join("\n\n")}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                    </ScrollView>
                    <AlertDialogFooter className="flex-col sm:flex-col">
                        <AlertDialogCancel asChild>
                            <Button
                                name="Cancel"
                                type="brand-outline"
                                loading={false}
                                disabled={mutationPending}
                                onPress={closeConfirmation}
                            />
                        </AlertDialogCancel>
                        <AlertDialogAction asChild>
                            <Button
                                name="Delete operation"
                                type="brand-destructive"
                                loading={mutationPending}
                                disabled={mutationPending || !target}
                                onPress={() => confirmDelete(deleteConfirmation)}
                            />
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
                <OperationForm
                    key={operationId}
                    deviceId={deviceId}
                    mode={canEdit ? "edit" : "view"}
                    disabled={mutationPending || acceptedForCurrentRoute}
                    pending={saving}
                    onSubmit={saveOperation}
                    onChange={() => setSaveFeedback("")}
                    feedback={
                        saveFeedback ? (
                            <Alert
                                icon={saveFeedback === SAVED ? Info : CircleAlert}
                                variant={saveFeedback === SAVED ? "default" : "destructive"}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite">
                                <AlertDescription>{saveFeedback}</AlertDescription>
                            </Alert>
                        ) : undefined
                    }
                    initName={operation.name}
                    initTopic={operation.topic}
                    initType={operation.type}
                    initConfiguration={operation.configuration}
                    children={
                        <View>
                            {readRecovery}
                            {managementContent}
                        </View>
                    }
                />
            </View>
        </AlertDialog>
    );
};

export default Details;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    recovery: {
        flex: 1,
        justifyContent: "center",
        gap: 16,
        padding: 24,
        maxWidth: 448,
        width: "100%",
        alignSelf: "center",
    },
    actionSlot: { gap: 12 },
    dialogContent: { maxHeight: "90%" },
    dialogBody: { flexShrink: 1 },
});
