import RoomForm from "@/components/room/RoomForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

function Details() {
    const { id, name } = useLocalSearchParams();
    const router = useRouter();
    const homes = useHomes();
    const httpClient = useHttpClient();
    const toast = useToast();

    const editClicked = async (values: any) => {
        const response = await httpClient.patch(
            `v1/homes/${homes.current?.id}/rooms/${id}`,
            values,
        );

        if (response.isSuccess) {
            toast.success("Room edit successfully.");
            homes.triggerRefreshRooms();
            router.back();
        } else {
            toast.error("Failed to edit room.");
            const data = await response.response?.text();
            console.error(data);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <RoomForm initName={name as string} onSubmit={editClicked} edit={true} />
        </View>
    );
}

export default Details;
