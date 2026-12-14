import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import Loading from "@/components/common/Loading";
import DashboardView from "@/components/device/dashboards/DashboardView";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import React, { FC, ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const firstRouteValue = (value?: string | string[]) => {
    const first = Array.isArray(value) ? value[0] : value;
    return typeof first === "string" && first.trim().length > 0 ? first : undefined;
};

const Device: FC = () => {
    const { deviceId: deviceParam } = useLocalSearchParams<{ deviceId?: string | string[] }>();
    const deviceId = firstRouteValue(deviceParam);
    const dashboards = useDevice();
    const deviceList = useDeviceList();
    const home = useHomes();
    const router = useRouter();
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const [refreshing, setRefreshing] = useState(false);
    const canManage = home.current?.isOwner === true || home.current?.canManage === true;
    const canManageRef = useRef(canManage);
    canManageRef.current = canManage;

    useEffect(() => {
        dashboards.setDeviceId(deviceId ?? "");
        // Bind to route identity, including when Expo reuses this screen.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);

    const currentDevice = deviceList.devices.find((device) => device.id === deviceId);
    const selected = dashboards.dashboards.find(
        (dashboard) => dashboard.id === dashboards.currentDashboardId,
    );
    const selectorSelection = selected ?? dashboards.dashboards[0];
    const screenMatchesDevice = Boolean(deviceId) && dashboards.deviceId === deviceId;
    const hasLoadedSelection =
        screenMatchesDevice &&
        Boolean(selected) &&
        selected?.id === dashboards.currentDashboardId &&
        Boolean(dashboards.currentDashboard);

    const refresh = async () => {
        if (!deviceId || dashboards.deviceId !== deviceId) return;
        setRefreshing(true);
        try {
            await dashboards.refresh(false);
        } catch {
            // DeviceProvider keeps an inline error and settles its loading state.
        } finally {
            setRefreshing(false);
        }
    };

    const showFallback = (
        title: string,
        message: string,
        action?: ReactNode,
        header?: ReactNode,
    ) => (
        <ScrollView
            contentContainerStyle={styles.fallbackScroll}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
            {header}
            <View style={styles.fallback}>
                <Text style={[styles.fallbackTitle, { color: colors.authForeground }]}>
                    {title}
                </Text>
                <Text style={[styles.fallbackMessage, { color: colors.authMuted }]}>{message}</Text>
                {action}
            </View>
        </ScrollView>
    );

    const openSettings = (tab?: "dashboards") => {
        if (!canManageRef.current || !deviceId || home.loading) return;
        router.push({ pathname: "device/details", params: { deviceId, ...(tab ? { tab } : {}) } });
    };

    if (!deviceId)
        return showFallback("Device not found", "Return to your home and choose a device.");
    if (home.loading || !screenMatchesDevice) return <Loading />;

    const roomName = home.current?.rooms?.find((room) => room.id === currentDevice?.roomId)?.name;
    const status = [currentDevice?.presence?.value === false ? "Offline" : undefined, roomName]
        .filter(Boolean)
        .join(" · ");

    const header = (
        <View style={styles.header}>
            <View style={styles.identity}>
                <Text
                    accessibilityRole="header"
                    style={[styles.title, { color: colors.authForeground }]}>
                    {currentDevice?.name || "Device dashboard"}
                </Text>
                {!!status && (
                    <Text style={[styles.status, { color: colors.authMuted }]}>{status}</Text>
                )}
            </View>
            {canManage && (
                <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel="Device settings"
                    disabled={home.loading}
                    onPress={() => openSettings()}
                    style={styles.settings}>
                    <Icon icon="settings-outline" size={22} color="brand" />
                </Pressable>
            )}
        </View>
    );

    const dashboardTabs =
        dashboards.dashboards.length > 1 ? (
            <View
                accessibilityRole="tablist"
                style={[
                    styles.tabs,
                    {
                        backgroundColor: colors.deviceTileSubtle,
                        marginBottom: Math.max(16, insets.bottom + 8),
                    },
                ]}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsContent}>
                    {dashboards.dashboards.map((dashboard) => {
                        const isSelected = dashboard.id === selectorSelection?.id;
                        return (
                            <Pressable
                                key={dashboard.id}
                                cssInterop={false}
                                accessibilityRole="tab"
                                accessibilityState={{
                                    selected: isSelected,
                                    disabled: dashboards.loading || refreshing,
                                }}
                                disabled={dashboards.loading || refreshing}
                                onPress={() => dashboards.setCurrentDashboardId(dashboard.id)}
                                style={[
                                    styles.tab,
                                    isSelected && { backgroundColor: colors.authForeground },
                                ]}>
                                <Text
                                    numberOfLines={1}
                                    style={[
                                        styles.tabLabel,
                                        {
                                            color: isSelected
                                                ? colors.authBackground
                                                : colors.authForeground,
                                            fontWeight: isSelected ? "600" : "500",
                                        },
                                    ]}>
                                    {dashboard.name}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </View>
        ) : null;

    const loadingContent = () => (
        <ScrollView contentContainerStyle={styles.fallbackScroll}>
            {header}
            <Loading />
        </ScrollView>
    );

    const dashboardContent = () => {
        if (currentDevice?.presence?.value === false)
            return showFallback(
                "Device offline.",
                "The live dashboard is unavailable until this device comes back online.",
                undefined,
                header,
            );
        if (dashboards.loadError && !hasLoadedSelection)
            return (
                <ScrollView
                    contentContainerStyle={styles.fallbackScroll}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
                    {header}
                    <View style={styles.fallback}>
                        <Alert
                            icon={CircleAlert}
                            variant="destructive"
                            accessibilityRole="alert"
                            accessibilityLiveRegion="polite">
                            <AlertDescription>{dashboards.loadError}</AlertDescription>
                        </Alert>
                        <Button
                            name="Retry"
                            type="auth"
                            loading={dashboards.loading || refreshing}
                            disabled={dashboards.loading || refreshing}
                            onPress={refresh}
                            style={styles.retryButton}
                        />
                    </View>
                </ScrollView>
            );
        if (dashboards.loading && !hasLoadedSelection) return loadingContent();
        if (dashboards.dashboards.length === 0)
            return showFallback(
                "No dashboards yet.",
                canManage
                    ? "Add dashboards in device settings to show this device's widgets."
                    : "Ask a home manager to add a dashboard.",
                canManage ? (
                    <Button
                        name="Manage dashboards"
                        type="auth"
                        loading={false}
                        onPress={() => openSettings("dashboards")}
                        style={styles.retryButton}
                    />
                ) : undefined,
                header,
            );
        if (!hasLoadedSelection) return loadingContent();
        return (
            <DashboardView
                deviceId={deviceId}
                dashboardId={dashboards.currentDashboardId}
                canManage={false}
                header={header}
            />
        );
    };

    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            {dashboardContent()}
            {currentDevice?.presence?.value !== false && dashboardTabs}
        </View>
    );
};

export default Device;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    header: { flexDirection: "row", alignItems: "center", gap: 8 },
    identity: { flex: 1, minWidth: 0 },
    title: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
    status: { fontSize: 12, lineHeight: 18 },
    settings: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
    tabs: { marginHorizontal: 16, marginTop: 8, borderRadius: 28, padding: 4 },
    tabsContent: { gap: 4, flexGrow: 1 },
    tab: {
        flexGrow: 1,
        minHeight: 48,
        paddingHorizontal: 16,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    tabLabel: { fontSize: 14, lineHeight: 20 },
    fallbackScroll: { flexGrow: 1, padding: 16, gap: 24 },
    fallback: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 8, gap: 12 },
    fallbackTitle: { fontSize: 20, lineHeight: 28, fontWeight: "600", textAlign: "center" },
    fallbackMessage: { fontSize: 14, lineHeight: 20, textAlign: "center" },
    retryButton: { marginTop: 4, width: "100%" },
});
