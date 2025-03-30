import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, Dimensions } from "react-native";
import ImageButton from "../common/ImageButton";
import Input from "../common/Input";
import IconSelector from "../common/IconSelector";
import DeviceTile from "./tile/DeviceTile";
import { Room, useHomes } from "@/contexts/domain/HomeProvider";
import Dropdown, { Option } from "../common/Dropdown";
import { ListResponse } from "@/utils/httpClient";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import OperationSelector from "./operation/OperationSelector";

const numColumns = 2;
const screenWidth = Dimensions.get("window").width;
const edgePadding = 15;
const innerSpacing = 20;
const itemWidth = (screenWidth - edgePadding * 2 - innerSpacing * (numColumns - 1)) / numColumns;

const DefaultIcons = [
    "rocket-outline",
    "phone-portrait-outline",
    "browsers-outline",
    "bulb-outline",
    "cube-outline",
    "file-tray-stacked-outline",
    "hardware-chip-outline",
    "thermometer-outline",
    "stopwatch-outline",
    "scale-outline",
    "print-outline",
    "subway-outline",
    "tablet-portrait-outline",
    "watch-outline",
    "laptop-outline",
    "desktop-outline",
    "tv-outline",
    "server-outline",
    "cloud-outline",
    "camera-outline",
    "lock-closed-outline",
    "wifi-outline",
    "battery-charging-outline",
    "car-outline",
    "home-outline",
    "key-outline",
    "chatbox-ellipses-outline",
    "alarm-outline",
    "analytics-outline",
    "barcode-outline",
    "bluetooth-outline",
    "finger-print-outline",
    "game-controller-outline",
    "headset-outline",
    "mic-outline",
    "musical-notes-outline",
    "podium-outline",
    "radio-outline",
    "shield-outline",
    "snow-outline",
    "timer-outline",
    "videocam-outline",
    "volume-high-outline",
    "water-outline",
    "leaf-outline",
] as string[];

const DefaultDeviceIcon: string = "bulb-outline";

const TileTypeOptions: Option[] = [
    { name: "Default", value: "Default" },
    { name: "Switch", value: "Switch" },
];

interface DeviceFormProps {
    deviceId?: string;
    initName?: string;
    initIcon?: string;
    initRoomId?: string;

