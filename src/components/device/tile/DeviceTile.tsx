import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import BaseDeviceTile from "./BaseDeviceTile";
import SwitchDeviceTile from "./SwitchDeviceTile";
import { Device } from "@/contexts/custom/DeviceListProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import Text from "@/components/common/Text";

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
    const homes = useHomes();

    const roomName =
        homes?.current?.rooms?.find((room) => room.id === device.roomId)?.name ?? undefined;

    const tileClicked = () => {
        if (disablePress) {
            console.log("[Device Tile] Device Tile press disabled.");
            return;
        }

        if (onTilePressParam) {
            console.log("[Device Tile] Device Tile custom press.");
            onTilePressParam();
            return;
        }

        console.log("[Device Tile] Device Tile default press.");
        router.push({
            pathname: "device/dashboards",
            params: {
                deviceId: device.id,
            },
        });
    };

    return (
        <Pressable onPress={tileClicked} style={styles.wrapper}>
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
        height: "100%",
    },
    textContainer: {
        justifyContent: "flex-start",
        alignItems: "flex-start",
        width: "100%",
        height: "40%",
        paddingHorizontal: 5,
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
