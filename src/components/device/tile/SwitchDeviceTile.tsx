import React, { FC } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Switch } from "@/components/common/Switch";
import type { ActionFeedback } from "@/hooks/useDeviceTileAction";
import { useTheme } from "@/contexts/ThemeProvider";
import { DeviceLayout } from "@/hooks/useDeviceLayout";

interface SwitchTileAction {
    value: unknown;
    pending: boolean;
    feedback: ActionFeedback;
    send: (next: boolean) => unknown;
}

// Shared by device and automation tiles, so both use the same control.
interface SwitchDeviceTileProps {
    name: string;
    action: SwitchTileAction;
    disablePress: boolean;
    /** The user may not control the device, so the switch looks inactive. */
    readOnly?: boolean;
    inactive?: boolean;
    layout?: DeviceLayout;
    /** Off when the tile already words the state itself, such as Enabled/Disabled. */
    showValue?: boolean;
}

const SwitchDeviceTile: FC<SwitchDeviceTileProps> = ({
    name,
    action,
    disablePress,
    readOnly = false,
    inactive = false,
    layout = "grid",
    showValue = true,
}) => {
    const { colors } = useTheme().current;
    const isOn = action.value === true;
    return (
        <View style={styles.content}>
            <View style={styles.row}>
                {!inactive && (
                    <View style={styles.progress} accessibilityLiveRegion="polite">
                        {action.feedback === "spinner" && (
                            <ActivityIndicator
                                size="small"
                                color={colors.authForeground}
                                accessible
                                accessibilityRole="progressbar"
                                accessibilityLabel={`Saving change to ${name}`}
                            />
                        )}
                    </View>
                )}
                {showValue && (
                    <Text
                        style={[
                            styles.label,
                            layout === "list" && styles.listLabel,
                            { color: inactive ? colors.authMuted : colors.authForeground },
                        ]}>
                        {inactive
                            ? "—"
                            : action.value === true
                              ? "On"
                              : action.value === false
                                ? "Off"
                                : "—"}
                    </Text>
                )}
                {!inactive && (
                    <>
                        <Switch
                            value={{ value: isOn }}
                            onPress={() => action.send(!isOn)}
                            orientation="horizontal"
                            accessibilityLabel={name}
                            disabled={disablePress || action.pending}
                            trackColors={{ on: colors.authPrimary, off: colors.authBorder }}
                            thumbColor={isOn ? colors.authOnPrimary : colors.authFieldBackground}
                            style={{ width: 52, height: 32, opacity: readOnly ? 0.5 : 1 }}
                        />
                    </>
                )}
            </View>
        </View>
    );
};
export default SwitchDeviceTile;
const styles = StyleSheet.create({
    content: { gap: 0 },
    row: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    label: { flex: 1, textAlign: "right", fontSize: 22, lineHeight: 28, fontWeight: "500" },
    listLabel: { fontSize: 17, lineHeight: 24 },
    progress: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
});
