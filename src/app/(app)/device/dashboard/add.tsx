import DashboardForm from "@/components/device/dashboards/DashboardForm";
import { useDevice } from "@/contexts/custom/DeviceProvider";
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
    const dashboards = useDevice();
    const { deviceId } = useLocalSearchParams();
    const menu = useMenu();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/devices/dashboards", values);

        if (response.isSuccess) {
            toast.success("Dashboard added successfully.");
            await dashboards.refresh(true);
            router.back();
        } else {
            toast.httpError(response);
        }
    };

    useEffect(() => {
        menu.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <DashboardForm edit={false} onSubmit={addClicked} deviceId={deviceId as string} />
        </View>
    );
}

export default Add;
