import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import React, { FC } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface ButtonWidgetProps {
    size?: WidgetSize;
    widget: CalculatedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
}

const ButtonWidget: FC<ButtonWidgetProps> = ({ size, widget, disabled, pending, onAction }) => {
    const { colors } = useTheme().current;
    const short = isShortTile(size);
    const isDisabled = disabled || pending;
    const foreground = disabled ? colors.authMuted : colors.authForeground;
    return (
        <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={widget.name}
            accessibilityState={{ disabled: isDisabled, busy: pending }}
            // Not android_ripple: it keeps the old fill when the theme changes while mounted.
            style={({ pressed }) => [
                widgetStyles.tile,
                short && widgetStyles.shortTile,
                {
                    // Amber marks what is on or selected; a button has no state to show.
                    backgroundColor: disabled ? colors.deviceTileSurface : colors.deviceTileSubtle,
                    borderColor: disabled ? colors.deviceTileBorder : colors.authBorder,
                },
                pressed && { opacity: 0.72 },
            ]}
            disabled={isDisabled}
            onPress={() => void onAction("")}>
            {pending && <ActivityIndicator size="small" color={foreground} accessible={false} />}
            <Text
                numberOfLines={short && pending ? 1 : 2}
                style={[
                    widgetStyles.label,
                    short && widgetStyles.shortLabel,
                    { color: foreground },
                ]}>
                {widget.name}
            </Text>
        </Pressable>
    );
};

export default ButtonWidget;
