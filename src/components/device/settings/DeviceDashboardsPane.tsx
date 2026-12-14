import React, { FC, useEffect, useRef } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import Button from "@/components/common/Button";
import ContentSection from "@/components/common/ContentSection";
import Icon from "@/components/common/Icon";
import ListRow from "@/components/common/ListRow";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useTheme } from "@/contexts/ThemeProvider";

interface DeviceDashboardsPaneProps {
    deviceId: string;
    canManage: boolean;
    disabled?: boolean;
}

// Dashboard management lives in device settings; the device screen only shows dashboards.
const DeviceDashboardsPane: FC<DeviceDashboardsPaneProps> = ({
    deviceId,
    canManage,
    disabled = false,
}) => {
    const router = useRouter();
    const device = useDevice();
    const { colors } = useTheme().current;
    const current = useRef({ deviceId, canManage, disabled });
    current.current = { deviceId, canManage, disabled };

    useEffect(() => {
        if (deviceId) device.setDeviceId(deviceId);
        // Bind the shared dashboard catalog to this settings route.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);

    const allowed = () =>
        current.current.canManage &&
        !current.current.disabled &&
        current.current.deviceId === deviceId &&
        device.deviceId === deviceId;

    const open = (pathname: string, dashboardId?: string) => {
        if (!allowed()) return;
        router.push({ pathname, params: { deviceId, ...(dashboardId ? { dashboardId } : {}) } });
    };

    const matches = device.deviceId === deviceId;
    const dashboards = matches ? device.dashboards : [];
    const loading = !matches || (device.loading && dashboards.length === 0);

    return (
        <ScrollView
            style={styles.pane}
            contentContainerStyle={styles.content}
            refreshControl={
                <RefreshControl
                    refreshing={matches && device.loading && dashboards.length > 0}
                    onRefresh={() => void device.refresh(false)}
                    tintColor={colors.authForeground}
                />
            }>
            <ContentSection
                title="Dashboards"
                helper="Each dashboard is a tab on the device screen. Open one to place widgets on its cells."
                headerAction={
                    canManage ? (
                        <SectionHeaderAction
                            label="Add dashboard"
                            accessibilityLabel="Add dashboard"
                            icon={<Icon icon="add-outline" size={20} color="brand" />}
                            disabled={disabled}
                            onPress={() => open("device/dashboard/add")}
                        />
                    ) : undefined
                }
            />
            {matches && device.loadError && dashboards.length === 0 ? (
                <View style={styles.state}>
                    <Alert
                        icon={CircleAlert}
                        variant="destructive"
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite">
                        <AlertDescription>{device.loadError}</AlertDescription>
                    </Alert>
                    <Button
                        name="Retry"
                        type="brand-outline"
                        loading={device.loading}
                        disabled={device.loading}
                        onPress={() => void device.refresh(false)}
                    />
                </View>
            ) : loading ? (
                <Text style={[styles.helper, { color: colors.authMuted }]}>
                    Loading dashboards…
                </Text>
            ) : dashboards.length === 0 ? (
                <Text style={[styles.helper, { color: colors.authMuted }]}>
                    No dashboards yet. Add one to show this device&apos;s widgets.
                </Text>
            ) : (
                <View>
                    {dashboards.map((dashboard, index) => (
                        <ListRow
                            key={dashboard.id}
                            title={dashboard.name}
                            description="Name, icon and deletion"
                            separator={index < dashboards.length - 1}
                            disabled={!canManage || disabled}
                            accessibilityHint="Opens dashboard details"
                            onPress={() => open("device/dashboard/details", dashboard.id)}
                            leading={
                                <View
                                    style={[
                                        styles.leading,
                                        { backgroundColor: colors.deviceTileSubtle },
                                    ]}>
                                    <Icon icon="grid-outline" size={18} color="brand" />
                                </View>
                            }
                            trailing={
                                canManage ? (
                                    <Pressable
                                        cssInterop={false}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Edit layout of ${dashboard.name}`}
                                        disabled={disabled}
                                        onPress={() =>
                                            open("device/dashboard/layout", dashboard.id)
                                        }
                                        style={styles.edit}>
                                        <Text
                                            style={[
                                                styles.editText,
                                                { color: colors.authForeground },
                                            ]}>
                                            Edit layout
                                        </Text>
                                    </Pressable>
                                ) : null
                            }
                        />
                    ))}
                </View>
            )}
        </ScrollView>
    );
};

export default DeviceDashboardsPane;

const styles = StyleSheet.create({
    pane: { flex: 1 },
    content: { padding: 16, gap: 8 },
    state: { gap: 12, paddingTop: 8 },
    helper: { fontSize: 14, lineHeight: 20, paddingTop: 8 },
    leading: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    edit: { minHeight: 48, paddingHorizontal: 8, justifyContent: "center" },
    editText: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
});
