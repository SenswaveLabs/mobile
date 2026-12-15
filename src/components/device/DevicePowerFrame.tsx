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
import React, { FC, ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DevicePowerFrameProps {
    device?: Device;
    roomName?: string;
    home?: Home;
    /** Owners and managers only. */
    onSettings?: () => void;
    settingsDisabled?: boolean;
    /** Dashboards and their tabs; replaced by the power button while the device is off. */
    children: ReactNode;
}

type HeaderBarProps = Omit<DevicePowerFrameProps, "home" | "children">;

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
}

const PowerButton: FC<PowerButtonProps> = ({ name, home, blocked, pending, saving, onPress }) => {
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const disabled = blocked || pending;
    const color = blocked ? colors.authMuted : colors.authForeground;
    return (
        <View style={[styles.off, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
            {home && <DashboardSourceNotice home={home} />}
            <View style={styles.center}>
                <Pressable
                    cssInterop={false}
                    accessibilityRole="switch"
                    accessibilityLabel={`${name} power`}
                    accessibilityHint="Turns it on and shows its dashboards"
                    accessibilityState={{ checked: false, disabled, busy: pending }}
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
                    <Text style={[styles.label, { color }]}>Turn on</Text>
                </Pressable>
            </View>
        </View>
    );
};

// Sends the same command as the device's Home tile, so both always agree.
const SwitchDeviceFrame: FC<DevicePowerFrameProps & { device: Device }> = ({
    home,
    children,
    ...header
}) => {
    const { device } = header;
    const offline = device.presence?.value === false;
    const blocked = offline || (!!home && blocksCommands(dataSourceStatus(home)));
    const action = useDeviceTileAction({
        deviceId: device.id,
        name: device.name,
        tile: device.tile,
        disabled: false,
        inactive: blocked,
    });

    const off = action.value === false && !offline;
    return (
        <>
            <HeaderBar {...header} />
            {off ? (
                <PowerButton
                    name={device.name}
                    home={home}
                    blocked={blocked}
                    pending={action.pending}
                    saving={action.feedback === "spinner"}
                    onPress={() => void action.send(true)}
                />
            ) : (
                children
            )}
        </>
    );
};

/**
 * Device screen header plus content. A device whose Home tile is a Switch shows only a
 * centered power button while it is off. Turning it off belongs to its tile and widgets.
 */
const DevicePowerFrame: FC<DevicePowerFrameProps> = ({ device, home, children, ...header }) =>
    device?.tile?.type === "Switch" ? (
        <SwitchDeviceFrame key={device.id} device={device} home={home} {...header}>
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
    off: { flex: 1, paddingHorizontal: 16, paddingTop: 16, gap: 16 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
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
