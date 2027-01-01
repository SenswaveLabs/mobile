import { Switch } from "@/components/common/Switch";
import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import React, { FC, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { isShortTile, isWideTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface SwitchWidgetProps {
    size?: WidgetSize;
    widget: CalculatedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
}

/** The switch grows with its tile, from 40 × 24 dp up to 80 × 48 dp. */
export const switchSize = (size?: WidgetSize) => {
    const room = size ? Math.min((size.height - 66) * 0.35, (size.width - 18) * 0.25) : 0;
    const height = Math.round(Math.max(24, Math.min(48, room)));
    return { width: Math.round((height * 5) / 3), height, padding: Math.round(height / 8) };
};

const SwitchWidget: FC<SwitchWidgetProps> = ({ size, widget, disabled, pending, onAction }) => {
    const { colors } = useTheme().current;
    const [isChecked, setIsChecked] = useState<boolean | undefined>(
        widget.configuration?.runtime?.value ?? undefined,
    );
    const [narrow, setNarrow] = useState(false);
    const short = isShortTile(size);
    const row = short && isWideTile(size);
    const control = switchSize(size);
    const large = control.height >= 36;
    const isDisabled = disabled || pending;
    const unknown = isChecked === undefined;

    const handleToggle = async () => {
        if (isDisabled) return;
        const nextValue = !isChecked;
        if (await onAction(nextValue)) setIsChecked(nextValue);
    };

    useEffect(() => {
        setIsChecked(widget.configuration?.runtime?.value ?? undefined);
    }, [widget.id, widget.configuration?.runtime?.value]);

    return (
        <Pressable
            onLayout={({ nativeEvent }) => setNarrow(nativeEvent.layout.width < 80)}
            accessibilityRole="switch"
            accessibilityLabel={unknown ? `${widget.name}, no reading` : widget.name}
            accessibilityHint={unknown ? "Turns it on" : undefined}
            accessibilityState={{ checked: isChecked, disabled: isDisabled, busy: pending }}
            style={[
                widgetStyles.tile,
                short && widgetStyles.shortTile,
                row && widgetStyles.shortRow,
                large && styles.largeTile,
                narrow && widgetStyles.compactInsets,
                {
                    backgroundColor: colors.deviceTileSurface,
                    borderColor: colors.deviceTileBorder,
                },
            ]}
            disabled={isDisabled}
            onPress={() => void handleToggle()}>
            <Text
                numberOfLines={short && !row ? 1 : 2}
                style={[
                    widgetStyles.label,
                    short && !row && widgetStyles.shortLabel,
                    row && widgetStyles.rowLabel,
                    large && styles.largeLabel,
                    { color: disabled ? colors.authMuted : colors.authForeground },
                ]}>
                {widget.name}
            </Text>
            <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[
                    styles.indicator,
                    { width: Math.max(48, control.width), height: control.height },
                ]}>
                {pending ? (
                    <ActivityIndicator size="small" color={colors.authForeground} />
                ) : unknown ? (
                    // Neither on nor off: an empty track with a dash instead of a thumb.
                    <View
                        style={[
                            styles.unknown,
                            {
                                width: control.width,
                                height: control.height,
                                borderRadius: control.height / 2,
                                borderColor: colors.authMuted,
                            },
                        ]}>
                        <View style={[styles.dash, { backgroundColor: colors.authMuted }]} />
                    </View>
                ) : (
                    <Switch
                        value={{ value: isChecked }}
                        onPress={() => void handleToggle()}
                        orientation="horizontal"
                        disabled={isDisabled}
                        style={{ ...control, opacity: disabled ? 0.5 : 1 }}
                        trackColors={{ on: colors.authPrimary, off: colors.authBorder }}
                        thumbColor={isChecked ? colors.authOnPrimary : colors.authFieldBackground}
                    />
                )}
            </View>
        </Pressable>
    );
};

export default SwitchWidget;

const styles = StyleSheet.create({
    indicator: { alignItems: "center", justifyContent: "center" },
    unknown: {
        borderWidth: 1,
        borderStyle: "dashed",
        alignItems: "center",
        justifyContent: "center",
    },
    dash: { width: 10, height: 2, borderRadius: 1 },
    largeTile: { gap: 16 },
    largeLabel: { fontSize: 16, lineHeight: 24 },
});
