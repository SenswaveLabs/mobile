import HomeForm from "@/components/home/homeForm";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

function Add() {
    const router = useRouter();
    const httpClient = useHttpClient();
    const toast = useToast();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/homes", values);

        if (response.isSuccess) {
            toast.success("Home added successfully.");
            router.back();
        } else {
            toast.error("Failed to add home.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <HomeForm edit={false} onSubmit={addClicked} initIsOwner={true} />
        </View>
    );
}

export default Add;
