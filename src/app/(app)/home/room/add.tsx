import RoomForm from "@/components/room/RoomForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

function Add() {
    const router = useRouter();
    const homes = useHomes();
    const httpClient = useHttpClient();
    const toast = useToast();

    const addClicked = async (values: any) => {
        const response = await httpClient.post(`v1/homes/${homes.current?.id}/rooms`, values);

        if (response.isSuccess) {
            toast.success("Room added successfully.");
            homes.triggerRefreshRooms();
            router.back();
        } else {
            toast.error("Failed to add room.");
            const data = await response.response?.text();
            console.error(data);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <RoomForm onSubmit={addClicked} />
        </View>
    );
}

export default Add;
