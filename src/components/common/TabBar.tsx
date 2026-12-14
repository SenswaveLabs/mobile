import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";

export interface TabBarItem<T extends string> {
    key: T;
    label: string;
    /** Relative width; long labels get more room. */
    grow?: number;
}

interface TabBarProps<T extends string> {
    items: TabBarItem<T>[];
    value: T;
    onChange: (key: T) => void;
    accessibilityLabel?: string;
}

// Underlined top tabs used by device settings and automation details.
function TabBar<T extends string>({ items, value, onChange, accessibilityLabel }: TabBarProps<T>) {
    const { colors } = useTheme().current;
    return (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            style={[styles.bar, { borderBottomColor: colors.deviceTileBorder }]}>
            {items.map((item) => {
                const selected = item.key === value;
                return (
                    <Pressable
                        key={item.key}
                        cssInterop={false}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        onPress={() => {
                            if (!selected) onChange(item.key);
                        }}
                        style={[
                            styles.tab,
                            { flex: item.grow ?? 1 },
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
                            {item.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

export default TabBar;

const styles = StyleSheet.create({
    bar: {
        flexDirection: "row",
        paddingHorizontal: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tab: {
        minHeight: 48,
        paddingHorizontal: 4,
        paddingVertical: 12,
        alignItems: "center",
        justifyContent: "center",
        borderBottomWidth: 2,
    },
    label: { fontSize: 14, lineHeight: 20, textAlign: "center" },
});
