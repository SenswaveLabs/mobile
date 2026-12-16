import React, { FC, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    LayoutChangeEvent,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import ColorPicker, {
    BrightnessSlider,
    ColorFormatsObject,
    HueCircular,
    Preview,
} from "reanimated-color-picker";
import { Pencil } from "lucide-react-native";
import ColorPickerField from "@/components/common/ColorPickerField";
import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import {
    compactNameLines,
    isShortTile,
    isWideTile,
    widgetStyles,
    WidgetSize,
} from "./widgetStyles";

interface ColorWidgetProps {
    size?: WidgetSize;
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
const EDIT_TARGET = 48;
const CELL_SWATCH = 28;

// Black, white and grey look the same at every hue, so the ring alone cannot leave them.
// Turn a hue picked from one of them into a vivid color instead.
const vividFromGrey = (hsv?: string) => {
    const [hue, saturation, brightness] = (hsv?.match(/[\d.]+/g) ?? []).map(Number);
    if (!hue || (saturation > 0 && brightness > 0)) return undefined;
    const value = brightness >= 20 ? brightness / 100 : 1;
    const channel = (offset: number) => {
        const k = (offset + hue / 60) % 6;
        const level = value * (1 - Math.max(0, Math.min(k, 4 - k, 1)));
        return Math.round(level * 255)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${channel(5)}${channel(3)}${channel(1)}`;
};

const ColorWidget: FC<ColorWidgetProps> = ({
    widget,
    size: tileSize,
    disabled,
    pending,
    onAction,
    error,
}) => {
    const { colors } = useTheme().current;
    const { fontScale } = useWindowDimensions();
    const reported = widget.configuration?.runtime?.value;
    const reportedColor = typeof reported === "string" && validHex(reported) ? reported : undefined;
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

    // Without a reading the wheel would point at a color nobody set; show an empty swatch.
    const inline =
        color !== undefined &&
        size.width >= INLINE_WHEEL_MIN_WIDTH &&
        size.height >= INLINE_WHEEL_MIN_HEIGHT;
    const wheel = Math.min(
        size.width - 24,
        size.height - 16 - LABEL_HEIGHT - SLIDER_HEIGHT - GAP * 3,
    );
    const short = isShortTile(tileSize);
    const row = short && isWideTile(tileSize);
    // One short cell: name and swatch share the 48 dp trigger.
    const cell = short && !row;
    const cellNameLines = compactNameLines(tileSize?.height ?? 0, CELL_SWATCH, fontScale);
    const ring = Math.max(14, Math.round(wheel * 0.12));
    const label = (
        <Text
            numberOfLines={1}
            style={[
                widgetStyles.label,
                row && widgetStyles.rowLabel,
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
                short && widgetStyles.shortTile,
                row && widgetStyles.shortRow,
                {
                    backgroundColor: colors.deviceTileSurface,
                    // A one-cell short tile has no room for the error text.
                    borderColor: cell && error ? colors.error : colors.deviceTileBorder,
                },
            ]}>
            {inline ? (
                <View style={styles.inline}>
                    {label}
                    <View>
                        <View
                            // Drag-only; the edit button below is the accessible path.
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                            pointerEvents={disabled || pending ? "none" : "auto"}>
                            <ColorPicker
                                key={`${widget.id}:${resetKey}`}
                                value={color}
                                sliderThickness={ring}
                                thumbSize={ring + 12}
                                onCompleteJS={(next: ColorFormatsObject) => {
                                    let hex: string | undefined = next.hex.slice(0, 7);
                                    if (hex.toLowerCase() === color.toLowerCase())
                                        hex = vividFromGrey(next.hsv);
                                    if (!hex) return;
                                    void confirm(hex).then((ok) => {
                                        if (!ok) setResetKey((key) => key + 1);
                                    });
                                }}
                                style={[styles.picker, { width: wheel }]}>
                                <HueCircular
                                    style={{ width: wheel, height: wheel }}
                                    containerStyle={[
                                        styles.wheelCenter,
                                        { backgroundColor: colors.deviceTileSurface },
                                    ]}>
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
                                    </View>
                                </HueCircular>
                                {/* Grey has no hue, so its track must not turn red. */}
                                <BrightnessSlider adaptSpectrum style={styles.slider} />
                            </ColorPicker>
                        </View>
                        {/* A sibling above the picker, so its drag gestures cannot take the tap. */}
                        <View
                            style={[
                                styles.edit,
                                { top: (wheel - EDIT_TARGET) / 2, left: (wheel - EDIT_TARGET) / 2 },
                            ]}>
                            <ColorPickerField
                                title={widget.name}
                                variant="tile"
                                value={color}
                                onConfirm={confirm}
                                disabled={disabled}
                                pending={pending}
                                error={error}
                                triggerIcon={
                                    <View
                                        style={[
                                            styles.editIcon,
                                            {
                                                backgroundColor: colors.deviceTileSurface,
                                                borderColor: colors.authBorder,
                                            },
                                        ]}>
                                        <Pencil
                                            size={16}
                                            color={colors.authForeground}
                                            accessible={false}
                                        />
                                    </View>
                                }
                            />
                        </View>
                    </View>
                </View>
            ) : (
                <>
                    {!cell && label}
                    <ColorPickerField
                        title={widget.name}
                        variant="tile"
                        value={color ?? ""}
                        onConfirm={confirm}
                        disabled={disabled}
                        pending={pending}
                        error={error}
                        triggerIconOnly={cell}
                        triggerIcon={
                            cell ? (
                                <View style={styles.cell}>
                                    <Text
                                        numberOfLines={cellNameLines}
                                        style={[
                                            widgetStyles.label,
                                            widgetStyles.shortLabel,
                                            {
                                                color: disabled
                                                    ? colors.authMuted
                                                    : colors.authForeground,
                                            },
                                        ]}>
                                        {widget.name}
                                    </Text>
                                    <View
                                        style={[
                                            styles.cellSwatch,
                                            {
                                                backgroundColor: color ?? "transparent",
                                                borderColor: colors.authBorder,
                                            },
                                        ]}>
                                        {pending ? (
                                            <ActivityIndicator
                                                size="small"
                                                color={colors.authForeground}
                                            />
                                        ) : (
                                            !color && (
                                                <Text style={{ color: colors.authMuted }}>—</Text>
                                            )
                                        )}
                                    </View>
                                </View>
                            ) : undefined
                        }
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
    edit: { position: "absolute", width: EDIT_TARGET, height: EDIT_TARGET },
    editIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    cell: { width: "100%", alignItems: "center", gap: 2 },
    cellSwatch: {
        width: CELL_SWATCH,
        height: CELL_SWATCH,
        borderRadius: CELL_SWATCH / 2,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    slider: { width: "100%", height: SLIDER_HEIGHT, borderRadius: SLIDER_HEIGHT / 2 },
});
