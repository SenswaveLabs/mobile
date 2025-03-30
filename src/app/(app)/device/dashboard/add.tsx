import DashboardForm from "@/components/device/dashboards/DashboardForm";
import { useDashboards } from "@/contexts/custom/DashboardProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function Add() {
    const toast = useToast();
    const router = useRouter();
    const httpClient = useHttpClient();
    const dashboards = useDashboards();
    const { deviceId } = useLocalSearchParams();
    const menu = useMenu();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/devices/dashboards", values);

        if (response.isSuccess) {
            toast.success("Dashboard added successfully.");
            await dashboards.refresh();
            router.back();
        } else {
            toast.error("Failed to add dashboard.");

            const data = await response.response?.text();
            console.error("[Dashboard Add] Error: " + data);
        }
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <DashboardForm edit={false} onSubmit={addClicked} deviceId={deviceId as string} />
        </View>
    );
}

export default Add;
