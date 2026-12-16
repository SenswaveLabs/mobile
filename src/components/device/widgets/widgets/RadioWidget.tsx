import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import Icon from "@/components/common/Icon";
import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget, PositionedWidget } from "../../dashboards/DashboardView";
import type { RadioOption } from "../forms/Radio/RadioForm";
import React, { FC, useEffect, useState } from "react";
import {
    ActivityIndicator,
    LayoutChangeEvent,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { compactNameLines, isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";
import InvalidWidget from "./InvalidWidget";

interface RadioWidgetProps {
    widget: CalculatedWidget;
    positionedWidget: PositionedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
}

interface RadioDisplayOptionProps {
    option: RadioOption;
    isSelected: boolean;
    onPress: (option: RadioOption) => void;
    disabled: boolean;
    pending: boolean;
    itemWidth: number;
    itemHeight: number;
    showLabel: boolean;
}

const RadioDisplayOption: FC<RadioDisplayOptionProps> = ({
    option,
    isSelected,
    onPress,
    disabled,
    pending,
    itemWidth,
    itemHeight,
    showLabel,
}) => {
    const { colors } = useTheme().current;
    const { fontScale } = useWindowDimensions();
    const isDisabled = disabled || pending;
    // The icon badge sits above its single-line name, or alone when labels do not fit.
    const circle = Math.max(
        MIN_BADGE,
        Math.min(MAX_BADGE, itemHeight - (showLabel ? labelSpace(fontScale) : 8), itemWidth - 8),
    );
    const iconSize = Math.round(circle * 0.5);

    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityLabel={option.displayName}
            accessibilityState={{
                checked: isSelected,
                selected: isSelected,
                disabled: isDisabled,
                busy: pending,
            }}
            disabled={isDisabled}
            onPress={() => onPress(option)}
            style={[styles.option, { width: itemWidth, height: itemHeight }]}>
            <View
                style={[
                    styles.circle,
                    {
                        width: circle,
                        height: circle,
                        borderRadius: circle / 2,
                        backgroundColor: isSelected ? colors.authPrimary : colors.deviceTileSubtle,
                    },
                ]}>
                {pending && isSelected ? (
                    <ActivityIndicator size="small" color={colors.authOnPrimary} />
                ) : (
                    <Icon
                        icon={option.icon}
                        size={iconSize}
                        color={isSelected ? "onAccent" : "brand"}
                    />
                )}
            </View>
            {showLabel && (
                <Text
                    numberOfLines={1}
                    style={[
                        styles.optionLabel,
                        {
                            color:
                                disabled && !isSelected ? colors.authMuted : colors.authForeground,
                            fontWeight: isSelected ? "600" : "400",
                        },
                    ]}>
                    {option.displayName}
                </Text>
            )}
        </Pressable>
    );
};

const RadioWidget: FC<RadioWidgetProps> = ({
    positionedWidget,
    widget,
    disabled,
    pending,
    onAction,
}) => {
    const { colors } = useTheme().current;
    const { fontScale } = useWindowDimensions();
    const configuredOptions = widget.configuration?.options;
    const radioOptions: RadioOption[] = Array.isArray(configuredOptions)
        ? configuredOptions.filter(
              (option): option is RadioOption =>
                  option &&
                  typeof option.optionName === "string" &&
                  typeof option.displayName === "string" &&
                  typeof option.icon === "string",
          )
        : [];
    const reportedOption = widget.configuration?.runtime?.value;
    const [selectedOption, setSelectedOption] = useState<string | undefined>(reportedOption);
    const [containerHeight, setContainerHeight] = useState(0);
    const [containerWidth, setContainerWidth] = useState(0);
    const horizontal = positionedWidget.columnSpan >= positionedWidget.rowSpan;
    const narrow = containerWidth < 80;
    const short =
        containerHeight > 0 &&
        isShortTile({ width: containerWidth, height: containerHeight } satisfies WidgetSize);
    // Tile border (2) plus padding (16, or none on short tiles and beside narrow ones).
    const contentHeight = containerHeight - (short ? 2 : 18);
    const contentWidth = containerWidth - (narrow ? 2 : 18);
    // Share the available length between every option so all of them fit by default;
    // scroll only when an option would drop below its minimum target.
    const count = Math.max(1, radioOptions.length);
    const share = (length: number) => (length - OPTION_GAP * (count - 1)) / count;
    const roomFor = (height: number, minimum: number) =>
        (horizontal ? height : share(height)) >= minimum;
    const labelledHeight = MIN_BADGE + labelSpace(fontScale);
    // Give up text before shrinking targets or scrolling: the widget name goes first, then
    // every option label together, which leaves only the icons. A column too long even for
    // icons scrolls anyway, so it keeps its text.
    const scrollsAnyway = !horizontal && share(contentHeight) < MIN_ITEM;
    const showLabels =
        (horizontal ? share(contentWidth) : contentWidth) >= MIN_LABEL_WIDTH &&
        contentHeight >= labelledHeight &&
        (scrollsAnyway || roomFor(contentHeight, labelledHeight));
    const minItemHeight = showLabels ? labelledHeight : MIN_ITEM;
    const namedHeight = contentHeight - NAME_LINE_HEIGHT * fontScale - NAME_GAP;
    const showName =
        namedHeight >= minItemHeight && (scrollsAnyway || roomFor(namedHeight, minItemHeight));
    const optionsHeight = showName ? namedHeight : contentHeight;
    const minItem = horizontal ? MIN_ITEM : minItemHeight;
    const slot = share(horizontal ? contentWidth : optionsHeight);
    const overflows = slot < minItem;
    // With room for a single option, scrolling would hide the rest and maybe the selected one.
    // Show the current choice and list every option in a sheet instead.
    const length = horizontal ? contentWidth : optionsHeight;
    // A line that cannot hold every labelled option wraps into rows when the tile is tall enough.
    const wrapped =
        containerHeight > 0 && (overflows || !showLabels)
            ? wrapOptions(count, contentWidth, namedHeight, labelledHeight)
            : undefined;
    const collapsed = !wrapped && count > 1 && overflows && length < MIN_ITEM * 2 + OPTION_GAP;
    const selected = radioOptions.find((option) => option.optionName === selectedOption);
    const itemLength = Math.max(minItem, slot);
    const itemWidth = wrapped?.width ?? (horizontal ? itemLength : Math.max(48, contentWidth));
    const itemHeight = wrapped?.height ?? (horizontal ? Math.max(48, optionsHeight) : itemLength);
    const scrolls = overflows && !wrapped;
    const collapsedLabelled = contentHeight >= COLLAPSED_BADGE + 2 * labelSpace(fontScale);

    useEffect(() => {
        setSelectedOption(reportedOption);
    }, [widget.id, reportedOption]);

    const handleToggle = async (option: RadioOption) => {
        if (disabled || pending || option.optionName === selectedOption) return;
        if (await onAction(option.optionName)) setSelectedOption(option.optionName);
    };

    const onLayout = (event: LayoutChangeEvent) => {
        setContainerHeight(event.nativeEvent.layout.height);
        setContainerWidth(event.nativeEvent.layout.width);
    };

    if (radioOptions.length === 0) return <InvalidWidget widget={widget} />;

    return (
        <View
            onLayout={onLayout}
            accessibilityRole="radiogroup"
            accessibilityLabel={widget.name}
            style={[
                widgetStyles.tile,
                styles.tile,
                short && styles.shortTile,
                narrow && widgetStyles.compactInsets,
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}>
            {(showName || wrapped) && !collapsed && (
                <Text
                    // The radiogroup already announces this name.
                    accessible={false}
                    importantForAccessibility="no"
                    numberOfLines={1}
                    style={[
                        widgetStyles.label,
                        { color: disabled ? colors.authMuted : colors.authForeground },
                    ]}>
                    {widget.name}
                </Text>
            )}
            {containerHeight <= 0 || containerWidth <= 0 ? (
                <ActivityIndicator size="small" color={colors.authForeground} />
            ) : collapsed ? (
                <BottomSheetSelect
                    title={widget.name}
                    variant="tile"
                    value={selected?.displayName ?? "No reading"}
                    options={radioOptions.map((option) => ({
                        label: option.displayName,
                        selected: option.optionName === selectedOption,
                        onPress: () => void handleToggle(option),
                    }))}
                    disabled={disabled || pending}
                    busy={pending}
                    leadingOnly
                    leading={
                        <View style={styles.collapsed}>
                            <Text
                                numberOfLines={
                                    collapsedLabelled
                                        ? 1
                                        : compactNameLines(
                                              contentHeight,
                                              COLLAPSED_PILL * fontScale,
                                              fontScale,
                                          )
                                }
                                style={[
                                    widgetStyles.label,
                                    widgetStyles.shortLabel,
                                    { color: disabled ? colors.authMuted : colors.authForeground },
                                ]}>
                                {widget.name}
                            </Text>
                            <View
                                style={[
                                    styles.circle,
                                    collapsedLabelled
                                        ? styles.collapsedBadge
                                        : styles.collapsedPill,
                                    {
                                        backgroundColor: selected
                                            ? colors.authPrimary
                                            : colors.deviceTileSubtle,
                                    },
                                ]}>
                                {pending ? (
                                    <ActivityIndicator
                                        size="small"
                                        color={
                                            selected ? colors.authOnPrimary : colors.authForeground
                                        }
                                    />
                                ) : selected && !collapsedLabelled ? (
                                    // No room for an icon and its name: the name says more.
                                    <Text
                                        numberOfLines={1}
                                        style={[
                                            styles.optionLabel,
                                            styles.pillLabel,
                                            { color: colors.authOnPrimary },
                                        ]}>
                                        {selected.displayName}
                                    </Text>
                                ) : selected ? (
                                    <Icon icon={selected.icon} size={16} color="onAccent" />
                                ) : (
                                    <Text style={{ color: colors.authMuted }}>—</Text>
                                )}
                            </View>
                            {collapsedLabelled && (
                                <Text
                                    numberOfLines={1}
                                    style={[styles.optionLabel, { color: colors.authForeground }]}>
                                    {selected?.displayName ?? "No reading"}
                                </Text>
                            )}
                        </View>
                    }
                />
            ) : (
                <ScrollView
                    horizontal={horizontal && !wrapped}
                    style={styles.scroll}
                    contentContainerStyle={{
                        flexDirection: horizontal || wrapped ? "row" : "column",
                        flexWrap: wrapped ? "wrap" : "nowrap",
                        width: wrapped ? contentWidth : undefined,
                        gap: OPTION_GAP,
                    }}
                    scrollEnabled={scrolls}
                    persistentScrollbar={scrolls}
                    showsHorizontalScrollIndicator={horizontal && scrolls}
                    showsVerticalScrollIndicator={!horizontal && scrolls}>
                    {radioOptions.map((option) => (
                        <RadioDisplayOption
                            key={option.optionName}
                            option={option}
                            isSelected={selectedOption === option.optionName}
                            onPress={(selected) => void handleToggle(selected)}
                            disabled={disabled}
                            pending={pending}
                            itemWidth={itemWidth}
                            itemHeight={itemHeight}
                            showLabel={showLabels || !!wrapped}
                        />
                    ))}
                </ScrollView>
            )}
        </View>
    );
};

export default RadioWidget;

const OPTION_GAP = 8;
const MIN_ITEM = 48;
// Narrower options cut most 12 dp labels short.
const MIN_LABEL_WIDTH = 56;
const MIN_BADGE = 32;
const MAX_BADGE = 48;
// Name (16), gap (2) and badge fit the smallest 48 dp tile.
const COLLAPSED_BADGE = 28;
const COLLAPSED_PILL = 24;
const NAME_LINE_HEIGHT = 20;
const NAME_GAP = 4;
// 12/16 dp label, which follows the system text size, plus the 4 dp gap below the badge.
const labelSpace = (fontScale: number) => 16 * fontScale + 4;

/** Widest grid of labelled options that fits without scrolling, if any. */
const wrapOptions = (count: number, width: number, height: number, minHeight: number) => {
    for (let columns = count - 1; columns >= 1; columns--) {
        const rows = Math.ceil(count / columns);
        const item = {
            width: Math.floor((width - OPTION_GAP * (columns - 1)) / columns),
            height: Math.floor((height - OPTION_GAP * (rows - 1)) / rows),
        };
        if (item.width >= MIN_LABEL_WIDTH && item.height >= minHeight) return item;
    }
    return undefined;
};

const styles = StyleSheet.create({
    tile: { gap: NAME_GAP },
    shortTile: { paddingVertical: 0 },
    scroll: { width: "100%", flex: 1 },
    option: {
        minWidth: 48,
        minHeight: 48,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        paddingHorizontal: 2,
    },
    collapsed: { width: "100%", alignItems: "center", gap: 2 },
    collapsedBadge: {
        width: COLLAPSED_BADGE,
        height: COLLAPSED_BADGE,
        borderRadius: COLLAPSED_BADGE / 2,
    },
    collapsedPill: {
        minWidth: 32,
        maxWidth: "100%",
        minHeight: COLLAPSED_PILL,
        paddingHorizontal: 8,
        borderRadius: COLLAPSED_PILL,
    },
    pillLabel: { fontWeight: "600" },
    circle: { alignItems: "center", justifyContent: "center" },
    optionLabel: { fontSize: 12, lineHeight: 16, textAlign: "center", maxWidth: "100%" },
});
