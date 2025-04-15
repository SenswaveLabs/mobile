import Loading from "@/components/common/Loading";
import { useMenu } from "@/contexts/MenuProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";
import { useToast } from "@/contexts/ToastProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import WidgetForm from "@/components/device/widgets/WidgetForm";
import { useWidgetDetails, WidgetDetailsProvider } from "@/contexts/custom/WidgetDetailsProvider";

function InternalAdd() {
    const widgetDetails = useWidgetDetails();
    const httpClient = useHttpClient();
    const toast = useToast();
    const router = useRouter();
    const { operationId } = useLocalSearchParams<{ operationId: string }>();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/devices/widgets", values);

        if (response.isSuccess) {
            toast.success("Widget added successfully.");
            router.back();
        } else {
            toast.error("Failed to add widget.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    useEffect(() => {
        widgetDetails.initializeForAdd(operationId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!widgetDetails || widgetDetails.loading) {
        return <Loading />;
    }

    return (
        <View style={{ flex: 1 }}>
            <WidgetForm onSubmit={addClicked} edit={false} />
        </View>
    );
}

function Add() {
    const menu = useMenu();

    useFocusEffect(() => {
        menu.reset();
    });

    return (
        <WidgetDetailsProvider>
            <InternalAdd />
        </WidgetDetailsProvider>
    );
}

export default Add;
