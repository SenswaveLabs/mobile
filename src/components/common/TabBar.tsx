import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import { TabLabel, TabUnderline, useTabSelection } from "./tabMotion";

export interface TabBarItem<T extends string> {
    key: T;
    label: string;
    /** Relative width; long labels get more room. */
    grow?: number;
    /** Spoken name, when the label carries a visual marker. */
    accessibilityLabel?: string;
}

interface TabBarProps<T extends string> {
    items: TabBarItem<T>[];
    value: T;
    onChange: (key: T) => void;
    accessibilityLabel?: string;
}

const BAR_INSET = 8;

// Underlined top tabs used by device settings and automation details.
function TabBar<T extends string>({ items, value, onChange, accessibilityLabel }: TabBarProps<T>) {
    const { colors } = useTheme().current;
    const [shown, select] = useTabSelection(value, onChange);
    return (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            style={[styles.bar, { borderBottomColor: colors.deviceTileBorder }]}>
            {items.map((item) => {
                const selected = item.key === shown;
                return (
                    <Pressable
                        key={item.key}
                        cssInterop={false}
                        accessibilityRole="tab"
                        accessibilityLabel={item.accessibilityLabel}
                        accessibilityState={{ selected }}
                        onPress={() => {
                            if (!selected) select(item.key);
                        }}
                        style={[styles.tab, { flex: item.grow ?? 1 }]}>
                        <TabLabel
                            selected={selected}
                            color={colors.authMuted}
                            selectedColor={colors.authForeground}
                            style={[styles.label, { fontWeight: selected ? "600" : "500" }]}>
                            {item.label}
                        </TabLabel>
                    </Pressable>
                );
            })}
            <TabUnderline
                grow={items.map((item) => item.grow ?? 1)}
                index={items.findIndex((item) => item.key === shown)}
                color={colors.authForeground}
                inset={BAR_INSET}
            />
        </View>
    );
}

export default TabBar;

const styles = StyleSheet.create({
    bar: {
        flexDirection: "row",
        paddingHorizontal: BAR_INSET,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tab: {
        minHeight: 48,
        paddingTop: 12,
        paddingBottom: 14,
        alignItems: "center",
        justifyContent: "center",
    },
    label: { fontSize: 14, lineHeight: 20, textAlign: "center", paddingHorizontal: 4 },
});