    initTileType?: string;
    initTileOperationId?: string;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

const baseRooms: Option[] = [{ value: "None", name: "None" }];

function DeviceForm({
    deviceId,
    initName,
    initIcon,
    initRoomId,

    initTileType,
    initTileOperationId,

    onSubmit,
    edit = false,
}: DeviceFormProps) {
    const homes = useHomes();
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState<string>(initName ?? "");
    const [nameError, setNameError] = useState<string>("");
    const [icon, setIcon] = useState(initIcon ?? DefaultDeviceIcon);
    const [roomId, setRoomId] = useState<string>(initRoomId ?? "None");
    const [roomOptionsList, setRoomOptionsList] = useState<Option[]>(baseRooms);

    const [tileType, setTileType] = useState<string>(initTileType ?? "Default");
    const [tileOperationId, setTileOperationId] = useState<string>(initTileOperationId ?? "");

    const operationSelected = (value: string) => {
        setTileOperationId(value);
    };

    const tileTypeSelected = (value: string) => {
        setTileType(value);
    };

    const buttonClicked = async () => {
        if (loading) {
            console.info("[DeviceForm] Form is processing");
            return;
        }

        if (!validateForm()) {
            console.info("[DeviceForm] Form is invalid");
            return;
        }

        setLoading(true);

        let values: any = {};

        if (!edit) {
            values = {
                homeId: homes.current?.id,
                roomId: roomId === "None" ? null : roomId,
                name,
                icon,
            };
        } else {
            if (name !== initName) values.name = name;

            if (icon !== initIcon) values.icon = icon;

            if (roomId !== initRoomId) values.roomId = roomId === "None" ? null : roomId;

            if (tileType !== initTileType) values.type = tileType;

            if (tileOperationId !== initTileOperationId && tileType !== "Default")
                values.operationId = tileOperationId === "None" ? null : tileOperationId;
        }

        console.debug("[DeviceForm] Submitting form with values: ", values);
        await onSubmit(values);

        setLoading(false);
    };

    const validateForm = (): boolean => {
        let valid: boolean = true;

        if (name === "") {
            valid = false;
            setNameError("");
        } else if (name.length > 64) {
            valid = false;
            setNameError("Name is too long.");
        } else if (name.length < 3) {
            valid = false;
            setNameError("Name is too short.");
        } else {
            setNameError("");
        }

        return valid;
    };

    const isButtonVisible = () => {
        return (
            name !== (initName ?? "") ||
            icon !== (initIcon ?? DefaultDeviceIcon) ||
            roomId !== (initRoomId ?? "None") ||
            tileType !== (initTileType ?? "Default") ||
            tileOperationId !== (initTileOperationId ?? "") ||
            !edit
        );
    };

    // TODO: Inefficient loading

    useEffect(() => {
        const getRooms = async () => {
            if (!homes.current?.id) {
                console.debug("[Device Form] No home selected.");
                return;
            }

            const result = await httpClient.get(`v1/homes/${homes.current?.id}/rooms/display`);

            if (result.isSuccess) {
                const rooms = (await result.response!.json()) as ListResponse<Room>;
                let optionRooms = rooms.items?.map((room) => {
                    return { value: room.id, name: room.name };
                });

                optionRooms = [...(optionRooms ?? []), ...baseRooms];
                setRoomOptionsList(optionRooms);
                console.debug("[Device Form] Rooms loaded.");
            } else if (result.statusCode === 404) {
                console.debug("[Device Form] No rooms found.");
                setRoomOptionsList(baseRooms);
            } else {
                const errorBody = await result.response!.text();
                console.error(
                    "[Device Form] Failed to get rooms. Status code: ",
                    result.statusCode + "Error body: " + errorBody,
                );
            }
        };

        getRooms();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onRoomSelected = (roomId: string) => {
        setRoomId(roomId);
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <DeviceTile
                    device={{
                        id: "",
                        name: name,
                        icon: icon,
                        roomId: roomId === "None" ? undefined : roomId,
                        tile: {
                            type: tileType,
                            operationId: tileOperationId,
                            value: undefined,
                        },
                        display: true,
                        createdAtUtc: new Date().toISOString(),
                        updatedAtUtc: new Date().toISOString(),
                    }}
                    disablePress={true}
                />
            </View>

            <ScrollView
                style={styles.scrollContainer}
                contentContainerStyle={{ paddingBottom: 80 }}>
                <Input
                    error={nameError}
                    value={name}
                    title="Name"
                    placeholder="Your device name"
                    setValue={setName}
                />

                <IconSelector defaultIcon={icon} iconList={DefaultIcons} onIconSelected={setIcon} />

                <Dropdown
                    selectedValue={roomId}
                    title={"Room"}
                    options={roomOptionsList}
                    onSelected={onRoomSelected}
                />

                {edit && (
                    <View style={{ paddingTop: 10 }}>
                        <Dropdown
                            title={"Tile Type"}
                            options={TileTypeOptions}
                            selectedValue={tileType}
                            onSelected={tileTypeSelected}
                        />

                        {tileType === "Switch" && (
                            <View style={{ paddingTop: 10 }}>
                                <OperationSelector
                                    initialOperationId={tileOperationId}
                                    deviceId={deviceId!}
                                    filterTypes={["BooleanValue"]}
                                    onSelected={operationSelected}
                                />
                            </View>
                        )}
                    </View>
                )}
            </ScrollView>

            {edit && <View>{/* TODO: Select operation and set IT */}</View>}

            {isButtonVisible() && (
                <View style={styles.buttonContainer}>
                    <ImageButton
                        size={40}
                        icon={edit ? "checkmark-outline" : "add-outline"}
                        loading={loading}
                        onPress={buttonClicked}
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 0,
        margin: 0,
        marginTop: 0,
    },
    displayContainer: {
        justifyContent: "center",
        alignItems: "center",
        alignContent: "center",
        borderRadius: 8,
        minHeight: 124,
        maxHeight: itemWidth,
    },
    scrollContainer: {
        flex: 1,
        paddingHorizontal: 15,
        margin: 0,
    },
    buttonContainer: {
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    },
});

export default DeviceForm;
