import React from "react";
import { Alert } from "react-native";
import { CalculatedWidget } from "../dashboards/GridDashboardView";
import ButtonWidget from "./ButtonWidget";
import InvalidWidget from "./InvalidWidget";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import { useDashboards } from "@/contexts/custom/DashboardProvider";

interface WidgetViewProps {
    widget: CalculatedWidget;
}

export default function WidgetView({ widget }: WidgetViewProps) {
    const toast = useToast();
    const router = useRouter();
    const httpClient = useHttpClient();
    const dashboards = useDashboards();

    const unlinkWidgetFromDashboardRequest = async () => {
        try {
            const result = await httpClient.delete(
                `devices/dashboards/${dashboards.currentDashboardId}/widgets/${widget.id}`,
            );

            if (result.isSuccess) {
                toast.success("Widget removed successfully");
            } else {
                toast.error("Failed to remove widget");
            }
        } catch (error) {
            console.error(error);
            toast.error("Failed to remove widget");
        }
    };

    const openWidgetDetails = () => {
        console.log("Open widget details");
        router.push({ pathname: "device/widget/details", params: { id: widget.id } });
    };

    const operations = () => {
        Alert.alert("Widget Actions", `Please select operation you want to make.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Open Details", style: "default", onPress: openWidgetDetails },
            { text: "Unlink", style: "destructive", onPress: unlinkWidgetFromDashboardRequest },
        ]);
    };

    if (widget.type === 1) {
        return <ButtonWidget widget={widget} operations={operations} />;
    }

    return <InvalidWidget operations={operations} widget={widget} />;
}
