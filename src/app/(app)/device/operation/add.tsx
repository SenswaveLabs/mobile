import OperationForm from "@/components/device/operation/OperationForm";
import { useDevice } from "@/contexts/custom/DeviceProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function Add() {
    const toast = useToast();
    const router = useRouter();
    const device = useDevice();
    const httpClient = useHttpClient();
    const menu = useMenu();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/devices/operations", values);

        if (response.isSuccess) {
            toast.success("Operation added successfully.");
            router.back();
        } else {
            toast.error("Failed to add operation.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <OperationForm edit={false} onSubmit={addClicked} deviceId={device.deviceId} />
        </View>
    );
}

export default Add;
