import Icon from "@/components/common/Icon";
import DashboardSourceNotice from "@/components/device/dashboards/DashboardSourceNotice";
import DefaultHeader from "@/components/headers/DefaultHeader";
import type { Device } from "@/contexts/custom/DeviceListProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDeviceTileAction } from "@/hooks/useDeviceTileAction";
import type { Home } from "@/types/HomeTypes";
import { blocksCommands, dataSourceStatus } from "@/utils/dataSourceStatus";
import { Stack } from "expo-router";
import { Power } from "lucide-react-native";
import React, { FC, ReactNode, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DevicePowerFrameProps {
    device?: Device;
    roomName?: string;
    home?: Home;
    /** Owners and managers only. */
    onSettings?: () => void;
    settingsDisabled?: boolean;
    /** Rereads the device and its home. */
    onRefresh: () => Promise<unknown>;
    /** Dashboards and their tabs; replaced by the power button while the device is off. */
    children: ReactNode;
}

type HeaderBarProps = Omit<DevicePowerFrameProps, "home" | "onRefresh" | "children">;

const HeaderBar: FC<HeaderBarProps> = ({ device, roomName, onSettings, settingsDisabled }) => {
    const offline = device?.presence?.value === false;
    const subtitle = [offline && "Offline", roomName].filter(Boolean).join(" · ");
    return (
        <Stack.Screen
            options={{
                header: () => (
                    <DefaultHeader
                        titlePrefix={device?.name || "Device"}
                        subtitle={subtitle || undefined}
                        variant="brand"
                        trailing={
                            onSettings ? (
                                <Pressable
                                    cssInterop={false}
                                    accessibilityRole="button"
                                    accessibilityLabel="Device settings"
                                    disabled={settingsDisabled}
                                    onPress={onSettings}
                                    style={styles.settings}>
                                    <Icon icon="settings-outline" size={22} color="brand" />
                                </Pressable>
                            ) : null
                        }
                    />
                ),
            }}
        />
    );
};

interface PowerButtonProps {
    name: string;
    home?: Home;
    blocked: boolean;
    pending: boolean;
    saving: boolean;
    onPress: () => void;
    onShowDashboards: () => void;
    onRefresh: () => Promise<unknown>;
}

const PowerButton: FC<PowerButtonProps> = ({
    name,
    home,
    blocked,
    pending,
    saving,
    onPress,
    onShowDashboards,
    onRefresh,
}) => {
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const [refreshing, setRefreshing] = useState(false);
    const disabled = blocked || pending;
    const color = blocked ? colors.authMuted : colors.authForeground;
    const refresh = async () => {
        setRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setRefreshing(false);
        }
    };
    return (
        // Pull to refresh recovers from a missed live update: the device may be on already.
        <ScrollView
            contentContainerStyle={[styles.off, { paddingBottom: Math.max(16, insets.bottom + 8) }]}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => void refresh()}
                    tintColor={colors.authForeground}
                />
            }>
            {home && <DashboardSourceNotice home={home} />}
            <View style={styles.center}>
                <Pressable
                    cssInterop={false}
                    accessibilityRole="button"
                    accessibilityLabel={`Turn on ${name}`}
                    accessibilityState={{ disabled, busy: pending }}
                    disabled={disabled}
                    onPress={onPress}
                    style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
                    <View style={[styles.badge, { backgroundColor: colors.deviceTileSubtle }]}>
                        {saving ? (
                            <ActivityIndicator size="large" color={color} />
                        ) : (
                            <Power size={64} strokeWidth={1.75} color={color} accessible={false} />
                        )}
                    </View>
                    <Text style={[styles.label, { color }]}>
                        {pending ? "Turning on…" : "Turn on"}
                    </Text>
                </Pressable>
                <TextAction label="Show dashboards" onPress={onShowDashboards} />
            </View>
        </ScrollView>
    );
};

const TextAction: FC<{ label: string; disabled?: boolean; onPress: () => void }> = ({
    label,
    disabled = false,
    onPress,
}) => {
    const { colors } = useTheme().current;
    return (
        <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}>
            <Text
                style={[
                    styles.textActionLabel,
                    { color: disabled ? colors.authMuted : colors.authForeground },
                ]}>
                {label}
            </Text>
        </Pressable>
    );
};

