import React, { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";

export type DeviceSettingsTab = "overview" | "widgets" | "dashboards";

export const deviceSettingsTabs: { key: DeviceSettingsTab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "widgets", label: "Widgets & operations" },
    { key: "dashboards", label: "Dashboards" },
];

export const toDeviceSettingsTab = (value?: string | string[]): DeviceSettingsTab => {
    const first = Array.isArray(value) ? value[0] : value;
    return deviceSettingsTabs.some((tab) => tab.key === first)
        ? (first as DeviceSettingsTab)
        : "overview";
};

interface SettingsTabsProps {
    value: DeviceSettingsTab;
    onChange: (tab: DeviceSettingsTab) => void;
}

const SettingsTabs: FC<SettingsTabsProps> = ({ value, onChange }) => {
    const { colors } = useTheme().current;
    return (
        <View
            accessibilityRole="tablist"
            style={[styles.bar, { borderBottomColor: colors.deviceTileBorder }]}>
            {deviceSettingsTabs.map((tab) => {
                const selected = tab.key === value;
                return (
                    <Pressable
                        key={tab.key}
                        cssInterop={false}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        onPress={() => {
                            if (!selected) onChange(tab.key);
                        }}
                        style={[
                            styles.tab,
                            tab.key === "widgets" && styles.wideTab,
                            { borderBottomColor: selected ? colors.authForeground : "transparent" },
                        ]}>
                        <Text
                            style={[
                                styles.label,
                                {
                                    color: selected ? colors.authForeground : colors.authMuted,
                                    fontWeight: selected ? "600" : "500",
                                },
                            ]}>
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
};

export default SettingsTabs;

const styles = StyleSheet.create({
    bar: {
        flexDirection: "row",
        paddingHorizontal: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tab: {
        flex: 1,
        minHeight: 48,
        paddingHorizontal: 4,
        paddingVertical: 12,
        alignItems: "center",
        justifyContent: "center",
        borderBottomWidth: 2,
    },
    wideTab: { flex: 1.6 },
    label: { fontSize: 14, lineHeight: 20, textAlign: "center" },
});
