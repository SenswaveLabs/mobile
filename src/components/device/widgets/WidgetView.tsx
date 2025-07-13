import React, { FC } from "react";
import { Alert, View } from "react-native";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { CalculatedWidget, PositionedWidget } from "../dashboards/DashboardView";
import { shadowStyles } from "@/styles/shadowStyles";
import { useTheme } from "@/contexts/ThemeProvider";
import DisplayWidget from "./widgets/DisplayWidgets";
import ButtonWidget from "./widgets/ButtonWidget";
import InvalidWidget from "./widgets/InvalidWidget";

interface WidgetViewProps {
    calculatedWidget: CalculatedWidget;
    positionedWidget: PositionedWidget;
    itemWidth: number;
    itemHeight: number;
    gap: number;
    disabled?: boolean;
}

const RenderInternalWidget: FC<{
    widget: CalculatedWidget;
    actions: () => void;
    disabled: boolean;
}> = ({ widget, actions, disabled }) => {
    if (widget.type === "Button") {
        return <ButtonWidget widget={widget} operations={actions} disabled={disabled} />;
    }

    if (widget.type === "Display") {
        return <DisplayWidget widget={widget} operations={actions} disabled={disabled} />;
    }

    return <InvalidWidget operations={actions} widget={widget} disabled={disabled} />;
};

export default function WidgetView({
    calculatedWidget,
    positionedWidget,
    itemHeight,
    itemWidth,
    gap,
    disabled = false,
}: WidgetViewProps) {
    const toast = useToast();
    const theme = useTheme();
    const router = useRouter();
    const httpClient = useHttpClient();
    const device = useDevice();

    const unlinkWidgetFromDashboardRequest = async () => {
        try {
            const result = await httpClient.delete(
                `v1/devices/dashboards/${device.currentDashboardId}/widgets/${calculatedWidget.id}`,
            );

            if (result.isSuccess) {
                toast.success("Widget removed successfully");
                device.refresh(true);
            } else {
                toast.error("Failed to remove widget");
                const response = await result.response!.text();
                console.error(
                    "[WidgetView] Failed to remove widget. Status code:" +
                        result.statusCode +
                        " " +
                        response,
                );
            }
        } catch (error) {
            console.error(error);
            toast.error("Failed to remove widget");
        }
    };

    const openWidgetDetails = () => {
        console.info("[WidgetView] Opening widget details.", calculatedWidget.id);
        router.push({
            pathname: "device/widget/details",
            params: { widgetId: calculatedWidget.id },
        });
    };

    const actions = () => {
        Alert.alert("Widget Actions", `Please select operation you want to make.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Open Details", style: "default", onPress: openWidgetDetails },
            { text: "Unlink", style: "destructive", onPress: unlinkWidgetFromDashboardRequest },
        ]);
    };

    return (
        <View
            style={{
                position: "absolute",
                justifyContent: "center",
                alignItems: "center",
                borderRadius: 8,
                backgroundColor: theme.current.colors.primary,
                width:
                    itemWidth * positionedWidget.columnSpan +
                    gap * (positionedWidget.columnSpan - 1),
                height:
                    itemHeight * positionedWidget.rowSpan + gap * (positionedWidget.rowSpan - 1),
                left: positionedWidget.column * (itemWidth + gap),
                top: positionedWidget.row * (itemHeight + gap),
                ...shadowStyles.default,
            }}>
            <RenderInternalWidget widget={calculatedWidget} actions={actions} disabled={disabled} />
        </View>
    );
}
