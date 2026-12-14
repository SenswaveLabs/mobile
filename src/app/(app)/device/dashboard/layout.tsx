import React, { FC, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import Button from "@/components/common/Button";
import Loading from "@/components/common/Loading";
import DashboardView from "@/components/device/dashboards/DashboardView";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";

const firstRouteValue = (value?: string | string[]) => {
    const first = Array.isArray(value) ? value[0] : value;
    return typeof first === "string" && first.trim().length > 0 ? first : undefined;
};

// Managers place and remove widgets here; the device screen itself stays read-only.
const DashboardLayout: FC = () => {
    const params = useLocalSearchParams<{
        deviceId?: string | string[];
        dashboardId?: string | string[];
    }>();
    const deviceId = firstRouteValue(params.deviceId);
    const dashboardId = firstRouteValue(params.dashboardId);
    const device = useDevice();
    const home = useHomes();
    const router = useRouter();
    const { colors } = useTheme().current;
    const canManage = home.current?.isOwner === true || home.current?.canManage === true;

    useEffect(() => {
        if (deviceId) device.setDeviceId(deviceId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);
    const listed =
        device.deviceId === deviceId && device.dashboards.some((d) => d.id === dashboardId);
    useEffect(() => {
        if (listed && dashboardId) device.setCurrentDashboardId(dashboardId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [listed, dashboardId]);

    if (home.loading) return <Loading />;
    if (!deviceId || !dashboardId || !canManage)
        return (
            <View style={styles.recovery}>
                <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                    <AlertDescription>
                        {canManage
                            ? "Dashboard not found."
                            : "You don't have permission to edit this dashboard."}
                    </AlertDescription>
                </Alert>
                <Button
                    name="Go back"
                    type="auth"
                    loading={false}
                    onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                />
            </View>
        );
    if (device.deviceId !== deviceId || (device.loading && !listed)) return <Loading />;
    if (!listed)
        return (
            <View style={styles.recovery}>
                <Alert icon={CircleAlert} variant="destructive" accessibilityRole="alert">
                    <AlertDescription>
                        {device.loadError ?? "This dashboard no longer exists."}
                    </AlertDescription>
                </Alert>
                <Button
                    name="Retry"
                    type="brand-outline"
                    loading={device.loading}
                    disabled={device.loading}
                    onPress={() => void device.refresh(false)}
                />
            </View>
        );
    const name = device.dashboards.find((d) => d.id === dashboardId)?.name;
    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            <DashboardView
                deviceId={deviceId}
                dashboardId={dashboardId}
                canManage
                header={
                    <Text
                        accessibilityRole="header"
                        style={[styles.title, { color: colors.authForeground }]}>
                        {name}
                    </Text>
                }
            />
        </View>
    );
};

export default DashboardLayout;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    title: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
    recovery: {
        flex: 1,
        justifyContent: "center",
        gap: 16,
        padding: 24,
        maxWidth: 448,
        width: "100%",
        alignSelf: "center",
    },
});
