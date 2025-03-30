import { DataSourceForm } from "@/components/dataSource/DataSourceForm";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function AddPage() {
    const httpClient = useHttpClient();
    const toast = useToast();
    const router = useRouter();
    const menu = useMenu();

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

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <DataSourceForm onClick={addClicked} edit={false} />
        </View>
    );
}

export default AddPage;
