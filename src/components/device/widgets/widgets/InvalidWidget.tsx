import React, { FC } from "react";
import { Text, View } from "react-native";
import { CalculatedWidget } from "../../dashboards/DashboardView";
import { useTheme } from "@/contexts/ThemeProvider";
import { isShortTile, widgetStyles, WidgetSize } from "./widgetStyles";

interface InvalidWidgetProps {
    widget: CalculatedWidget;
    size?: WidgetSize;
}

const InvalidWidget: FC<InvalidWidgetProps> = ({ size, widget }) => {
    const { colors } = useTheme().current;
    const short = isShortTile(size);

    return (
        <View
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${widget.name || "Invalid widget"}: unavailable`}
            style={[
                widgetStyles.tile,
                short ? widgetStyles.shortTile : { gap: 4 },
                { backgroundColor: colors.deviceTileSurface, borderColor: colors.deviceTileBorder },
            ]}>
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
        </View>
    );
};

export default InvalidWidget;
