import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/ThemeProvider";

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
                {items.map((item) => {
                    const selected = item.key === value;
                    const foreground = selected ? colors.authOnPrimary : colors.authForeground;
                    return (
                        <Pressable
                            key={item.key}
                            cssInterop={false}
                            accessibilityRole="tab"
                            accessibilityLabel={item.label}
                            accessibilityState={{ selected, disabled }}
                            disabled={disabled}
                            onPress={() => {
                                if (!selected) onChange(item.key);
                            }}
                            style={[
                                styles.tab,
                                !!item.icon && styles.iconTab,
                                selected && { backgroundColor: colors.authPrimary },
                            ]}>
                            {item.icon && (
                                <Ionicons
                                    name={item.icon as keyof typeof Ionicons.glyphMap}
                                    size={18}
                                    color={foreground}
                                />
                            )}
                            <Text
                                numberOfLines={1}
                                style={[
                                    styles.label,
                                    { color: foreground, fontWeight: selected ? "600" : "500" },
                                ]}>
                                {item.label}
                            </Text>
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
