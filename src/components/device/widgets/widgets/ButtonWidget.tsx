import { useTheme } from "@/contexts/ThemeProvider";
import { widgetRemovalAccessibility } from "../widgetAccessibility";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import React, { FC } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface ButtonWidgetProps {
    operations?: () => void;
    size?: WidgetSize;
    widget: CalculatedWidget;
    disabled: boolean;
    pending: boolean;
    onAction: (value: string | number | boolean) => Promise<boolean>;
}

const ButtonWidget: FC<ButtonWidgetProps> = ({
    operations,
    size,
    widget,
    disabled,
    pending,
    onAction,
}) => {
    const { colors } = useTheme().current;
    const short = isShortTile(size);
    const isDisabled = disabled || pending;
    const foreground = disabled ? colors.authMuted : colors.authOnPrimary;
    return (
        <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={widget.name}
            accessibilityState={{ disabled: isDisabled, busy: pending }}
            {...widgetRemovalAccessibility(operations)}
            android_ripple={{ color: colors.authBorder }}
            style={[
                widgetStyles.tile,
                short && widgetStyles.shortTile,
                {
                    backgroundColor: disabled ? colors.deviceTileSubtle : colors.authPrimary,
                    borderColor: disabled ? colors.deviceTileBorder : colors.authPrimary,
                },
            ]}
            disabled={isDisabled}
            onPress={() => void onAction("")}
            onLongPress={operations}>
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
