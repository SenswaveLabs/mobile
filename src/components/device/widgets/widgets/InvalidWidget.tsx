import React, { FC } from "react";
import { Pressable, Text } from "react-native";
import { CalculatedWidget } from "../../dashboards/DashboardView";
import { useTheme } from "@/contexts/ThemeProvider";
import { widgetRemovalAccessibility } from "../widgetAccessibility";
import { isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface InvalidWidgetProps {
    widget: CalculatedWidget;
    operations?: () => void;
    size?: WidgetSize;
    disabled: boolean;
}

const InvalidWidget: FC<InvalidWidgetProps> = ({ operations, size, widget, disabled }) => {
    const { colors } = useTheme().current;
    const short = isShortTile(size);

    return (
        <Pressable
            accessibilityRole={operations ? "button" : "text"}
            accessibilityLabel={`${widget.name || "Invalid widget"}: unavailable`}
            accessibilityState={{ disabled: disabled || !operations }}
            {...widgetRemovalAccessibility(operations)}
            style={[
                widgetStyles.tile,
                short ? widgetStyles.shortTile : { gap: 4 },
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}
            disabled={disabled || !operations}
            onLongPress={operations}>
            <Text
                numberOfLines={1}
                style={[
                    widgetStyles.label,
                    short && widgetStyles.shortLabel,
                    { color: colors.authForeground },
                ]}>
                {widget.name}
            </Text>
            <Text
                numberOfLines={short ? 1 : 2}
                style={[
                    widgetStyles.support,
                    short && widgetStyles.shortLabel,
                    { color: colors.error },
                ]}>
                Widget unavailable
            </Text>
        </Pressable>
    );
};

export default InvalidWidget;
