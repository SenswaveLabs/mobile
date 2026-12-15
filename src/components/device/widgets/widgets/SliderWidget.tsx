import Slider from "@/components/common/Slider";
import { useTheme } from "@/contexts/ThemeProvider";
import { widgetRemovalAccessibility } from "../widgetAccessibility";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import React, { FC, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { isShortTile, isWideTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface SliderWidgetProps {
    operations?: () => void;
    size?: WidgetSize;
    widget: CalculatedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
}

const SliderWidget: FC<SliderWidgetProps> = ({
    operations,
    size,
    widget,
    disabled,
    pending,
    onAction,
}) => {
    const { min = 0, max = 100 } = widget.configuration?.range || {};
    const { step = 1 } = widget.configuration || {};
    const reportedValue = widget.configuration?.runtime?.value ?? min;
    const [displayValue, setDisplayValue] = useState(reportedValue);
    const [committedValue, setCommittedValue] = useState(reportedValue);
    const [compact, setCompact] = useState(false);
    const committedValueRef = useRef(reportedValue);
    const { colors } = useTheme().current;
    const short = isShortTile(size);
    const row = short && isWideTile(size);
    const isDisabled = disabled || pending;

    const handleValueChange = async (value: number) => {
        if (isDisabled) return;
        const accepted = await onAction(value);
        if (accepted) {
            committedValueRef.current = value;
            setCommittedValue(value);
            setDisplayValue(value);
        } else {
            setDisplayValue(committedValueRef.current);
        }
    };

    useEffect(() => {
        committedValueRef.current = reportedValue;
        setDisplayValue(reportedValue);
        setCommittedValue(reportedValue);
    }, [widget.id, reportedValue]);

    return (
        <Pressable
            onLayout={({ nativeEvent }) => setCompact(nativeEvent.layout.width < 140)}
            accessibilityRole="adjustable"
            accessibilityLabel={`${widget.name}, ${displayValue}`}
            accessibilityState={{ disabled: isDisabled, busy: pending }}
            {...widgetRemovalAccessibility(operations)}
            onLongPress={operations}
            disabled={isDisabled}
            style={[
                widgetStyles.tile,
                styles.container,
                compact && widgetStyles.compactInsets,
                row && widgetStyles.shortRow,
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}>
            <View style={[styles.header, compact && styles.compactHeader, row && styles.rowHeader]}>
                {/* A one-cell short tile has room for the value only; the name stays announced. */}
                {(!short || row) && (
                    <Text
                        numberOfLines={1}
                        style={[
                            styles.name,
                            compact && !row && styles.compactName,
                            { color: colors.authForeground },
                        ]}>
                        {widget.name}
                    </Text>
                )}
                <View style={styles.value} accessibilityLiveRegion="polite">
                    {pending && <ActivityIndicator size="small" color={colors.authForeground} />}
                    <Text
                        style={[
                            styles.readout,
                            short && !row && widgetStyles.shortLabel,
                            { color: colors.authForeground },
                        ]}>
                        {String(displayValue)}
                    </Text>
                </View>
            </View>
            <View style={row ? styles.rowSlider : short ? styles.shortSlider : styles.slider}>
                <Slider
                    min={min}
                    max={max}
                    step={step}
                    initialValue={committedValue}
                    value={displayValue}
                    onValueSlided={handleValueChange}
                    onValueChange={setDisplayValue}
                    accessibilityLabel={widget.name}
                    disabled={isDisabled}
                />
            </View>
        </Pressable>
    );
};

export default SliderWidget;

const styles = StyleSheet.create({
    container: { paddingVertical: 0, gap: 0 },
    header: {
        width: "100%",
        minWidth: 0,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
    },
    slider: { width: "100%" },
    // The rail sits mid-target, so the target may reach under the value line.
    shortSlider: { width: "100%", marginVertical: -8 },
    rowSlider: { flex: 1.2 },
    rowHeader: { flex: 1, width: undefined, flexDirection: "row", flexWrap: "nowrap" },
    name: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 20, fontWeight: "600" },
    compactHeader: { flexDirection: "column", gap: 2 },
    compactName: { flex: 0, width: "100%", textAlign: "center" },
    value: { flexDirection: "row", alignItems: "center", gap: 8 },
    readout: { fontSize: 14, lineHeight: 20, fontWeight: "600", fontVariant: ["tabular-nums"] },
});
