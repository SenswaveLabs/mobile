import Icon from "@/components/common/Icon";
import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget, PositionedWidget } from "../../dashboards/DashboardView";
import { widgetRemovalAccessibility } from "../widgetAccessibility";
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
import { widgetStyles } from "./widgetStyles";
import InvalidWidget from "./InvalidWidget";

interface RadioWidgetProps {
    operations?: () => void;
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
    operations?: () => void;
    disabled: boolean;
    pending: boolean;
    itemWidth: number;
    itemHeight: number;
}

const RadioDisplayOption: FC<RadioDisplayOptionProps> = ({
    option,
    isSelected,
    onPress,
    operations,
    disabled,
    pending,
    itemWidth,
    itemHeight,
}) => {
    const { colors } = useTheme().current;
    const { fontScale } = useWindowDimensions();
    const isDisabled = disabled || pending;
    // Icon badge always sits above its single-line name.
    const circle = Math.max(
        MIN_BADGE,
        Math.min(MAX_BADGE, itemHeight - labelSpace(fontScale), itemWidth - 8),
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
            {...widgetRemovalAccessibility(operations)}
            disabled={isDisabled}
            onPress={() => onPress(option)}
            onLongPress={operations}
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
                        color={isSelected ? "onPrimary" : "brand"}
                    />
                )}
            </View>
            <Text
                numberOfLines={1}
                style={[
                    styles.optionLabel,
                    {
                        color: disabled && !isSelected ? colors.authMuted : colors.authForeground,
                        fontWeight: isSelected ? "600" : "400",
                    },
                ]}>
                {option.displayName}
            </Text>
        </Pressable>
    );
};

const RadioWidget: FC<RadioWidgetProps> = ({
    operations,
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
    // Tile border (2) plus padding (16, or none horizontally on narrow tiles).
    const contentHeight = containerHeight - 18;
    const contentWidth = containerWidth - (narrow ? 2 : 18);
    // Share the available length between every option so all of them fit by default;
    // scroll only when an option would drop below its minimum target.
    const count = Math.max(1, radioOptions.length);
    const minItemHeight = MIN_BADGE + labelSpace(fontScale);
    const share = (length: number) => (length - OPTION_GAP * (count - 1)) / count;
    // Smaller badges make room for the widget name. Drop the name only when it would
    // squeeze the options; a list that scrolls either way keeps it.
    const namedHeight = contentHeight - NAME_LINE_HEIGHT * fontScale - NAME_GAP;
    const showName =
        namedHeight >= minItemHeight &&
        (horizontal || share(namedHeight) >= minItemHeight || share(contentHeight) < minItemHeight);
    const optionsHeight = showName ? namedHeight : contentHeight;
    const minItem = horizontal ? MIN_ITEM_WIDTH : minItemHeight;
    const slot = share(horizontal ? contentWidth : optionsHeight);
    const overflows = slot < minItem;
    const itemLength = Math.max(minItem, slot);
    const itemWidth = horizontal ? itemLength : Math.max(48, contentWidth);
    const itemHeight = horizontal ? Math.max(48, optionsHeight) : itemLength;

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

    if (radioOptions.length === 0)
        return <InvalidWidget widget={widget} operations={operations} disabled={disabled} />;

    return (
        <View
            onLayout={onLayout}
            accessibilityRole="radiogroup"
            accessibilityLabel={widget.name}
            style={[
                widgetStyles.tile,
                styles.tile,
                narrow && widgetStyles.compactInsets,
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}>
            {showName && (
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
            ) : (
                <ScrollView
                    horizontal={horizontal}
                    style={styles.scroll}
                    contentContainerStyle={{
                        flexDirection: horizontal ? "row" : "column",
                        gap: OPTION_GAP,
                    }}
                    scrollEnabled={overflows}
                    persistentScrollbar={overflows}
                    showsHorizontalScrollIndicator={horizontal && overflows}
                    showsVerticalScrollIndicator={!horizontal && overflows}>
                    {radioOptions.map((option) => (
                        <RadioDisplayOption
                            key={option.optionName}
                            option={option}
                            isSelected={selectedOption === option.optionName}
                            onPress={(selected) => void handleToggle(selected)}
                            operations={operations}
                            disabled={disabled}
                            pending={pending}
                            itemWidth={itemWidth}
                            itemHeight={itemHeight}
                        />
                    ))}
                </ScrollView>
            )}
        </View>
    );
};

export default RadioWidget;

const OPTION_GAP = 8;
const MIN_ITEM_WIDTH = 48;
const MIN_BADGE = 32;
const MAX_BADGE = 48;
const NAME_LINE_HEIGHT = 20;
const NAME_GAP = 4;
// 12/16 dp label, which follows the system text size, plus the 4 dp gap below the badge.
const labelSpace = (fontScale: number) => 16 * fontScale + 4;

const styles = StyleSheet.create({
    tile: { gap: NAME_GAP },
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
    circle: { alignItems: "center", justifyContent: "center" },
    optionLabel: { fontSize: 12, lineHeight: 16, textAlign: "center", maxWidth: "100%" },
});
