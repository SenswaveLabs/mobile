import React, { useEffect, useRef, useState } from "react";
import {
    Pressable,
    ScrollView,
    StyleSheet,
    useWindowDimensions,
    View,
    type ScrollViewInstance,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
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

/** A long name keeps at least this much room before the bar scrolls; grows with the text size. */
const MIN_TAB_LIMIT = 144;
const GAP = 4;

/** The widest tab with which all tabs fill `room`. Short names leave their space to long ones. */
const fittingLimit = (widths: number[], room: number) => {
    let left = room;
    const sorted = [...widths].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length; index++) {
        const share = left / (sorted.length - index);
        if (sorted[index] > share) return Math.floor(share);
        left -= sorted[index];
    }
    return room;
};

/**
 * Bottom pill bar shared by the home sections and device dashboards. Tabs share the bar while
 * their names fit. Otherwise the bar scrolls, keeps the selected tab in view and shows an arrow
 * at each side that hides more tabs.
 */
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
    const { fontScale } = useWindowDimensions();
    const reducedMotion = useReducedMotion();
    const scroll = useRef<ScrollViewInstance>(null);
    const settled = useRef<T | undefined>(undefined);
    const [viewport, setViewport] = useState(0);
    const [content, setContent] = useState(0);
    const [offset, setOffset] = useState(0);
    // Names are cut only after they did not fit at full length, so each set is measured once.
    const names = JSON.stringify([items.map((item) => item.label), viewport, fontScale]);
    const [limit, setLimit] = useState<{ names: string; width: number }>();
    const tabLimit = limit?.names === names ? limit.width : undefined;
    const end = Math.max(0, content - viewport);
    const scrollTo = (x: number, animated: boolean) =>
        scroll.current?.scrollTo({ x: Math.min(end, Math.max(0, x)), animated });

    useEffect(() => {
        if (tabLimit !== undefined || !viewport || content <= viewport + 1) return;
        const widths = items.map((item) => frames[item.key]?.width ?? 0);
        const gaps = GAP * (items.length - 1);
        const measured = widths.reduce((sum, width) => sum + width, gaps);
        // Sizes arrive one by one. Wait until they describe the same layout.
        if (Math.abs(measured - content) > 2) return;
        const width = Math.max(MIN_TAB_LIMIT * fontScale, fittingLimit(widths, viewport - gaps));
        setLimit({ names, width });
    }, [content, fontScale, frames, items, names, tabLimit, viewport]);

    useEffect(() => {
        if (!shownFrame || !viewport || !content) return;
        const { x, width } = shownFrame;
        const changed = settled.current !== undefined && settled.current !== shown;
        scrollTo(x + width / 2 - viewport / 2, changed && !reducedMotion);
        settled.current = shown;
        // Only the selection and the measured sizes move the bar; a drag stays where it is.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shownFrame?.x, shownFrame?.width, viewport, content]);

    const arrow = (side: "left" | "right") => {
        const visible = side === "left" ? offset > 1 : offset < end - 1;
        if (!visible) return null;
        const Chevron = side === "left" ? ChevronLeft : ChevronRight;
        return (
            <Pressable
                cssInterop={false}
                // Screen readers reach every tab without it.
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                hitSlop={8}
                onPress={() =>
                    scrollTo(offset + (side === "left" ? -1 : 1) * viewport * 0.7, !reducedMotion)
                }
                style={[styles.arrow, styles[side]]}>
                <View style={[styles.chevron, { backgroundColor: colors.deviceTileSubtle }]}>
                    <Chevron size={20} color={colors.authForeground} />
                </View>
                <View
                    style={[
                        styles.fade,
                        {
                            backgroundImage: `linear-gradient(to ${side}, ${colors.deviceTileSubtle}00, ${colors.deviceTileSubtle})`,
                        },
                    ]}
                />
            </Pressable>
        );
    };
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
                ref={scroll}
                horizontal
                scrollEnabled={end > 0}
                scrollEventThrottle={32}
                onScroll={({ nativeEvent }) => setOffset(nativeEvent.contentOffset.x)}
                onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.width)}
                onContentSizeChange={setContent}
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
                                { maxWidth: tabLimit },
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
            {arrow("left")}
            {arrow("right")}
        </View>
    );
}

export default BottomTabs;

const styles = StyleSheet.create({
    bar: { marginHorizontal: 16, marginTop: 8, borderRadius: 28, padding: 4 },
    content: { gap: GAP, flexGrow: 1 },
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
    label: { fontSize: 14, lineHeight: 20, flexShrink: 1 },
    // The corners follow the bar, so a tab never shows outside its round ends.
    arrow: { position: "absolute", top: 4, bottom: 4, overflow: "hidden" },
    left: { left: 0, flexDirection: "row", borderTopLeftRadius: 28, borderBottomLeftRadius: 28 },
    right: {
        right: 0,
        flexDirection: "row-reverse",
        borderTopRightRadius: 28,
        borderBottomRightRadius: 28,
    },
    chevron: { width: 28, alignItems: "center", justifyContent: "center" },
    fade: { width: 20 },
});
