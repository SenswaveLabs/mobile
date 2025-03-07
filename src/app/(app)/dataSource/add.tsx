import { DataSourceForm } from "@/components/dataSource/DataSourceForm";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

function AddPage() {
    const httpClient = useHttpClient();
    const toast = useToast();
    const router = useRouter();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/datasources/brokers", values);

        if (response.isSuccess) {
            toast.success("Data source added successfully");
            router.back();
        } else {
            toast.error("Failed to add data source");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <DataSourceForm onClick={addClicked} edit={false} />
        </View>
    );
}

export default AddPage;
