import { useTheme } from "@/contexts/ThemeProvider";
import type { CalculatedWidget } from "../../dashboards/DashboardView";
import React, { FC } from "react";
import { Pressable, Text } from "react-native";
import { isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface DisplayWidgetProps {
    size?: WidgetSize;
    widget: CalculatedWidget;
    disabled: boolean;
}

const DisplayWidget: FC<DisplayWidgetProps> = ({ size, widget, disabled }) => {
    const { colors } = useTheme().current;
    const short = isShortTile(size);
    const value = widget.configuration?.runtime?.value;
    const unit = widget.configuration?.unit;
    const readout =
        value === undefined || value === null ? "—" : `${String(value)}${unit ? ` ${unit}` : ""}`;
    return (
        <Pressable
            accessibilityRole="text"
            accessibilityLabel={`${widget.name}: ${readout}`}
            style={[
                widgetStyles.tile,
                short ? widgetStyles.shortTile : { gap: 4 },
                {
                    backgroundColor: colors.deviceTileSurface,
                    borderColor: colors.deviceTileBorder,
                },
            ]}
            disabled={disabled}>
            <Text
                numberOfLines={short ? 1 : 2}
                style={[
                    widgetStyles.label,
                    short && widgetStyles.shortLabel,
                    { color: colors.authMuted },
                ]}>
                {widget.name}
            </Text>
            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[
                    widgetStyles.readout,
                    short && widgetStyles.shortReadout,
                    { color: colors.authForeground },
                ]}>
                {readout}
            </Text>
        </Pressable>
    );
};

export default DisplayWidget;
