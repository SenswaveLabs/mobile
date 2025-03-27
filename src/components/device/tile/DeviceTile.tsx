import React from "react";
import { StyleSheet, Pressable, View, Dimensions, Alert } from "react-native";
import { useRouter } from "expo-router";
import BaseDeviceTile from "./BaseDeviceTile";
import SwitchDeviceTile from "./SwitchDeviceTile";
import { Device, useDeviceList } from "@/contexts/custom/DeviceListProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import Text from "@/components/common/Text";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";

const numColumns = 2;
const screenWidth = Dimensions.get("window").width;
const edgePadding = 15;
const innerSpacing = 20;
const itemWidth = (screenWidth - edgePadding * 2 - innerSpacing * (numColumns - 1)) / numColumns;

interface DeviceTileProps {
    device: Device;
    disablePress?: boolean;
    onTilePressParam?: () => void;
}

export default function DeviceTile({
    device,
    disablePress = false,
    onTilePressParam,
}: DeviceTileProps) {
    const router = useRouter();
    const theme = useTheme();
    const toast = useToast();
    const httpClient = useHttpClient();
    const devices = useDeviceList();

    //TODO: Room name
    const roomName = undefined;

    const tileClicked = () => {
        if (disablePress) {
            console.info("[Device Tile] Device Tile press disabled.");
            return;
        }

        if (onTilePressParam) {
            console.info("[Device Tile] Device Tile custom press.");
            onTilePressParam();
            return;
        }

        console.info("[Device Tile] Device Tile default press.");
        router.push({
            pathname: "device/device",
            params: {
                deviceId: device.id,
            },
        });
    };

    const deleteDevice = async () => {
        const response = await httpClient.delete(`v1/devices/${device.id}`);

        if (response.isSuccess) {
            toast.success("Device deleted successfully.");
            await devices.refresh();
        } else {
            toast.error("Failed to delete device.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    const openWidgetDetails = () => {
        console.info("[Device Tile] Opening device details.");

        router.push({
            pathname: "device/details",
            params: {
                deviceId: device.id,
            },
        });
    };

    const tileLongClicked = () => {
        if (disablePress) {
            console.info("[Device Tile] Device Tile press disabled.");
            return;
        }

        console.info("[Device Tile] Device Tile default press.");

        Alert.alert("Device Actions", `Please select operation you want to make.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Open Details", style: "default", onPress: openWidgetDetails },
            { text: "Delete", style: "destructive", onPress: deleteDevice },
        ]);
    };

    return (
        <View style={{ flex: 1, width: itemWidth }}>
            <Pressable onPress={tileClicked} onLongPress={tileLongClicked} style={styles.wrapper}>
                <View
                    style={[
                        styles.contianer,
                        { backgroundColor: theme.current.colors.primary },
                        shadowStyles.default,
                    ]}>
                    <View style={styles.internalContainer}>
                        {device.tile.type === "Switch" && (
                            <SwitchDeviceTile
                                deviceId={device.id}
                                icon={device.icon}
                                tile={device.tile}
                                disablePress={disablePress}
                            />
                        )}
                        {device.tile.type === "Default" && <BaseDeviceTile icon={device.icon} />}

                        <View style={styles.textContainer}>
                            <Text size={"medium"} color={"onPrimary"}>
                                {device.name}
                            </Text>

                            <Text
                                size={"small"}
                                color={"onPrimary"}
                                style={!roomName ? { opacity: 0 } : {}}>
                                {roomName || "Placeholder"}
                            </Text>
                        </View>
                    </View>
                </View>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
        alignSelf: "center",
        flexDirection: "row",
    },
    contianer: {
        flex: 1,
        borderRadius: 14,
        padding: 10,
        paddingHorizontal: 5,
    },
    internalContainer: {
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        alignSelf: "center",
        margin: 0,
        width: "100%",
        flex: 1,
    },
    textContainer: {
        justifyContent: "flex-start",
        alignItems: "flex-start",
        width: "100%",
        height: "40%",
        paddingHorizontal: 5,
        minHeight: 20,
        paddingTop: 5,
    },
    deviceName: {
        fontSize: 18,
    },
    deviceRoom: {
        fontSize: 14,
    },
    actionContainer: {
        width: "100%",
        height: "60%",
        flexDirection: "row",
    },
    iconContainer: {
        justifyContent: "center",
        alignItems: "center",
        width: "60%",
        height: "100%",
    },
    switchContainer: {
        justifyContent: "center",
        alignItems: "center",
        width: "40%",
        height: "100%",
    },
    switch: {
        width: 64,
        height: 34,
    },
});
