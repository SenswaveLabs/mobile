import React, { FC, useEffect, useRef, useState } from "react";
import { ActivityIndicator, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import ColorPicker, {
    BrightnessSlider,
    ColorFormatsObject,
    HueCircular,
    Preview,
} from "reanimated-color-picker";
import ColorPickerField from "@/components/common/ColorPickerField";
import { useTheme } from "@/contexts/ThemeProvider";
import { widgetRemovalAccessibility } from "../widgetAccessibility";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import { widgetStyles } from "./widgetStyles";

interface ColorWidgetProps {
    operations?: () => void;
    widget: CalculatedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
    error?: string;
}

const validHex = (value: string) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
// Below this size the wheel is too small to aim; the tile shows a swatch that opens the sheet.
export const INLINE_WHEEL_MIN_WIDTH = 160;
export const INLINE_WHEEL_MIN_HEIGHT = 200;
const LABEL_HEIGHT = 20;
const SLIDER_HEIGHT = 32;
const GAP = 8;

const ColorWidget: FC<ColorWidgetProps> = ({
    widget,
    operations,
    disabled,
    pending,
    onAction,
    error,
}) => {
    const { colors } = useTheme().current;
    const reported = widget.configuration?.runtime?.value;
    const reportedColor = typeof reported === "string" && validHex(reported) ? reported : "#000000";
    const [color, setColor] = useState(reportedColor);
    const [size, setSize] = useState({ width: 0, height: 0 });
    // Remount the inline picker to snap back after a rejected command.
    const [resetKey, setResetKey] = useState(0);
    const current = useRef({ id: widget.id, disabled, pending });
    current.current = { id: widget.id, disabled, pending };
    const sending = useRef(false);
    useEffect(() => {
        setColor(reportedColor);
    }, [widget.id, reportedColor]);
    const confirm = async (hex: string) => {
        const id = widget.id;
        if (
            current.current.id !== id ||
            current.current.disabled ||
            current.current.pending ||
            sending.current
        )
            return false;
        sending.current = true;
        try {
            const accepted = await onAction(hex);
            if (!accepted || current.current.id !== id || current.current.disabled) return false;
            setColor(hex);
            return true;
        } finally {
            sending.current = false;
        }
    };
    const onLayout = ({ nativeEvent }: LayoutChangeEvent) =>
        setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height });

    const inline = size.width >= INLINE_WHEEL_MIN_WIDTH && size.height >= INLINE_WHEEL_MIN_HEIGHT;
    const wheel = Math.min(
        size.width - 24,
        size.height - 16 - LABEL_HEIGHT - SLIDER_HEIGHT - GAP * 3,
    );
    const ring = Math.max(14, Math.round(wheel * 0.12));
    const label = (
        <Text
            numberOfLines={1}
            style={[
                widgetStyles.label,
                {
                    color: error
                        ? colors.error
                        : disabled
                          ? colors.authMuted
                          : colors.authForeground,
                },
            ]}>
            {error ? "Couldn't apply color. Try again." : widget.name}
        </Text>
    );

    return (
        <View
            onLayout={onLayout}
            style={[
                widgetStyles.tile,
                styles.container,
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}>
            {inline ? (
                <View
                    style={styles.inline}
                    accessible
                    accessibilityLabel={`${widget.name}, ${color}`}
                    accessibilityHint="Drag the color ring or the brightness slider to change the color"
                    accessibilityState={{ disabled: disabled || pending, busy: pending }}
                    {...widgetRemovalAccessibility(operations)}>
                    {label}
                    <View pointerEvents={disabled || pending ? "none" : "auto"}>
                        <ColorPicker
                            key={`${widget.id}:${resetKey}`}
                            value={color}
                            sliderThickness={ring}
                            thumbSize={ring + 12}
                            onCompleteJS={(next: ColorFormatsObject) => {
                                if (next.hex.slice(0, 7).toLowerCase() === color.toLowerCase())
                                    return;
                                void confirm(next.hex.slice(0, 7)).then((ok) => {
                                    if (!ok) setResetKey((key) => key + 1);
                                });
                            }}
                            style={[styles.picker, { width: wheel }]}>
                            <HueCircular
                                style={{ width: wheel, height: wheel }}
                                containerStyle={styles.wheelCenter}>
                                <View style={styles.previewWrap}>
                                    <Preview
                                        hideText
                                        hideInitialColor
                                        style={{
                                            width: wheel - ring * 4,
                                            height: wheel - ring * 4,
                                            borderRadius: wheel,
                                        }}
                                    />
                                    {pending && (
                                        <ActivityIndicator
                                            style={StyleSheet.absoluteFill}
                                            color={colors.authOnPrimary}
                                        />
                                    )}
                                </View>
                            </HueCircular>
                            <BrightnessSlider style={styles.slider} />
                        </ColorPicker>
                    </View>
                </View>
            ) : (
                <>
                    {label}
                    <ColorPickerField
                        title={widget.name}
                        variant="tile"
                        value={color}
                        onConfirm={confirm}
                        disabled={disabled}
                        pending={pending}
                        error={error}
                        triggerProps={{
                            onLongPress: operations,
                            ...widgetRemovalAccessibility(operations),
                        }}
                    />
                </>
            )}
        </View>
    );
};
export default ColorWidget;
const styles = StyleSheet.create({
    container: { gap: 4 },
    inline: { flex: 1, width: "100%", alignItems: "center", gap: GAP },
    picker: { gap: GAP, alignItems: "center" },
    wheelCenter: { justifyContent: "center", alignItems: "center" },
    previewWrap: { alignItems: "center", justifyContent: "center" },
    slider: { width: "100%", height: SLIDER_HEIGHT, borderRadius: SLIDER_HEIGHT / 2 },
});
