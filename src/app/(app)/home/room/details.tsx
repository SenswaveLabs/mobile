import Loading from "@/components/common/Loading";
import RoomForm from "@/components/room/RoomForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { Room } from "@/types/HomeTypes";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";

function Details() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const homes = useHomes();
    const httpClient = useHttpClient();
    const toast = useToast();
    const menu = useMenu();

    const [loading, setLoading] = useState(false);
    const [room, setRoom] = useState<Room | undefined>(undefined);

    const editClicked = async (values: any) => {
        setLoading(true);
        const response = await httpClient.patch(
            `v1/homes/${homes.current?.id}/rooms/${id}`,
            values,
        );

        if (response.isSuccess) {
            toast.success("Room updated successfully.");
            homes.refreshRooms();
            router.back();
        } else {
            toast.httpError(response);
        }

        setLoading(false);
    };

    const deleteRoom = async () => {
        const response = await httpClient.delete(`v1/homes/${homes.current?.id}/rooms/${id}`);

        if (response.isSuccess) {
            toast.success("Room removed successfully.");
            homes.refreshRooms();
            router.back();
        } else {
            toast.error("Failed to remove room.");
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
                id: "RoomDelete",
                name: "Delete",
                onPress: deleteAlert,
            },
        ]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const response = await httpClient.get(`v1/homes/${homes.current?.id}/rooms/${id}`);

            if (response.isSuccess) {
                const content = (await response.response?.json()) as Room;
                setRoom(content);
            } else {
                toast.httpError(response);
            }

            setLoading(false);
        };

        loadData();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    if (loading) return <Loading activityColor="textOnBackground" />;

    return (
        <View style={{ flex: 1 }}>
            <RoomForm initName={room?.name} onSubmit={editClicked} edit={true} />
        </View>
    );
}

export default Details;
