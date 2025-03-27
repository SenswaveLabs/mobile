import React, { useEffect, useState } from "react";
import { Animated } from "react-native";
import { Room, useHomes } from "@/contexts/domain/HomeProvider";
import AddRoomTile from "./tiles/AddRoomTile";
import RoomTile from "./tiles/RoomTile";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { ListResponse } from "@/utils/httpClient";

const baseRooms: Room[] = [
    { id: "add", name: "Add" },
    { id: "all", name: "All" },
];

export default function RoomsView() {
    const httpClient = useHttpClient();
    const homes = useHomes();
    console.debug("Rooms View initialized.");

    const [roomList, setRoomList] = useState<Room[]>(baseRooms);

    useEffect(() => {
        const getRooms = async () => {
            if (!homes.current?.id) {
                console.debug("[Rooms View] No home selected.");
                return;
            }

            const result = await httpClient.get(`v1/homes/${homes.current?.id}/rooms/display`);

            if (result.isSuccess) {
                const rooms = (await result.response!.json()) as ListResponse<Room>;
                const current = [...(baseRooms || []), ...(rooms.items || [])];
                setRoomList(current);
                console.debug("[Rooms View] Rooms loaded.");
            } else if (result.statusCode === 404) {
                console.debug("[Rooms View] No rooms found.");
                setRoomList(baseRooms);
            } else {
                const errorBody = await result.response!.text();
                console.error(
                    "[Rooms View] Failed to get rooms. Status code: ",
                    result.statusCode + "Error body: " + errorBody,
                );
            }
        };

        getRooms();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [homes.current, homes.refreshRoomsTrigger]);

    //TODO: Homes should be used from homes context?

    return (
        <Animated.FlatList
            data={roomList}
            renderItem={({ item }) =>
                item.id === "add" ? <AddRoomTile /> : <RoomTile id={item.id} name={item.name} />
            }
            keyExtractor={(item) => item.name}
            horizontal={true}
            contentContainerStyle={{
                gap: 3,
                paddingLeft: 10,
                paddingRight: 15,
                alignSelf: "center",
                paddingVertical: 10,
            }}
            showsHorizontalScrollIndicator={false}
        />
    );
}
