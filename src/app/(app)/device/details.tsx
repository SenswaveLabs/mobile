import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { reviewWarning } from "@/utils/automationRules";
import { requestFailure } from "@/utils/requestFailure";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ContentSection from "@/components/common/ContentSection";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/Button";
import DeviceForm, { DeviceFormRef } from "@/components/device/DeviceForm";
import DeviceDashboardsPane from "@/components/device/settings/DeviceDashboardsPane";
import DevicePowerSection from "@/components/device/settings/DevicePowerSection";
import DeviceSharingPane from "@/components/device/settings/DeviceSharingPane";
import DeviceWidgetsPane from "@/components/device/settings/DeviceWidgetsPane";
import SettingsTabs, {
    DeviceSettingsTab,
    toDeviceSettingsTab,
} from "@/components/device/settings/SettingsTabs";
import DefaultHeader from "@/components/headers/DefaultHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Device, useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { isConsumedDevice, isUnreadableDevice, isUnreadableType } from "@/utils/deviceReadings";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CircleAlert } from "lucide-react-native";
import { useDevicePermissions } from "@/hooks/useDevicePermissions";

interface DeleteTarget {
    deviceId: string;
    homeId: string;
}

function Details() {
    const router = useRouter();
    const httpClient = useHttpClient();
    const { deviceId: deviceParam, tab: tabParam } = useLocalSearchParams<{
        deviceId?: string | string[];
        tab?: string | string[];
    }>();
    const [selectedTab, setTab] = useState<DeviceSettingsTab>(() => toDeviceSettingsTab(tabParam));
    const requestedDeviceId = Array.isArray(deviceParam) ? deviceParam[0] : deviceParam;
    const deviceId =
        typeof requestedDeviceId === "string" && requestedDeviceId.trim()
            ? requestedDeviceId
            : undefined;
    const home = useHomes();
    const homeId = home.current?.id;
    const formRef = useRef<DeviceFormRef>(null);
    const pending = useRef(false);
    const active = useRef(false);
    const focusGeneration = useRef(0);
    const acceptedDelete = useRef<DeleteTarget | null>(null);
    const recoveryPending = useRef(false);
    const refreshedAfterDelete = useRef(false);
    const returnedAfterDelete = useRef(false);
    const [mutationPending, setMutationPending] = useState(false);
    const [loading, setLoading] = useState(true);
    const [device, setDevice] = useState<Device>();
    // After a deletion the list no longer has the device, but its own read still has the access.
    const permissions = useDevicePermissions(
        deviceId,
        device?.id === deviceId ? device?.permissions : undefined,
    );
    const canManage = permissions.manages;
    const tab = selectedTab === "sharing" && !permissions.owns ? "overview" : selectedTab;
    const [loadedDeviceId, setLoadedDeviceId] = useState<string>();
    const [loadedHomeId, setLoadedHomeId] = useState<string>();
    const [failedDeviceId, setFailedDeviceId] = useState<string>();
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteTarget | null>(null);
    const [deleteError, setDeleteError] = useState("");
    const [deleteRetryTarget, setDeleteRetryTarget] = useState<DeleteTarget | null>(null);
    const [hasChanges, setHasChanges] = useState(false);
    const devices = useDeviceList();
    const automationList = useAutomationList();
    const [operationIds, setOperationIds] = useState<string[]>();
    const currentHomeDevicesRef = useRef(devices.devices);
    currentHomeDevicesRef.current = devices.devices;
    const listedDevice = devices.devices.find((item) => item.id === deviceId);
    // The list already knows that the user may not change this device.
    const denied = !!listedDevice && !canManage;
    const hasChangesRef = useRef(hasChanges);
    hasChangesRef.current = hasChanges;
    const canManageRef = useRef(canManage);
    canManageRef.current = canManage;
    const ownsRef = useRef(permissions.owns);
    ownsRef.current = permissions.owns;
    const routeDeviceIdRef = useRef(deviceId);
    routeDeviceIdRef.current = deviceId;
    const homeIdRef = useRef(homeId);
    homeIdRef.current = homeId;
    const loadedDeviceIdRef = useRef(loadedDeviceId);
    loadedDeviceIdRef.current = loadedDeviceId;
    const loadedHomeIdRef = useRef(loadedHomeId);
    loadedHomeIdRef.current = loadedHomeId;
    const deviceRef = useRef(device);
    deviceRef.current = device;
    const confirmationRef = useRef(deleteConfirmation);
    confirmationRef.current = deleteConfirmation;

    const matchesLoadedTarget = (target: DeleteTarget) => {
        const current = deviceRef.current;
        return (
            routeDeviceIdRef.current === target.deviceId &&
            loadedDeviceIdRef.current === target.deviceId &&
            loadedHomeIdRef.current === target.homeId &&
            homeIdRef.current === target.homeId &&
            current?.id === target.deviceId
        );
    };
    const isCurrentHomeMember = (target: DeleteTarget) =>
        matchesLoadedTarget(target) &&
        currentHomeDevicesRef.current.some((current) => current.id === target.deviceId);
    const hasTarget = (target: DeleteTarget) =>
        isCurrentHomeMember(target) ||
        (acceptedDelete.current?.deviceId === target.deviceId &&
            acceptedDelete.current.homeId === target.homeId &&
            matchesLoadedTarget(target));
    const sameFocus = (generation: number) =>
        active.current && focusGeneration.current === generation;
    const openDeleteConfirmation = () => {
        if (
            !deviceId ||
            !homeId ||
            !ownsRef.current ||
            !active.current ||
            pending.current ||
            hasChangesRef.current ||
            !isCurrentHomeMember({ deviceId, homeId }) ||
            (acceptedDelete.current?.deviceId === deviceId &&
                acceptedDelete.current.homeId === homeId)
        )
            return;
        setDeleteError("");
        setDeleteRetryTarget(null);
        setDeleteConfirmation({ deviceId, homeId });
        void loadOperationIds(deviceId);
    };

    /** The confirmation names the automations that use the device once these are known. */
    const loadOperationIds = async (id: string) => {
        setOperationIds(undefined);
        try {
            const response = await httpClient.get(
                `v1/devices/operations/display?deviceId=${id}&size=2147483647`,
            );
            if (!response.isSuccess || !response.response) return;
            const { items } = (await response.response.json()) as { items: { id: string }[] };
            if (routeDeviceIdRef.current === id) setOperationIds(items.map((item) => item.id));
        } catch {
            // The general text stays.
        }
    };

    const editClicked = async (values: any): Promise<boolean> => {
        const target = deviceId && homeId ? { deviceId, homeId } : undefined;
        if (
            pending.current ||
            !active.current ||
            !canManageRef.current ||
            !target ||
            !isCurrentHomeMember(target)
        )
            return false;
        pending.current = true;
        setMutationPending(true);
        try {
            const response = await httpClient.patch(`v1/devices/${deviceId}`, values);
            if (!response.isSuccess)
                throw new Error(requestFailure(response, "Failed to update device. Try again."));
            if (active.current && deviceRef.current?.id === deviceId) {
                setDevice((current) =>
                    current
                        ? ({
                              ...current,
                              ...values,
                              icon: values.icon ?? current.icon,
                              name: values.name ?? current.name,
                          } as Device)
                        : current,
                );
            }
            try {
                await devices.refresh();
            } catch {
                /* Device save already succeeded. */
            }
            return true;
        } finally {
            pending.current = false;
            setMutationPending(false);
        }
    };

    const recoverAcceptedDelete = async (target: DeleteTarget, generation: number) => {
        if (
            recoveryPending.current ||
            returnedAfterDelete.current ||
            !sameFocus(generation) ||
            acceptedDelete.current !== target ||
            !hasTarget(target)
        )
            return;
        const ownsLock = !pending.current;
        recoveryPending.current = true;
        if (ownsLock) {
            pending.current = true;
            setMutationPending(true);
        }
        try {
            if (!refreshedAfterDelete.current) {
                if (!(await devices.refresh())) throw new Error("Device list refresh failed.");
                refreshedAfterDelete.current = true;
            }
            if (!sameFocus(generation) || !hasTarget(target) || !ownsRef.current) return;
            if (router.canGoBack()) router.back();
            else router.replace("/");
            returnedAfterDelete.current = true;
        } catch {
            if (sameFocus(generation) && hasTarget(target))
                setDeleteError(
                    "Device deleted, but couldn't return to the device list. Try again.",
                );
        } finally {
            recoveryPending.current = false;
            if (ownsLock) {
                pending.current = false;
                setMutationPending(false);
            }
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
            !ownsRef.current ||
            !hasTarget(target)
        )
            return;
        void recoverAcceptedDeleteRef.current(target, generation);
    };

    const deleteDevice = async (target: DeleteTarget, generation: number) => {
        if (
            pending.current ||
            !sameFocus(generation) ||
            !ownsRef.current ||
            hasChangesRef.current ||
            !isCurrentHomeMember(target) ||
            (acceptedDelete.current?.deviceId === target.deviceId &&
                acceptedDelete.current.homeId === target.homeId)
        )
            return;
        pending.current = true;
        setMutationPending(true);
        setDeleteError("");
        let failure = "Couldn't delete device. Try again.";
        try {
            const response = await httpClient.delete(`v1/devices/${target.deviceId}`);
            if (!response.isSuccess) {
                failure = requestFailure(response, failure);
                throw new Error(failure);
            }
            acceptedDelete.current = target;
            refreshedAfterDelete.current = false;
            returnedAfterDelete.current = false;
            setDeleteRetryTarget(null);
            await recoverAcceptedDelete(target, generation);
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
    };

    const confirmDelete = (target: DeleteTarget | null) => {
        if (
            !target ||
            confirmationRef.current !== target ||
            pending.current ||
            !sameFocus(focusGeneration.current) ||
            !ownsRef.current ||
            hasChangesRef.current ||
            !isCurrentHomeMember(target)
        )
            return;
        setDeleteConfirmation(null);
        return deleteDevice(target, focusGeneration.current);
    };

    const retryDelete = () => {
        if (pending.current || !active.current) return;
        const accepted = acceptedDelete.current;
        if (accepted && hasTarget(accepted))
            return recoverAcceptedDeleteRef.current(accepted, focusGeneration.current);
        if (
            !deleteRetryTarget ||
            !ownsRef.current ||
            hasChangesRef.current ||
            !isCurrentHomeMember(deleteRetryTarget)
        )
            return;
        return deleteDevice(deleteRetryTarget, focusGeneration.current);
    };

    useFocusEffect(
        useCallback(() => {
            active.current = true;
            const generation = ++focusGeneration.current;
            setDeleteConfirmation(null);
            if (acceptedDelete.current)
                void recoverAcceptedDeleteRef.current(acceptedDelete.current, generation);
            return () => {
                active.current = false;
                focusGeneration.current++;
                setDeleteConfirmation(null);
            };
        }, []),
    );

    useEffect(() => {
        let current = true;
        const load = async () => {
            if (!deviceId || !homeId || home.loading || denied) {
                if (!home.loading) {
                    setDevice(undefined);
                    setLoadedDeviceId(undefined);
                    setLoadedHomeId(undefined);
                    setLoading(false);
                }
                return;
            }
            setLoading(true);
            setDevice(undefined);
            setLoadedDeviceId(undefined);
            setLoadedHomeId(undefined);
            setFailedDeviceId(undefined);
            try {
                const response = await httpClient.get(`v2/devices/${deviceId}`);
                if (!response.isSuccess || !response.response) throw new Error();
                const { room, ...details } = await response.response.json();
                // The configuration of an unreadable tile has no meaning, so it must not block the form.
                if (isUnreadableType(details.tile?.type))
                    details.tile = { ...details.tile, configuration: undefined };
                const content: unknown = { ...details, roomId: room?.id };
                if (
                    !isConsumedDevice(content, deviceId) ||
                    routeDeviceIdRef.current !== deviceId ||
                    homeIdRef.current !== homeId
                )
                    throw new Error();
                if (current) {
                    setDevice(content);
                    setLoadedDeviceId(deviceId);
                    setLoadedHomeId(homeId);
                    setFailedDeviceId(undefined);
                }
            } catch {
                if (
                    current &&
                    routeDeviceIdRef.current === deviceId &&
                    homeIdRef.current === homeId
                )
                    setFailedDeviceId(deviceId);
            } finally {
                if (current) setLoading(false);
            }
        };
        void load();
        return () => {
            current = false;
        };
        // Load when route id changes; the HTTP hook changes identity on renders.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId, loadAttempt, home.loading, homeId, denied]);

    useEffect(() => {
        setDeleteConfirmation(null);
        setDeleteError("");
        setDeleteRetryTarget(null);
    }, [deviceId, homeId, permissions.owns, loadedDeviceId, loadedHomeId]);

    const deleteAcceptedForCurrentDevice =
        acceptedDelete.current?.deviceId === deviceId && acceptedDelete.current?.homeId === homeId;
    const currentHomeMembership =
        !!device &&
        device.id === deviceId &&
        loadedDeviceId === deviceId &&
        loadedHomeId === homeId &&
        devices.devices.some((current) => current.id === deviceId);
    const acceptedDeleteMatchesCurrentDevice =
        acceptedDelete.current?.deviceId === deviceId && acceptedDelete.current?.homeId === homeId;

    const noPermission = (
        <View style={styles.recovery}>
            <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                <AlertDescription>
                    You don't have permission to manage this device.
                </AlertDescription>
            </Alert>
            <Button
                name="Return to device"
                type="auth"
                loading={false}
                onPress={() =>
                    deviceId
                        ? router.replace({ pathname: "/device/device", params: { deviceId } })
                        : router.replace("/")
                }
            />
        </View>
    );

    if (home.loading) return <Loading />;
    if (denied) return noPermission;
    if (!deviceId) {
        return (
            <View style={styles.recovery}>
                <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                    <AlertDescription>Device not found.</AlertDescription>
                </Alert>
                <Button
                    name="Return to home"
                    type="auth"
                    loading={false}
                    onPress={() => router.replace("/")}
                />
            </View>
        );
    }
    if (loading) return <Loading />;
    if (!device || loadedDeviceId !== requestedDeviceId || loadedHomeId !== homeId) {
        if (failedDeviceId !== requestedDeviceId) return <Loading />;
        return (
            <View style={styles.recovery}>
                <Alert
                    icon={CircleAlert}
                    variant="destructive"
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite">
                    <AlertDescription>Failed to load device details.</AlertDescription>
                </Alert>
                <Button
                    name="Retry"
                    type="auth"
                    loading={false}
                    onPress={() => setLoadAttempt((attempt) => attempt + 1)}
                />
            </View>
        );
    }
    if (!currentHomeMembership && !acceptedDeleteMatchesCurrentDevice) {
        if (devices.loading) return <Loading />;
        const catalogFailed = !!devices.error;
        return (
            <View style={styles.recovery}>
                <Alert
                    icon={CircleAlert}
                    variant="destructive"
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite">
                    <AlertDescription>
                        {catalogFailed
                            ? "Couldn't verify that this device belongs to the current home."
                            : "This device isn't available in the current home."}
                    </AlertDescription>
                </Alert>
                <Button
                    name={catalogFailed ? "Retry" : "Return to home"}
                    type={catalogFailed ? "brand-outline" : "auth"}
                    loading={catalogFailed && devices.loading}
                    disabled={!active.current || pending.current || devices.loading}
                    onPress={() => {
                        if (
                            !active.current ||
                            pending.current ||
                            routeDeviceIdRef.current !== deviceId ||
                            homeIdRef.current !== homeId
                        )
                            return;
                        if (catalogFailed) void devices.refresh();
                        else router.replace("/");
                    }}
                />
            </View>
        );
    }

    if (!canManage) return noPermission;

    // Same header shape as the device screen: device name with a quiet status line.
    const roomName = home.current?.rooms?.find((room) => room.id === device.roomId)?.name;
    const headerSubtitle = ["Settings", roomName].filter(Boolean).join(" · ");
    // The form explains an unreadable type itself. Here the type is fine, but its operation is not.
    const hasUnreadableOperation =
        !!listedDevice &&
        isUnreadableDevice(listedDevice) &&
        !isUnreadableType(device.tile.type) &&
        !isUnreadableType(device.presence?.type ?? "Default");

    return (
        <View style={styles.screen}>
            <Stack.Screen
                options={{
                    header: () => (
                        <DefaultHeader
                            titlePrefix={device.name || "Device"}
                            subtitle={headerSubtitle}
                            variant="brand"
                        />
                    ),
                }}
            />
            <SettingsTabs value={tab} onChange={setTab} owns={permissions.owns} />
            {tab === "widgets" && (
                <DeviceWidgetsPane
                    deviceId={deviceId as string}
                    canManage={canManage}
                    loading={home.loading}
                />
            )}
            {tab === "sharing" && permissions.owns && <DeviceSharingPane deviceId={deviceId} />}
            {tab === "dashboards" && (
                <DeviceDashboardsPane
                    deviceId={deviceId as string}
                    canManage={canManage}
                    disabled={mutationPending || deleteAcceptedForCurrentDevice}
                />
            )}
            {/* Keep the form mounted so a draft survives switching tabs. */}
            <View style={[styles.screen, tab !== "overview" && styles.hidden]}>
                <ConfirmDialog
                    visible={!!deleteConfirmation}
                    title={`Delete “${device.name}”?`}
                    content={`Its operations with their history, its widgets and its dashboards will be permanently deleted.\n\n${reviewWarning(
                        automationList.automations,
                        automationList.error ? undefined : operationIds,
                    )}\n\nThis action cannot be undone.`}
                    confirmLabel="Delete device"
                    onConfirm={() => confirmDelete(deleteConfirmation)}
                    onCancel={() => setDeleteConfirmation(null)}
                />
                {hasUnreadableOperation && (
                    <View style={styles.notice}>
                        <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                            <AlertDescription>
                                {[
                                    "This device can't be read.",
                                    listedDevice.error?.description,
                                    "Choose another operation for its tile or presence.",
                                ]
                                    .filter(Boolean)
                                    .join(" ")}
                            </AlertDescription>
                        </Alert>
                    </View>
                )}
                <DeviceForm
                    ref={formRef}
                    deviceId={deviceId as string}
                    edit
                    disabled={mutationPending || deleteAcceptedForCurrentDevice}
                    onSubmit={editClicked}
                    onHasChanges={setHasChanges}
                    initName={device.name}
                    initIcon={device.icon}
                    initRoomId={device.roomId ?? undefined}
                    initTileType={device.tile.type}
                    initTileOperationId={device.tile.operationId}
                    initTileDisplayableOperationId={device.tile.displayableOperationId}
                    initTileUnit={device.tile.configuration?.unit}
                    initTileStep={device.tile.configuration?.step}
                    initTileLabel={device.tile.configuration?.label}
                    initTileReadings={device.tile.configuration?.readings}
                    initPresenceType={device.presence?.type}
                    initPresenceOperationId={device.presence?.operationId}>
                    {listedDevice?.tile?.type === "Switch" && (
                        <DevicePowerSection
                            key={listedDevice.id}
                            device={listedDevice}
                            disabled={mutationPending || deleteAcceptedForCurrentDevice}
                        />
                    )}
                    {permissions.owns && (
                        <ContentSection
                            title="Delete device"
                            helper="Delete this device with its operations, history, widgets and dashboards."
                            separated>
                            {!!deleteError && (
                                <>
                                    <Alert
                                        icon={CircleAlert}
                                        variant="destructive"
                                        accessibilityRole="alert"
                                        accessibilityLiveRegion="polite">
                                        <AlertDescription>{deleteError}</AlertDescription>
                                    </Alert>
                                    <Button
                                        name="Retry"
                                        type="brand-outline"
                                        loading={mutationPending}
                                        disabled={
                                            mutationPending ||
                                            hasChanges ||
                                            (!deleteAcceptedForCurrentDevice && !deleteRetryTarget)
                                        }
                                        onPress={retryDelete}
                                    />
                                </>
                            )}
                            <Button
                                name="Delete device"
                                type="brand-destructive"
                                loading={mutationPending}
                                disabled={
                                    mutationPending || hasChanges || deleteAcceptedForCurrentDevice
                                }
                                onPress={openDeleteConfirmation}
                            />
                        </ContentSection>
                    )}
                </DeviceForm>
            </View>
        </View>
    );
}

export default Details;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    hidden: { display: "none" },
    notice: { paddingHorizontal: 16, paddingTop: 16 },
    recovery: {
        flex: 1,
        width: "100%",
        maxWidth: 448,
        alignSelf: "center",
        justifyContent: "center",
        padding: 24,
        gap: 16,
    },
});
