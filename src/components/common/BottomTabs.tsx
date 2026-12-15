import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/ThemeProvider";
import { TabFrame, TabIcon, TabLabel, TabPill, useTabSelection } from "./tabMotion";

export interface BottomTabItem<T extends string> {
    key: T;
    label: string;
    icon?: string;
}

interface BottomTabsProps<T extends string> {
    items: BottomTabItem<T>[];
    value: T | undefined;
    onChange: (key: T) => void;
    disabled?: boolean;
    accessibilityLabel?: string;
}

// Bottom pill bar shared by the home sections and device dashboards.
function BottomTabs<T extends string>({
    items,
    value,
    onChange,
    disabled = false,
    accessibilityLabel,
}: BottomTabsProps<T>) {
    const { colors } = useTheme().current;
    const insets = useSafeAreaInsets();
    const [shown, select] = useTabSelection(value, onChange);
    const [frames, setFrames] = useState<Record<string, TabFrame>>({});
    const shownFrame = shown === undefined ? undefined : frames[shown];
    return (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
            style={[
                styles.bar,
                {
                    backgroundColor: colors.deviceTileSubtle,
                    marginBottom: Math.max(16, insets.bottom + 8),
                },
            ]}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.content}>
                {shownFrame && <TabPill frame={shownFrame} color={colors.authPrimary} />}
                {items.map((item) => {
                    const selected = item.key === shown;
                    const glyph = item.icon as keyof typeof Ionicons.glyphMap;
                    return (
                        <Pressable
                            key={item.key}
                            cssInterop={false}
                            accessibilityRole="tab"
                            accessibilityLabel={item.label}
                            accessibilityState={{ selected, disabled }}
                            disabled={disabled}
                            onPress={() => {
                                if (!selected) select(item.key);
                            }}
                            onLayout={({ nativeEvent }) => {
                                const { x, width } = nativeEvent.layout;
                                setFrames((current) =>
                                    current[item.key]?.x === x && current[item.key]?.width === width
                                        ? current
                                        : { ...current, [item.key]: { x, width } },
                                );
                            }}
                            style={[
                                styles.tab,
                                !!item.icon && styles.iconTab,
                                // Until the tab is measured the fill sits on the tab itself.
                                selected && !shownFrame && { backgroundColor: colors.authPrimary },
                            ]}>
                            {item.icon && (
                                <TabIcon
                                    selected={selected}
                                    icon={
                                        <Ionicons
                                            name={glyph}
                                            size={18}
                                            color={colors.authForeground}
                                        />
                                    }
                                    selectedIcon={
                                        <Ionicons
                                            name={glyph}
                                            size={18}
                                            color={colors.authOnPrimary}
                                        />
                                    }
                                />
                            )}
                            <TabLabel
                                selected={selected}
                                color={colors.authForeground}
                                selectedColor={colors.authOnPrimary}
                                numberOfLines={1}
                                style={[styles.label, { fontWeight: selected ? "600" : "500" }]}>
                                {item.label}
                            </TabLabel>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}

export default BottomTabs;

const styles = StyleSheet.create({
    bar: { marginHorizontal: 16, marginTop: 8, borderRadius: 28, padding: 4 },
    content: { gap: 4, flexGrow: 1 },
    tab: {
        flexGrow: 1,
        flexDirection: "row",
        gap: 6,
        minHeight: 48,
        paddingHorizontal: 16,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    // Icon above the label keeps the Home sections visible on narrow phones and large text.
    iconTab: { flexDirection: "column", gap: 2, paddingHorizontal: 8, paddingVertical: 6 },
    label: { fontSize: 14, lineHeight: 20 },
});
