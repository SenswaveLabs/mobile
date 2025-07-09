import RoomForm from "@/components/room/RoomForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Alert, View } from "react-native";

function Details() {
    const { id, name } = useLocalSearchParams();
    const router = useRouter();
    const homes = useHomes();
    const httpClient = useHttpClient();
    const toast = useToast();
    const menu = useMenu();

    const editClicked = async (values: any) => {
        const response = await httpClient.patch(
            `v1/homes/${homes.current?.id}/rooms/${id}`,
            values,
        );

        if (response.isSuccess) {
            toast.success("Room edit successfully.");
            homes.refreshRooms();
            router.back();
        } else {
            toast.error("Failed to edit room.");
            const data = await response.response?.text();
            console.error(data);
        }
    };

    const deleteRoom = async () => {
        const response = await httpClient.delete(`v1/homes/${homes.current?.id}/rooms/${id}`);

        if (response.isSuccess) {
            toast.success("Room deleted successfully.");
            homes.refreshRooms();
            router.back();
        } else {
            toast.error("Failed to delete room.");
            const data = await response.response?.text();
            console.error("[Room Details] Error: " + data);
        }
    };

    const deleteAlert = () => {
        Alert.alert("Confirm Removal", `Are you sure you want to remove room?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: deleteRoom },
        ]);
    };

    useEffect(() => {
        menu.initialize([
            {
                name: "Delete",
                onPress: deleteAlert,
            },
        ]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <RoomForm initName={name as string} onSubmit={editClicked} edit={true} />
        </View>
    );
}

export default Details;
