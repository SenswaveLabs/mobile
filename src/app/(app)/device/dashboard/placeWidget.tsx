import WidgetList from "@/components/device/widgets/WidgetList";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

const PlaceWidget = () => {
    const router = useRouter();
    const httpClient = useHttpClient();
    const device = useDevice();
    const toast = useToast();
    const menu = useMenu();

    const { row, column, rowSpan, columnSpan } = useLocalSearchParams();

    const onWidgetSelected = async (widgetId: string) => {
        console.info("[PlaceWidget] Widget selected: " + widgetId);

        const values = {
            widgetId: widgetId,
            row: Number(row),
            column: Number(column),
            rowSpan: Number(rowSpan),
            columnSpan: Number(columnSpan),
        };

        const response = await httpClient.put(
            `v1/devices/dashboards/${device.currentDashboardId}/widgets`,
            values,
        );

        if (response.isSuccess) {
            toast.success("Widget placed on dashboard.");
            device.refresh(true);
        } else {
            toast.error("Failed to place widget on dashboard, check if properly selected area.");
            const data = await response.response?.text();
            console.error("[Dashboard Edit] Error: " + data);
        }

        router.back();
    };

    useFocusEffect(() => {
        menu.reset();
    });

    return (
        <View style={{ flex: 1 }}>
            <WidgetList overrideOnClick={onWidgetSelected} hideAddButtons={true} />
        </View>
    );
};

export default PlaceWidget;