// Sends the same command as the device's Home tile, so both always agree.
const SwitchDeviceFrame: FC<DevicePowerFrameProps & { device: Device }> = ({
    home,
    onRefresh,
    children,
    ...header
}) => {
    const { device } = header;
    const { colors } = useTheme().current;
    const offline = device.presence?.value === false;
    const blocked = offline || (!!home && blocksCommands(dataSourceStatus(home)));
    const action = useDeviceTileAction({
        deviceId: device.id,
        name: device.name,
        tile: device.tile,
        disabled: false,
        inactive: blocked,
    });
    // Stay on the current screen until the server accepts; a failed command must not flash
    // the other one.
    const settledOff = useRef(action.value === false);
    if (!action.pending) settledOff.current = action.value === false;
    const off = settledOff.current && !offline;

    const [browsing, setBrowsing] = useState(false);
    useEffect(() => {
        if (!off) setBrowsing(false);
    }, [off]);

    const view = off && !browsing ? "button" : "dashboards";
    const initialView = useRef(view);
    const changed = useRef(false);
    if (view !== initialView.current) changed.current = true;
    const turnOn = () => void action.send(true);
    return (
        <>
            <HeaderBar {...header} />
            <Animated.View
                key={view}
                entering={
                    changed.current
                        ? FadeIn.duration(280).reduceMotion(ReduceMotion.System)
                        : undefined
                }
                style={styles.frame}>
                {view === "button" ? (
                    <PowerButton
                        name={device.name}
                        home={home}
                        blocked={blocked}
                        pending={action.pending}
                        saving={action.feedback === "spinner"}
                        onPress={turnOn}
                        onShowDashboards={() => setBrowsing(true)}
                        onRefresh={onRefresh}
                    />
                ) : (
                    <>
                        {off && (
                            <View
                                style={[
                                    styles.offNotice,
                                    { backgroundColor: colors.deviceTileSubtle },
                                ]}>
                                <Text
                                    style={[
                                        styles.offNoticeText,
                                        { color: colors.authForeground },
                                    ]}>
                                    {action.pending ? "Turning on…" : "This device is off."}
                                </Text>
                                <TextAction
                                    label="Turn on"
                                    disabled={blocked || action.pending}
                                    onPress={turnOn}
                                />
                            </View>
                        )}
                        {children}
                    </>
                )}
            </Animated.View>
        </>
    );
};

/**
 * Device screen header plus content. While a device with a Switch tile is off, a centered
 * power button covers its dashboards; "Show dashboards" opens them without turning it on.
 */
const DevicePowerFrame: FC<DevicePowerFrameProps> = ({
    device,
    home,
    onRefresh,
    children,
    ...header
}) =>
    // A person who may only view the device gets its dashboards at once.
    device?.tile?.type === "Switch" && device.permissions?.acts ? (
        <SwitchDeviceFrame
            key={device.id}
            device={device}
            home={home}
            onRefresh={onRefresh}
            {...header}>
            {children}
        </SwitchDeviceFrame>
    ) : (
        <>
            <HeaderBar device={device} {...header} />
            {children}
        </>
    );

export default DevicePowerFrame;

const styles = StyleSheet.create({
    settings: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
    frame: { flex: 1 },
    off: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 16, gap: 16 },
    center: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 8 },
    textAction: { minHeight: 48, paddingHorizontal: 12, justifyContent: "center" },
    textActionLabel: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    offNotice: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        marginHorizontal: 16,
        marginTop: 16,
        paddingLeft: 12,
        paddingRight: 4,
    },
    offNoticeText: { flex: 1, fontSize: 14, lineHeight: 20 },
    button: { alignItems: "center", gap: 16 },
    badge: {
        width: 160,
        height: 160,
        borderRadius: 80,
        alignItems: "center",
        justifyContent: "center",
    },
    label: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
    pressed: { opacity: 0.72 },
});
