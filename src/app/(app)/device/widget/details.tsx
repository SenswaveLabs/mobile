import Loading from "@/components/common/Loading";
import WidgetForm from "@/components/device/widgets/WidgetForm";
import { useWidgetDetails, WidgetDetailsProvider } from "@/contexts/custom/WidgetDetailsProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function InternalDetails() {
    const toast = useToast();
    const widgetDetails = useWidgetDetails();
    const { widgetId } = useLocalSearchParams<{ widgetId: string }>();

    const editClicked = async (values: any) => {
        console.warn("[WidgetDetails] Edit clicked. But is disabled for now.");
        toast.error("Edit is not supported yet.");
    };

    useEffect(() => {
        widgetDetails.initializeForDisplay(widgetId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widgetId]);

    if (!widgetDetails || widgetDetails.loading) {
        return <Loading />;
    }

    return (
        <View style={{ flex: 1 }}>
            <WidgetForm onSubmit={editClicked} edit={true} />
        </View>
    );
}

function Details() {
    const menu = useMenu();
    const toast = useToast();
    const router = useRouter();
    const httpClient = useHttpClient();
    const { widgetId } = useLocalSearchParams<{ widgetId: string }>();

    const deleteWidget = async () => {
        const response = await httpClient.delete(`v1/devices/widgets/${widgetId}`);

        if (response.isSuccess) {
            toast.success("Widget deleted successfully.");
            router.back();
        } else {
            toast.error("Failed to delete widget.");
            console.error("Failed to delete widget.");
        }
    };

    useFocusEffect(() => {
        menu.initialize([
            {
                name: "Delete",
                onPress: deleteWidget,
            },
        ]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    });

    return (
        <WidgetDetailsProvider>
            <InternalDetails />
        </WidgetDetailsProvider>
    );
}

export default Details;
