import RoomForm from "@/components/room/RoomForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function Add() {
    const router = useRouter();
    const homes = useHomes();
    const httpClient = useHttpClient();
    const toast = useToast();
    const menu = useMenu();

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

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <RoomForm onSubmit={addClicked} />
        </View>
    );
}

export default Add;
